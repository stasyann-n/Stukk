import { deflateSync } from 'node:zlib'
import { expect, test, type Page } from '@playwright/test'
import type { Profile } from '../src/types/profile'

const USER = { id: '00000000-0000-4000-8000-000000000001', email: 'avatar.e2e@example.test' }
const TIME = '2026-12-11T10:00:00Z'
const PASSWORD = 'Mock-Password-1'
const KYIV = 'UA80000000000093317'

function makePng(width: number, height: number, rgba: [number, number, number, number] = [214, 255, 63, 255]): Buffer {
  const crcTable = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crcTable[n] = c >>> 0
  }
  const crc32 = (buf: Buffer) => {
    let c = 0xffffffff
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type: string, data: Buffer) => {
    const typeBuf = Buffer.from(type, 'ascii')
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length, 0)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
    return Buffer.concat([len, typeBuf, data, crc])
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6

  const stride = 1 + width * 4
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride
    raw[rowStart] = 0
    for (let x = 0; x < width; x += 1) {
      const px = rowStart + 1 + x * 4
      raw[px] = rgba[0]
      raw[px + 1] = rgba[1]
      raw[px + 2] = rgba[2]
      raw[px + 3] = rgba[3]
    }
  }

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

async function mockAccountWithStorage(page: Page, options: { breakSignedImage?: boolean } = {}) {
  const user = { ...USER, aud: 'authenticated', email_confirmed_at: TIME }
  let profile: Profile = {
    id: USER.id,
    display_name: 'Марко',
    university_id: '79',
    study_city_id: KYIV,
    target_city_id: KYIV,
    onboarding_completed: true,
    avatar_config: null,
    avatar_mode: 'avatar',
    avatar_photo_path: null,
    created_at: TIME,
    updated_at: TIME,
  }
  const storageObjects = new Map<string, { body: Buffer; contentType: string }>()
  let breakSignedImage = Boolean(options.breakSignedImage)

  await page.route('https://stukk-e2e.invalid/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const method = request.method()
    const respond = (json: unknown, status = 200) => route.fulfill({
      status,
      json,
      headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01', 'access-control-expose-headers': 'x-supabase-api-version' },
    })

    if (url.pathname === '/auth/v1/token') {
      return respond({ access_token: 'access-' + USER.id, refresh_token: 'refresh-' + USER.id, token_type: 'bearer', expires_in: 3600, user })
    }
    if (url.pathname === '/auth/v1/user') return respond(user)
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204 })

    if (url.pathname === '/rest/v1/profiles') {
      if (method === 'PATCH') {
        const patch = request.postDataJSON() ?? {}
        profile = { ...profile, ...patch }
      }
      return respond(profile)
    }

    if (url.pathname.startsWith('/storage/v1/object/avatars/') && (method === 'POST' || method === 'PUT')) {
      const path = url.pathname.replace('/storage/v1/object/avatars/', '')
      const raw = request.postDataBuffer() ?? Buffer.alloc(0)
      const ct = request.headers()['content-type'] ?? 'image/webp'
      let body = raw
      let contentType = ct
      if (ct.includes('multipart/form-data')) {
        const latin1 = raw.toString('latin1')
        const imgHeaderOffset = latin1.search(/content-type:\s*image\//i)
        if (imgHeaderOffset >= 0) {
          const headerEnd = raw.indexOf('\r\n\r\n', imgHeaderOffset)
          const partHeaders = headerEnd >= 0 ? latin1.slice(imgHeaderOffset, headerEnd) : ''
          const mimeMatch = /content-type:\s*([^\r\n;]+)/i.exec(partHeaders)
          if (mimeMatch) contentType = mimeMatch[1].trim()
          const boundaryMatch = /boundary=([^\s;]+)/i.exec(ct)
          const boundaryMarker = boundaryMatch ? `\r\n--${boundaryMatch[1].replace(/^"|"$/g, '')}` : '\r\n--'
          const boundaryEnd = headerEnd >= 0 ? raw.indexOf(boundaryMarker, headerEnd + 4) : -1
          if (headerEnd >= 0 && boundaryEnd > headerEnd + 4) {
            body = raw.subarray(headerEnd + 4, boundaryEnd)
          }
        }
      }
      storageObjects.set(path, { body, contentType })
      return respond({ Key: `avatars/${path}` })
    }

    if (url.pathname === '/storage/v1/object/avatars' && method === 'DELETE') {
      const body = request.postDataJSON() ?? {}
      for (const prefix of body.prefixes ?? []) storageObjects.delete(prefix)
      return respond([])
    }

    if (url.pathname.startsWith('/storage/v1/object/sign/avatars/') && method === 'POST') {
      const path = url.pathname.replace('/storage/v1/object/sign/avatars/', '')
      return respond({ signedURL: `/object/sign/avatars/${path}?token=mock-token` })
    }

    if (url.pathname.startsWith('/storage/v1/object/public/') || url.pathname.startsWith('/storage/v1/object/sign/')) {
      if (breakSignedImage) return route.fulfill({ status: 404, body: 'Not found' })
      const path = url.pathname.replace(/^\/storage\/v1\/object\/(sign|public)\/avatars\//, '')
      const stored = storageObjects.get(path)
      if (!stored) return route.fulfill({ status: 404, body: 'Not found' })
      return route.fulfill({ status: 200, contentType: stored.contentType, body: stored.body })
    }

    return respond({ code: 'unexpected' }, 400)
  })

  return {
    getProfile: () => profile,
    getStoragePaths: () => [...storageObjects.keys()],
    setBreakSignedImage: (value: boolean) => { breakSignedImage = value },
  }
}

