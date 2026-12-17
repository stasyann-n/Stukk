import { useRef, type ChangeEvent, type PointerEvent } from 'react'
import {
  clamp,
  computeCropDrawRect,
  defaultCropTransform,
  decodePhotoFile,
  validatePhotoFile,
  type CropTransform,
  type DecodedPhoto,
} from '../data/photo-processing'

export default function PhotoCropper({
  savedPhotoUrl,
  decoded,
  transform,
  photoRemoved,
  busy,
  isAccount,
  validationError,
  onSelectDecoded,
  onTransformChange,
  onRemoveSaved,
  onCancelSelection,
  onRestoreSaved,
  onError,
}: {
  savedPhotoUrl?: string
  decoded: DecodedPhoto | null
  transform: CropTransform
  photoRemoved: boolean
  busy?: boolean
  isAccount?: boolean
  validationError: string
  onSelectDecoded: (next: DecodedPhoto) => void
  onTransformChange: (next: CropTransform) => void
  onRemoveSaved: () => void
  onCancelSelection: () => void
  onRestoreSaved: () => void
  onError: (message: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
    maxShiftX: number
    maxShiftY: number
  } | null>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const check = validatePhotoFile(file)
    if (!check.ok) {
      onError(check.message)
      return
    }

    try {
      const next = await decodePhotoFile(file)
      onError('')
      onSelectDecoded(next)
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Не вдалося прочитати зображення.')
    }
  }

  const cropRect = decoded
    ? computeCropDrawRect(decoded.width, decoded.height, 100, transform)
    : null

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!decoded || !cropRect || busy) return
    const boxSize = event.currentTarget.getBoundingClientRect().width
    if (!boxSize) return
    const maxShiftX = Math.max(0, ((cropRect.width / 100) * boxSize - boxSize) / 2)
    const maxShiftY = Math.max(0, ((cropRect.height / 100) * boxSize - boxSize) / 2)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: transform.offsetX,
      originY: transform.offsetY,
      maxShiftX,
      maxShiftY,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    onTransformChange({
      ...transform,
      offsetX: drag.maxShiftX > 0 ? clamp(drag.originX + dx / drag.maxShiftX, -1, 1) : 0,
      offsetY: drag.maxShiftY > 0 ? clamp(drag.originY + dy / drag.maxShiftY, -1, 1) : 0,
    })
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    }
  }

  const hasSaved = Boolean(savedPhotoUrl && !photoRemoved)

  return (
    <div className="photo-uploader stack">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Обрати файл фотографії"
        disabled={busy}
        onChange={handleFileChange}
      />

      {!isAccount && (
        <p className="photo-notice muted" role="note">
          У деморежимі фото зберігається лише локально у цьому браузері та не завантажується на сервер.
        </p>
      )}

      {validationError && (
        <div className="auth-banner auth-banner--error" role="alert">
          <div className="auth-banner__body">
            <strong>Не вдалося вибрати фото</strong>
            <p>{validationError}</p>
          </div>
        </div>
      )}

      {decoded && cropRect ? (
        <div className="stack">
          <div
            className="photo-cropper__stage"
            role="region"
            aria-label="Область кадрування фотографії"
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <img
              src={decoded.objectUrl}
              alt="Попередній перегляд вибраної фотографії"
              draggable={false}
              style={{
                left: `${cropRect.x}%`,
                top: `${cropRect.y}%`,
                width: `${cropRect.width}%`,
                height: `${cropRect.height}%`,
              }}
            />
            <div className="photo-cropper__mask" aria-hidden="true" />
          </div>
          <p className="muted photo-cropper__hint">
            Перетягни фото або скористайся повзунками, щоб підігнати кадр. Збережеться у квадраті до 512 × 512 px.
          </p>
          <div className="photo-cropper__controls">
            <label className="field">
              <span>Масштаб ({transform.scale.toFixed(2)}×)</span>
              <input
                type="range"
                aria-label="Масштаб фото"
                min={1}
                max={3}
                step={0.05}
                value={transform.scale}
                disabled={busy}
                onChange={(event) => onTransformChange({ ...transform, scale: Number(event.target.value) })}
              />
            </label>
            <div className="fields-pair fields-pair--even">
              <label className="field">
                <span>Зсув по горизонталі</span>
                <input
                  type="range"
                  aria-label="Зсув по горизонталі"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={transform.offsetX}
                  disabled={busy}
                  onChange={(event) => onTransformChange({ ...transform, offsetX: Number(event.target.value) })}
                />
              </label>
              <label className="field">
                <span>Зсув по вертикалі</span>
                <input
                  type="range"
                  aria-label="Зсув по вертикалі"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={transform.offsetY}
                  disabled={busy}
                  onChange={(event) => onTransformChange({ ...transform, offsetY: Number(event.target.value) })}
                />
              </label>
            </div>
          </div>
          <div className="photo-cropper__actions">
            <button
              type="button"
              className="chip"
              disabled={busy}
              onClick={() => onTransformChange(defaultCropTransform)}
            >
              Скинути кадр
            </button>
            <button
              type="button"
              className="chip"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              Обрати інше фото
            </button>
            <button
              type="button"
              className="chip danger"
              disabled={busy}
              onClick={onCancelSelection}
            >
              Скасувати вибір
            </button>
          </div>
        </div>
      ) : hasSaved ? (
        <div className="photo-saved stack">
          <div className="avatar-editor__preview">
            <div className="avatar-portrait avatar-portrait--photo">
              <img src={savedPhotoUrl} alt="Поточне фото профілю" className="avatar-photo" />
            </div>
          </div>
          <div className="photo-cropper__actions">
            <button
              type="button"
              className="button button--secondary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              Замінити фото
            </button>
            <button
              type="button"
              className="chip danger"
              disabled={busy}
              onClick={onRemoveSaved}
            >
              Видалити фото
            </button>
          </div>
        </div>
      ) : (
        <div className="photo-dropzone stack">
          {photoRemoved && (
            <div className="auth-banner auth-banner--info" role="status">
              <div className="auth-banner__body">
                <strong>Фото позначено до видалення</strong>
                <p>Натисни «Зберегти зміни», щоб повернути створений аватар, або обери нове фото.</p>
              </div>
            </div>
          )}
          <p className="muted">
            Формати: JPEG, PNG або WebP. Максимальний розмір — 5 МБ. Перед збереженням фото можна скадрувати.
          </p>
          <div className="photo-cropper__actions">
            <button
              type="button"
              className="button button--secondary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              Обрати фотографію
            </button>
            {photoRemoved && savedPhotoUrl && (
              <button
                type="button"
                className="chip"
                disabled={busy}
                onClick={onRestoreSaved}
              >
                Повернути попереднє фото
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
