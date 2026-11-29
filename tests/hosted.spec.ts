import { test, expect } from '@playwright/test'
import { makeProfile } from '../src/profile'
import { examples } from '../src/examples'
test('NextAuth protects the workspace and API and remembers one password across visits', async ({
  page,
  browser,
}) => {
  const url = 'http://127.0.0.1:18187'
  const body = { stage: 'intake', profile: makeProfile(examples[0]) }
  const api = () => page.request.post(url + '/api/assess', { headers: { origin: url }, data: body })
  expect((await api()).status()).toBe(401)
  await page.goto(url)
  await expect(page).toHaveURL(/kirjaudu$/)
  await page.getByLabel('Salasana').fill('fixture-wrong')
  await page.getByRole('button', { name: 'Kirjaudu', exact: true }).click()
  await expect(page.locator('main [role=alert]')).toContainText('Salasana ei kelvannut')
  await page.getByLabel('Salasana').fill('fixture-interview-pass')
  await page.getByRole('button', { name: 'Kirjaudu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Idean arviointi' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('tab')).toHaveCount(3)
  await page.getByRole('tab').nth(1).click()
  await expect(page.getByRole('button', { name: 'Seulo DPIA-tarve', exact: true })).toBeVisible()
  await expect(page.locator('input[type=password]')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText(
    /Claude|Haiku|OpenRouter|Käyttökoodi|SSH-tunneli/,
  )
  // With cloud calls disabled this response proves authentication reached the protected action.
  expect((await api()).status()).toBe(503)
  const state = await page.context().storageState()
  const cookie = state.cookies.find((c) => c.name.includes('session-token'))
  expect(cookie?.httpOnly).toBe(true)
  expect(cookie?.secure).toBe(true)
  expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000 + 80 * 86400)
  expect(JSON.stringify(state)).not.toContain('fixture-interview-pass')
  const returning = await browser.newContext({ storageState: state })
  const next = await returning.newPage()
  await next.goto(url)
  await expect(next.getByRole('tab')).toHaveCount(3)
  await returning.close()
})
test('RAG-service retrieves exact public provisions without model credentials', async ({
  request,
}) => {
  const base = 'http://127.0.0.1:18186'
  expect((await (await request.get(base + '/healthz')).json()).documents).toBe(17)
  const response = await request.post(base + '/search', {
    data: { stage: 'screen', profile: makeProfile(examples[1]) },
  })
  expect(response.ok()).toBe(true)
  const hits = await response.json()
  expect(
    hits.some(
      (h: { url: string; excerpt: string }) => h.url.endsWith('#art_5') && h.excerpt.length > 30,
    ),
  ).toBe(true)
})

test('RAG hakee lapsia koskevaan ristiriitaan 12 artiklan lapselle ymmärrettävästä viestinnästä', async ({
  request,
}) => {
  const response = await request.post('http://127.0.0.1:18186/search', {
    data: {
      stage: 'intake',
      profile: makeProfile({ data_subjects: ['Lapsia'], vulnerable_data_subjects: false }),
    },
  })
  expect(response.ok()).toBe(true)
  const hits: { topic: string; url: string; excerpt: string }[] = await response.json()
  const source = hits.find((h) => h.topic === 'transparency')
  expect(source?.url).toMatch(/#art_12$/)
  expect(source?.excerpt).toMatch(/lapselle/)
})
