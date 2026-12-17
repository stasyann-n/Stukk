import { randomUUID } from 'node:crypto'
import { expect, type Page, type WebSocketRoute } from '@playwright/test'
import type { MessageRow } from '../../src/types/chat'

export const anna = { id: randomUUID(), email: 'anna@example.test' }
export const ostap = { id: randomUUID(), email: 'ostap@example.test' }
export const ira = { id: randomUUID(), email: 'ira@example.test' }
export const first = randomUUID()
export const second = randomUUID()
const time = '2026-12-12T12:00:00Z'
const topicPrefix = 'realtime:stukk-direct-chat:'
const accounts = [anna, ostap, ira]
const conversations = [
  { id: second, participant_a: anna.id, participant_b: ira.id, created_at: '2026-12-13T12:00:00Z' },
  { id: first, participant_a: anna.id, participant_b: ostap.id, created_at: time },
]

// Exercise the production Supabase client, including its Phoenix v2 join and leave frames.
export function chatServer() {
  const rooms = [...conversations]
  const messages: MessageRow[] = []
  const channels = new Map<WebSocketRoute, Set<string>>()
  function publish(row: MessageRow) {
    const topic = topicPrefix + row.conversation_id
    for (const [socket, topics] of channels) {
      if (!topics.has(topic)) continue
      const broadcast = { type: 'broadcast', event: 'INSERT', payload: { message: row } }
      socket.send(JSON.stringify([null, null, topic, 'broadcast', broadcast]))
    }
  }

  async function connect(page: Page) {
    await page.routeWebSocket('wss://stukk-e2e.invalid/**', (socket) => {
      const topics = new Set<string>()
      channels.set(socket, topics)
      socket.onClose(() => { channels.delete(socket) })
      socket.onMessage((frame) => {
        const [join, ref, topic, event, payload] = JSON.parse(frame.toString())
        if (event === 'phx_join') {
          expect(payload.config.private).toBe(true)
          topics.add(topic)
        }
        if (event === 'phx_leave') topics.delete(topic)
        socket.send(JSON.stringify([join, ref, topic, 'phx_reply', { status: 'ok', response: {} }]))
      })
    })

    await page.route('https://stukk-e2e.invalid/**', async (route) => {
      const request = route.request()
      const { pathname, searchParams } = new URL(request.url())
      const body = request.postDataJSON()
      const userId = request.headers().authorization?.replace('Bearer access-', '')
      const user = accounts.find(({ id }) => id === userId)
      if (pathname === '/auth/v1/token') {
        const account = accounts.find(({ email }) => email === body.email)!
        return route.fulfill({ json: {
          access_token: 'access-' + account.id, refresh_token: randomUUID(),
          token_type: 'bearer', expires_in: 3600, user: account,
        } })
      }
      if (pathname === '/auth/v1/logout') return route.fulfill({ status: 204 })
      if (!user) return route.fulfill({ status: 401 })
      if (pathname === '/auth/v1/user') return route.fulfill({ json: user })
      if (pathname === '/rest/v1/profiles') {
        expect(searchParams.get('id')).toBe('eq.' + user.id)
        return route.fulfill({ json: {
          id: user.id, display_name: 'Мій профіль', onboarding_completed: true, university_id: '41',
          study_city_id: 'UA80000000000093317', target_city_id: 'UA80000000000093317',
          created_at: time, updated_at: time,
        } })
      }
      if (pathname === '/rest/v1/student_discovery' || pathname === '/rest/v1/rpc/stukk_chat_peers') {
        return route.fulfill({ json: [] })
      }
      const chats = rooms.filter((chat) => [chat.participant_a, chat.participant_b].includes(user.id))
      if (pathname === '/rest/v1/conversations') return route.fulfill({ json: chats })
      if (pathname !== '/rest/v1/messages') throw new Error('Unexpected request: ' + pathname)
      if (request.method() === 'POST') {
        expect(body).toEqual({ conversation_id: expect.any(String), text: expect.any(String) })
        expect(chats.some(({ id }) => id === body.conversation_id)).toBe(true)
        const row = { ...body, id: randomUUID(), sender_id: user.id, created_at: new Date().toISOString() }
        messages.push(row)
        publish(row)
        return route.fulfill({ json: row })
      }
      const id = searchParams.get('conversation_id')?.slice(3)
      expect(chats.some((chat) => chat.id === id)).toBe(true)
      const history = messages.filter((message) => message.conversation_id === id)
      if (searchParams.has('or')) return route.fulfill({ json: [] })
      if (searchParams.get('limit') === '1') {
        expect(searchParams.get('order')).toBe('created_at.desc,id.desc')
        return route.fulfill({ json: history.slice(-1) })
      }
      return route.fulfill({ json: history })
    })
  }

  const subscriptions = (id: string) => [...channels.values()].filter((topics) => topics.has(topicPrefix + id)).length
  function interrupt(id: string) {
    const topic = topicPrefix + id
    for (const [socket, topics] of channels) {
      if (topics.delete(topic)) socket.send(JSON.stringify([null, null, topic, 'phx_error', {}]))
    }
  }
  return { connect, messages, publish, subscriptions, interrupt, rooms }
}

export async function signIn(page: Page, account: typeof anna) {
  await page.goto('/#auth/sign-in')
  await page.getByLabel('Email').fill(account.email)
  await page.getByLabel('Пароль', { exact: true }).fill(randomUUID())
  await page.getByRole('button', { name: 'Увійти', exact: true }).click()
  await page.getByRole('link', { name: 'Чати', exact: true }).click()
}
