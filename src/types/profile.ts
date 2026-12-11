import type { AvatarMode } from './demo'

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
      profiles: {
        Row: Profile
        Insert: never
        Update: Partial<ProfileFields>
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: Record<never, never>
  }
}
