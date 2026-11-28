import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
test('Molemmat tapaukset ja ihmisen kirjaus toimivat yhdellä läpikäynnillä', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#count')).toHaveText('3 / 5')
  await expect(page.locator('#questions li')).toHaveCount(2)
  await expect(page.locator('#action option[value=forward]')).toBeDisabled()
  await page.getByLabel('Perustelu').fill('Pyydän omistajalta dokumentin poistoajasta.')
  await page.getByRole('button', { name: 'Kirjaa arvio' }).click()
  await expect(page.locator('#audit')).toContainText('Pyydän omistajalta')
  await page.getByLabel('Valitse aineisto').selectOption('documented')
  await expect(page.locator('#count')).toHaveText('5 / 5')
  await page.getByLabel('Perustelu').fill('Lähteet on koottu arvioitavaksi.')
  await page.getByRole('button', { name: 'Kirjaa arvio' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Lataa historia JSON-tiedostona' }).click()
  const file = await (await download).path()
  const { events } = JSON.parse(await readFile(file!, 'utf8'))
  expect(events.map((e: { type: string }) => e.type)).toEqual([
    'inspection',
    'review',
    'inspection',
    'review',
  ])
})
test('Näkymä mahtuu puhelimeen ja automaattiset saavutettavuustarkistukset läpäistään', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 850 })
  await page.goto('/')
  await expect(page.locator('#count')).toHaveText('3 / 5')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(violations).toEqual([])
})

test('390 pikselin näppäimistöpolku säilyttää näytön ja vaatii perustelun', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const tabTo = async (target: import('@playwright/test').Locator) => {
    for (let step = 0; step < 24; step++) {
      if (await target.evaluate((el) => el === document.activeElement)) break
      await page.keyboard.press('Tab')
    }
    await expect(target).toBeFocused()
    expect(await target.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid')
  }
  const samples = page.getByRole('combobox', { name: 'Valitse aineisto' })
  const reason = page.getByRole('textbox', { name: 'Perustelu' })
  const save = page.getByRole('button', { name: 'Kirjaa arvio' })
  await tabTo(samples)
  const gap = page.locator('details').filter({ hasText: 'Säilytys ja poistaminen' })
  await expect(gap).toContainText('Puuttuu')
  await expect(gap.locator('.source')).toBeVisible()
  await expect(gap.locator('.question')).toBeVisible()
  const uncertain = page.locator('details').filter({ hasText: 'Suojaustoimet ja näyttö' })
  await expect(uncertain).toContainText('Epävarma')
  await expect(uncertain.locator('.question')).toBeVisible()
  await tabTo(save)
  await page.keyboard.press('Enter')
  await expect(page.locator('#saved')).toContainText('jäi kirjaamatta')
  await expect(page.locator('#audit li')).toHaveCount(1)
  await expect(reason).toBeFocused()
  await page.keyboard.type('Poistotestin tulos puuttuu aineistosta.')
  await tabTo(save)
  await page.keyboard.press('Enter')
  await expect(page.locator('#saved')).toContainText('Arvio kirjattu')
  await expect(page.locator('#audit li').first()).toContainText('Poistotestin tulos')
  await tabTo(samples)
  await page.keyboard.press('t')
  await expect(page.locator('#count')).toHaveText('5 / 5')
  const summary = gap.locator('summary')
  await tabTo(summary)
  await page.keyboard.press('Enter')
  await expect(gap.locator('.source')).toContainText('poistotesti')
  await expect(gap.locator('.source')).toBeVisible()
  await tabTo(page.getByRole('combobox', { name: 'Jatkotoimi' }))
  await expect(page.locator('#action')).toHaveValue('forward')
  await tabTo(reason)
  await page.keyboard.type('Lahdemerkinta ja testikuvaus tarkastettu.')
  await tabTo(save)
  await page.keyboard.press('Enter')
  await expect(page.locator('#audit li').first()).toContainText('Siirrä asiantuntijan jatkoarvioon')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(844)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(violations).toEqual([])
})
