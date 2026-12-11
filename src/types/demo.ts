import type { CustomAvatar } from '../data/avatar'
import type { MemberColors } from '../data/groupColors'
import type { GroupRules } from '../data/groupRules'

export type Tone = 'lime' | 'lavender' | 'coral'
export type AvatarMode = 'avatar' | 'photo'
export type SearchStatus = 'active' | 'found' | 'paused'
export type Question = 'wake' | 'sleep' | 'study' | 'clean' | 'dishes' | 'cook' | 'chores' |
  'guests' | 'overnight' | 'smoking' | 'acceptSmoking' | 'pets' | 'social'
export type Criterion = 'sleep' | 'house' | 'guests' | 'smoking' | 'pets' | 'budget' | 'location'

export interface StudentProfile {
  name: string
  age: string
  university: string
  universityId?: string
  major: string
  year: string
  city: string
  studyCityId?: string
  tone: Tone
  avatar?: CustomAvatar
  avatarMode?: AvatarMode
  avatarPhotoUrl?: string
  avatarPhotoPath?: string
  answers: Partial<Record<Question, number>>
  targetCity: string
  targetCityId?: string
  districts: string[]
  budget: number
  moveIn: string
  roommates: number
  priorities: Criterion[]
  interests: string[]
  bio: string
  ideal: string
  status: SearchStatus
  hidden: boolean
  verified: boolean
}

export interface Student extends StudentProfile {
  id: string
  responds: boolean
  knockedFirst?: boolean
}

export interface Group {
  id: string
  name: string
  description: string
  city: string
  cityId?: string
  districts: string[]
  budget: number
  capacity: number
  rules: GroupRules
  wishes?: string
  owner: string
  members: string[]
  memberColors: MemberColors
  seeking: boolean
}

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'canceled'
export interface Application {
  groupId: string
  studentId: string
  status: ApplicationStatus
}

export interface Message {
  id: string
  author: string
  text: string
  createdAt: number | null
}

export interface DemoState {
  profile: StudentProfile
  step: number
  completed: boolean
  saved: string[]
  skipped: string[]
  outgoing: string[]
  dismissed: string[]
  matches: string[]
  blocked: string[]
  reported: Record<string, string>
  groups: Group[]
  applications: Application[]
  messages: Record<string, Message[]>
  unread: string[]
}
