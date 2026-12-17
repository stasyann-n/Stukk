import type { AvatarMode } from './demo'
import type { ConversationRow, MessageRow } from './chat'
import type { Discovery, KnockFunctions } from './knocks'

export type Profile = {
  id: string
  display_name: string | null
  university_id: string | null
  study_city_id: string | null
  target_city_id: string | null
  onboarding_completed: boolean
  avatar_config?: Record<string, unknown> | null
  avatar_mode?: AvatarMode
  avatar_photo_path?: string | null
  created_at: string
  updated_at: string
}

export type ProfileFields = Pick<
  Profile,
  | 'display_name'
  | 'university_id'
  | 'study_city_id'
  | 'target_city_id'
  | 'onboarding_completed'
  | 'avatar_config'
  | 'avatar_mode'
  | 'avatar_photo_path'
>

export type Database = {
  public: {
    Tables: {
      student_discovery: {
        Row: Discovery
        Insert: never
        Update: never
        Relationships: []
      }
      profiles: {
        Row: Profile
        Insert: never
        Update: Partial<ProfileFields>
        Relationships: []
      }
      conversations: {
        Row: ConversationRow
        Insert: never
        Update: never
        Relationships: []
      }
      conversation_members: {
        Row: { conversation_id: string; user_id: string }
        Insert: never
        Update: never
        Relationships: []
      }
      messages: {
        Row: MessageRow
        Insert: Pick<MessageRow, 'conversation_id' | 'text'>
        Update: never
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: KnockFunctions & {
      stukk_get_or_create_direct_conversation: {
        Args: { other_user_id: string }
        Returns: ConversationRow
      }
    }
  }
}
