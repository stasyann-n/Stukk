import { useState } from 'react'
import { AvatarArt } from './AvatarPreview'
import { Modal, Segments, Tiles } from './Controls'
import { avatarChoices, defaultAvatar, type AvatarFeature, type CustomAvatar } from '../data/avatar'

const tabs = [
  { value: 'face', label: 'Обличчя' }, { value: 'style', label: 'Стиль' }, { value: 'details', label: 'Деталі' },
] as const

type Tab = typeof tabs[number]['value']
const features: Record<Tab, AvatarFeature[]> = {
  face: ['face', 'hair', 'hairColor', 'expression'],
  style: ['clothing', 'glasses', 'accessory'],
  details: ['tone', 'decoration'],
}

export default function AvatarEditor({ avatar, onSave, onClose }: {
  avatar?: CustomAvatar; onSave: (avatar: CustomAvatar) => void; onClose: () => void
}) {
  const [draft, setDraft] = useState(avatar ?? defaultAvatar)
  const [tab, setTab] = useState<Tab>('face')

  return <Modal title="Редактор аватара" onClose={onClose}>
    <div className="avatar-editor__preview" role="img" aria-label="Попередній перегляд аватара">
      <AvatarArt avatar={draft} />
    </div>
    <Segments label="Налаштування аватара" items={tabs} value={tab} onChange={setTab} />
    <div className="stack">
      {features[tab].map((key) => {
        const { label, options } = avatarChoices[key]
        return <Tiles<string> key={key} label={label} options={options} selected={[draft[key]]}
          columns={options.length === 4 || options.length === 6 ? 2 : 3}
          onChange={(value) => setDraft((current) => ({ ...current, [key]: value }))} />
      })}
    </div>
    <footer className="modal-actions">
      <button type="button" className="button button--primary" onClick={() => onSave(draft)}>Зберегти аватар</button>
    </footer>
  </Modal>
}
