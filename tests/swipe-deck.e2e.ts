import { expect, test, type Page } from '@playwright/test'
import { anna, chatServer, ira, ostap, signIn } from './fixtures/direct-chats'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const deck = (page: Page) => page.locator('.swipe-deck')
const face = (page: Page) => page.locator('.swipe-face')
const skipped = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('stuk:demo:v2')!).skipped)

async function demo(page: Page) {
  await page.goto('/')
  await button(page, 'Спробувати з демопрофілем').click()
  await expect(face(page)).toContainText('Соломія')
  await page.evaluate(() => document.fonts.ready)
}

async function center(page: Page) {
  const box = (await face(page).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function drag(page: Page, dx: number, dy = 0) {
  const { x, y } = await center(page)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 6 })
}

test('drag previews the actual next student, skips once and leaves bookmarks and taps intact', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 820 })
  await demo(page)
  await button(page, 'Зберегти профіль').click()
  const next = await page.locator('.swipe-next h2').innerText()
  await expect(page.getByRole('heading', { name: next })).toHaveCount(0)
  await drag(page, -155, 15)
  await expect(deck(page)).toHaveAttribute('data-choice', 'skip')
  await expect(page.locator('.swipe-stamp--skip')).toHaveCSS('opacity', '1')
  await expect(page.locator('.swipe-next')).toHaveCSS('opacity', '1')
  await page.mouse.up()
  await expect(face(page)).toContainText(next)
  await expect.poll(() => skipped(page)).toEqual(['solomiia'])
  await button(page, 'Збережені').click()
  await expect(button(page, 'Зберегти профіль: Соломія')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Рекомендовані').click()
  await face(page).click()
  await expect(page).toHaveURL(/#student\/[^/]+\/doors$/)
})

test('small, vertical, reversed and cancelled drags never open a profile or trigger a knock', async ({ page }) => {
  await demo(page)
  const start = await center(page)
  for (const [dx, dy] of [[24, 3], [45, 110], [-109, 2], [123, 7]]) {
    await drag(page, dx, dy)
    if (dx < 0) await page.mouse.move(start.x - 9, start.y)
    if (dx > 100) await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(deck(page)).not.toHaveAttribute('data-motion', /drag|exit/)
    await page.locator('.swipe-front').evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished))
    })
    await expect(face(page)).toContainText('Соломія')
    await expect(page).toHaveURL(/#doors$/)
    expect(Math.abs((await center(page)).x - start.x)).toBeLessThan(1)
  }
  expect(await skipped(page)).toEqual([])
  await button(page, 'Постукати').click()
  await expect(page).toHaveURL(/#chat\/person\/solomiia$/)
})

test('a short fast flick commits, but pausing at the same distance cancels it', async ({ page }) => {
  await demo(page)
  const session = await page.context().newCDPSession(page)
  const { x, y } = await center(page)
  for (const pause of [0.3, 0]) {
    const start = Date.now() / 1000
    const mouse = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', dx: number, seconds: number) =>
      session.send('Input.dispatchMouseEvent', {
        type, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, x: x + dx, y, timestamp: start + seconds,
      })
    await mouse('mousePressed', 0, 0)
    await mouse('mouseMoved', -60, 0.045)
    await mouse('mouseReleased', -60, 0.05 + pause)
    if (pause) {
      await expect(deck(page)).not.toHaveAttribute('data-motion', /drag|exit/)
      expect(await skipped(page)).toEqual([])
    }
  }
  await expect.poll(() => skipped(page)).toEqual(['solomiia'])
})

test.describe('touch gestures', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('native vertical scroll, pointer cancellation and a right swipe to a mutual match', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 530 })
    await demo(page)
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', x?: number, y?: number) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: y! }] })
    await touch('touchStart', 120, 370)
    await touch('touchMove', 122, 310)
    await touch('touchMove', 125, 240)
    await touch('touchEnd')
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await touch('touchStart', 195, 335)
    await touch('touchMove', 61, 335)
    await expect(deck(page)).toHaveAttribute('data-choice', 'skip')
    await touch('touchCancel')
    await expect(deck(page)).not.toHaveAttribute('data-motion', /drag|exit/)
    expect(await skipped(page)).toEqual([])
    await touch('touchStart', 110, 370)
    await touch('touchMove', 255, 373)
    await expect(page.locator('.swipe-stamp--knock')).toHaveCSS('opacity', '1')
    await touch('touchEnd')
    await expect(page).toHaveURL(/#chat\/person\/solomiia$/)
  })
})

test('narrow screens, reduced motion, button fallback and the last recommendation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await demo(page)
  for (const [width, height] of [[320, 680], [360, 740], [375, 812], [390, 844], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const bottom = await button(page, 'Постукати').evaluate((button) => button.getBoundingClientRect().bottom)
    const nav = await page.locator('.bottom-nav').evaluate((node) => node.getBoundingClientRect().top)
    expect(bottom, `button at ${width}×${height}`).toBeLessThanOrEqual(nav)
  }
  await drag(page, -145)
  await expect(page.locator('.swipe-front')).toHaveCSS('transform', 'none')
  await page.mouse.up()
  await expect.poll(() => skipped(page)).toEqual(['solomiia'])
  for (let i = 0; i < 20 && await button(page, 'Пропустити').count(); i++) {
    await button(page, 'Пропустити').click()
  }
  await button(page, 'Переглянути пропущених знову').click()
  await expect(face(page)).toContainText('Соломія')
})

test('account skips stay local, a failed knock restores the card and retry sends once', async ({ page }) => {
  const server = chatServer()
  await server.connect(page)
  const attempts: unknown[] = []
  const candidates = [
    { user_id: ira.id, display_name: 'Ірина', knock_state: 'incoming' },
    { user_id: ostap.id, display_name: 'Остап', knock_state: 'available' },
  ]
  await page.route('**/rest/v1/student_discovery*', (route) => route.fulfill({ json: [
    { user_id: anna.id, hidden: false, status: 'active', avatar: null, shared: true },
  ] }))
  await page.route('**/rpc/stukk_list_students', (route) => route.fulfill({ json: candidates.map((person) => ({
    ...person, target_city_id: 'UA80000000000093317', avatar: null, conversation_id: null,
  })) }))
  await page.route('**/rpc/stukk_knock', (route) => {
    attempts.push(route.request().postDataJSON())
    if (attempts.length === 1) return route.fulfill({ status: 403, json: { code: '42501' } })
    candidates[1].knock_state = 'outgoing'
    return route.fulfill({ contentType: 'application/json', body: 'null' })
  })
  await signIn(page, anna)
  await page.getByRole('link', { name: 'Двері', exact: true }).click()
  await expect(face(page)).toContainText('Ірина')
  await drag(page, -140)
  await page.mouse.up()
  await expect(face(page)).toContainText('Остап')
  expect(attempts).toEqual([])
  await drag(page, 140)
  await page.mouse.up()
  await expect(page.getByRole('alert')).toContainText('У вас немає доступу')
  await expect(face(page)).toContainText('Остап')
  await button(page, 'Постукати').dblclick()
  await expect(page.getByText('Очікує відповіді')).toBeVisible()
  const knock = { expected_user_id: anna.id, other_user_id: ostap.id, dismiss: false }
  expect(attempts).toEqual([knock, knock])
  await button(page, 'Переглянути пропущених знову').click()
  await expect(face(page)).toContainText('Ірина')
  await button(page, 'Список').click()
  await expect(button(page, 'Відхилити')).toBeVisible()
  await expect(button(page, 'Постукати у відповідь')).toBeVisible()
})
