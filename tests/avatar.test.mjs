import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

test('avatar choices, backward migration and randomization', async () => {
  const {
    module: {
      avatarChoices,
      clothingColors,
      defaultAvatar,
      eyeColors,
      hairColors,
      migrateAvatar,
      randomizeAvatar,
      skinColors,
      toneColors,
    },
  } = await runnerImport('/src/data/avatar.ts')

  assert.ok(avatarChoices.hair.options.length >= 16, 'Expected at least 16 hairstyles')
  assert.ok(avatarChoices.hairColor.options.length >= 16, 'Expected at least 16 hair colors')

  for (const option of avatarChoices.hairColor.options) assert.ok(hairColors[option.value])
  for (const option of avatarChoices.skinTone.options) assert.ok(skinColors[option.value])
  for (const option of avatarChoices.eyeColor.options) assert.ok(eyeColors[option.value])
  for (const option of avatarChoices.clothingColor.options) assert.ok(clothingColors[option.value])
  for (const option of avatarChoices.tone.options) assert.ok(toneColors[option.value])

  // Preserves v2 avatar fields & expression semantics without altering appearance
  const legacyV2 = {
    version: 2,
    face: 'oval',
    hair: 'bob',
    hairColor: 'ginger',
    expression: 'wink',
    clothing: 'hoodie',
    glasses: 'round',
    accessory: 'earring',
    tone: 'coral',
    decoration: 'arch',
  }
  const migrated = migrateAvatar(legacyV2)
  assert.equal(migrated?.version, 3)
  assert.equal(migrated?.face, 'oval')
  assert.equal(migrated?.hair, 'bob')
  assert.equal(migrated?.hairColor, 'ginger')
  assert.equal(migrated?.eyes, 'wink')
  assert.equal(migrated?.mouth, 'smile')
  assert.equal(migrated?.eyebrows, 'none')
  assert.equal(migrated?.skinTone, 'peach')
  assert.equal(migrated?.eyeColor, 'dark')
  assert.equal(migrated?.clothingColor, 'auto')
  assert.equal(migrated?.facialHair, 'none')
  assert.equal(migrated?.hat, 'none')
  assert.equal(migrated?.freckles, 'none')

  const legacyCalm = migrateAvatar({ version: 1, expression: 'calm', hair: 'unknown-style' })
  assert.equal(legacyCalm?.eyes, 'classic')
  assert.equal(legacyCalm?.mouth, 'calm')
  assert.equal(legacyCalm?.hair, defaultAvatar.hair)

  assert.equal(migrateAvatar(null), undefined)
  assert.equal(migrateAvatar({ version: 99 }), undefined)

  let seed = 0.23
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  const random = randomizeAvatar(rng)
  assert.equal(random.version, 3)
  assert.deepEqual(migrateAvatar(random), random)
})

test('photo file validation and square crop geometry', async () => {
  const {
    module: { MAX_PHOTO_BYTES, computeCropDrawRect, validatePhotoFile },
  } = await runnerImport('/src/data/photo-processing.ts')

  assert.deepEqual(validatePhotoFile({ type: 'image/jpeg', size: 1024 }), { ok: true })
  assert.deepEqual(validatePhotoFile({ type: 'image/png', size: MAX_PHOTO_BYTES }), { ok: true })
  assert.deepEqual(validatePhotoFile({ type: 'image/webp', size: 500_000 }), { ok: true })

  const badFormat = validatePhotoFile({ type: 'image/gif', size: 1000 })
  assert.equal(badFormat.ok, false)
  assert.equal(badFormat.code, 'unsupported_format')

  const emptyFile = validatePhotoFile({ type: 'image/png', size: 0 })
  assert.equal(emptyFile.ok, false)
  assert.equal(emptyFile.code, 'empty_file')

  const oversized = validatePhotoFile({ type: 'image/jpeg', size: MAX_PHOTO_BYTES + 1 })
  assert.equal(oversized.ok, false)
  assert.equal(oversized.code, 'file_too_large')

  // Wide 1000x500 image in 100x100 box at scale=1 should fit height=100, width=200, centered x=-50
  const centered = computeCropDrawRect(1000, 500, 100, { scale: 1, offsetX: 0, offsetY: 0 })
  assert.equal(centered.height, 100)
  assert.equal(centered.width, 200)
  assert.equal(centered.x, -50)
  assert.equal(centered.y, 0)

  // Clamped pan to far right (+1) shifts image right edge to x=0
  const panned = computeCropDrawRect(1000, 500, 100, { scale: 1, offsetX: 3, offsetY: 0 })
  assert.equal(panned.x, 0)
})

