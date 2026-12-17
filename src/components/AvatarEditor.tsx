import { useEffect, useId, useState } from 'react'
import { AvatarArt } from './AvatarPreview'
import { Modal, Segments, Tiles } from './Controls'
import PhotoCropper from './PhotoCropper'
import {
  avatarChoices,
  defaultAvatar,
  randomizeAvatar,
  swatchMaps,
  type AvatarFeature,
  type CustomAvatar,
} from '../data/avatar'
import {
  defaultCropTransform,
  renderCroppedPhoto,
  type CropTransform,
  type DecodedPhoto,
  type ProcessedPhoto,
} from '../data/photo-processing'
import type { AvatarMode } from '../types/demo'

const modeTabs = [
  { value: 'avatar', label: 'Створений аватар' },
  { value: 'photo', label: 'Власне фото' },
] as const

const categories = [
  { value: 'hair', label: 'Зачіска' },
  { value: 'hairColor', label: 'Колір волосся' },
  { value: 'face', label: 'Обличчя' },
  { value: 'skinTone', label: 'Колір шкіри' },
  { value: 'eyes', label: 'Очі' },
  { value: 'accessories', label: 'Аксесуари' },
  { value: 'clothing', label: 'Одяг' },
  { value: 'background', label: 'Фон' },
] as const

type Category = typeof categories[number]['value']

const featuresByCategory: Record<Category, readonly AvatarFeature[]> = {
  hair: ['hair'],
  hairColor: ['hairColor'],
  face: ['face', 'eyebrows', 'mouth', 'facialHair', 'freckles'],
  skinTone: ['skinTone'],
  eyes: ['eyes', 'eyeColor'],
  accessories: ['glasses', 'hat', 'accessory'],
  clothing: ['clothing', 'clothingColor'],
  background: ['tone', 'decoration'],
}

function isLightHex(hex: string) {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 155
}

