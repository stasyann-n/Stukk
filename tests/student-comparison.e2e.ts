import { expect, test, type Page } from '@playwright/test'

async function openDemo(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Спробувати з демопрофілем' }).click()
  await page.getByRole('button', { name: 'Каталог', exact: true }).click()
}

const bookmark = (page: Page, name: string) => page.getByRole('button', { name: `Зберегти профіль: ${name}` })
const choice = (page: Page, name: string) => page.getByRole('checkbox', { name: `Для порівняння: ${name}` })
const compare = (page: Page) => page.getByRole('button', { name: 'Порівняти', exact: true })
const comparisonRow = (page: Page, label: string) => page.getByRole('row').filter({
  has: page.getByRole('rowheader', { name: label, exact: true }),
})

test('saved students can be selected, compared, swapped or removed', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 })
  await openDemo(page)
  await page.getByRole('button', { name: 'Збережені', exact: true }).click()
  await expect(page.getByText('Збережи щонайменше два профілі, щоб порівняти їх.')).toBeVisible()
  await page.getByRole('button', { name: 'Каталог', exact: true }).click()
  await bookmark(page, 'Соломія').click()
  await page.getByRole('button', { name: 'Збережені', exact: true }).click()
  await expect(page.getByText('Збережи щонайменше два профілі, щоб порівняти їх.')).toBeVisible()
  await expect(choice(page, 'Соломія')).toHaveCount(0)
  await page.getByRole('button', { name: 'Каталог', exact: true }).click()
  await bookmark(page, 'Максим').click()
  await bookmark(page, 'Андрій').click()
  await page.getByRole('button', { name: 'Збережені', exact: true }).click()

  await choice(page, 'Соломія').check()
  await expect(compare(page)).toBeDisabled()
  await choice(page, 'Максим').check()
  await expect(choice(page, 'Андрій')).toBeDisabled()
  await expect(page.getByRole('status')).toContainText('2/2')
  await compare(page).click()

  await expect(page.getByRole('heading', { name: 'Порівняння студентів' })).toBeVisible()
  for (const name of ['Соломія', 'Максим']) {
    await expect(page.getByRole('columnheader', { name, exact: true }).locator('svg')).toBeVisible()
  }
  const budget = comparisonRow(page, 'Бюджет на місяць')
  await expect(budget.getByRole('cell')).toHaveText(['6 000 ₴', '6 500 ₴'])
  await expect(budget).toHaveClass('compare-different')
  await expect(comparisonRow(page, 'Бажане місто')).not.toHaveClass('compare-different')
  await expect(comparisonRow(page, 'Райони').getByRole('cell')).toHaveText(['Подільський', 'Солом’янський'])
  await expect(comparisonRow(page, 'Сумісність із тобою').getByRole('cell')).toHaveText(['99% · попередньо', '83% · попередньо'])
  await expect(comparisonRow(page, 'Підйом').getByRole('cell')).toHaveText(['7:00–8:00', '8:00–9:00'])
  await expect(comparisonRow(page, 'Посуд').getByRole('cell')).toHaveText(['Мию одразу', 'Мию наприкінці дня'])
  await expect(comparisonRow(page, 'Гості з ночівлею').getByRole('cell')).toHaveText(['Лише за попередньою домовленістю', 'Не заперечую'])
  await expect(comparisonRow(page, 'Домашні тварини').getByRole('cell')).toHaveText(['Не маю, але не проти', 'Маю тварину'])
  await expect(comparisonRow(page, 'Для мене принципово')).toHaveCount(0)

  await page.getByRole('link', { name: 'До збережених профілів' }).click()
  await expect(choice(page, 'Максим')).toBeChecked()
  await choice(page, 'Максим').uncheck()
  await choice(page, 'Андрій').check()
  await compare(page).click()
  await expect(comparisonRow(page, 'Бажане місто').getByRole('cell')).toHaveText(['Київ', 'Львів'])
  await expect(comparisonRow(page, 'Куріння').getByRole('cell')).toHaveText(['Ні', 'Так, але не в приміщенні'])
  const andriiScore = comparisonRow(page, 'Сумісність із тобою').getByRole('cell').nth(1)
  await expect(andriiScore).toContainText('Принципова розбіжність')
  await expect(andriiScore).toContainText(/\d+% · попередньо/)

  await page.getByRole('link', { name: 'До збережених профілів' }).click()
  await bookmark(page, 'Андрій').click()
  await expect(page.getByRole('status')).toContainText('1/2')
  await expect(compare(page)).toBeDisabled()
  await page.getByRole('button', { name: 'Скасувати вибір' }).click()
  await expect(choice(page, 'Соломія')).not.toBeChecked()
  await expect(bookmark(page, 'Соломія')).toHaveAttribute('aria-pressed', 'true')
  await expect(bookmark(page, 'Максим')).toHaveAttribute('aria-pressed', 'true')
})

test('comparison handles missing scores and keeps scrolling within the table on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await openDemo(page)
  await bookmark(page, 'Соломія').click()
  await bookmark(page, 'Максим').click()
  await page.getByRole('button', { name: 'Збережені', exact: true }).click()
  await page.evaluate(() => {
    const key = 'stuk:demo:v2'
    const state = JSON.parse(localStorage.getItem(key)!)
    localStorage.setItem(key, JSON.stringify({ ...state, profile: { name: 'Марко' } }))
  })
  await page.reload()
  await choice(page, 'Соломія').check()
  await choice(page, 'Максим').check()
  await compare(page).click()

  await expect(comparisonRow(page, 'Сумісність із тобою').getByRole('cell')).toHaveText(['Поки мало даних', 'Поки мало даних'])
  const tableScroll = page.getByRole('region', { name: 'Таблиця порівняння' })
  await expect(tableScroll).toBeVisible()
  const layout = await tableScroll.evaluate((table) => {
    table.scrollLeft = table.scrollWidth
    return { scrollLeft: table.scrollLeft, pageWidth: document.documentElement.scrollWidth }
  })
  expect(layout.pageWidth).toBe(320)
  expect(layout.scrollLeft).toBeGreaterThan(0)
  await page.getByRole('link', { name: 'До збережених профілів' }).click()
  await expect(choice(page, 'Максим')).toBeChecked()
})
