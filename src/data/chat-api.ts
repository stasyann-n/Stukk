import type { RealtimeChannel } from '@supabase/supabase-js'
import type { ApiResult } from '../types/api'
import type { ChatConversation, ChatMessage, ConversationRow, MessageRow } from '../types/chat'
import { ApiRequestError, apiResult } from './api-errors'
import { getSupabaseClient } from './supabase'

const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const historyPageSize = 500

export function requireUuid(id: string) {
  if (!uuidPattern.test(id)) throw new ApiRequestError('validation', 'Потрібен дійсний UUID користувача або розмови.')
}

function toConversation(row: ConversationRow): ChatConversation {
  return { id: row.id, participantIds: [row.participant_a, row.participant_b], createdAt: row.created_at }
}

function toMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    text: row.text,
    createdAt: row.created_at,
  }
}

export function getOrCreateDirectConversation(otherUserId: string): Promise<ApiResult<ChatConversation>> {
  return apiResult(async () => {
    requireUuid(otherUserId)
    const { data, error, status } = await getSupabaseClient()
      .rpc('stukk_get_or_create_direct_conversation', { other_user_id: otherUserId })
      .single()
    if (status === 0) throw new ApiRequestError('network')
    if (error?.code === '22023' || error?.code === '23503') {
      throw new ApiRequestError('validation', 'Виберіть іншого зареєстрованого користувача.')
    }
    if (error) throw error
    return toConversation(data)
  })
}

export function listDirectConversations(): Promise<ApiResult<ChatConversation[]>> {
  return apiResult(async () => {
    const { data, error, status } = await getSupabaseClient().from('conversations')
      .select().order('created_at', { ascending: false }).order('id', { ascending: false })
    if (status === 0) throw new ApiRequestError('network')
    if (error) throw error
    return data.map(toConversation)
  })
}

export function listChatMessages(
  conversationId: string, options?: { latestOnly?: boolean; signal?: AbortSignal },
): Promise<ApiResult<ChatMessage[]>> {
  return apiResult(async () => {
    requireUuid(conversationId)
    const client = getSupabaseClient()
    const messages: ChatMessage[] = []
    const ascending = !options?.latestOnly
    let cursor: MessageRow | undefined

    while (true) {
      let query = client.from('messages').select().eq('conversation_id', conversationId)
        .order('created_at', { ascending }).order('id', { ascending }).limit(options?.latestOnly ? 1 : historyPageSize)
      if (cursor) {
        query = query.or(`created_at.gt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.gt.${cursor.id})`)
      }
      const { data, error, status } = await (options?.signal ? query.abortSignal(options.signal) : query)
      if (status === 0) throw new ApiRequestError('network')
      if (error) throw error
      messages.push(...data.map(toMessage))
      if (options?.latestOnly || data.length === 0) return messages
      cursor = data.at(-1)
    }
  })
}

export function sendChatMessage(conversationId: string, text: string): Promise<ApiResult<ChatMessage>> {
  return apiResult(async () => {
    requireUuid(conversationId)
    const message = text.trim()
    if (!message) throw new ApiRequestError('validation', 'Введіть текст повідомлення.')
    const { data, error, status } = await getSupabaseClient().from('messages')
      .insert({ conversation_id: conversationId, text: message }).select().single()
    if (status === 0) throw new ApiRequestError('network')
    if (error) throw error
    return toMessage(data)
  })
}

type MessageListener = {
  onMessage: (message: ChatMessage) => void
  onConnection?: (connected: boolean) => void
}
type ChatSubscription = {
  channel: RealtimeChannel | null
  listeners: Set<MessageListener>
}
const chatSubscriptions = new Map<string, ChatSubscription>()

function openChatChannel(id: string, subscription: ChatSubscription): RealtimeChannel {
  const channel = getSupabaseClient().channel(`stukk-direct-chat:${id}`, { config: { private: true } })
  return channel
    .on('broadcast', { event: 'INSERT' }, ({ payload }: { payload: { message: MessageRow } }) => {
      if (subscription.channel !== channel || payload.message.conversation_id !== id) return
      const message = toMessage(payload.message)
      for (const listener of subscription.listeners) listener.onMessage(message)
    })
    .subscribe((status) => {
      if (subscription.channel !== channel) return
      for (const listener of subscription.listeners) listener.onConnection?.(status === 'SUBSCRIBED')
    })
}

export function subscribeToChatMessages(
  conversationId: string, onMessage: MessageListener['onMessage'], onConnection?: MessageListener['onConnection'],
): () => void {
  requireUuid(conversationId)
  const id = conversationId.toLowerCase()
  const listener = { onMessage, onConnection }
  let subscription = chatSubscriptions.get(id)
  if (subscription) {
    subscription.listeners.add(listener)
  } else {
    subscription = { channel: null, listeners: new Set([listener]) }
    subscription.channel = openChatChannel(id, subscription)
    chatSubscriptions.set(id, subscription)
  }

  const entry = subscription
  return () => {
    if (!entry.listeners.delete(listener) || entry.listeners.size > 0 || !entry.channel) return
    const channel = entry.channel
    entry.channel = null
    void getSupabaseClient().removeChannel(channel).then((status) => {
      if (status !== 'ok') channel.teardown()
      if (entry.listeners.size === 0) chatSubscriptions.delete(id)
      else entry.channel = openChatChannel(id, entry)
    })
  }
}
