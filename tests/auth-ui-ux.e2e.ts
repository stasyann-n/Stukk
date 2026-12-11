import { expect, test, type Page } from '@playwright/test'

const A = { id: '00000000-0000-4000-8000-000000000001', email: 'a@example.test' }
const time = '2026-12-03T10:00:00Z'
const password = 'Mock-Password-1'

async function mockAuth(page: Page) {
  let recoverCalls = 0
  await page.route('https://stukk-e2e.invalid/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const body = request.postDataJSON() ?? {}
    const respond = (json: unknown, status = 200) => route.fulfill({
      status,
      json,
      headers: {
        'content-type': 'application/json',
        'x-supabase-api-version': '2024-01-01',
        'access-control-expose-headers': 'x-supabase-api-version',
      },
    })
    const user = { ...A, aud: 'authenticated', email_confirmed_at: time }
    if (url.pathname === '/auth/v1/signup') return respond({ user })
    if (url.pathname === '/auth/v1/recover') {
      recoverCalls += 1
      return respond({})
    }
    if (url.pathname === '/auth/v1/token') {
      if (body.email === A.email && body.password === password) {
        return respond({ access_token: 'access-' + A.id, refresh_token: 'refresh-' + A.id, token_type: 'bearer', expires_in: 3600, user })
      }
      return respond({ code: 'invalid_credentials' }, 400)
    }
    if (url.pathname === '/auth/v1/user') return respond(user)
    if (url.pathname === '/rest/v1/profiles') {
      return respond({
        id: A.id,
        display_name: 'Соломія',
        university_id: '79',
        study_city_id: 'UA80000000000093317',
        target_city_id: null,
        onboarding_completed: false,
        created_at: time,
        updated_at: time,
      })
    }
    return respond({ code: 'unexpected' }, 400)
  })
  return { getRecoverCalls: () => recoverCalls }
}

test('registration validation, password visibility toggle, and change email flow', async ({ page }) => {
  await mockAuth(page)
  await page.goto('/#auth/sign-up')

  await page.getByLabel('Email').fill('bad-email')
  await page.getByLabel('Пароль', { exact: true }).fill('123')
  await page.getByLabel('Повтори пароль').fill('1234')
  await page.getByRole('button', { name: 'Створити акаунт' }).click()

  await expect(page.getByText('Перевір формат пошти, наприклад student@univ.ua.')).toBeVisible()
  await expect(page.getByText('Пароль має містити щонайменше 6 символів.')).toBeVisible()
  await expect(page.getByText('Паролі не збігаються.')).toBeVisible()

  const passwordInput = page.getByLabel('Пароль', { exact: true })
  await expect(passwordInput).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Показати пароль' }).click()
  await expect(passwordInput).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Приховати пароль' }).click()
  await expect(passwordInput).toHaveAttribute('type', 'password')

  await page.getByLabel('Email').fill(A.email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByLabel('Повтори пароль').fill(password)
  await page.getByRole('button', { name: 'Створити акаунт' }).click()

  await expect(page.getByRole('heading', { name: 'Підтвердь свою пошту' })).toBeVisible()
  await expect(page.getByText(A.email)).toBeVisible()
  await page.getByRole('button', { name: 'Змінити email' }).click()
  await expect(page.getByLabel('Email')).toHaveValue(A.email)
})

test('recovery resend and invalid credentials guidance', async ({ page }) => {
  const { getRecoverCalls } = await mockAuth(page)
  await page.goto('/#auth/sign-in')

  await page.getByLabel('Email').fill(A.email)
  await page.getByLabel('Пароль', { exact: true }).fill('wrong-pass')
  await page.getByRole('button', { name: 'Увійти' }).click()
  await expect(page.getByRole('alert')).toContainText('Перевірте email і пароль.')

  await page.getByRole('link', { name: 'Забули пароль?' }).first().click()
  await expect(page.getByRole('heading', { name: 'Відновлення пароля' })).toBeVisible()
  await page.getByLabel('Email').fill(A.email)
  await page.getByRole('button', { name: 'Надіслати лист' }).click()

  await expect(page.getByRole('heading', { name: 'Перевір свою пошту' })).toBeVisible()
  await page.getByRole('button', { name: 'Надіслати ще раз' }).click()
  await expect(page.getByText(/повторний лист уже надіслано/)).toBeVisible()
  expect(getRecoverCalls()).toBe(2)
})

test('resumes interrupted onboarding step after reload', async ({ page }) => {
  await mockAuth(page)
  await page.goto('/#auth/sign-in')
  await page.getByLabel('Email').fill(A.email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Увійти' }).click()

  await expect(page.getByText('Незавершена анкета')).toBeVisible()
  await page.getByRole('link', { name: 'Продовжити анкету' }).click()
  await expect(page.getByRole('heading', { name: 'Хто за дверима?' })).toBeVisible()
  await page.getByRole('button', { name: 'Далі' }).click()
  await page.getByRole('button', { name: 'Далі' }).click()
  await expect(page.getByRole('heading', { name: 'Правила твоїх дверей' })).toBeVisible()

  await page.goto('/#me')
  await expect(page.getByText('Крок 3 з 6')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Правила твоїх дверей' })).toBeVisible()
  await page.getByRole('link', { name: 'Продовжити анкету' }).click()
  await expect(page.getByRole('heading', { name: 'Правила твоїх дверей' })).toBeVisible()
})

test('responsive auth layouts have no horizontal overflow and dev preview is disabled in production build', async ({ page }) => {
  const widths = [320, 375, 390, 480, 768, 1024, 1440]
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 })
    for (const route of ['/', '/#auth/sign-in', '/#auth/sign-up', '/#auth/recover']) {
      await page.goto(route)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      expect(overflow, `Overflow at width ${width} on ${route}`).toBe(false)
    }
  }

  await page.goto('/#dev-auth-preview/states')
  await expect(page.getByText('UI Kit · Dev Only')).toHaveCount(0)
})
