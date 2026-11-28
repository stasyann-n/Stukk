import { useId, useState } from 'react'
import AvatarPreview from './AvatarPreview'
import { Modal } from './Controls'
import { freeNeutralColor, groupColors, occupiedColors, type GroupColor, type MemberColors } from '../data/groupColors'
import type { StudentProfile } from '../types/demo'

export function ColorPalette({ value, occupied, onChange }: {
  value?: GroupColor; occupied: ReadonlySet<GroupColor>; onChange: (color: GroupColor) => void
}) {
  const name = useId()
  return <fieldset className="tiles">
    <legend>Палітра кольорів</legend>
    <div className="color-palette">
      {(Object.keys(groupColors) as GroupColor[]).map((color) => {
        const { name: colorName, hex } = groupColors[color]
        const taken = occupied.has(color)
        return <label className="color-swatch" key={color} title={taken ? `${colorName} · зайнятий` : colorName}>
          <input type="radio" name={name} aria-label={taken ? `${colorName} · зайнятий` : colorName} disabled={taken}
            checked={value === color} onChange={() => onChange(color)} />
          <span style={{ backgroundColor: hex }} aria-hidden="true">{taken ? '×' : value === color ? '✓' : ''}</span>
        </label>
      })}
    </div>
  </fieldset>
}

export default function GroupColorPicker({ colors, memberId, profile, welcome, onSave, onClose }: {
  colors: MemberColors; memberId: string; profile: StudentProfile; welcome: boolean
  onSave: (color?: GroupColor) => void; onClose: () => void
}) {
  const [color, setColor] = useState(colors[memberId])
  const occupied = occupiedColors(colors, memberId)
  const preview = color ?? freeNeutralColor(occupied)

  return <Modal title="Обери свій колір у групі" onClose={welcome ? () => onSave() : onClose}>
    <div className="group-color-preview" role="img" aria-label="Попередній перегляд кольору аватара">
      <AvatarPreview profile={profile} accent={preview} />
      <strong>{color ? groupColors[color].name : 'Твій аватар у групі'}</strong>
    </div>
    <ColorPalette value={color} occupied={occupied} onChange={setColor} />
    <p className="muted">Позначка × означає, що колір уже зайнятий.</p>
    <footer className="dialog-actions">
      <button type="button" className="button button--secondary" onClick={welcome ? () => onSave() : onClose}>
        {welcome ? 'Пропустити' : 'Скасувати'}
      </button>
      <button type="button" className="button button--primary" disabled={!color || occupied.has(color)} onClick={() => onSave(color)}>Зберегти колір</button>
    </footer>
  </Modal>
}
