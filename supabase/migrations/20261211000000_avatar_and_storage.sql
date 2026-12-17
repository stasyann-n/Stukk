-- Non-destructive migration adding avatar configuration, active mode,
-- profile photo storage path, and private `avatars` Storage bucket + RLS.

begin;

alter table public.profiles
  add column if not exists avatar_config jsonb,
  add column if not exists avatar_mode text not null default 'avatar',
  add column if not exists avatar_photo_path text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_avatar_mode_valid'
  ) then
    alter table public.profiles
      add constraint profiles_avatar_mode_valid check (avatar_mode in ('avatar', 'photo'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_avatar_config_valid'
  ) then
    alter table public.profiles
      add constraint profiles_avatar_config_valid check (
        avatar_config is null or pg_catalog.jsonb_typeof(avatar_config) = 'object'
      );
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_avatar_photo_path_valid'
  ) then
    alter table public.profiles
      add constraint profiles_avatar_photo_path_valid check (
        avatar_photo_path is null or (
          avatar_photo_path like id::text || '/%'
          and avatar_photo_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-zA-Z_-]+\.(webp|jpg|jpeg|png)$'
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_avatar_mode_has_photo'
  ) then
    alter table public.profiles
      add constraint profiles_avatar_mode_has_photo check (
        avatar_mode <> 'photo' or avatar_photo_path is not null
      );
  end if;
end
$$;

grant update (avatar_config, avatar_mode, avatar_photo_path)
  on table public.profiles to authenticated;

-- Private bucket for uploaded profile photographs (max 5 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Currently public.profiles only permits owner SELECT (profiles_select_own),
-- and discovery/groups/chats are not yet backed by remote visibility tables.
-- Therefore, storage SELECT is safely scoped to the owner until profile
-- visibility rules are implemented in SQL (future SELECT policy can allow
-- authenticated users to view photos of discoverable/matched/group members,
-- while INSERT/UPDATE/DELETE remain strictly owner-only).
drop policy if exists avatars_select_own on storage.objects;
create policy avatars_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
