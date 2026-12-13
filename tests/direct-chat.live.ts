import { expect, test, type Page } from '@playwright/test'
import type { ChatMessage } from '../src/types/chat'

type ChatHarness = {
  api: typeof import('../src/data/chat-api')
  client: ReturnType<typeof import('../src/data/supabase').getSupabaseClient>
  received: ChatMessage[]
  deletedIds?: string[]
  cleanup?: () => void
}

declare global {
  interface Window {
    chatHarness: ChatHarness
  }
}

function credentials(account: string) {
  const email = process.env[`STUKK_CHAT_${account}_EMAIL`]
  const password = process.env[`STUKK_CHAT_${account}_PASSWORD`]
  if (!email || !password) throw new Error(`Missing test credentials for account ${account}`)
  return { email, password }
}

async function signIn(page: Page, account: string) {
  await page.goto('/auth-test.html')
  const result = await page.evaluate(async (details) => {
    const { signIn } = await import('/src/data/auth.ts')
    const { getSupabaseClient } = await import('/src/data/supabase.ts')
    const { getProfile } = await import('/src/data/profiles.ts')
    const api = await import('/src/data/chat-api.ts')
    window.chatHarness = { api, client: getSupabaseClient(), received: [] }
    const auth = await signIn(details)
    const profile = auth.ok ? await getProfile() : null
    return { auth, profile }
  }, credentials(account))
  if (!result.auth.ok) throw new Error(result.auth.error.message)
  expect(result.auth.data.email).toBe(credentials(account).email)
  expect(result.auth.data.emailConfirmed).toBe(true)
  expect(result.profile).toMatchObject({
    ok: true,
    data: { id: result.auth.data.id, created_at: expect.any(String) },
  })
  return result.auth.data.id
}

async function listen(page: Page, id: string) {
  await page.evaluate((conversationId) => {
    const harness = window.chatHarness
    harness.cleanup = harness.api.subscribeToChatMessages(conversationId, (message) => {
      harness.received.push(message)
    })
  }, id)
  await expect.poll(() => page.evaluate(() =>
    window.chatHarness.client.getChannels().some((channel) => channel.state === 'joined'),
  ), { timeout: 15_000 }).toBe(true)
}

async function match(a: Page, aId: string, b: Page, bId: string) {
  const knock = (page: Page, userId: string, otherId: string) => page.evaluate(async ({ userId, otherId }) => {
    const { sendKnock } = await import('/src/data/knocks.ts')
    return sendKnock(userId, otherId)
  }, { userId, otherId })
  const results = await Promise.all([knock(a, aId, bId), knock(b, bId, aId)])
  for (const result of results) {
    if (!result.ok) throw new Error(result.error.message)
  }
  expect(results.some((result) => result.ok && result.data)).toBe(true)
}

