import type { Message, StudentProfile } from '../types/demo'
import { me, personName } from '../data/demo'

export function MessageBubble({ message, group, profile }: { message: Message; group: boolean; profile: StudentProfile }) {
  const own = message.author === me
  return <div className={`message ${own ? 'message--mine' : ''}`}>
    {group && !own && <strong className="message__author">{personName(message.author, profile)}</strong>}
    <p>{message.text}</p>
  </div>
}
