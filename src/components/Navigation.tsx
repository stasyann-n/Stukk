import Icon, { type IconName } from './Icon'
import { DoorMark } from './Illustrations'

export function Wordmark() {
  return (
    <a className="wordmark" href="#home" aria-label="стук — на головну">
      <DoorMark />
      <span>стук</span>
    </a>
  )
}

export function BackLink({ href, circle = false }: { href: string; circle?: boolean }) {
  return (
    <a className={circle ? 'icon-button' : 'back-link'} href={href} aria-label="Назад">
      <Icon name="back" />
    </a>
  )
}

const tabs: ReadonlyArray<{ id: string; href: string; label: string; icon: IconName }> = [
  { id: 'doors', href: '#doors', label: 'Двері', icon: 'door' },
  { id: 'groups', href: '#groups', label: 'Групи', icon: 'group' },
  { id: 'chat', href: '#chat', label: 'Чати', icon: 'chat' },
  { id: 'me', href: '#me', label: 'Профіль', icon: 'person' },
]

export function BottomNav({ active, avatarReminder }: { active: string; avatarReminder: boolean }) {
  return (
    <nav aria-label="Основна навігація" className="bottom-nav">
      {tabs.map(({ id, href, label, icon }) => (
        <a key={id} href={href} aria-current={active === id ? 'page' : undefined}
          aria-description={id === 'me' && avatarReminder ? 'Створи свій аватар' : undefined}>
          <span className="bottom-nav__icon"><Icon name={icon} />
            {id === 'me' && avatarReminder && <span className="avatar-dot" aria-hidden="true" />}
          </span>
          <span>{label}</span>
        </a>
      ))}
    </nav>
  )
}