test('account appearance persistence, mode switching and rollback on failure', async (t) => {
  const projectUrl = 'https://stukk-avatar-test.invalid'
  const user = { id: '00000000-0000-4000-8000-000000000011', email: 'avatar@example.test', emailConfirmed: true }
  const authUser = { id: user.id, email: user.email, email_confirmed_at: '2026-12-11T00:00:00Z', aud: 'authenticated' }
  const token = { access_token: 'access-avatar', refresh_token: 'refresh-avatar', expires_in: 3600, token_type: 'bearer', user: authUser }

  const env = {
    VITE_SUPABASE_URL: projectUrl,
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  }
  for (const [key, value] of Object.entries(env)) {
    const prev = process.env[key]
    process.env[key] = value
    t.after(() => { if (prev === undefined) delete process.env[key]; else process.env[key] = prev })
  }

  const values = new Map()
  const origStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => values.get(k) ?? null,
      setItem: (k, v) => values.set(k, v),
      removeItem: (k) => values.delete(k),
    },
  })
  t.after(() => {
    if (origStorage) Object.defineProperty(globalThis, 'localStorage', origStorage)
    else delete globalThis.localStorage
  })

  const prevWindow = globalThis.window
  globalThis.window = { location: new URL('https://stukk-ui.invalid/') }
  t.after(() => {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  })

  const uploadedPaths = new Set()
  const deletedPaths = []
  let failUpload = false
  let failProfilePatch = false

  let serverProfile = {
    id: user.id,
    display_name: 'Олена',
    university_id: '79',
    study_city_id: 'UA80000000000093317',
    target_city_id: 'UA80000000000093317',
    onboarding_completed: true,
    avatar_config: null,
    avatar_mode: 'avatar',
    avatar_photo_path: null,
    created_at: '2026-12-11T00:00:00Z',
    updated_at: '2026-12-11T00:00:00Z',
  }

  t.mock.method(globalThis, 'fetch', async (input, options = {}) => {
    const url = new URL(input instanceof Request ? input.url : input)
    const method = (options.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
    const json = (data, status = 200) => new Response(JSON.stringify(data), {
      status,
      headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' },
    })

    if (url.pathname === '/auth/v1/token') return json(token)
    if (url.pathname === '/auth/v1/user') return json(authUser)
    if (url.pathname === '/rest/v1/profiles' && method === 'PATCH') {
      if (failProfilePatch) return json({ code: 'unexpected', message: 'db error' }, 500)
      const body = JSON.parse(options.body)
      serverProfile = { ...serverProfile, ...body }
      return json(serverProfile)
    }
    if (url.pathname.startsWith('/storage/v1/object/avatars/') && method === 'POST') {
      if (failUpload) return json({ statusCode: '500', error: 'Upload failed' }, 500)
      const objectPath = url.pathname.replace('/storage/v1/object/avatars/', '')
      uploadedPaths.add(objectPath)
      return json({ Key: `avatars/${objectPath}` })
    }
    if (url.pathname === '/storage/v1/object/avatars' && method === 'DELETE') {
      const body = JSON.parse(options.body)
      for (const prefix of body.prefixes ?? []) {
        deletedPaths.push(prefix)
        uploadedPaths.delete(prefix)
      }
      return json([])
    }
    if (url.pathname.startsWith('/storage/v1/object/sign/avatars/')) {
      const objectPath = url.pathname.replace('/storage/v1/object/sign/avatars/', '')
      return json({ signedURL: `/object/sign/avatars/${objectPath}?token=signed` })
    }
    return json({ code: 'unexpected' }, 500)
  })

  const { module: { auth, avatar, avatarStorage, accountProfile, demo } } = await runnerImport('/tests/fixtures/frontend-api.ts')

  const signInRes = await auth.signIn({ email: user.email, password: 'pw' })
  assert.equal(signInRes.ok, true)

  const customAvatar = { ...avatar.defaultAvatar, hair: 'afro', hairColor: 'purple' }
  const firstBlob = new Blob(['webp-1'], { type: 'image/webp' })

  // 1. Failed upload leaves profile untouched
  failUpload = true
  const failedUploadRes = await avatarStorage.saveAccountAppearance({
    user,
    previousProfile: serverProfile,
    avatar: customAvatar,
    mode: 'photo',
    newPhoto: { blob: firstBlob, dataUrl: 'data:image/webp;base64,MQ==', mimeType: 'image/webp', dimension: 256 },
  })
  assert.equal(failedUploadRes.ok, false)
  assert.equal(serverProfile.avatar_mode, 'avatar')
  assert.equal(serverProfile.avatar_photo_path, null)
  failUpload = false

  // 2. Successful photo upload sets avatar_mode='photo' and avatar_photo_path
  const firstUpload = await avatarStorage.saveAccountAppearance({
    user,
    previousProfile: serverProfile,
    avatar: customAvatar,
    mode: 'photo',
    newPhoto: { blob: firstBlob, dataUrl: 'data:image/webp;base64,MQ==', mimeType: 'image/webp', dimension: 256 },
  })
  assert.equal(firstUpload.ok, true, JSON.stringify(firstUpload))
  const firstPath = firstUpload.data.profile.avatar_photo_path
  assert.ok(firstPath.startsWith(`${user.id}/`) && firstPath.endsWith('.webp'))
  assert.equal(firstUpload.data.profile.avatar_mode, 'photo')
  assert.equal(uploadedPaths.has(firstPath), true)

  // 3. Failed profile update after replacement upload cleans up orphan and keeps firstPath
  failProfilePatch = true
  const secondBlob = new Blob(['webp-2'], { type: 'image/webp' })
  const failedPatchRes = await avatarStorage.saveAccountAppearance({
    user,
    previousProfile: serverProfile,
    avatar: customAvatar,
    mode: 'photo',
    newPhoto: { blob: secondBlob, dataUrl: 'data:image/webp;base64,Mg==', mimeType: 'image/webp', dimension: 256 },
  })
  assert.equal(failedPatchRes.ok, false)
  assert.equal(serverProfile.avatar_photo_path, firstPath)
  assert.equal(uploadedPaths.has(firstPath), true)
  assert.equal(uploadedPaths.size, 1)
  failProfilePatch = false

  // 4. Successful replacement uploads new photo, updates profile, then removes firstPath
  const replaceRes = await avatarStorage.saveAccountAppearance({
    user,
    previousProfile: serverProfile,
    avatar: customAvatar,
    mode: 'photo',
    newPhoto: { blob: secondBlob, dataUrl: 'data:image/webp;base64,Mg==', mimeType: 'image/webp', dimension: 256 },
  })
  assert.equal(replaceRes.ok, true)
  const secondPath = replaceRes.data.profile.avatar_photo_path
  assert.notEqual(secondPath, firstPath)
  assert.equal(uploadedPaths.has(secondPath), true)
  assert.equal(deletedPaths.includes(firstPath), true)

  // 5. Switching mode back to 'avatar' preserves avatar_config and photo path
  const switchToAvatar = await avatarStorage.saveAccountAppearance({
    user,
    previousProfile: serverProfile,
    avatar: customAvatar,
    mode: 'avatar',
  })
  assert.equal(switchToAvatar.ok, true)
  assert.equal(switchToAvatar.data.profile.avatar_mode, 'avatar')
  assert.equal(switchToAvatar.data.profile.avatar_photo_path, secondPath)
  const mappedAvatarMode = accountProfile.accountStudentProfile(demo.emptyProfile, serverProfile, {}, 'https://signed.example/p.webp')
  assert.equal(mappedAvatarMode.avatarMode, 'avatar')
  assert.equal(mappedAvatarMode.avatar?.hair, 'afro')

  // 6. Removing photo clears avatar_photo_path and deletes storage object
  const removeRes = await avatarStorage.saveAccountAppearance({
    user,
    previousProfile: serverProfile,
    avatar: customAvatar,
    mode: 'avatar',
    removePhoto: true,
  })
  assert.equal(removeRes.ok, true)
  assert.equal(removeRes.data.profile.avatar_photo_path, null)
  assert.equal(deletedPaths.includes(secondPath), true)

  // 7. Offline check returns network error without attempting upload
  const prevNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: false },
  })
  t.after(() => {
    if (prevNavigator) Object.defineProperty(globalThis, 'navigator', prevNavigator)
    else delete globalThis.navigator
  })
  const offlineRes = await avatarStorage.saveAccountAppearance({
    user,
    previousProfile: serverProfile,
    avatar: customAvatar,
    mode: 'avatar',
  })
  assert.equal(offlineRes.ok, false)
  assert.equal(offlineRes.error.code, 'network')
})

test('demo storage preserves local photo preview, mode and migrates legacy v2 avatar', async (t) => {
  const values = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => values.get(k) ?? null,
      setItem: (k, v) => values.set(k, v),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })

  const { module: { readDemo, saveDemo } } = await runnerImport('/src/data/storage.ts')
  const { module: { defaultAvatar } } = await runnerImport('/src/data/avatar.ts')

  const state = readDemo()
  state.profile.avatar = { ...defaultAvatar, hair: 'pixie', hairColor: 'blue' }
  state.profile.avatarMode = 'photo'
  state.profile.avatarPhotoUrl = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA='
  saveDemo(state)

  const restored = readDemo()
  assert.equal(restored.profile.avatarMode, 'photo')
  assert.equal(restored.profile.avatar?.hair, 'pixie')
  assert.equal(restored.profile.avatar?.hairColor, 'blue')
  assert.ok(restored.profile.avatarPhotoUrl?.startsWith('data:image/webp;base64,'))

  // Account storage never leaks demo photo URLs into account local cache
  saveDemo(state, 'acc-1')
  const accountRestored = readDemo('acc-1')
  assert.equal(accountRestored.profile.avatarPhotoUrl, undefined)
  assert.equal(accountRestored.profile.avatarMode, undefined)
})
