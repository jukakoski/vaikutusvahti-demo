import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { examples } from '../src/examples'
import { fields, stages, type Stage, type Idea } from '../src/case'
import { localResult } from '../src/review'
const tab = (page: Page, i: number) => page.getByRole('tab').nth(i)
const rules = (page: Page) =>
  page.getByRole('button', { name: 'Aja paikallinen sääntöarvio' }).click()
async function checkForm(page: Page, idea: Idea) {
  for (const [key, label, type] of fields) {
    if (type === 'boolean')
      expect(await page.locator('input[name="' + key + '"]:checked').inputValue()).toBe(
        idea[key] === undefined ? 'unset' : String(idea[key]),
      )
    else if (type === 'list') {
      const inputs = page.locator('input[name="' + key + '"]')
      expect(
        await inputs.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value)),
      ).toEqual(idea[key] ?? [])
    } else
      await expect(page.getByLabel(label + ' Teksti', { exact: true })).toHaveValue(
        String(idea[key] ?? ''),
      )
  }
}
test('Tuonti, kaikki kenttäarvot ja virheellisen tiedoston turvallinen käsittely', async ({
  page,
}) => {
  await page.goto('/')
  const original = { ...examples[0], training_use: false }
  await page.locator('input[type=file]').setInputFiles({
    name: 'idea.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(original)),
  })
  await expect(page.getByRole('status')).toContainText('JSON tuotu')
  await checkForm(page, original)
  for (const raw of ['{', '{"human_review":"false"}']) {
    await page.locator('input[type=file]').setInputFiles({
      name: 'invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from(raw),
    })
    await expect(page.getByRole('status')).toContainText(/Tarkista|kelvollista/)
    await checkForm(page, original)
  }
})
test('Uusi idea, tyypitetyt kontrollit ja suora siirtymä kolmanteen vaiheeseen', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Uusi tapaus' }).click()
  await checkForm(page, {})
  await page.locator('#purpose').fill('Ehdottaa vuoroja kuvitteelliselle pelikerholle.')
  await page.locator('input[name=training_use][value=false]').locator('..').click()
  await page.getByRole('button', { name: 'Lisää rivi kenttään Käyttäjäroolit' }).click()
  await page.getByRole('textbox', { name: 'Käyttäjäroolit 1' }).fill('Kerhon vetäjä')
  await tab(page, 2).click()
  await rules(page)
  await expect(page.getByLabel('Vaiheen tulokset')).toContainText('Arvioi jäljelle jäävä haitta')
  await tab(page, 0).click()
  await expect(page.locator('#purpose')).toHaveValue(/pelikerholle/)
  expect(await page.locator('input[name=training_use]:checked').inputValue()).toBe('false')
})
test('Lakivaroitukset näkyvät heti ja kolmessa vaiheessa on oma tulos', async ({ page }) => {
  await page.goto('/')
  for (const [i, source] of [
    [1, 'tunteiden'],
    [2, 'automaattisen'],
  ] as const) {
    await page.getByLabel('Harjoitustapaus').selectOption(String(i))
    await expect(page.locator('.blockers')).toContainText(source)
    for (let s = 0; s < 3; s++) {
      await tab(page, s).click()
      await rules(page)
      await expect(page.getByLabel('Vaiheen tulokset')).toContainText('Lakivaroitus')
    }
  }
})
test('Puuttuva avain, ihmisen perustelu ja tarkistetun version tuloste', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Arvioi lähtötiedot · AI' }).click()
  await expect(page.locator('main').getByRole('alert')).toContainText('avain puuttuu')
  await rules(page)
  await page.getByRole('button', { name: 'Kirjaa tarkistus' }).click()
  await expect(page.locator('main').getByRole('alert')).toContainText('perustelu')
  await page
    .getByLabel('Perustelu ja jatkotoimi')
    .fill('Omistaja tarkistaa jonossa sivuun jäävien kohtelun.')
  await page.getByRole('button', { name: 'Kirjaa tarkistus' }).click()
  await expect(tab(page, 0)).toContainText('Sääntöarvio tarkistettu')
  await expect(page.getByRole('button', { name: 'Tulosta tarkistettu yhteenveto' })).toBeEnabled()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.print-only')).toBeVisible()
  await expect(page.locator('.print-only')).toContainText('1 / 3')
  await expect(page.locator('.print-only')).toContainText('Omistaja tarkistaa')
  expect((await page.pdf({ format: 'A4' })).length).toBeGreaterThan(2000)
  await page.emulateMedia({ media: 'screen' })
  await page.locator('#purpose').fill('Uusi tarkoitus')
  await expect(tab(page, 0)).toContainText('Arvio vanhentunut')
  await expect(page.getByRole('button', { name: 'Tulosta tarkistettu yhteenveto' })).toBeDisabled()
  await expect(page.locator('.print-only')).not.toContainText('Omistaja tarkistaa')
})
test('Malliarvion tila, ihmistarkistus ja vanhentuminen (simuloitu mallivastaus)', async ({
  page,
}) => {
  await page.route('**/api/assess', async (route) => {
    const { stage, idea } = route.request().postDataJSON() as { stage: Stage; idea: Idea }
    await route.fulfill({
      json: {
        ...localResult(idea, stage),
        mode: 'Testireitti',
        model: 'fixture',
        ai: {
          analysis: 'Käsittelyn mittakaava tulee vielä tarkentaa.',
          question: 'Miten laajuutta seurataan?',
          source: 'dpia',
        },
      },
    })
  })
  await page.goto('/')
  await tab(page, 1).click()
  await page.getByRole('button', { name: stages.screen.action + ' · AI' }).click()
  await expect(tab(page, 1)).toContainText('AI-arvio tehty')
  await page
    .getByLabel('Perustelu ja jatkotoimi')
    .fill('Pyydän vastuuroolilta täsmällisen arvion laajuudesta.')
  await page.getByRole('button', { name: 'Kirjaa tarkistus' }).click()
  await expect(tab(page, 1).locator('.checked')).toHaveText('AI-arvio tarkistettu')
  await tab(page, 0).click()
  await page.locator('#case_id').fill('Muutos')
  await expect(tab(page, 1)).toContainText('Arvio vanhentunut')
})
test('390 px, näppäimistö ja saavutettavuus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await tab(page, 0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 1)).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tab(page, 0)).toBeFocused()
  await page.getByRole('button', { name: 'Avaa AI-avustaja' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await rules(page)
  await page.getByRole('button', { name: 'Näytä arvioinnin tulos' }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByLabel('Vaiheen tulokset')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})
test('Pikaopastus aktivoituu vasta kun sivu voi vastata painallukseen', async ({ page }) => {
  const scripts = Promise.withResolvers<void>()
  await page.route('**/_next/static/**/*.js', async (route) => {
    await scripts.promise
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  const start = page.getByRole('button', { name: 'Pikaopastus' })
  try {
    await expect(start).toBeVisible()
    await expect(start).toBeDisabled()
  } finally {
    scripts.resolve()
  }
  await start.click()
  await expect(page.locator('.workspace-guide')).toContainText('Valitse tapaus')
})
for (const mobile of [false, true]) {
  test('Pikaopastus avaa kaikki arviointivaiheet ' + (mobile ? 'puhelimessa' : 'työpöydällä'), async ({ page }) => {
    if (mobile) await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const assessments: string[] = []
    page.on('request', (req) => {
      if (req.url().endsWith('/api/assess')) assessments.push(req.method())
    })
    await page.goto('/')
    await page.locator('#service_name').fill('Opastuksen testitapaus')
    await tab(page, 1).click()
    const formTab = page.getByRole('tab', { name: 'Lomake' })
    const resultsTab = page.getByRole('tab', { name: 'Tulokset' })
    if (mobile) await formTab.click()
    const start = page.getByRole('button', { name: 'Pikaopastus' })
    const guide = page.locator('.workspace-guide')
    const next = guide.getByRole('button', { name: 'Seuraava' })
    const previous = guide.getByRole('button', { name: 'Takaisin' })
    async function expectStage(stage: Stage) {
      await expect(page.locator(`[data-tour-stage="${stage}"]`)).toHaveAttribute('aria-selected', 'true')
      await expect(page.locator(`.workspace-tab[data-stage="${stage}"]`)).toBeVisible()
      if (mobile) {
        await expect(stage === 'intake' ? formTab : resultsTab).toHaveAttribute('aria-selected', 'true')
      }
    }

    await start.click()
    const steps = [
      ['intake', 'Valitse tapaus', '.casebar'],
      ['intake', 'Täytä lähtötiedot', mobile ? '[data-tour="form-tab"]' : '.form-pane .pane-title'],
      ['intake', 'Arvioi lähtötiedot', mobile ? '.assistant-toggle' : '.assistant-pane .primary'],
      ['screen', 'Seulo DPIA-tarve', '[data-tour-stage="screen"]'],
      ['risk', 'Luonnostele suojatoimet', '[data-tour-stage="risk"]'],
      ['risk', 'Tarkista tulos', mobile ? '[data-tour="results-tab"]' : '.result-pane .pane-title'],
    ] as const
    for (const [i, [stage, title, target]] of steps.entries()) {
      await expectStage(stage)
      await expect(guide).toContainText(`${i + 1} / ${steps.length}`)
      await expect(guide).toContainText(title)
      await expect(page.locator(target + '.driver-active-element')).toBeInViewport()
      await expect(guide).toBeInViewport({ ratio: 0.98 })
      if (i === 4) {
        await previous.click()
        await expectStage('screen')
        await previous.click()
        await expectStage('intake')
        await next.click()
        await next.click()
        await expectStage('risk')
      }
      if (i === steps.length - 1) await guide.getByRole('button', { name: 'Valmis' }).click()
      else await next.click()
    }
    await expect(guide).toHaveCount(0)
    await expect(start).toBeFocused()
    await expect(tab(page, 1)).toHaveAttribute('aria-selected', 'true')
    if (mobile) await expect(formTab).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('#service_name')).toHaveValue('Opastuksen testitapaus')

    await tab(page, 2).click()
    await start.focus()
    await page.keyboard.press('Enter')
    await expectStage('intake')
    for (const title of ['Täytä lähtötiedot', 'Arvioi lähtötiedot', 'Seulo DPIA-tarve']) {
      // Driver enables arrow navigation after positioning the current highlight.
      await page.evaluate(() => new Promise<void>((done) => {
        requestAnimationFrame(() => requestAnimationFrame(() => done()))
      }))
      await page.keyboard.press('ArrowRight')
      await expect(guide).toContainText(title)
    }
    await expectStage('screen')
    await page.keyboard.press('Escape')
    await expect(start).toBeFocused()
    await expect(guide).toHaveCount(0)
    await expectStage('risk')
    expect(assessments).toEqual([])
  })
}
test('Pages-vienti toimii alihakemistossa ilman tapaus- tai mallipyyntöjä', async ({ page }) => {
  const calls: string[] = []
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    calls.push(route.request().method() + ' ' + u.href)
    if (u.origin !== 'http://static.test' || !u.pathname.startsWith('/vaikutusvahti-demo/'))
      return route.abort()
    const name = u.pathname.replace('/vaikutusvahti-demo/', '') || 'index.html'
    await route.fulfill({
      path: resolve('dist', name),
      contentType: (
        { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' } as Record<
          string,
          string
        >
      )[extname(name)],
    })
  })
  await page.goto('http://static.test/vaikutusvahti-demo/')
  const logo = page.getByRole('img', { name: 'Päijät-Hämeen hyvinvointialue' })
  await expect(logo).toBeVisible()
  await expect.poll(() => logo.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBe(285)
  await tab(page, 2).click()
  await page.getByRole('button', { name: 'Luonnostele suojatoimet · sääntöarvio' }).click()
  await expect(page.getByLabel('Vaiheen tulokset')).toContainText('Sääntöpohjainen luonnos')
  expect(calls.every((c) => c.startsWith('GET http://static.test/vaikutusvahti-demo/'))).toBe(true)
})
test('Yksityinen tuontitiedosto ja muistiinpano testataan vain paikallisesti', async ({ page }) => {
  test.skip(
    !process.env.VV_TEST_CASE || !process.env.VV_TEST_NOTE,
    'Yksityinen aineisto vain paikallisessa ajossa',
  )
  const idea = JSON.parse(await readFile(process.env.VV_TEST_CASE!, 'utf8')) as Idea
  const note = await readFile(process.env.VV_TEST_NOTE!, 'utf8')
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles(process.env.VV_TEST_CASE!)
  await expect(page.getByRole('status')).toContainText('JSON tuotu')
  await checkForm(page, idea)
  await rules(page)
  await expect(page.getByLabel('Vaiheen tulokset')).toContainText('Liite 1, s.')
  await expect(page.getByLabel('Vaiheen tulokset')).toContainText('Liite 4, s.')
  await page.getByRole('button', { name: 'Uusi tapaus' }).click()
  await page.locator('#purpose').fill(note)
  await rules(page)
  await expect(page.locator('.output')).toContainText('Säilytys ja poisto')
  await expect(page.locator('.output')).toContainText('Puuttuva tieto')
})

test('Keskeneräinen lomake lukitaan ajon ajaksi ja vapautetaan virheestä sekä tuloksesta', async ({
  page,
}) => {
  const release = Promise.withResolvers<void>()
  let count = 0
  const idea = { human_review: false }
  await page.route('**/api/assess', async (route) => {
    count++
    expect(route.request().postDataJSON().idea).toEqual(idea)
    expect(route.request().headers().accept).toBe('application/x-ndjson')
    await release.promise
    const end =
      count === 1
        ? { type: 'error', error: 'Koeyhteys katkesi.' }
        : {
            type: 'result',
            result: {
              ...localResult(idea, 'intake'),
              timing: {
                totalMs: 8000,
                phaseMs: { intake: 1, sources: 18, analysis: 7976, verify: 5 },
              },
              ai: {
                analysis: 'Ihmisen osallistuminen on selvitettävä.',
                question: 'Kuka tarkistaa asian?',
                source: 'basis',
                usage: { input: 300, output: 33 },
              },
            },
          }
    await route.fulfill({
      contentType: 'application/x-ndjson',
      body:
        JSON.stringify({ type: 'progress', phase: 'analysis' }) + '\n' + JSON.stringify(end) + '\n',
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Uusi tapaus' }).click()
  const action = page.getByRole('button', { name: 'Arvioi lähtötiedot · AI' })
  await expect(action).toBeDisabled()
  await page.locator('input[name=human_review][value=false]').locator('..').click()
  await action.click()
  await expect(page.locator('#purpose')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Tuo JSON' })).toBeDisabled()
  await expect(page.getByRole('region', { name: 'Arvioinnin eteneminen' })).toBeVisible()
  await tab(page, 2).click()
  await expect(page.getByRole('button', { name: 'Näytä käynnissä oleva arvio' })).toBeVisible()
  await tab(page, 0).click()
  release.resolve()
  await expect(page.locator('main [role=alert]')).toHaveText('Koeyhteys katkesi.')
  await expect(page.locator('#purpose')).toBeEnabled()
  await action.click()
  await expect(page.locator('.output')).toContainText('Pakolliset täydennykset (17)')
  await expect(page.locator('.output .required-results li')).toHaveCount(17)
  await expect(page.locator('.output .required-results')).not.toContainText('Ihmisen tarkastus')
  await expect(page.locator('.output .usage-summary')).toContainText('333 tokenia')
  await expect(page.locator('.output .usage-summary')).toContainText('0,0000512')
  const steps = page.locator('.finished-steps')
  await expect(steps.locator('summary')).toContainText('8 s')
  await steps.locator('summary').click()
  await expect(steps.getByRole('listitem').nth(1)).toContainText('18 ms')
  const estimate = steps.getByLabel(/laatimisesta käsin/)
  await expect(steps.locator('.time-difference')).toHaveCount(0)
  await estimate.fill('2,5')
  await expect(steps.locator('.time-difference')).toHaveText('Arvioitu ajansäästö · 2 min 22 s')
  await tab(page, 2).click()
  await tab(page, 0).click()
  await steps.locator('summary').click()
  await expect(estimate).toHaveValue('2,5')
  await estimate.fill('0,1')
  await expect(steps.locator('.time-difference')).toHaveText('Avustajan ajo kesti pidempään · 2 s')
  await estimate.fill('0')
  await expect(steps.locator('.time-difference')).toHaveCount(0)
  await page.locator('#purpose').fill('Uusi ajastettu harjoitus')
  await expect(steps).toHaveCount(0)
  await expect(page.locator('#purpose')).toBeEnabled()
})

test('DPIA-tulos näkyy ennen havaintoja ja vain nykyisen tarkistetun version tulosteessa', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('#sample').selectOption('1')
  await tab(page, 1).click()
  await rules(page)
  const outcome = page.getByRole('region', { name: 'DPIA-seulonnan tulos' })
  await expect(outcome.getByRole('heading')).toHaveText('Selvät viitteet DPIA:n tarpeesta')
  await expect(tab(page, 1).locator('.needs-attention')).toContainText('Lakivaroitus')
  await expect(outcome.getByRole('link', { name: /GDPR/ })).toHaveAttribute('href', /#art_35$/)
  await expect(page.locator('.blockers')).toContainText('tunteiden päättelyn kielto')
  await page
    .getByLabel('Perustelu ja jatkotoimi')
    .fill('Koetarkistus. Juristi selvittää käyttötarkoituksen ensin.')
  await page.getByRole('button', { name: 'Kirjaa tarkistus' }).click()
  await expect(page.locator('.print-only')).toContainText('Selvät viitteet DPIA:n tarpeesta')
  await expect(tab(page, 1).locator('.needs-attention')).toBeVisible()
  await tab(page, 0).click()
  await page.locator('#purpose').fill('Uusi kuvaus')
  await tab(page, 1).click()
  await expect(outcome).toHaveCount(0)
  await expect(tab(page, 1).locator('.tab-notice')).toHaveCount(0)
  await expect(page.locator('.print-only')).not.toContainText('Selvät viitteet DPIA:n tarpeesta')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Uusi tapaus' }).click()
  await page.locator('#service_name').fill('Kokeilu')
  await tab(page, 1).click()
  await rules(page)
  await expect(outcome.getByRole('heading')).toHaveText(
    'DPIA-tarvetta ei vielä voi arvioida luotettavasti',
  )
})

test('Sama lomake, itsenäinen vieritys ja säädettävät palstat kaikissa vaiheissa', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#sample').selectOption('1')
  await rules(page)
  const form = page.getByRole('region', { name: 'Syötä lähtötiedot' })
  const results = page.getByRole('region', { name: 'Arvioinnin tulokset' })
  const assistant = page.getByRole('complementary', { name: 'Vaiheen avustaja' })
  const dividers = page.getByRole('separator')
  const width = () => form.evaluate((el) => el.clientWidth)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(900)
  const startWidth = await width()
  const handle = (await dividers.first().boundingBox())!
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + 76, handle.y + handle.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect.poll(width).toBeGreaterThan(startWidth + 45)
  const assistantWidth = await assistant.evaluate((el) => el.clientWidth)
  await dividers.last().focus()
  await page.keyboard.press('ArrowLeft')
  await expect
    .poll(() => assistant.evaluate((el) => el.clientWidth))
    .toBeGreaterThan(assistantWidth)
  const now = await width()
  const scroll = (pane: typeof form) => pane.evaluate((el) => el.scrollTop)
  await results.evaluate((el) => {
    el.scrollTop = 100
  })
  await form.evaluate((el) => {
    el.scrollTop = 270
  })
  expect(await scroll(results)).toBe(100)
  expect(await scroll(form)).toBe(270)
  expect(await scroll(assistant)).toBe(0)
  for (const i of [1, 2, 0]) {
    await tab(page, i).click()
    await expect(form.getByRole('heading', { name: 'Syötä lähtötiedot' })).toBeAttached()
    await expect(form.locator('#service_name')).toHaveValue(examples[1].service_name!)
    expect(await scroll(form)).toBe(270)
    expect(await width()).toBe(now)
    await expect(assistant.getByRole('heading')).toHaveText(
      stages[(['intake', 'screen', 'risk'] as const)[i]].role,
    )
  }
})

test('Puhelimessa arvio jatkuu avustajan ollessa pienennettynä ja sama lomake säilyy vaiheissa', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const finish = Promise.withResolvers<void>()
  await page.route('**/api/assess', async (route) => {
    const { idea, stage } = route.request().postDataJSON()
    await finish.promise
    await route.fulfill({ json: localResult(idea, stage) })
  })
  await page.goto('/')
  const views = page.getByRole('tablist', { name: 'Vaiheen näkymä' })
  const formTab = views.getByRole('tab', { name: 'Lomake' })
  const resultTab = views.getByRole('tab', { name: 'Tulokset' })
  const open = page.getByRole('button', { name: 'Avaa AI-avustaja' })
  await expect(formTab).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('separator')).toHaveCount(0)
  await page.locator('#service_name').fill('Mobiilin synteettinen idea')
  await page.locator('#scale').scrollIntoViewIfNeeded()
  await expect(open).toBeInViewport()
  await open.click()
  await rules(page)
  await page.getByRole('button', { name: 'Pienennä' }).click()
  await expect(open).toHaveAttribute('aria-expanded', 'false')
  await expect(open).toContainText('Arvio käynnissä')
  await expect(page.locator('#purpose')).toBeDisabled()
  await resultTab.click()
  await expect(page.getByText('Arviointi on käynnissä. Tulos ilmestyy tähän.')).toBeInViewport()
  await formTab.click()
  finish.resolve()
  await page.getByRole('button', { name: 'Näytä tulos', exact: true }).click()
  await expect(page.getByLabel('Vaiheen tulokset')).toBeVisible()
  await expect(resultTab).toBeFocused()
  await tab(page, 2).click()
  await expect(resultTab).toHaveAttribute('aria-selected', 'true')
  await formTab.click()
  await expect(page.locator('#service_name')).toHaveValue('Mobiilin synteettinen idea')
  await open.click()
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: stages.risk.role }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.getByRole('separator')).toHaveCount(2)
  await expect(page.locator('#service_name')).toHaveValue('Mobiilin synteettinen idea')
})

test('Kaikki kenttäohjeet avautuvat hiirellä, näppäimistöllä tai kosketuksella ja jättävät arvon ennalleen', async ({
  page,
  browser,
}) => {
  await page.goto('/')
  const buttons = page.getByRole('button', { name: /^Ohje kentälle / })
  await expect(buttons).toHaveCount(18)
  const entry = page.locator('#model_service')
  const value = await entry.inputValue()
  const help = page.getByRole('button', { name: 'Ohje kentälle Mallipalvelu', exact: true })
  await help.hover()
  await expect(page.getByRole('tooltip')).toContainText('DeepSeek tai Claude Haiku')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).not.toBeVisible()
  await page.mouse.move(0, 0)
  await help.focus()
  await expect(page.getByRole('tooltip')).toContainText('Esimerkki')
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Ohje kentälle Mallipalvelu' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(entry).toHaveValue(value)

  const phone = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    const mobile = await phone.newPage()
    await mobile.goto('http://127.0.0.1:18183/')
    const tip = mobile.getByRole('button', { name: 'Ohje kentälle Mallipalvelu', exact: true })
    await tip.tap()
    const popover = mobile.getByRole('dialog', { name: 'Ohje kentälle Mallipalvelu' })
    await expect(popover).toBeInViewport()
    await expect(popover).toContainText('DeepSeek tai Claude Haiku')
    await mobile.getByRole('button', { name: 'Sulje kentän ohje' }).tap()
    await expect(popover).not.toBeVisible()
    await expect(mobile.locator('#model_service')).toHaveValue(value)
  } finally {
    await phone.close()
  }
})

test('Lapsia koskeva ristiriita ohjaa mobiilissa oikeaan valintaan ja uuteen arvioon', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('textbox', { name: 'Rekisteröidyt 1' }).fill('Kerhon lapset')
  const group = page.getByRole('group', { name: 'Haavoittuvassa asemassa olevia Totuusarvo' })
  await expect(group).toContainText('Tarkista ristiriita')
  await expect(group.getByRole('radio', { name: 'Ei', exact: true })).toBeChecked()
  async function runAndShow() {
    await page.getByRole('button', { name: /Avaa AI-avustaja/ }).click()
    await rules(page)
    await page.getByRole('button', { name: 'Näytä arvioinnin tulos' }).click()
  }
  await runAndShow()
  const attention = page.getByRole('region', { name: 'Huomiota vaativat kohdat' })
  await expect(attention).toContainText('Lasten osallistuminen ja Ei-valinta ovat ristiriidassa')
  await expect(attention).toContainText('Prosessivastaava')
  await expect(attention.getByRole('link', { name: /GDPR/ })).toHaveAttribute('href', /#art_12$/)
  await attention.getByRole('button', { name: /Siirry kenttään/ }).click()
  await expect(group.getByRole('radio', { name: 'Ei', exact: true })).toBeFocused()
  await group.getByText('Kyllä', { exact: true }).click()
  await expect(group).not.toContainText('Tarkista ristiriita')
  await expect(tab(page, 0)).toContainText('Arvio vanhentunut')
  await runAndShow()
  await expect(attention).toContainText('Varmista, että lapsi ymmärtää')
  await expect(attention).toContainText('keneltä hän saa apua')
  await expect(attention).not.toContainText('ristiriidassa')
})
