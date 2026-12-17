import { createHash } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import type { Profile, ProfileFields } from '../src/types/profile'

const A = { id: '00000000-0000-4000-8000-000000000001', email: 'a@example.test' }
const B = { id: '00000000-0000-4000-8000-000000000002', email: 'b@example.test' }
const kyiv = 'UA80000000000093317'
const time = '2026-12-03T10:00:00Z'
const password = 'Mock-Password-1'
const empty = (id: string): Profile => ({
  id, display_name: null, university_id: null, study_city_id: null, target_city_id: null,
  onboarding_completed: false, created_at: time, updated_at: time,
})

async function mockSupabase(page: Page, aProfile = empty(A.id), bProfile = empty(B.id)) {
  const profiles = new Map([[A.id, aProfile], [B.id, bProfile]])
  const passwords = new Map([[A.id, password], [B.id, password]])
  const patches: Partial<ProfileFields>[] = []
  const links: string[] = []
  const codes = new Map<string, { id: string; challenge: string }>()
  const users = [A, B].map((user) => ({ ...user, aud: 'authenticated', email_confirmed_at: time }))
  const session = (id: string) => ({
    access_token: 'access-' + id, refresh_token: 'refresh-' + id,
    token_type: 'bearer', expires_in: 3600, user: users.find((user) => user.id === id),
  })

  // Every request to the SDK endpoint is intercepted. These cases never use stukk-dev.
  await page.route('https://stukk-e2e.invalid/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const method = request.method()
    const body = request.postDataJSON() ?? {}
    const requestId = request.headers().authorization?.replace('Bearer access-', '') ?? ''
    const respond = (json: unknown, status = 200) => route.fulfill({
      status, json, headers: { 'x-supabase-api-version': '2024-01-01', 'access-control-expose-headers': 'x-supabase-api-version' },
    })
    const account = users.find((user) => user.email === body.email)
    if (url.pathname === '/auth/v1/signup' || url.pathname === '/auth/v1/recover') {
      if (!account) return respond({ code: 'unexpected' }, 400)
      const code = url.pathname.endsWith('/signup') ? 'signup-code' : 'recovery-code'
      expect(body.code_challenge_method).toBe('s256')
      codes.set(code, { id: account.id, challenge: body.code_challenge })
      links.push(url.searchParams.get('redirect_to') ?? '')
      return respond(code === 'signup-code' ? { user: account } : {})
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
      const expected = codes.get(body.auth_code)
      if (!expected) return respond({ code: 'flow_state_not_found' }, 400)
      expect(createHash('sha256').update(body.code_verifier).digest('base64url')).toBe(expected.challenge)
      codes.delete(body.auth_code)
      return respond(session(expected.id))
    }
    if (url.pathname === '/auth/v1/token') {
      if (!account || passwords.get(account.id) !== body.password) return respond({ code: 'invalid_credentials' }, 400)
      return respond(session(account.id))
    }
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204 })
    if (url.pathname === '/auth/v1/user') {
      const user = users.find(({ id }) => id === requestId)
      if (!user) return respond({ code: 'session_not_found' }, 401)
      if (method === 'PUT') passwords.set(user.id, body.password)
      return respond(user)
    }
    if (url.pathname === '/rest/v1/student_discovery') return respond([])
    if (url.pathname === '/rest/v1/profiles') {
      const row = profiles.get(requestId)
      if (!row || url.searchParams.get('id') !== 'eq.' + row.id) return respond({ code: 'PGRST116' }, 406)
      if (method !== 'PATCH') return respond(row)
      patches.push(body)
      const updated: Profile = { ...row, ...body }
      if (!updated.display_name || !updated.university_id || !updated.study_city_id || !updated.target_city_id) {
        if (body.onboarding_completed === true) return respond({ code: '23514' }, 400)
        updated.onboarding_completed = false
      }
      profiles.set(requestId, updated)
      return respond(updated)
    }
    throw new Error('Unexpected SDK request: ' + url.pathname)
  })
  return { patches, links, profiles }
}