test('avatar editor expands customization, persists changes and supports mobile 390px layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Спробувати з демопрофілем' }).click()
  await page.getByRole('link', { name: 'Профіль', exact: true }).click()

  await page.getByRole('button', { name: 'Створи свій аватар' }).click()
  const dialog = page.getByRole('dialog', { name: 'Редактор аватара' })
  await expect(dialog).toBeVisible()

  // Change hairstyle to Afro
  await dialog.getByRole('radio', { name: 'Афро' }).click()
  // Switch to Hair Color tab & select Purple
  await dialog.getByRole('tab', { name: 'Колір волосся' }).click()
  await dialog.getByRole('radio', { name: 'Фіолетовий' }).click()
  // Switch to Face & Eyes & Accessories
  await dialog.getByRole('tab', { name: 'Очі' }).click()
  await dialog.getByRole('radio', { name: 'Блакитний' }).click()
  await dialog.getByRole('tab', { name: 'Аксесуари' }).click()
  await dialog.getByRole('radio', { name: 'Сонцезахисні' }).click()
  await dialog.getByRole('radio', { name: 'Шапка біні' }).click()

  // Verify no horizontal overflow on 390px mobile inside page and modal
  const overflow = await page.evaluate(() => {
    const modal = document.querySelector('dialog.modal')
    return {
      doc: document.documentElement.scrollWidth > window.innerWidth,
      modal: modal ? modal.scrollWidth > modal.clientWidth + 1 : false,
    }
  })
  expect(overflow).toEqual({ doc: false, modal: false })

  await dialog.getByRole('button', { name: 'Зберегти зміни' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Аватар збережено.')).toBeVisible()

  // Reload and check editor retained customized selections
  await page.reload()
  await page.getByRole('button', { name: 'Редагувати аватар' }).click()
  await expect(dialog.getByRole('radio', { name: 'Афро' })).toBeChecked()
  await dialog.getByRole('tab', { name: 'Колір волосся' }).click()
  await expect(dialog.getByRole('radio', { name: 'Фіолетовий' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Випадковий аватар' }).click()
  await dialog.getByRole('button', { name: 'Скинути', exact: true }).click()
  await dialog.getByRole('button', { name: 'Скасувати' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('demo photo upload validates invalid files, crops, previews and switches back to avatar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Спробувати з демопрофілем' }).click()
  await page.getByRole('link', { name: 'Профіль', exact: true }).click()

  await page.getByRole('button', { name: 'Створи свій аватар' }).click()
  const dialog = page.getByRole('dialog', { name: 'Редактор аватара' })
  await dialog.getByRole('radio', { name: 'Брейди' }).click()
  await dialog.getByRole('button', { name: 'Власне фото' }).click()

  const fileInput = dialog.getByLabel('Обрати файл фотографії')

  // Reject unsupported text file
  await fileInput.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image'),
  })
  await expect(dialog.getByRole('alert')).toContainText('Непідтримуваний формат файлу')

  // Reject >5 MB file
  await fileInput.setInputFiles({
    name: 'huge.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 64, 1),
  })
  await expect(dialog.getByRole('alert')).toContainText('5 МБ')

  // Upload valid 640x480 PNG, adjust zoom & save
  await fileInput.setInputFiles({
    name: 'portrait.png',
    mimeType: 'image/png',
    buffer: makePng(640, 480, [184, 168, 255, 255]),
  })
  await expect(dialog.getByRole('region', { name: 'Область кадрування фотографії' })).toBeVisible()
  await dialog.getByLabel('Масштаб фото').fill('1.4')
  await dialog.getByRole('button', { name: 'Зберегти зміни' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Фотографію профілю збережено.')).toBeVisible()

  // Photo renders in Profile, Groups & Chats
  await expect(page.locator('.avatar-portrait--photo img.avatar-photo')).toBeVisible()
  await page.getByRole('link', { name: 'Групи', exact: true }).click()
  await page.getByRole('link', { name: /Спільна кухня/ }).click()
  await expect(page.locator('.group-member .avatar--photo img.avatar-photo')).toBeVisible()
  await page.getByRole('link', { name: 'Відкрити груповий чат' }).click()
  await expect(page.locator('.message-run--mine .avatar--photo img.avatar-photo')).toBeVisible()

  // Switch back to generated avatar & verify custom hair ('Брейди') was preserved
  await page.goto('/#me')
  await page.getByRole('button', { name: 'Змінити фото або аватар' }).click()
  await dialog.getByRole('button', { name: 'Створений аватар' }).click()
  await expect(dialog.getByRole('radio', { name: 'Брейди' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Зберегти зміни' }).click()
  await expect(page.locator('.avatar-portrait svg.avatar-art')).toBeVisible()
})

test('authenticated user uploads photo to Supabase Storage, reloads and falls back when image fails', async ({ page }) => {
  const server = await mockAccountWithStorage(page)
  await page.goto('/#auth/sign-in')
  await page.getByLabel('Email').fill(USER.email)
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Увійти', exact: true }).click()
  await expect(page.getByText(USER.email, { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Створи свій аватар' }).click()
  const dialog = page.getByRole('dialog', { name: 'Редактор аватара' })
  await dialog.getByRole('button', { name: 'Власне фото' }).click()
  await dialog.getByLabel('Обрати файл фотографії').setInputFiles({
    name: 'me.png',
    mimeType: 'image/png',
    buffer: makePng(600, 600, [254, 120, 100, 255]),
  })
  await dialog.getByRole('button', { name: 'Зберегти зміни' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Фотографію профілю збережено.')).toBeVisible()

  expect(server.getStoragePaths().length).toBe(1)
  const storedPath = server.getStoragePaths()[0]
  expect(storedPath).toMatch(new RegExp(`^${USER.id}/.+\\.webp$`))
  expect(server.getProfile().avatar_mode).toBe('photo')
  expect(server.getProfile().avatar_photo_path).toBe(storedPath)

  // Reloading fetches signed URL and displays photo
  await page.reload()
  await expect(page.locator('.avatar-portrait--photo img.avatar-photo')).toBeVisible()

  // If signed image fails to load, falls back cleanly to generated SVG avatar
  server.setBreakSignedImage(true)
  await page.reload()
  await expect(page.locator('.avatar-portrait svg.avatar-art')).toBeVisible()
})
