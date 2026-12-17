begin;

-- No profile is listed until its owner explicitly opts in.
create table public.student_discovery (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  hidden boolean not null default true,
  status text not null default 'active' check (status in ('active', 'paused', 'found')),
  avatar jsonb,
  shared boolean not null default false
);

-- One outstanding request per pair. A conversation is the durable match.
create table public.student_knocks (
  sender uuid not null references public.student_discovery(user_id) on delete cascade,
  recipient uuid not null references public.student_discovery(user_id) on delete cascade,
  dismissed boolean not null default false,
  primary key (sender, recipient),
  check (sender <> recipient)
);
create index student_knocks_recipient_idx on public.student_knocks (recipient, sender);
create unique index student_knocks_pair_idx on public.student_knocks
  (least(sender, recipient), greatest(sender, recipient));

alter table public.student_discovery enable row level security;
alter table public.student_knocks enable row level security;
revoke all on public.student_discovery, public.student_knocks from public, anon, authenticated, service_role;
grant select on public.student_discovery to authenticated;
create policy discovery_select_own on public.student_discovery for select to authenticated
  using (user_id = (select auth.uid()));

create function public.stukk_update_discovery(
  expected_user_id uuid, is_hidden boolean default null, search_status text default null, avatar_config jsonb default null
) returns public.student_discovery
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  settings public.student_discovery;
begin
  if caller is distinct from expected_user_id or not exists (
    select 1 from public.profiles p join auth.users u on u.id = p.id
    where p.id = caller and p.onboarding_completed and not u.is_anonymous
  ) then
    raise insufficient_privilege;
  end if;
  if avatar_config is not null and (
    jsonb_typeof(avatar_config) <> 'object' or length(avatar_config::text) > 512
    or not (avatar_config @> '{"version":2}')
    or avatar_config - array['version','face','hair','hairColor','expression','clothing',
                            'glasses','accessory','tone','decoration'] <> '{}'::jsonb
  ) then
    raise invalid_parameter_value;
  end if;

  insert into public.student_discovery (user_id) values (caller) on conflict do nothing;
  update public.student_discovery set
    hidden = coalesce(is_hidden, hidden),
    status = coalesce(search_status, status),
    avatar = coalesce(avatar_config, avatar),
    shared = shared or (coalesce(is_hidden, hidden) = false and coalesce(search_status, status) = 'active')
  where user_id = caller returning * into settings;

  -- Going offline withdraws pending consent, without reopening dismissed requests or touching chats.
  if settings.hidden or settings.status <> 'active' then
    delete from public.student_knocks where caller in (sender, recipient) and not dismissed;
  end if;
  return settings;
end;
$$;

-- This projection is internal. Only the RPCs below decide which rows may leave the server.
create view public.stukk_active_students with (security_invoker = true) as
  select p.id, p.display_name, p.target_city_id, d.avatar
  from public.student_discovery d join public.profiles p on p.id = d.user_id
  join auth.users u on u.id = p.id
  where not d.hidden and d.status = 'active' and p.onboarding_completed and not u.is_anonymous;
revoke all on public.stukk_active_students from public, anon, authenticated, service_role;

create function public.stukk_list_students()
returns table (user_id uuid, display_name text, target_city_id text, avatar jsonb,
               knock_state text, conversation_id uuid)
language sql stable security definer set search_path = ''
as $$
  select other.id, other.display_name, other.target_city_id, other.avatar,
    case when c.id is not null then 'matched'
         when k.recipient = me.id then 'incoming'
         when k.sender = me.id then 'outgoing'
         else 'available' end, c.id
  from public.stukk_active_students me
  join public.stukk_active_students other on other.id <> me.id
  left join public.student_knocks k on (k.sender, k.recipient) in ((me.id, other.id), (other.id, me.id))
  left join public.conversations c on c.participant_a = least(me.id, other.id)
    and c.participant_b = greatest(me.id, other.id)
  where me.id = auth.uid() and k.dismissed is not true
  order by (k.recipient = me.id) desc nulls last, other.display_name, other.id;
$$;

-- Keep the existing atomic conversation + membership writer internal.
alter function public.stukk_get_or_create_direct_conversation(uuid) rename to stukk_create_matched_chat;
revoke execute on function public.stukk_create_matched_chat(uuid) from public, anon, authenticated, service_role;

-- Preserve the old client contract for existing chats, without allowing a UUID to bypass consent.
create function public.stukk_get_or_create_direct_conversation(other_user_id uuid)
returns public.conversations
language plpgsql security invoker set search_path = ''
as $$
declare
  conversation public.conversations;
begin
  select * into conversation from public.conversations
  where participant_a = least(auth.uid(), other_user_id) and participant_b = greatest(auth.uid(), other_user_id);
  if not found then raise insufficient_privilege; end if;
  return conversation;
end;
$$;

create function public.stukk_knock(expected_user_id uuid, other_user_id uuid, dismiss boolean default false)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  room uuid;
  pending public.student_knocks;
  locked integer;
begin
  if caller is null or caller is distinct from expected_user_id then raise insufficient_privilege; end if;
  if other_user_id is null or other_user_id = caller then raise invalid_parameter_value; end if;

  -- Lock both settings in UUID order. Simultaneous knocks and visibility changes serialize.
  perform user_id from public.student_discovery
  where user_id in (caller, other_user_id) order by user_id for update;
  get diagnostics locked = row_count;
  if locked <> 2 or (select count(*) from public.stukk_active_students where id in (caller, other_user_id)) <> 2 then
    raise insufficient_privilege;
  end if;

  select id into room from public.conversations
  where participant_a = least(caller, other_user_id) and participant_b = greatest(caller, other_user_id);
  if found then return room; end if;

  select * into pending from public.student_knocks
  where (sender, recipient) in ((caller, other_user_id), (other_user_id, caller));
  if pending.dismissed then raise insufficient_privilege; end if;
  if dismiss then
    update public.student_knocks set dismissed = true where sender = other_user_id and recipient = caller;
    return null;
  end if;
  if pending.recipient = caller then
    room := (public.stukk_create_matched_chat(other_user_id)).id;
    delete from public.student_knocks where sender = other_user_id and recipient = caller;
    return room;
  end if;
  insert into public.student_knocks(sender, recipient) values (caller, other_user_id) on conflict do nothing;
  return null;
end;
$$;

create function public.stukk_chat_peers()
returns table (conversation_id uuid, user_id uuid, display_name text, avatar jsonb)
language sql stable security definer set search_path = ''
as $$
  select c.id, p.id, p.display_name, d.avatar
  from public.conversation_members m join public.conversations c on c.id = m.conversation_id
  join public.profiles p on p.id = case when c.participant_a = m.user_id then c.participant_b else c.participant_a end
  join public.student_discovery d on d.user_id = p.id and d.shared
  where m.user_id = auth.uid() and m.user_id in (c.participant_a, c.participant_b);
$$;

revoke execute on function public.stukk_update_discovery(uuid, boolean, text, jsonb),
  public.stukk_list_students(), public.stukk_get_or_create_direct_conversation(uuid),
  public.stukk_knock(uuid, uuid, boolean), public.stukk_chat_peers()
  from public, anon, authenticated, service_role;
grant execute on function public.stukk_update_discovery(uuid, boolean, text, jsonb),
  public.stukk_list_students(), public.stukk_get_or_create_direct_conversation(uuid),
  public.stukk_knock(uuid, uuid, boolean), public.stukk_chat_peers() to authenticated;

commit;
