import type { Student, StudentProfile } from '../types/demo'
import type { Candidate } from '../types/knocks'
import { getCompatibility } from './compatibility'
import { criteria } from './questions'

export type MutualKnock =
  | { kind: 'demo'; student: Student }
  | { kind: 'account'; student: Candidate; conversationId: string }

export function matchDetails(profile: StudentProfile, match: MutualKnock) {
  if (match.kind === 'account') {
    // Discovery only shares the other student's target city, name and avatar.
    const sameCity = profile.targetCityId && profile.targetCityId === match.student.target_city_id
    return {
      name: match.student.display_name,
      chat: 'chat/direct/' + match.conversationId,
      fit: null,
      traits: sameCity ? ['Спільне місто пошуку'] : [],
    }
  }

  const { student } = match
  const fit = getCompatibility(profile, student)
  return { name: student.name, chat: 'chat/person/' + student.id, fit, traits: sharedTraits(profile, student, fit) }
}

function sharedTraits(profile: StudentProfile, student: Student, fit: ReturnType<typeof getCompatibility>) {
  const traits: string[] = []
  const sharedInterest = profile.interests.find((interest) => interest.trim() && student.interests.includes(interest))
  const sameSchedule = profile.answers.wake !== undefined && profile.answers.sleep !== undefined &&
    student.answers.wake !== undefined && student.answers.sleep !== undefined &&
    fit.rows.some((row) => row.label === criteria.sleep && row.score === 100)

  if (sameSchedule) traits.push('Однаковий режим дня')
  if (profile.answers.smoking === 0 && student.answers.smoking === 0) traits.push('Без куріння')
  if (sharedInterest) traits.push(sharedInterest)
  if (profile.universityId && profile.universityId === student.universityId) traits.push('Один університет')
  if (profile.budget > 0 && profile.budget === student.budget) traits.push('Однаковий бюджет')
  if (profile.targetCityId && profile.targetCityId === student.targetCityId) traits.push('Спільне місто пошуку')

  return traits.slice(0, 3)
}
