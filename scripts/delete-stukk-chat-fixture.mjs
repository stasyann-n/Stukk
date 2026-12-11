#!/usr/bin/env node
import { spawnSync } from 'node:child_process'

const ref = 'zsissbpnlivzzluzaqmh'
const [conversationId, userA, userB, marker] = process.argv.slice(2)
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

function stop(message) {
  console.error(message)
  process.exit(1)
}

if (process.argv.length !== 6 || ![conversationId, userA, userB].every((id) => uuid.test(id))
  || userA.toLowerCase() === userB.toLowerCase() || !/^DELETE regression [0-9a-f-]{36}$/.test(marker)) {
  stop('Expected a test conversation ID, two distinct account IDs, and a run marker.')
}
if (process.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '') !== `https://${ref}.supabase.co`) {
  stop('The configured API project must be stukk-chat-test.')
}

let database
try {
  database = new URL(process.env.STUKK_CHAT_DELETE_DB_URL ?? '')
} catch {
  stop('Configure the dedicated test database connection for the DELETE fixture.')
}
const user = database.username
const direct = database.hostname === `db.${ref}.supabase.co` && user === 'postgres'
const pooler = /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(database.hostname) && user === `postgres.${ref}`
if (database.protocol !== 'postgresql:' || (!direct && !pooler) || database.pathname !== '/postgres'
  || (database.port && database.port !== '5432') || database.search || database.hash || !database.password) {
  stop('The database connection must target the verified project directly or through its session pooler.')
}
let password
try {
  password = decodeURIComponent(database.password)
} catch {
  stop('The test database password is incorrectly URL-encoded.')
}
const result = spawnSync('psql', [
  '-X', '-qAtw', '-v', 'ON_ERROR_STOP=1',
  '-v', `conversation_id=${conversationId}`, '-v', `user_a=${userA}`,
  '-v', `user_b=${userB}`, '-v', `marker=${marker}`,
], {
  env: {
    PATH: process.env.PATH,
    PGHOST: database.hostname,
    PGPORT: '5432',
    PGDATABASE: 'postgres',
    PGUSER: user,
    PGPASSWORD: password,
    PGSSLMODE: 'verify-full',
    PGSSLROOTCERT: process.env.PGSSLROOTCERT || 'system',
    PGCONNECT_TIMEOUT: '5',
  },
  input: `
    with deleted as (
      delete from public.conversations as c
      where c.id = :'conversation_id'::uuid
        and c.participant_a = least(:'user_a'::uuid, :'user_b'::uuid)
        and c.participant_b = greatest(:'user_a'::uuid, :'user_b'::uuid)
        and exists (select 1 from auth.users where id = :'user_a'::uuid and email = 'chat-a@example.com')
        and exists (select 1 from auth.users where id = :'user_b'::uuid and email = 'chat-b@example.com')
        and exists (
          select 1 from public.messages as m
          where m.conversation_id = c.id and m.sender_id = :'user_a'::uuid and m.text = :'marker'
        )
        and exists (
          select 1 from pg_trigger where tgrelid = 'public.messages'::regclass
            and tgname = 'stukk_broadcast_chat_message_after_insert' and tgenabled in ('O', 'A')
        )
        and not exists (
          select 1 from pg_publication_tables where pubname = 'supabase_realtime'
            and schemaname = 'public' and tablename = 'messages'
        )
      returning c.id
    )
    select count(*) = 1 from deleted;
  `,
  encoding: 'utf8',
  timeout: 9_000,
})
if (result.status !== 0 || result.stdout.trim() !== 't') {
  stop('The guarded DELETE did not confirm deletion of exactly one test conversation.')
}
