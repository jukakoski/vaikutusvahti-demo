import { test, expect } from '@playwright/test'
import { jsonLines, fixture } from './benchmark/score.mjs'

const cases = jsonLines(fixture('cases.jsonl'))
for (const [name, title, source] of [
  ['Asiointiaika', 'Tarkista tuen tarve ja Ei-valinta', '#art_35'],
  ['Neuvontajono', 'Täydennä osallistujan tuen tarvetta koskeva valinta', '#art_35'],
  ['Tapaamispyyntö', 'Varmista avun saatavuus', '#art_12'],
  ['Tulkkivaraus', 'Tarkista tuen tarve ja Ei-valinta', '#art_35'],
  ['Vapaaehtoiskurssi', '', ''],
  ['Avustajaperehdytys', '', ''],
  ['Kirjastoauton varaukset', 'Lasten osallistuminen ja Ei-valinta ovat ristiriidassa', '#art_12'],
])
  test('Vertailutapaus selaimessa · ' + name, async ({ page }) => {
    const c = cases.find((c) => c.idea.service_name === name)
    await page.goto('/')
    await page
      .locator('input[type=file]')
      .setInputFiles({
        name: 'testi.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(c.idea)),
      })
    await expect(page.getByRole('status')).toContainText('JSON tuotu')
    await page
      .getByRole('tablist', { name: 'Arviointivaiheet' })
      .getByRole('tab')
      .nth(['intake', 'screen', 'risk'].indexOf(c.stage))
      .click()
    await page.getByRole('button', { name: 'Aja paikallinen sääntöarvio' }).click()
    const results = page.getByLabel('Vaiheen tulokset')
    await expect(results).toBeVisible()
    const focus = results.getByRole('region', { name: 'Huomiota vaativat kohdat' })
    if (!title) {
      await expect(focus).toHaveCount(0)
      return
    }
    await expect(focus.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(focus.getByRole('link', { name: /GDPR/ }).first()).toHaveAttribute(
      'href',
      new RegExp(source + '$'),
    )
    await focus
      .getByRole('button', { name: /Siirry kenttään/ })
      .first()
      .click()
    await expect(page.locator('input[name=vulnerable_data_subjects]:checked')).toBeFocused()
  })
