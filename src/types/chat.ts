export type ChatMessage = {
  id: string
  conversationId: string
  senderId: string
  text: string
  createdAt: string
}

export type ChatConversation = {
  id: string
  participantIds: string[]
  createdAt: string
}

export type ConversationRow = {
  id: string
  participant_a: string
  participant_b: string
  created_at: string
}

export type MessageRow = {
  id: string
  conversation_id: string
  sender_id: string
  text: string
  created_at: string
}
