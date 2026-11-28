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
