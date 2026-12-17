import { useCallback, useEffect, useState } from 'react'
import { listChatMessages, listDirectConversations, sendChatMessage, subscribeToChatMessages } from './data/chat-api'
import type { ChatConversation, ChatMessage } from './types/chat'
import { listChatPeers } from './data/knocks'
import type { Peer } from './types/knocks'

export function useDirectConversations(userId: string) {
  const [chats, setChats] = useState<ChatConversation[]>()
  const [peers, setPeers] = useState(new Map<string, Peer>())
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let version = 0
    async function load() {
      const request = ++version
      const result = await listDirectConversations()
      if (request !== version) return
      if (!result.ok) {
        setError(result.error.message)
        return
      }
      const visible = result.data.filter((chat) => chat.participantIds.includes(userId))
      setChats(visible)
      setError('')
      if (!visible.length) return
      const identities = await listChatPeers()
      if (request !== version) return
      if (identities.ok) setPeers(new Map(identities.data.map((peer) => [peer.conversation_id, peer])))
    }

    void load()
    window.addEventListener('online', load)
    window.addEventListener('focus', load)
    // Broadcast only covers conversations that we already know about.
    const timer = window.setInterval(() => {
      if (!document.hidden) void load()
    }, 60_000)
    return () => {
      version++
      window.clearInterval(timer)
      window.removeEventListener('online', load)
      window.removeEventListener('focus', load)
    }
  }, [userId, attempt])

  return { chats, peers, error, retry: () => { setError(''); setAttempt((value) => value + 1) } }
}

function microseconds(timestamp: string) {
  // Postgres may distinguish messages within one JavaScript millisecond.
  const fraction = timestamp.match(/\.(\d{1,6})/)?.[1] ?? ''
  return Number(fraction.padEnd(6, '0'))
}

function byServerTime(a: ChatMessage, b: ChatMessage) {
  return Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
    microseconds(a.createdAt) - microseconds(b.createdAt) || a.id.localeCompare(b.id)
}

export function useDirectMessages(conversationId: string, latestOnly = false) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [disconnected, setDisconnected] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const merge = useCallback((incoming: ChatMessage[]) => {
    setMessages((current) => {
      const unique = new Map(current.map((message) => [message.id, message]))
      for (const message of incoming) {
        if (message.conversationId === conversationId) unique.set(message.id, message)
      }
      const ordered = [...unique.values()].sort(byServerTime)
      return latestOnly ? ordered.slice(-1) : ordered
    })
  }, [conversationId, latestOnly])

  useEffect(() => {
    let controller: AbortController | undefined
    async function load() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      const result = await listChatMessages(conversationId, { latestOnly, signal })
      if (signal.aborted) return
      setLoading(false)
      setError(result.ok ? '' : result.error.message)
      if (result.ok) merge(result.data)
    }

    // Read after each channel join to cover inserts during the handshake.
    // HTTP is still usable when the socket is slow or unavailable.
    const fallback = window.setTimeout(load, 800)
    const unsubscribe = subscribeToChatMessages(conversationId, (message) => merge([message]), (connected) => {
      setDisconnected(!connected)
      window.clearTimeout(fallback)
      if (connected || !controller) void load()
    })
    window.addEventListener('online', load)
    return () => {
      controller?.abort()
      window.clearTimeout(fallback)
      window.removeEventListener('online', load)
      unsubscribe()
    }
  }, [conversationId, latestOnly, attempt, merge])

  async function send(text: string) {
    const result = await sendChatMessage(conversationId, text)
    if (result.ok) merge([result.data])
    return result
  }

  function retry() {
    setLoading(true)
    setError('')
    setDisconnected(false)
    setAttempt((value) => value + 1)
  }

  return { messages, loading, error, disconnected, send, retry }
}
