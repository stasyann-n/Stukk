import { expect, test, type Page } from '@playwright/test'
import { anna, chatServer, ira, ostap, second, signIn } from './fixtures/direct-chats'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const deck = (page: Page) => page.locator('.swipe-deck')
const face = (page: Page) => page.locator('.swipe-face')
const match = (page: Page) => page.getByRole('dialog', { name: 'Взаємний стук!' })
const undo = (page: Page) => button(page, 'Повернути пропущеного')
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
  await expect(page.locator('.swipe-next')).toHaveJSProperty('inert', true)
  const original = await center(page)
  const behind = (await page.locator('.swipe-next').boundingBox())!
  await drag(page, -45)
  expect((await center(page)).x).toBeLessThan(original.x - 40)
  const intensity = await page.locator('.swipe-stamp--skip').evaluate((node) => Number(getComputedStyle(node).opacity))
  expect(intensity).toBeGreaterThan(0)
  expect(intensity).toBeLessThan(1)
  await page.mouse.move(original.x - 155, original.y + 15)
  await expect(deck(page)).toHaveAttribute('data-choice', 'skip')
  await expect(page.locator('.swipe-stamp--skip')).toHaveCSS('opacity', '1')
  await expect(page.locator('.swipe-next')).toHaveCSS('opacity', '1')
  expect((await page.locator('.swipe-next').boundingBox())!.width).toBeGreaterThan(behind.width)
  await page.mouse.up()
  await expect(face(page)).toContainText(next)
  await expect.poll(() => skipped(page)).toEqual(['solomiia'])
  await button(page, 'Збережені').click()
  await expect(button(page, 'Зберегти профіль: Соломія')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Рекомендовані').click()
  await face(page).getByText('Детальніше').click()
  await expect(page).toHaveURL(/#student\/[^/]+\/doors$/)
  await page.getByRole('link', { name: 'Назад' }).click()
  await expect(face(page)).toContainText(next)
  await undo(page).click()
  await expect(face(page)).toContainText('Соломія')
  await expect(button(page, 'Зберегти профіль')).toHaveAttribute('aria-pressed', 'true')
})

