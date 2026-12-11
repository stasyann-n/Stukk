import type { ApiResult, CurrentUser } from '../types/api'
import type { AvatarMode } from '../types/demo'
import type { Profile } from '../types/profile'
import { ApiRequestError, apiResult } from './api-errors'
import { getCurrentUser } from './auth'
import type { CustomAvatar } from './avatar'
import type { ProcessedPhoto } from './photo-processing'
import { updateProfile } from './profiles'
import { getSupabaseClient } from './supabase'

export const AVATAR_BUCKET = 'avatars'

function extensionForMime(mimeType: string) {
  if (mimeType === 'image/jpeg') return 'jpg'
  if (mimeType === 'image/png') return 'png'
  return 'webp'
}

export function buildAvatarPhotoPath(
  userId: string,
  mimeType = 'image/webp',
  uniqueId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
) {
  const safeId = uniqueId.replace(/[^a-zA-Z0-9_-]/g, '')
  return `${userId}/${safeId}.${extensionForMime(mimeType)}`
}

function assertOnline() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiRequestError('network', 'Немає з’єднання з інтернетом. Перевір мережу й повтори спробу.')
  }
}

async function ensureActiveUser(expectedUser: CurrentUser): Promise<CurrentUser> {
  const session = await getCurrentUser()
  if (!session.ok) throw new ApiRequestError(session.error.code, session.error.message)
  if (!session.data || session.data.id !== expectedUser.id) {
    throw new ApiRequestError('unauthenticated')
  }
  return session.data
}

function mapStorageError(error: unknown, fallbackMessage: string): never {
  if (error instanceof ApiRequestError) throw error
  const details = error && typeof error === 'object'
    ? error as { status?: number; statusCode?: string | number; message?: string; name?: string }
    : {}
  const status = Number(details.status ?? details.statusCode ?? 0)
  if (details.name === 'TypeError' || status === 0 && /network|fetch/i.test(details.message ?? '')) {
    throw new ApiRequestError('network')
  }
  if (status === 401) throw new ApiRequestError('unauthenticated')
  if (status === 403) throw new ApiRequestError('forbidden')
  if (status === 413) {
    throw new ApiRequestError('validation', 'Файл завеликий для збереження на сервері (максимум 5 МБ).')
  }
  throw new ApiRequestError('unexpected', fallbackMessage)
}

export function uploadAvatarPhoto(
  user: CurrentUser,
  blob: Blob,
  mimeType: string,
): Promise<ApiResult<string>> {
  return apiResult(async () => {
    assertOnline()
    const activeUser = await ensureActiveUser(user)
    const path = buildAvatarPhotoPath(activeUser.id, mimeType)
    const { error } = await getSupabaseClient()
      .storage
      .from(AVATAR_BUCKET)
      .upload(path, blob, {
        contentType: mimeType,
        upsert: false,
        cacheControl: '3600',
      })
    if (error) {
      mapStorageError(error, 'Не вдалося завантажити фотографію. Повтори спробу.')
    }
    return path
  })
}

export function createAvatarSignedUrl(path: string, expiresIn = 3600): Promise<ApiResult<string>> {
  return apiResult(async () => {
    assertOnline()
    const { data, error } = await getSupabaseClient()
      .storage
      .from(AVATAR_BUCKET)
      .createSignedUrl(path, expiresIn)
    if (error || !data?.signedUrl) {
      mapStorageError(error, 'Не вдалося отримати посилання на фотографію профілю.')
    }
    return data.signedUrl
  })
}

export function deleteAvatarPhoto(path: string): Promise<ApiResult<null>> {
  return apiResult(async () => {
    assertOnline()
    const { error } = await getSupabaseClient()
      .storage
      .from(AVATAR_BUCKET)
      .remove([path])
    if (error) {
      mapStorageError(error, 'Не вдалося видалити попередню фотографію.')
    }
    return null
  })
}

export type SaveAppearanceResult = {
  profile: Profile
  localPhotoUrl?: string
  removedOldPhotoPath?: string
}

export function saveAccountAppearance({
  user,
  previousProfile,
  avatar,
  mode,
  newPhoto,
  removePhoto,
}: {
  user: CurrentUser
  previousProfile: Profile
  avatar: CustomAvatar
  mode: AvatarMode
  newPhoto?: ProcessedPhoto
  removePhoto?: boolean
}): Promise<ApiResult<SaveAppearanceResult>> {
  return apiResult(async () => {
    assertOnline()
    const oldPath = previousProfile.avatar_photo_path ?? null

    if (newPhoto) {
      const upload = await uploadAvatarPhoto(user, newPhoto.blob, newPhoto.mimeType)
      if (!upload.ok) {
        throw new ApiRequestError(upload.error.code, upload.error.message)
      }
      const newPath = upload.data
      const updated = await updateProfile(
        {
          avatar_config: { ...avatar },
          avatar_mode: 'photo',
          avatar_photo_path: newPath,
        },
        { expectedUser: user },
      )
      if (!updated.ok) {
        await deleteAvatarPhoto(newPath).catch(() => undefined)
        throw new ApiRequestError(
          updated.error.code,
          updated.error.code === 'unexpected'
            ? 'Не вдалося оновити профіль після завантаження фото. Спробуй ще раз.'
            : updated.error.message,
        )
      }
      if (oldPath && oldPath !== newPath) {
        await deleteAvatarPhoto(oldPath).catch(() => undefined)
      }
      return {
        profile: updated.data,
        localPhotoUrl: newPhoto.dataUrl,
        removedOldPhotoPath: oldPath && oldPath !== newPath ? oldPath : undefined,
      }
    }

    if (removePhoto) {
      const updated = await updateProfile(
        {
          avatar_config: { ...avatar },
          avatar_mode: 'avatar',
          avatar_photo_path: null,
        },
        { expectedUser: user },
      )
      if (!updated.ok) {
        throw new ApiRequestError(updated.error.code, updated.error.message)
      }
      if (oldPath) {
        await deleteAvatarPhoto(oldPath).catch(() => undefined)
      }
      return {
        profile: updated.data,
        removedOldPhotoPath: oldPath ?? undefined,
      }
    }

    const nextMode: AvatarMode =
      mode === 'photo' && oldPath ? 'photo' : 'avatar'
    const updated = await updateProfile(
      {
        avatar_config: { ...avatar },
        avatar_mode: nextMode,
      },
      { expectedUser: user },
    )
    if (!updated.ok) {
      throw new ApiRequestError(updated.error.code, updated.error.message)
    }
    return { profile: updated.data }
  })
}
