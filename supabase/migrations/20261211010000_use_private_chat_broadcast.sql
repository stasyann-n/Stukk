begin;

-- Remove only the chat table. Other tables keep their existing publication settings.
alter publication supabase_realtime drop table public.messages;

create policy stukk_direct_chat_receive on realtime.messages
  for select to authenticated
  using (
    extension = 'broadcast'
    and exists (
      select 1 from public.conversation_members as member
      where member.user_id = (select auth.uid())
        and (select realtime.topic()) = 'stukk-direct-chat:' || member.conversation_id
    )
  );

-- Broader policies for other features must not grant access to chat topics.
create policy stukk_direct_chat_receive_guard on realtime.messages
  as restrictive for select to anon, authenticated
  using (
    not starts_with(coalesce((select realtime.topic()), ''), 'stukk-direct-chat:')
    or (
      extension = 'broadcast'
      and exists (
        select 1 from public.conversation_members as member
        where member.user_id = (select auth.uid())
          and (select realtime.topic()) = 'stukk-direct-chat:' || member.conversation_id
      )
    )
  );

create policy stukk_direct_chat_server_only on realtime.messages
  as restrictive for insert to anon, authenticated
  with check (not starts_with(coalesce((select realtime.topic()), ''), 'stukk-direct-chat:'));

create function public.stukk_broadcast_chat_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('message', to_jsonb(new)),
    'INSERT',
    'stukk-direct-chat:' || new.conversation_id,
    true
  );
  return new;
end;
$$;

revoke execute on function public.stukk_broadcast_chat_message()
  from public, anon, authenticated, service_role;

create trigger stukk_broadcast_chat_message_after_insert
  after insert on public.messages
  for each row execute function public.stukk_broadcast_chat_message();

commit;
