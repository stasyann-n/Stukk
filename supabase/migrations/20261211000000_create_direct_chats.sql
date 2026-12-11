begin;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  participant_a uuid not null references auth.users (id) on delete cascade,
  participant_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint conversations_ordered_pair check (participant_a < participant_b),
  unique (participant_a, participant_b)
);

create index conversations_participant_b_idx on public.conversations (participant_b);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (conversation_id, user_id)
);

create index conversation_members_user_idx on public.conversation_members (user_id, conversation_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  sender_id uuid not null default auth.uid(),
  text text not null check (text ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  foreign key (conversation_id, sender_id)
    references public.conversation_members (conversation_id, user_id) on delete cascade
);

create index messages_history_idx on public.messages (conversation_id, created_at, id);

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

revoke all on table public.conversations, public.conversation_members, public.messages
  from public, anon, authenticated, service_role;
grant select on table public.conversations, public.conversation_members, public.messages to authenticated;
grant insert (conversation_id, text) on table public.messages to authenticated;

create policy conversations_select_participant on public.conversations
  for select to authenticated
  using ((select auth.uid()) in (participant_a, participant_b));

create policy conversation_members_select_own on public.conversation_members
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy messages_select_member on public.messages
  for select to authenticated
  using (exists (
    select 1 from public.conversation_members as member
    where member.conversation_id = messages.conversation_id
      and member.user_id = (select auth.uid())
  ));

create policy messages_insert_member on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversation_members as member
      where member.conversation_id = messages.conversation_id
        and member.user_id = (select auth.uid())
    )
  );

-- This RPC is the only authenticated write path for conversations and membership.
create function public.stukk_get_or_create_direct_conversation(other_user_id uuid)
returns public.conversations
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  first_id uuid;
  second_id uuid;
  conversation public.conversations;
begin
  if caller_id is null or not exists (
    select 1 from auth.users where id = caller_id and not is_anonymous
  ) then
    raise insufficient_privilege;
  end if;
  if other_user_id is null or other_user_id = caller_id or exists (
    select 1 from auth.users where id = other_user_id and is_anonymous
  ) then
    raise invalid_parameter_value;
  end if;

  first_id := least(caller_id, other_user_id);
  second_id := greatest(caller_id, other_user_id);

  insert into public.conversations (participant_a, participant_b)
  values (first_id, second_id)
  on conflict (participant_a, participant_b) do nothing
  returning * into conversation;

  if found then
    insert into public.conversation_members (conversation_id, user_id)
    values (conversation.id, first_id), (conversation.id, second_id);
  else
    -- A separate statement sees a concurrent transaction that won the insert.
    select * into strict conversation from public.conversations
    where participant_a = first_id and participant_b = second_id;
  end if;
  return conversation;
end;
$$;

revoke execute on function public.stukk_get_or_create_direct_conversation(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.stukk_get_or_create_direct_conversation(uuid) to authenticated;

alter publication supabase_realtime add table public.messages;

commit;