async function login(page: Page, user: typeof A, suppliedPassword = password) {
  await page.goto('/#auth/sign-in')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Пароль', { exact: true }).fill(suppliedPassword)
  await page.getByRole('button', { name: 'Увійти', exact: true }).click()
}

async function logout(page: Page) {
  await page.goto('/#me')
  await page.getByRole('button', { name: 'Вийти з акаунта' }).click()
  await expect(page.getByRole('heading', { name: 'Хто там?' })).toBeVisible()
}

async function choose(page: Page, label: string, search: string, choice: RegExp) {
  await page.getByRole('combobox', { name: label }).fill(search)
  await page.getByRole('option', { name: choice }).first().click()
}

test('main registration, PKCE confirmation and password recovery routes', async ({ page }) => {
  const { links } = await mockSupabase(page)
  await page.goto('/')
  await page.getByRole('link', { name: 'Створити акаунт' }).click()
  await page.getByLabel('Email').fill(A.email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByLabel('Повтори пароль').fill(password)
  await page.getByRole('button', { name: 'Створити акаунт' }).click()
  await expect(page.getByRole('status')).toHaveText(/Перевір пошту/)
  expect(links.at(-1)).toBe('http://127.0.0.1:4187/auth/callback')

  await page.goto('/auth/callback?code=signup-code')
  await expect(page.getByRole('status')).toHaveText('Пошту підтверджено.')
  await expect(page).toHaveURL(/\/auth\/callback$/)
  await page.getByRole('link', { name: 'До профілю' }).click()
  await expect(page.getByText(A.email, { exact: true })).toBeVisible()
  await logout(page)

  await login(page, A, 'wrong-password')
  await expect(page.getByRole('alert')).toHaveText('Перевірте email і пароль.')
  await page.getByRole('link', { name: 'Забули пароль?' }).click()
  await expect(page.getByRole('heading', { name: 'Відновлення пароля' })).toBeVisible()
  await page.getByLabel('Email').fill(A.email)
  await page.getByRole('button', { name: 'Надіслати лист' }).click()
  await expect(page.getByRole('status')).toHaveText(/надійде лист/)
  expect(links.at(-1)).toBe('http://127.0.0.1:4187/reset-password')

  await page.goto('/reset-password?code=recovery-code')
  await expect(page.getByLabel('Новий пароль')).toBeVisible()
  await expect(page).toHaveURL(/\/reset-password$/)
  await page.getByLabel('Новий пароль').fill('Mock-Password-2')
  await page.getByLabel('Повтори пароль').fill('Mock-Password-2')
  await page.getByRole('button', { name: 'Зберегти пароль' }).click()
  await expect(page.getByRole('status')).toHaveText('Пароль оновлено.')
  await logout(page)
  await login(page, A, 'Mock-Password-2')
  await expect(page.getByText(A.email, { exact: true })).toBeVisible()

  await page.goto('/reset-password?code=recovery-code')
  await expect(page.getByRole('alert')).toContainText('вже використане')
  await expect(page.getByLabel('Новий пароль')).toHaveCount(0)
  await page.goto('/auth/callback?error_code=otp_expired')
  await expect(page.getByRole('alert')).toContainText('прострочене')
})

test('two accounts on one browser keep profile, local fields and guest data separate', async ({ page }) => {
  const completed = { university_id: '41', study_city_id: kyiv, target_city_id: kyiv, onboarding_completed: true }
  const { patches } = await mockSupabase(page, {
    ...empty(A.id), ...completed, display_name: 'Профіль А',
  }, {
    ...empty(B.id), ...completed, display_name: 'Профіль Б',
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Спробувати з демопрофілем' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  const guest = await page.evaluate(() => localStorage.getItem('stuk:demo:v2'))

  await login(page, A)
  await expect(page.getByText(A.email, { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Редагувати анкету' }).click()
  await expect(page.getByLabel('Вік')).toHaveValue('')
  await page.getByLabel('Вік').fill('24')
  await page.getByLabel('Спеціальність').fill('Локальне доповнення А')
  await page.getByLabel('Ім’я').fill('Нове ім’я А')
  await page.getByRole('button', { name: 'Зберегти зміни' }).click()
  await expect(page.getByText('Зміни збережено.')).toBeVisible()
  expect(patches).toEqual([{ display_name: 'Нове ім’я А' }])
  await page.reload()
  await expect(page.getByLabel('Ім’я')).toHaveValue('Нове ім’я А')
  await expect(page.getByLabel('Вік')).toHaveValue('24')

  await logout(page)
  await expect(page.getByText(A.email, { exact: true })).toHaveCount(0)
  await login(page, B)
  await expect(page.getByText(B.email, { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Редагувати анкету' }).click()
  await expect(page.getByLabel('Ім’я')).toHaveValue('Профіль Б')
  await expect(page.getByLabel('Вік')).toHaveValue('')
  await expect(page.getByLabel('Спеціальність')).toHaveValue('')
  await page.getByLabel('Вік').fill('30')
  await logout(page)
  await login(page, A)
  await page.getByRole('link', { name: 'Редагувати анкету' }).click()
  await expect(page.getByLabel('Вік')).toHaveValue('24')
  await expect(page.getByLabel('Спеціальність')).toHaveValue('Локальне доповнення А')
  const stored = await page.evaluate((accountId) => ({
    guest: localStorage.getItem('stuk:demo:v2'),
    account: localStorage.getItem('stuk:account:v1:' + accountId),
  }), A.id)
  expect(stored.guest).toBe(guest)
  expect(stored.account).not.toContain('Нове ім’я А')
})

test('main questionnaire completes and returns to draft after clearing housing city', async ({ page }) => {
  const { patches, profiles } = await mockSupabase(page)
  await login(page, A)
  await page.getByRole('link', { name: 'Продовжити анкету' }).click()
  await page.getByLabel('Ім’я').fill('Власний профіль')
  await choose(page, 'Університет', 'Шевченка', /Шевченка/)
  await choose(page, 'Місто навчання', 'Одеса', /Одеса/)
  for (let step = 0; step < 4; step += 1) await page.getByRole('button', { name: 'Далі' }).click()
  await choose(page, 'Місто пошуку житла', 'Львів', /Львів/)
  await page.getByRole('button', { name: 'Далі' }).click()
  await page.getByRole('button', { name: 'Готово' }).click()
  await expect(page.getByRole('heading', { name: 'Твої двері готові!' })).toBeVisible()
  expect(profiles.get(A.id)?.onboarding_completed).toBe(true)
  expect(profiles.get(A.id)?.study_city_id).not.toBe(profiles.get(A.id)?.target_city_id)

  await page.goto('/#rules/edit')
  for (let step = 0; step < 4; step += 1) await page.getByRole('button', { name: 'Далі' }).click()
  await page.getByRole('button', { name: 'Очистити місто' }).click()
  await page.getByRole('button', { name: 'Далі' }).click()
  await page.getByRole('button', { name: 'Зберегти профіль' }).click()
  await expect(page.getByRole('link', { name: 'Продовжити анкету' })).toBeVisible()
  expect(patches.at(-1)).toEqual({ target_city_id: null })
  expect(profiles.get(A.id)?.onboarding_completed).toBe(false)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Продовжити анкету' })).toBeVisible()
})

test('guest demo keeps navigation, search, groups and local chat', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Спробувати з демопрофілем' }).click()
  await expect(page).toHaveURL(/#doors$/)
  await page.getByRole('link', { name: 'Групи', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Групи' })).toBeVisible()
  await page.getByRole('link', { name: 'Чати', exact: true }).click()
  await page.locator('.chat-row').first().click()
  await page.getByRole('textbox', { name: 'Повідомлення' }).fill('Демонстраційне повідомлення')
  await page.getByRole('button', { name: 'Надіслати' }).click()
  await page.reload()
  await expect(page.getByText('Демонстраційне повідомлення')).toBeVisible()
})
