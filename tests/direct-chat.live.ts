import { expect, test, type Page } from '@playwright/test'
import type { ChatMessage } from '../src/types/chat'

type ChatHarness = {
  api: typeof import('../src/data/chat-api')
  client: ReturnType<typeof import('../src/data/supabase').getSupabaseClient>
  received: ChatMessage[]
  listening: boolean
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
    const api = await import('/src/data/chat-api.ts')
    window.chatHarness = { api, client: getSupabaseClient(), received: [], listening: false }
    return signIn(details)
  }, credentials(account))
  if (!result.ok) throw new Error(result.error.message)
  return result.data.id
}

async function listen(page: Page, id: string) {
  await page.evaluate((conversationId) => {
    const harness = window.chatHarness
    harness.cleanup = harness.api.subscribeToChatMessages(conversationId, (message) => {
      harness.received.push(message)
    })
    const [channel] = harness.client.getChannels()
    channel.on('system', {}, ({ extension, status }) => {
      if (extension === 'postgres_changes' && status === 'ok') harness.listening = true
    })
  }, id)
  await expect.poll(() => page.evaluate(() => window.chatHarness.listening), { timeout: 15_000 }).toBe(true)
}

test('direct chat across browser sessions against a test Supabase project', async ({ browser }) => {
  const [a, b, outsider] = await Promise.all([browser.newPage(), browser.newPage(), browser.newPage()])
  try {
    const [aId, bId, outsiderId] = await Promise.all([signIn(a, 'A'), signIn(b, 'B'), signIn(outsider, 'C')])
    expect(new Set([aId, bId, outsiderId]).size).toBe(3)

    const [created, reversed] = await Promise.all([
      a.evaluate((id) => window.chatHarness.api.getOrCreateDirectConversation(id), bId),
      b.evaluate((id) => window.chatHarness.api.getOrCreateDirectConversation(id), aId),
    ])
    if (!created.ok) throw new Error(created.error.message)
    expect(reversed).toEqual(created)
    const { id, participantIds } = created.data
    expect([...participantIds].sort()).toEqual([aId, bId].sort())
    const list = await a.evaluate(() => window.chatHarness.api.listDirectConversations())
    if (!list.ok) throw new Error(list.error.message)
    expect(list.data.filter((chat) => chat.participantIds.includes(bId))).toEqual([created.data])

    await Promise.all([listen(a, id), listen(b, id), listen(outsider, id)])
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

    await a.evaluate(() => window.chatHarness.cleanup?.())
    await expect.poll(() => a.evaluate(() => window.chatHarness.client.getChannels().length)).toBe(0)
    expect(await outsider.evaluate((id) => window.chatHarness.api.listChatMessages(id), id))
      .toEqual({ ok: true, data: [] })
    expect(await outsider.evaluate((id) => window.chatHarness.api.sendChatMessage(id, 'Сторонній запис'), id))
      .toMatchObject({ ok: false, error: { code: 'forbidden' } })
    const forgeryCode = await a.evaluate(async ({ id, bId }) => {
      const { error } = await window.chatHarness.client.from('messages')
        .insert({ conversation_id: id, text: 'Підміна', ...{ sender_id: bId } })
      return error?.code
    }, { id, bId })
    expect(forgeryCode).toBe('42501')
    expect(await outsider.evaluate(() => window.chatHarness.received)).toEqual([])

    await b.reload()
    const history = await b.evaluate(async (id) => {
      const { listChatMessages } = await import('/src/data/chat-api.ts')
      return listChatMessages(id)
    }, id)
    expect(history).toMatchObject({ ok: true, data: expect.arrayContaining([sent.data, reply.data]) })
  } finally {
    await Promise.all([a.context().close(), b.context().close(), outsider.context().close()])
  }
})