function SwatchPicker({
  label,
  options,
  value,
  colors,
  onChange,
}: {
  label: string
  options: ReadonlyArray<{ value: string; label: string }>
  value: string
  colors: Record<string, string>
  onChange: (next: string) => void
}) {
  const name = useId()
  const activeLabel = options.find((item) => item.value === value)?.label

  return (
    <fieldset className="tiles">
      <legend>
        {label}
        {activeLabel ? <span className="muted"> · {activeLabel}</span> : null}
      </legend>
      <div className="avatar-swatches">
        {options.map((option) => {
          const hex = colors[option.value] ?? '#443660'
          const checked = value === option.value
          return (
            <label
              className="avatar-swatch"
              key={option.value}
              title={option.label}
            >
              <input
                type="radio"
                name={name}
                aria-label={option.label}
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              <span
                className="avatar-swatch__dot"
                style={{
                  background: option.value === 'auto'
                    ? 'linear-gradient(135deg, #443660 50%, #eee5f8 50%)'
                    : hex,
                  color: option.value === 'auto' || !isLightHex(hex) ? '#f6f3fe' : '#17141f',
                }}
                aria-hidden="true"
              >
                {checked ? '✓' : ''}
              </span>
              <small className="avatar-swatch__name">{option.label}</small>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export type AvatarSavePayload = {
  avatar: CustomAvatar
  mode: AvatarMode
  newPhoto?: ProcessedPhoto
  removePhoto?: boolean
}

export default function AvatarEditor({
  avatar,
  initialMode = 'avatar',
  savedPhotoUrl,
  isAccount = false,
  onSave,
  onClose,
}: {
  avatar?: CustomAvatar
  initialMode?: AvatarMode
  savedPhotoUrl?: string
  isAccount?: boolean
  onSave: (payload: AvatarSavePayload) => Promise<void> | void
  onClose: () => void
}) {
  const [mode, setMode] = useState<AvatarMode>(initialMode)
  const [draft, setDraft] = useState<CustomAvatar>(avatar ?? defaultAvatar)
  const [category, setCategory] = useState<Category>('hair')
  const [decoded, setDecoded] = useState<DecodedPhoto | null>(null)
  const [transform, setTransform] = useState<CropTransform>(defaultCropTransform)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    return () => {
      decoded?.revoke()
    }
  }, [decoded])

  function handleSelectDecoded(next: DecodedPhoto) {
    setDecoded((previous) => {
      previous?.revoke()
      return next
    })
    setTransform(defaultCropTransform)
    setPhotoRemoved(false)
    setSaveError('')
  }

  function handleCancelSelection() {
    setDecoded((previous) => {
      previous?.revoke()
      return null
    })
    setTransform(defaultCropTransform)
    setPhotoError('')
    setSaveError('')
  }

  async function commitSave() {
    if (saving) return
    setSaveError('')
    setPhotoError('')

    if (mode === 'photo' && !decoded && !savedPhotoUrl && !photoRemoved) {
      setPhotoError('Обери фотографію або перемкнися на створений аватар.')
      return
    }

    setSaving(true)
    try {
      let newPhoto: ProcessedPhoto | undefined
      if (mode === 'photo' && decoded) {
        newPhoto = await renderCroppedPhoto(
          decoded.image,
          decoded.width,
          decoded.height,
          transform,
        )
      }
      const nextMode: AvatarMode =
        mode === 'photo' && (Boolean(newPhoto) || (Boolean(savedPhotoUrl) && !photoRemoved))
          ? 'photo'
          : 'avatar'
      await onSave({
        avatar: draft,
        mode: nextMode,
        newPhoto,
        removePhoto: photoRemoved && !newPhoto,
      })
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Не вдалося зберегти зміни. Спробуй ще раз.',
      )
    } finally {
      setSaving(false)
    }
  }

  const canSave =
    !saving &&
    (mode === 'avatar' || Boolean(decoded) || (Boolean(savedPhotoUrl) && !photoRemoved) || photoRemoved)

  return (
    <Modal title="Редактор аватара" onClose={() => { if (!saving) onClose() }}>
      <Segments
        label="Режим зовнішності профілю"
        items={modeTabs}
        value={mode}
        onChange={(next) => {
          setMode(next)
          setSaveError('')
          setPhotoError('')
        }}
      />

      {mode === 'avatar' ? (
        <>
          <div className="avatar-editor__preview" role="img" aria-label="Попередній перегляд аватара">
            <AvatarArt avatar={draft} />
          </div>

          <div className="avatar-editor__quick-actions">
            <button
              type="button"
              className="chip"
              disabled={saving}
              onClick={() => setDraft(randomizeAvatar())}
            >
              Випадковий аватар
            </button>
            <button
              type="button"
              className="chip"
              disabled={saving}
              onClick={() => setDraft(defaultAvatar)}
            >
              Скинути
            </button>
          </div>

          <div className="avatar-editor__tabs" role="tablist" aria-label="Категорії аватара">
            {categories.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={category === item.value}
                className={`chip${category === item.value ? ' chip--active' : ''}`}
                disabled={saving}
                onClick={() => setCategory(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="avatar-editor__panel stack" role="tabpanel">
            {featuresByCategory[category].map((key) => {
              const { label, options } = avatarChoices[key]
              const swatches = swatchMaps[key]
              if (swatches) {
                return (
                  <SwatchPicker
                    key={key}
                    label={label}
                    options={options}
                    value={draft[key]}
                    colors={swatches}
                    onChange={(value) => setDraft((current) => ({ ...current, [key]: value }))}
                  />
                )
              }
              return (
                <Tiles<string>
                  key={key}
                  label={label}
                  options={options}
                  selected={[draft[key]]}
                  columns={options.length === 2 || options.length === 4 ? 2 : 3}
                  onChange={(value) => setDraft((current) => ({ ...current, [key]: value }))}
                />
              )
            })}
          </div>
        </>
      ) : (
        <PhotoCropper
          savedPhotoUrl={savedPhotoUrl}
          decoded={decoded}
          transform={transform}
          photoRemoved={photoRemoved}
          busy={saving}
          isAccount={isAccount}
          validationError={photoError}
          onSelectDecoded={handleSelectDecoded}
          onTransformChange={setTransform}
          onRemoveSaved={() => {
            setPhotoRemoved(true)
            setSaveError('')
            setPhotoError('')
          }}
          onCancelSelection={handleCancelSelection}
          onRestoreSaved={() => {
            setPhotoRemoved(false)
            setSaveError('')
            setPhotoError('')
          }}
          onError={(message) => setPhotoError(message)}
        />
      )}

      {saveError && (
        <div className="auth-banner auth-banner--error" role="alert">
          <div className="auth-banner__body">
            <strong>Помилка збереження</strong>
            <p>{saveError}</p>
            <div className="auth-banner__action">
              <button type="button" className="chip" onClick={() => { void commitSave() }}>
                Спробувати ще раз
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="modal-actions modal-actions--split">
        <button
          type="button"
          className="button button--secondary"
          disabled={saving}
          onClick={onClose}
        >
          Скасувати
        </button>
        <button
          type="button"
          className="button button--primary"
          disabled={!canSave}
          onClick={() => { void commitSave() }}
        >
          {saving && <span className="spinner" aria-hidden="true" />}
          <span>{saving ? (mode === 'photo' && decoded ? 'Завантажуємо фото…' : 'Зберігаємо…') : 'Зберегти зміни'}</span>
        </button>
      </footer>
    </Modal>
  )
}
