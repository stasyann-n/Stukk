import type { CustomAvatar } from '../data/avatar'
import type { SearchStatus } from './demo'

export type Discovery = {
  user_id: string
  status: SearchStatus
  hidden: boolean
  avatar: CustomAvatar | null
  shared: boolean
}

export type Peer = {
  user_id: string
  display_name: string | null
  avatar: CustomAvatar | null
  conversation_id: string
}

export type DirectIdentity = { name: string; avatar?: CustomAvatar | null }

export type Candidate = Omit<Peer, 'conversation_id' | 'display_name'> & {
  display_name: string
  target_city_id: string
  knock_state: 'available' | 'incoming' | 'outgoing' | 'matched'
  conversation_id: string | null
}

export type KnockFunctions = {
  stukk_update_discovery: {
    Args: { expected_user_id: string; is_hidden?: boolean; search_status?: SearchStatus; avatar_config?: CustomAvatar }
    Returns: Discovery
  }
  stukk_list_students: { Args: Record<never, never>; Returns: Candidate[] }
  stukk_knock: {
    Args: { expected_user_id: string; other_user_id: string; dismiss: boolean }
    Returns: string | null
  }
  stukk_chat_peers: { Args: Record<never, never>; Returns: Peer[] }
}
