export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const MAX_PHOTO_DIMENSION = 512
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export type CropTransform = {
  scale: number
  offsetX: number
  offsetY: number
}

export const defaultCropTransform: CropTransform = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
}

export type PhotoValidationErrorCode = 'unsupported_format' | 'file_too_large' | 'empty_file'

export type PhotoValidationResult =
  | { ok: true }
  | { ok: false; code: PhotoValidationErrorCode; message: string }

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function validatePhotoFile(file: { type: string; size: number }): PhotoValidationResult {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type as typeof ALLOWED_PHOTO_TYPES[number])) {
    return {
      ok: false,
      code: 'unsupported_format',
      message: 'Непідтримуваний формат файлу. Обери зображення у форматі JPEG, PNG або WebP.',
    }
  }
  if (file.size <= 0) {
    return {
      ok: false,
      code: 'empty_file',
      message: 'Обраний файл порожній або пошкоджений.',
    }
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return {
      ok: false,
      code: 'file_too_large',
      message: 'Файл завеликий. Максимальний розмір фотографії — 5 МБ.',
    }
  }
  return { ok: true }
}

export function computeCropDrawRect(
  srcWidth: number,
  srcHeight: number,
  targetSize: number,
  transform: CropTransform,
) {
  const safeScale = clamp(transform.scale, 1, 3)
  const baseScale = Math.max(targetSize / srcWidth, targetSize / srcHeight)
  const effectiveScale = baseScale * safeScale
  const drawWidth = srcWidth * effectiveScale
  const drawHeight = srcHeight * effectiveScale
  const maxShiftX = Math.max(0, (drawWidth - targetSize) / 2)
  const maxShiftY = Math.max(0, (drawHeight - targetSize) / 2)
  const shiftX = clamp(transform.offsetX, -1, 1) * maxShiftX
  const shiftY = clamp(transform.offsetY, -1, 1) * maxShiftY

  return {
    x: (targetSize - drawWidth) / 2 + shiftX,
    y: (targetSize - drawHeight) / 2 + shiftY,
    width: drawWidth,
    height: drawHeight,
  }
}

export type DecodedPhoto = {
  image: HTMLImageElement
  width: number
  height: number
  objectUrl: string
  revoke: () => void
}

export function decodePhotoFile(file: File): Promise<DecodedPhoto> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error('Зображення пошкоджене або має нульові розміри.'))
        return
      }
      resolve({
        image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        objectUrl,
        revoke: () => URL.revokeObjectURL(objectUrl),
      })
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Не вдалося прочитати зображення. Перевір, чи файл не пошкоджений.'))
    }
    image.src = objectUrl
  })
}

export type ProcessedPhoto = {
  blob: Blob
  dataUrl: string
  mimeType: string
  dimension: number
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Не вдалося підготувати попередній перегляд фото.'))
    }
    reader.onerror = () => reject(new Error('Не вдалося підготувати попередній перегляд фото.'))
    reader.readAsDataURL(blob)
  })
}

export async function renderCroppedPhoto(
  image: HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
  transform: CropTransform,
  maxDimension = MAX_PHOTO_DIMENSION,
): Promise<ProcessedPhoto> {
  const minSide = Math.min(srcWidth, srcHeight)
  const dimension = Math.max(128, Math.min(maxDimension, Math.round(minSide)))
  const canvas = document.createElement('canvas')
  canvas.width = dimension
  canvas.height = dimension
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Не вдалося обробити зображення в цьому браузері.')
  }

  const rect = computeCropDrawRect(srcWidth, srcHeight, dimension, transform)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.clearRect(0, 0, dimension, dimension)
  context.drawImage(image, rect.x, rect.y, rect.width, rect.height)

  const encode = (mime: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality))

  let blob = await encode('image/webp', 0.88)
  let mimeType = 'image/webp'
  if (!blob) {
    blob = await encode('image/jpeg', 0.9)
    mimeType = 'image/jpeg'
  }
  if (!blob) {
    throw new Error('Не вдалося стиснути зображення для збереження.')
  }

  const dataUrl = await blobToDataUrl(blob)
  return { blob, dataUrl, mimeType, dimension }
}