test('direct chat across browser sessions against a test Supabase project', async ({ browser }) => {
  const [a, b, outsider] = await Promise.all([browser.newPage(), browser.newPage(), browser.newPage()])
  try {
    const [aId, bId, outsiderId] = await Promise.all([signIn(a, 'A'), signIn(b, 'B'), signIn(outsider, 'C')])
    expect(new Set([aId, bId, outsiderId]).size).toBe(3)

    await match(a, aId, b, bId)
    const [created, reversed] = await Promise.all([
      a.evaluate((id) => window.chatHarness.api.getOrCreateDirectConversation(id), bId),
      b.evaluate((id) => window.chatHarness.api.getOrCreateDirectConversation(id), aId),
    ])
    if (!created.ok) throw new Error(created.error.message)
    expect(reversed).toEqual(created)
    const repeated = await a.evaluate((id) => window.chatHarness.api.getOrCreateDirectConversation(id), bId)
    expect(repeated).toEqual(created)
    const { id, participantIds } = created.data
    expect([...participantIds].sort()).toEqual([aId, bId].sort())
    const list = await a.evaluate(() => window.chatHarness.api.listDirectConversations())
    if (!list.ok) throw new Error(list.error.message)
    expect(list.data.filter((chat) => chat.participantIds.includes(bId))).toEqual([created.data])

    const [outsiderStatus] = await Promise.all([
      outsider.evaluate((id) => new Promise<string>((resolve) => {
        const harness = window.chatHarness
        const channel = harness.client.channel(`stukk-direct-chat:${id}`, { config: { private: true } })
          .on('broadcast', { event: 'INSERT' }, ({ payload }) => harness.received.push(payload))
          .subscribe((status) => resolve(status))
        harness.cleanup = () => { void harness.client.removeChannel(channel) }
      }), id),
      listen(a, id),
      listen(b, id),
    ])
    expect(outsiderStatus).toBe('CHANNEL_ERROR')
    const sent = await a.evaluate(
      ({ id, text }) => window.chatHarness.api.sendChatMessage(id, text),
      { id, text: `Stukk E2E ${crypto.randomUUID()}` },
    )
    if (!sent.ok) throw new Error(sent.error.message)
    expect(sent.data.senderId).toBe(aId)
    await expect.poll(() => b.evaluate(() => window.chatHarness.received)).toContainEqual(sent.data)
    const reply = await b.evaluate(
      (id) => window.chatHarness.api.sendChatMessage(id, 'Відповідь Stukk E2E'), id,
    )
    if (!reply.ok) throw new Error(reply.error.message)
    await expect.poll(() => a.evaluate(() => window.chatHarness.received)).toContainEqual(reply.data)
    expect(await outsider.evaluate(() => window.chatHarness.received)).toEqual([])

    await a.evaluate(() => {
      window.chatHarness.cleanup?.()
      window.chatHarness.cleanup?.()
    })
    await expect.poll(() => a.evaluate(() => window.chatHarness.client.getChannels().length)).toBe(0)
    expect(await outsider.evaluate((id) => window.chatHarness.api.listChatMessages(id), id))
      .toEqual({ ok: true, data: [] })
    expect(await outsider.evaluate((id) => window.chatHarness.api.sendChatMessage(id, 'Сторонній запис'), id))
      .toMatchObject({ ok: false, error: { code: 'forbidden' } })
    const outsiderChatList = await outsider.evaluate(() => window.chatHarness.api.listDirectConversations())
    if (!outsiderChatList.ok) throw new Error(outsiderChatList.error.message)
    expect(outsiderChatList.data.some((chat) => chat.id === id)).toBe(false)
    const forgeryCode = await a.evaluate(async ({ id, bId }) => {
      const { error } = await window.chatHarness.client.from('messages')
        .insert({ conversation_id: id, text: 'Підміна', ...{ sender_id: bId } })
      return error?.code
    }, { id, bId })
    expect(forgeryCode).toBe('42501')
    expect(await outsider.evaluate(() => window.chatHarness.received)).toEqual([])

    const forbiddenWrites = await b.evaluate(async ({ id, outsiderId, messageId }) => {
      const { client } = window.chatHarness
      const addMember = await client.from('conversation_members')
        // @ts-expect-error Check denial even if a caller bypasses the API types.
        .insert({ conversation_id: id, user_id: outsiderId })
      const editMessage = await client.from('messages')
        // @ts-expect-error Check denial even if a caller bypasses the API types.
        .update({ text: 'Спроба змінити чуже повідомлення' }).eq('id', messageId)
      return [addMember.error?.code, editMessage.error?.code]
    }, { id, outsiderId, messageId: sent.data.id })
    expect(forbiddenWrites).toEqual(['42501', '42501'])

    await b.evaluate(() => window.chatHarness.cleanup?.())
    const logout = await b.evaluate(async () => (await import('/src/data/auth.ts')).signOut())
    expect(logout.ok).toBe(true)
    const guestResults = await b.evaluate(async ({ id, aId }) => {
      const { api, client } = window.chatHarness
      const results = await Promise.all([
        api.getOrCreateDirectConversation(aId),
        api.listDirectConversations(),
        api.listChatMessages(id),
        api.sendChatMessage(id, 'Спроба без авторизації'),
        client.from('conversation_members').select().eq('conversation_id', id),
      ])
      return results.map((result) => 'ok' in result ? result.ok : result.error?.code)
    }, { id, aId })
    expect(guestResults).toEqual([false, false, false, false, '42501'])
    expect(await signIn(b, 'B')).toBe(bId)
    const history = await b.evaluate(async (id) => {
      const { listChatMessages } = await import('/src/data/chat-api.ts')
      return listChatMessages(id)
    }, id)
    expect(history).toMatchObject({ ok: true, data: expect.arrayContaining([sent.data, reply.data]) })
  } finally {
    await Promise.all([a.context().close(), b.context().close(), outsider.context().close()])
  }
})

test('DELETE cascades do not disclose message IDs to a third account', async ({ browser }) => {
  const deleteFixture = process.env.STUKK_CHAT_DELETE_FIXTURE
  test.skip(!deleteFixture, 'Requires a test database fixture that deletes only the conversation created by this test.')
  const [a, b, outsider] = await Promise.all([browser.newPage(), browser.newPage(), browser.newPage()])
  try {
    const [aId, bId, cId] = await Promise.all([signIn(a, 'A'), signIn(b, 'B'), signIn(outsider, 'C')])
    expect(new Set([aId, bId, cId]).size).toBe(3)
    await match(a, aId, b, bId)
    const chat = await b.evaluate((id) => window.chatHarness.api.getOrCreateDirectConversation(id), aId)
    if (!chat.ok) throw new Error(chat.error.message)
    const conversationId = chat.data.id
    const marker = `DELETE regression ${crypto.randomUUID()}`
    const sent = await a.evaluate(
      ({ id, text }) => window.chatHarness.api.sendChatMessage(id, text),
      { id: conversationId, text: marker },
    )
    if (!sent.ok) throw new Error(sent.error.message)

    // Flush pending changes before deleting. A removed publication table can either
    // reject the subscription or report no matching table, depending on Realtime version.
    const status = await outsider.evaluate(() => new Promise<string>((resolve) => {
      const harness = window.chatHarness
      harness.deletedIds = []
      const channel = harness.client.channel('delete-regression')
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, ({ old }) => {
          if (typeof old.id === 'string') harness.deletedIds?.push(old.id)
        })
        .on('system', {}, ({ extension, status }) => {
          if (extension === 'postgres_changes') resolve(status)
        })
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') resolve(status)
        })
      harness.cleanup = () => { void harness.client.removeChannel(channel) }
    }))
    expect(['ok', 'error', 'CHANNEL_ERROR']).toContain(status)

    // The fixture must independently verify the test database and delete exactly this A/B pair.
    const { execFileSync } = await import('node:child_process')
    if (!deleteFixture) throw new Error('Missing DELETE fixture')
    execFileSync(deleteFixture, [conversationId, aId, bId, marker], { stdio: 'ignore', timeout: 10_000 })
    await expect.poll(() => b.evaluate((id) => window.chatHarness.api.listChatMessages(id), conversationId))
      .toEqual({ ok: true, data: [] })

    // Observe through the replication polling window after the committed cascade.
    await new Promise((resolve) => setTimeout(resolve, 2_000))
    expect(await outsider.evaluate((id) => window.chatHarness.deletedIds?.includes(id), sent.data.id)).toBe(false)
  } finally {
    await Promise.all([a.context().close(), b.context().close(), outsider.context().close()])
  }
})
