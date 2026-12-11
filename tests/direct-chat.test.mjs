import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const migration = await readFile(
  new URL('../supabase/migrations/20261211000000_create_direct_chats.sql', import.meta.url),
  'utf8',
)
const [a, b, outsider, unknown, anonymousAccount] = [1, 2, 3, 4, 5].map(
  (number) => `00000000-0000-4000-8000-00000000000${number}`,
)
const denied = { code: '42501' }

test('direct chat migration enforces membership, sender identity, and unique pairs', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, is_anonymous boolean not null default false);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create publication supabase_realtime;
  `)
  await db.query('insert into auth.users (id) values ($1), ($2), ($3)', [a, b, outsider])
  await db.query('insert into auth.users (id, is_anonymous) values ($1, true)', [anonymousAccount])
  await db.exec(migration)

  async function asUser(id) {
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id])
  }

  async function getOrCreate(other) {
    const { rows } = await db.query(
      'select * from public.stukk_get_or_create_direct_conversation($1)', [other],
    )
    return rows[0]
  }

  await asUser(a)
  const chat = await getOrCreate(b)
  assert.equal((await getOrCreate(b)).id, chat.id)
  await assert.rejects(getOrCreate(a), { code: '22023' })
  await assert.rejects(getOrCreate(anonymousAccount), { code: '22023' })
  await asUser(anonymousAccount)
  await assert.rejects(getOrCreate(a), denied)
  await asUser(a)
  await assert.rejects(getOrCreate(unknown), { code: '23503' })
  await assert.rejects(db.query(
    'insert into public.conversations (participant_a, participant_b) values ($1, $2)', [a, outsider],
  ), denied)
  await assert.rejects(db.query(
    'insert into public.conversation_members values ($1, $2)', [chat.id, outsider],
  ), denied)

  async function send(text) {
    const { rows } = await db.query(
      'insert into public.messages (conversation_id, text) values ($1, $2) returning *', [chat.id, text],
    )
    return rows[0]
  }
  const first = await send('Привіт!')
  assert.equal(first.sender_id, a)
  await assert.rejects(send(' \n\t '), { code: '23514' })
  await assert.rejects(db.query(
    'insert into public.messages (conversation_id, sender_id, text) values ($1, $2, $3)',
    [chat.id, b, 'Підміна автора'],
  ), denied)

  await asUser(b)
  assert.equal((await getOrCreate(a)).id, chat.id)
  const second = await send('Привіт у відповідь!')
  assert.equal(second.sender_id, b)
  const history = (await db.query('select id from public.messages order by created_at, id')).rows
  assert.deepEqual(history.map(({ id }) => id).sort(), [first.id, second.id].sort())
  await assert.rejects(db.query("update public.messages set text = 'Змінено' where id = $1", [first.id]), denied)

  await asUser(outsider)
  for (const table of ['conversations', 'conversation_members', 'messages']) {
    assert.deepEqual((await db.query(`select * from public.${table}`)).rows, [])
  }
  await assert.rejects(send('Стороннє повідомлення'), denied)

  await db.exec('reset role; set role anon')
  await assert.rejects(db.query('select * from public.messages'), denied)
  await assert.rejects(getOrCreate(b), denied)

  await db.exec('reset role')
  assert.equal((await db.query('select id from public.conversations')).rows.length, 1)
  const members = await db.query('select user_id from public.conversation_members order by user_id')
  assert.deepEqual(members.rows, [{ user_id: a }, { user_id: b }])
  const publication = await db.query(
    "select tablename from pg_publication_tables where pubname = 'supabase_realtime'",
  )
  assert.deepEqual(publication.rows, [{ tablename: 'messages' }])
})
