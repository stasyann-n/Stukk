import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { chatDatabase } from './fixtures/chat-database.mjs'
import { chatServer, first, ira, ostap, signIn } from './fixtures/direct-chats'

// Use real functions, grants and row policies in local PostgreSQL. Only the HTTP transport is stubbed.
async function connectDirectory(page: Page, db: Awaited<ReturnType<typeof chatDatabase>>, server: ReturnType<typeof chatServer>) {
  await server.connect(page)
  await page.route('https://stukk-e2e.invalid/rest/v1/**', async (route) => {
    const request = route.request()
    const id = request.headers().authorization?.replace('Bearer access-', '')
    const path = new URL(request.url()).pathname
    if (!path.includes('/rpc/') && !path.endsWith('/student_discovery')) return route.fallback()
    const args = request.postDataJSON()
    const result = await db.transaction(async (tx) => {
      await tx.exec('set local role authenticated')
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [id])
      switch (path.split('/').at(-1)) {
        case 'student_discovery':
          return (await tx.query('select * from public.student_discovery')).rows
        case 'stukk_update_discovery':
          return (await tx.query('select * from public.stukk_update_discovery($1,$2,$3,$4)', [
            args.expected_user_id, args.is_hidden ?? null, args.search_status ?? null, args.avatar_config ?? null,
          ])).rows[0]
        case 'stukk_list_students':
          return (await tx.query('select * from public.stukk_list_students()')).rows
        case 'stukk_chat_peers':
          return (await tx.query('select * from public.stukk_chat_peers()')).rows
        case 'stukk_knock': {
          const { rows } = await tx.query<{ room: string | null }>('select public.stukk_knock($1,$2,$3) as room',
            [args.expected_user_id, args.other_user_id, args.dismiss])
          if (rows[0].room) {
            const chat = await tx.query<typeof server.rooms[number]>('select * from public.conversations')
            server.rooms.push(chat.rows[0])
          }
          return rows[0].room
        }
        default: throw new Error('Unexpected RPC ' + path)
      }
    })
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(result) })
  })
}

test('before the migration a neutral chat remains usable and demo knocks stay local', async ({ page }) => {
  const server = chatServer()
  await server.connect(page)
  const missing = { code: 'PGRST205' }
  await page.route('**/rest/v1/student_discovery*', (route) => route.fulfill({ status: 404, json: missing }))
  await page.route('**/rpc/stukk_chat_peers', (route) => route.fulfill({ status: 404, json: { code: 'PGRST202' } }))
  await signIn(page, ostap)
  await expect(page.locator(`a[href="#chat/direct/${first}"]`)).toContainText('Співрозмовник 1')
  await page.goto('/#doors')
  await expect(page.getByRole('alert')).toContainText('Пошук студентів ще не підключено')
  await expect(page.getByRole('button', { name: 'Увімкнути пошук' })).toBeDisabled()
  await page.getByRole('link', { name: 'Демоанкети' }).click()
  await page.getByRole('button', { name: 'Постукати', exact: true }).click()
  await expect.poll(() => page.evaluate((id) =>
    JSON.parse(localStorage.getItem('stuk:account:v1:' + id) ?? '{}').outgoing?.length, ostap.id)).toBe(1)
  expect(server.rooms).toHaveLength(2)
})

test('opt in, knock, accept in a second account, then see the same chat and avatar on both devices', async ({ page, browser }) => {
  const server = chatServer()
  const db = await chatDatabase()
  const other = await browser.newPage({ viewport: { width: 1200, height: 850 } })
  try {
    for (const file of ['20261203000000_create_profiles', '20261211000000_create_direct_chats', '20261213000000_mutual_knocks']) {
      await db.exec(await readFile(`supabase/migrations/${file}.sql`, 'utf8'))
    }
    await db.query('insert into auth.users (id) values ($1), ($2)', [ostap.id, ira.id])
    await db.query(`update public.profiles set display_name = case when id = $1 then 'Остап' else 'Ірина' end,
      university_id = '41', study_city_id = 'UA80000000000093317', target_city_id = 'UA80000000000093317',
      onboarding_completed = true`, [ostap.id])
    await Promise.all([connectDirectory(page, db, server), connectDirectory(other, db, server)])
    await Promise.all([signIn(page, ostap), signIn(other, ira)])
    await other.goto('/#me')
    await other.getByRole('button', { name: 'Створи свій аватар' }).click()
    await other.getByRole('button', { name: 'Зберегти аватар' }).click()
    await expect(other.getByRole('button', { name: 'Редагувати аватар' })).toBeVisible()
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/#doors')
    await page.getByRole('button', { name: 'Увімкнути пошук' }).click()
    await expect(page.getByText(/Інших студентів/)).toBeVisible()
    await other.goto('/#doors')
    await other.getByRole('button', { name: 'Увімкнути пошук' }).click()
    await expect(other.getByRole('heading', { name: 'Остап' })).toBeVisible()
    await page.getByRole('button', { name: 'Оновити' }).click()
    await expect(page.getByRole('heading', { name: 'Ірина' })).toBeVisible()
    await expect(page.locator('article .avatar-art')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const card = (await page.locator('.swipe-face').boundingBox())!
    const y = card.y + card.height / 2
    await page.mouse.move(110, y)
    await page.mouse.down()
    await page.mouse.move(246, y, { steps: 6 })
    await page.mouse.up()
    await expect(page.getByText('Очікує відповіді')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.reload()
    await expect(page.getByText('Очікує відповіді')).toBeVisible()
    expect(server.rooms).toHaveLength(2)
    await other.getByRole('link', { name: /Запити/ }).click()
    await other.getByRole('button', { name: 'Постукати у відповідь' }).click()
    const dialog = other.getByRole('dialog', { name: 'Взаємний стук!' })
    await expect(dialog).toHaveAttribute('data-opening', 'false')
    await expect(other).toHaveURL(/#doors\/requests$/)
    await expect(dialog).toContainText('Остап')
    await expect(dialog.locator('.avatar-art')).toBeVisible()
    await expect(dialog.getByRole('listitem')).toHaveText(['Спільне місто пошуку'])
    await expect(dialog).not.toContainText('%')
    await dialog.getByRole('button', { name: 'Написати' }).click()
    expect(server.rooms).toHaveLength(3)
    await expect(other).toHaveURL(new URL('#chat/direct/' + server.rooms[2].id, other.url()).href)
    await expect(other.getByRole('heading', { name: 'Остап' })).toBeVisible()
    await other.getByRole('textbox', { name: 'Повідомлення' }).fill('Рада знайомству!')
    await other.getByRole('button', { name: 'Надіслати' }).click()
    await page.getByRole('button', { name: 'Оновити' }).click()
    await page.getByRole('link', { name: 'До чату' }).click()
    await expect(page).toHaveURL(other.url())
    await expect(page.locator('.chat__header .avatar-art')).toBeVisible()
    await expect(page.getByRole('article', { name: 'Ірина' })).toContainText('Рада знайомству!')
    await page.goto('/#me')
    const hide = page.getByRole('checkbox', { name: 'Приховати мій профіль із пошуку' })
    await hide.click()
    await expect(hide).toBeChecked()
    await page.goto('/#doors')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Увімкнути пошук' })).toBeEnabled()
    await page.goto('/#chat')
    await expect(page.getByRole('link', { name: /Ірина/ })).toContainText('Рада знайомству!')
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Рада знайомству!')
  } finally {
    await other.close()
    await db.close()
  }
})
