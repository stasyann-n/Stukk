begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  university_id text,
  study_city_id text,
  target_city_id text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_valid check (
    display_name is null or (
      display_name = btrim(display_name)
      and char_length(display_name) between 1 and 35
      and display_name ~ '[^[:space:]]'
    )
  ),
  constraint profiles_university_id_valid check (university_id ~ '^[0-9]+$'),
  constraint profiles_study_city_id_valid check (study_city_id ~ '^UA[0-9]{17}$'),
  constraint profiles_target_city_id_valid check (target_city_id ~ '^UA[0-9]{17}$'),
  constraint profiles_onboarding_complete check (
    not onboarding_completed or (
      display_name is not null
      and university_id is not null
      and study_city_id is not null
      and target_city_id is not null
    )
  )
);

alter table public.profiles enable row level security;

revoke all on table public.profiles from public, anon, authenticated, service_role;
grant select on table public.profiles to authenticated;
grant update (display_name, university_id, study_city_id, target_city_id, onboarding_completed)
  on table public.profiles to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Auth inserts can create a profile even though API clients have no INSERT grant.
create function public.stukk_create_profile_for_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.stukk_create_profile_for_user()
  from public, anon, authenticated, service_role;

create trigger stukk_create_profile_after_signup
  after insert on auth.users
  for each row execute function public.stukk_create_profile_for_user();

create function public.stukk_set_profile_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.statement_timestamp();
  return new;
end;
$$;

revoke execute on function public.stukk_set_profile_updated_at()
  from public, anon, authenticated, service_role;

create trigger stukk_set_profile_updated_at
  before update on public.profiles
  for each row execute function public.stukk_set_profile_updated_at();

insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

commit;
