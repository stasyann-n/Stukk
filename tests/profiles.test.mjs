import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const migration = await readFile(
  new URL('../supabase/migrations/20261203000000_create_profiles.sql', import.meta.url),
  'utf8',
)
const avatarMigration = await readFile(
  new URL('../supabase/migrations/20261211000000_avatar_and_storage.sql', import.meta.url),
  'utf8',
)
const a = '00000000-0000-4000-8000-000000000001'
const b = '00000000-0000-4000-8000-000000000002'
const city = 'UA01020050010045207'
const target = 'UA01020210010017308'
const denied = { code: '42501' }
const invalid = { code: '23514' }

test('profile migration and client permissions in PostgreSQL', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create role auth_admin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, auth_admin;
    grant insert, delete on auth.users to auth_admin;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  `)
  await db.query('insert into auth.users (id) values ($1)', [a])
  await db.exec(migration)

  async function asUser(id) {
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id])
  }

  await t.test('backfills existing accounts and creates new drafts through the Auth trigger', async () => {
    await db.exec('set role auth_admin')
    await db.query('insert into auth.users (id) values ($1)', [b])
    await db.exec('reset role')
    const { rows } = await db.query('select * from public.profiles order by id')
    assert.deepEqual(rows.map(({ id }) => id), [a, b])
    for (const row of rows) {
      for (const column of ['display_name', 'university_id', 'study_city_id', 'target_city_id']) {
        assert.equal(row[column], null)
      }
      assert.equal(row.onboarding_completed, false)
      assert.deepEqual(row.updated_at, row.created_at)
    }
  })

  await t.test('requires each field for completion and updates the server timestamp', async () => {
    await asUser(a)
    const fields = { display_name: 'Тест А', university_id: '41', study_city_id: city, target_city_id: target }
    for (const missing of Object.keys(fields)) {
      const values = Object.entries(fields).map(([key, value]) => key === missing ? null : value)
      await assert.rejects(db.query(`
        update public.profiles set display_name = $1, university_id = $2,
          study_city_id = $3, target_city_id = $4, onboarding_completed = true
      `, values), invalid)
    }
    await assert.rejects(db.query(
      'update public.profiles set display_name = $1', [' \t '],
    ), invalid)
    await assert.rejects(db.query("update public.profiles set university_id = 'wrong'"), invalid)
    await assert.rejects(db.query("update public.profiles set study_city_id = 'Київ'"), invalid)
    await assert.rejects(db.query("update public.profiles set target_city_id = 'UA123'"), invalid)
    await db.query('update public.profiles set display_name = $1', [fields.display_name])
    const completed = await db.query(`
      update public.profiles set university_id = $1, study_city_id = $2,
        target_city_id = $3, onboarding_completed = true
      returning id, onboarding_completed, updated_at > created_at as timestamp_advanced
    `, [fields.university_id, fields.study_city_id, fields.target_city_id])
    assert.deepEqual(completed.rows, [{ id: a, onboarding_completed: true, timestamp_advanced: true }])
  })

  await t.test('clearing any required field reopens the draft unless completion is explicit', async () => {
    await asUser(a)
    const fields = { display_name: 'Тест А', university_id: '41', study_city_id: city, target_city_id: target }
    for (const [column, value] of Object.entries(fields)) {
      const saved = (await db.query('select updated_at from public.profiles')).rows[0]
      await assert.rejects(db.query(
        `update public.profiles set ${column} = null, onboarding_completed = true`,
      ), invalid)
      assert.deepEqual((await db.query(
        `select ${column}, onboarding_completed, updated_at from public.profiles`,
      )).rows, [{ [column]: value, onboarding_completed: true, updated_at: saved.updated_at }])

      assert.deepEqual((await db.query(
        `update public.profiles set ${column} = null returning ${column}, onboarding_completed`,
      )).rows, [{ [column]: null, onboarding_completed: false }])
      await db.query(`update public.profiles set ${column} = $1`, [value])
      assert.deepEqual((await db.query('select onboarding_completed from public.profiles')).rows, [
        { onboarding_completed: false },
      ])
      await db.query('update public.profiles set onboarding_completed = true')
    }
  })

  await t.test('isolates accounts and denies system fields, direct writes and trigger execution', async () => {
    await asUser(a)
    assert.deepEqual((await db.query('select id from public.profiles')).rows, [{ id: a }])
    assert.deepEqual((await db.query('select id from public.profiles where id = $1', [b])).rows, [])
    assert.deepEqual((await db.query(
      "update public.profiles set display_name = 'Чужий запис' where id = $1 returning id", [b],
    )).rows, [])
    await assert.rejects(db.query('update public.profiles set id = $1', [a]), denied)
    await assert.rejects(db.query('update public.profiles set created_at = now()'), denied)
    await assert.rejects(db.query('update public.profiles set updated_at = now()'), denied)
    await assert.rejects(db.query('insert into public.profiles (id) values ($1)', [b]), denied)
    await assert.rejects(db.query('delete from public.profiles'), denied)
    await assert.rejects(db.query('select public.stukk_create_profile_for_user()'), denied)
    await assert.rejects(db.query('select public.stukk_set_profile_updated_at()'), denied)
    await assert.rejects(db.query('select public.stukk_check_explicit_profile_completion()'), denied)

    await asUser(b)
    assert.deepEqual((await db.query('select id, display_name from public.profiles')).rows, [{ id: b, display_name: null }])
    assert.deepEqual((await db.query(
      "update public.profiles set display_name = 'Тест Б' returning id",
    )).rows, [{ id: b }])

    await db.exec('reset role; set role anon')
    // Leave the previous subject in place: the anon role still has no table privileges.
    await assert.rejects(db.query('select * from public.profiles'), denied)
    await assert.rejects(db.query("update public.profiles set display_name = 'Гість'"), denied)
    await assert.rejects(db.query('insert into public.profiles (id) values ($1)', [a]), denied)
    await asUser('')
    assert.deepEqual((await db.query('select id from public.profiles')).rows, [])

    await db.exec('reset role')
    await db.query('delete from auth.users where id = $1', [b])
    assert.deepEqual((await db.query('select id from public.profiles')).rows, [{ id: a }])
  })
})

test('avatar & storage migration enforces owner-only storage RLS and profile constraints', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create role auth_admin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, auth_admin;
    grant insert, delete on auth.users to auth_admin;

    create schema storage;
    create table storage.buckets (
      id text primary key,
      name text not null,
      public boolean not null default false,
      file_size_limit bigint,
      allowed_mime_types text[]
    );
    create table storage.objects (
      id uuid primary key default gen_random_uuid(),
      bucket_id text not null references storage.buckets(id),
      name text not null
    );
    alter table storage.objects enable row level security;
    create function storage.foldername(object_name text) returns text[] language sql immutable
      as $$ select string_to_array(object_name, '/') $$;
    grant usage on schema storage to authenticated;
    grant select, insert, update, delete on table storage.objects to authenticated;

    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  `)
  await db.query('insert into auth.users (id) values ($1), ($2)', [a, b])
  await db.exec(migration)
  await db.exec(avatarMigration)

  async function asUser(id) {
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id])
  }

  // Existing rows keep safe defaults
  await asUser(a)
  const initial = (await db.query('select avatar_mode, avatar_config, avatar_photo_path from public.profiles')).rows[0]
  assert.deepEqual(initial, { avatar_mode: 'avatar', avatar_config: null, avatar_photo_path: null })

  // Cannot enable photo mode without a photo path
  await assert.rejects(db.query("update public.profiles set avatar_mode = 'photo'"), invalid)
  // Cannot link another user's photo path
  await assert.rejects(db.query("update public.profiles set avatar_photo_path = $1", [`${b}/photo.webp`]), invalid)
  // Valid avatar config + photo path works
  const pathA = `${a}/photo1.webp`
  await db.query(
    "update public.profiles set avatar_config = $1::jsonb, avatar_mode = 'photo', avatar_photo_path = $2",
    [JSON.stringify({ version: 3, hair: 'afro' }), pathA],
  )

  // Storage RLS: A can insert/read/delete inside A's folder, not B's
  await db.query("insert into storage.objects (bucket_id, name) values ('avatars', $1)", [pathA])
  await assert.rejects(
    db.query("insert into storage.objects (bucket_id, name) values ('avatars', $1)", [`${b}/hijack.webp`]),
    denied,
  )

  await asUser(b)
  assert.deepEqual((await db.query('select name from storage.objects')).rows, [])
  assert.deepEqual(
    (await db.query('delete from storage.objects where name = $1 returning name', [pathA])).rows,
    [],
  )

  await db.exec('reset role; set role anon')
  await assert.rejects(db.query('select * from storage.objects'), denied)
})
