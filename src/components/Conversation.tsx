import AvatarPreview from './AvatarPreview'
import type { Group, Message, StudentProfile } from '../types/demo'
import { me, personName, studentById } from '../data/demo'

export function MessageBubble({ message, group, profile }: { message: Message; group?: Group; profile: StudentProfile }) {
  const own = message.author === me
  const person = own ? profile : studentById(message.author)
  const inGroup = group?.members.includes(message.author)
  const bubble = <div className={`message ${own ? 'message--mine' : ''}`}>
    {group && !own && <strong className="message__author">{personName(message.author, profile)}</strong>}
    <p>{message.text}</p>
  </div>
  if (!group || !inGroup || !person) return bubble

  return <div className={`group-message ${own ? 'group-message--mine' : ''}`}>
    <AvatarPreview profile={person} accent={group.memberColors[message.author]} />
    {bubble}
  </div>
}