test('keyboard shortcuts are scoped to the deck, ignore repeats and undo only the latest skip', async ({ page }) => {
  await demo(page)
  await expect(undo(page)).toBeDisabled()
  await expect(face(page)).toHaveAccessibleName('Детальніше — Соломія, 19')
  await expect(page.getByRole('listitem', { name: 'Прибирання — Кілька разів на тиждень' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Гості — Кілька разів на місяць' })).toBeVisible()
  const hint = page.locator('.swipe-hints')
  await expect(hint).toHaveText('Ліворуч — пропустити. Праворуч — постукати')
  await hint.click()
  await page.keyboard.press('ArrowLeft')
  await expect(deck(page)).not.toHaveAttribute('data-motion', 'exit')
  await face(page).focus()
  await page.keyboard.down('ArrowLeft')
  await expect.poll(() => skipped(page)).toEqual(['solomiia'])
  await page.keyboard.down('ArrowLeft')
  await page.keyboard.up('ArrowLeft')
  await expect(deck(page)).not.toHaveAttribute('data-motion', 'exit')
  const second = await face(page).locator('h2').innerText()
  await button(page, 'Пропустити').focus()
  await page.keyboard.press('ArrowLeft')
  await expect.poll(async () => (await skipped(page)).length).toBe(2)
  await expect(button(page, 'Пропустити')).toBeFocused()
  await undo(page).click()
  await expect(face(page)).toContainText(second)
  await expect.poll(() => skipped(page)).toEqual(['solomiia'])
  await page.reload()
  await expect(hint).toHaveText('Як гортати?')
  await undo(page).click()
  await expect(face(page)).toContainText('Соломія')
  await expect(undo(page)).toBeDisabled()
  await face(page).press('ArrowRight')
  await expect(match(page)).toHaveAttribute('data-opening', 'false')
  await expect(page).toHaveURL(/#doors$/)
  await expect(button(page, 'Написати')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#chat\/person\/solomiia$/)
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
  await expect(match(page)).toHaveAttribute('data-opening', 'false')
  await button(page, 'Написати').click()
  await expect(page).toHaveURL(/#chat\/person\/solomiia$/)
})

test('losing pen capture cancels the drag and the next pen gesture still works', async ({ page }) => {
  await demo(page)
  const session = await page.context().newCDPSession(page)
  const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number) =>
    session.send('Input.dispatchMouseEvent', {
      type, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, x, y: 405,
    })
  await face(page).evaluate((card) => {
    card.addEventListener('gotpointercapture', (event) => card.releasePointerCapture(event.pointerId), { once: true })
  })
  await pen('mousePressed', 195)
  await pen('mouseMoved', 340)
  await pen('mouseMoved', 366)
  await pen('mouseReleased', 366)
  await expect(deck(page)).not.toHaveAttribute('data-motion', /drag|exit/)
  await expect(face(page)).toContainText('Соломія')
  await pen('mousePressed', 240)
  await pen('mouseMoved', 18)
  await pen('mouseReleased', 18)
  await expect.poll(() => skipped(page)).toEqual(['solomiia'])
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
    await expect(match(page)).toHaveAttribute('data-opening', 'true')
    const intro = button(page, 'Пропустити анімацію')
    await expect(intro).toHaveText('')
    await intro.tap()
    await expect(match(page)).toHaveAttribute('data-opening', 'false')
    await button(page, 'Написати').tap()
    await expect(page).toHaveURL(/#chat\/person\/solomiia$/)
  })
})

test('narrow screens, reduced motion, button fallback and the last recommendation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await demo(page)
  for (const [width, height] of [[320, 680], [360, 740], [375, 812], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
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
  let last = ''
  for (let i = 0; i < 20 && await button(page, 'Пропустити').count(); i++) {
    last = await face(page).locator('h2').innerText()
    await button(page, 'Пропустити').click()
  }
  await expect(page.getByRole('heading', { name: 'Усі доступні анкети переглянуто' })).toBeVisible()
  await undo(page).click()
  await expect(face(page)).toContainText(last)
  await expect(page.locator('.swipe-next')).toHaveCount(0)
  await button(page, 'Пропустити').click()
  await button(page, 'Переглянути пропущених знову').click()
  await expect(face(page)).toContainText('Соломія')
  await expect(undo(page)).toBeDisabled()
})

async function directory(page: Page) {
  await chatServer().connect(page)
  const candidates = [
    { user_id: ira.id, display_name: 'Ірина', knock_state: 'incoming' },
    { user_id: ostap.id, display_name: 'Остап', knock_state: 'available' },
  ]
  await page.route('**/rest/v1/student_discovery*', (route) => route.fulfill({ json: [
    { user_id: anna.id, hidden: false, status: 'active', avatar: null, shared: true },
  ] }))
  await page.route('**/rpc/stukk_list_students', (route) => route.fulfill({ json: candidates.map((person) => ({
    ...person, target_city_id: 'UA80000000000093317', avatar: null,
    conversation_id: person.knock_state === 'matched' ? second : null,
  })) }))
  await signIn(page, anna)
  await page.getByRole('link', { name: 'Двері', exact: true }).click()
  await expect(face(page)).toContainText('Ірина')
  return candidates
}

test('account skips stay local, a failed knock restores the card and retry sends once', async ({ page }) => {
  const candidates = await directory(page)
  const attempts: unknown[] = []
  let release!: () => void
  const pending = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/rpc/stukk_knock', async (route) => {
    attempts.push(route.request().postDataJSON())
    if (attempts.length === 1) return route.fulfill({ status: 403, json: { code: '42501' } })
    await pending
    candidates[1].knock_state = 'outgoing'
    return route.fulfill({ contentType: 'application/json', body: 'null' })
  })
  await expect(face(page)).toContainText('Вхідний стук')
  await expect(face(page)).toContainText('Шукає житло · Київ')
  await expect(face(page)).not.toContainText(/%|років|Детальніше|куріння|курс/)
  await expect(button(page, 'Зберегти профіль')).toHaveCount(0)
  await drag(page, -140)
  await page.mouse.up()
  await expect(face(page)).toContainText('Остап')
  expect(attempts).toEqual([])
  await drag(page, 140)
  await page.mouse.up()
  await expect(page.getByRole('alert')).toContainText('У вас немає доступу')
  await expect(match(page)).toHaveCount(0)
  await expect(face(page)).toContainText('Остап')
  await expect(page.locator('.swipe-front')).toHaveCSS('opacity', '1')
  await button(page, 'Постукати').dblclick()
  await expect(page.getByRole('status')).toHaveText('Надсилаємо стук…')
  await expect(undo(page)).toBeDisabled()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  release()
  await expect(page.getByText('Очікує відповіді')).toBeVisible()
  await expect(match(page)).toHaveCount(0)
  const knock = { expected_user_id: anna.id, other_user_id: ostap.id, dismiss: false }
  expect(attempts).toEqual([knock, knock])
  await button(page, 'Переглянути пропущених знову').click()
  await expect(face(page)).toContainText('Ірина')
  await button(page, 'Список').click()
  await expect(button(page, 'Відхилити')).toBeVisible()
  await expect(button(page, 'Постукати у відповідь')).toBeVisible()
})

test('undo respects refreshed account data and excludes a knock sent from the list', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  const candidates = await directory(page)
  const attempts: unknown[] = []
  await page.route('**/rpc/stukk_knock', (route) => {
    attempts.push(route.request().postDataJSON())
    candidates.find((person) => person.user_id === ostap.id)!.knock_state = 'outgoing'
    return route.fulfill({ contentType: 'application/json', body: 'null' })
  })
  await button(page, 'Пропустити').click()
  await expect(face(page)).toContainText('Остап')
  candidates.reverse()
  const refreshed = page.waitForResponse('**/rpc/stukk_list_students')
  await button(page, 'Оновити').click()
  await refreshed
  await undo(page).click()
  await expect(face(page)).toContainText('Ірина')
  await button(page, 'Пропустити').click()
  await expect(face(page)).toContainText('Остап')
  await button(page, 'Пропустити').click()
  await expect(face(page)).toHaveCount(0)
  expect(attempts).toEqual([])
  await button(page, 'Список').click()
  await expect(button(page, 'Відхилити')).toBeVisible()
  await button(page, 'Постукати').click()
  await expect(page.getByText('Очікує відповіді')).toBeVisible()
  await button(page, 'Картки').click()
  await undo(page).click()
  await expect(face(page)).toContainText('Ірина')
  await expect(undo(page)).toBeDisabled()
  await expect(page.locator('.swipe-next')).toHaveCount(0)
  await expect(page.getByText('Очікує відповіді')).toBeVisible()
  expect(attempts).toEqual([{ expected_user_id: anna.id, other_user_id: ostap.id, dismiss: false }])
})

test('a confirmed account knock advances the deck once and restores keyboard control', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const candidates = await directory(page)
  let calls = 0
  await page.route('**/rpc/stukk_knock', (route) => {
    calls++
    if (calls === 1) return route.fulfill({ json: 'invalid-room-id' })
    candidates[0].knock_state = 'matched'
    return route.fulfill({ json: second })
  })
  await button(page, 'Постукати у відповідь').click()
  await expect(page.getByRole('alert')).toContainText('Не вдалося підтвердити стук')
  await expect(face(page)).toContainText('Ірина')
  await expect(match(page)).toHaveCount(0)
  await button(page, 'Постукати у відповідь').dblclick()
  await expect(match(page)).toContainText('Ірина')
  await button(page, 'Продовжити пошук').click()
  await expect(face(page)).toContainText('Остап')
  await expect(button(page, 'Постукати')).toBeFocused()
  await expect(page.getByRole('link', { name: 'До чату' })).toHaveAttribute('href', '#chat/direct/' + second)
  await page.reload()
  await expect(face(page)).toContainText('Остап')
  await expect(match(page)).toHaveCount(0)
  expect(calls).toBe(2)
})

test('accepting a request preserves the account view, local skips and a single chat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const candidates = await directory(page)
  const attempts: unknown[] = []
  await page.route('**/rpc/stukk_knock', (route) => {
    attempts.push(route.request().postDataJSON())
    candidates[0].knock_state = 'matched'
    return route.fulfill({ json: second })
  })
  await button(page, 'Пропустити').click()
  await expect(face(page)).toContainText('Остап')
  await button(page, 'Пропустити').click()
  await button(page, 'Список').click()
  await page.getByRole('link', { name: /Запити/ }).click()
  await expect(page).toHaveURL(/#doors\/requests$/)
  await button(page, 'Постукати у відповідь').dblclick()
  await expect(match(page)).toContainText('Ірина')
  await button(page, 'Продовжити пошук').click()
  await expect(button(page, 'Список')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', { name: 'До чату' })).toBeVisible()
  await button(page, 'Картки').click()
  await expect(page.getByRole('heading', { name: 'Усі доступні анкети переглянуто' })).toBeVisible()
  await undo(page).click()
  await expect(face(page)).toContainText('Остап')
  await expect(undo(page)).toBeDisabled()
  await page.getByRole('link', { name: 'До чату' }).click()
  await expect(page).toHaveURL('/#chat/direct/' + second)
  await expect(match(page)).toHaveCount(0)
  expect(attempts).toEqual([{ expected_user_id: anna.id, other_user_id: ira.id, dismiss: false }])
})
