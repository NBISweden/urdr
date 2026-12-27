// Run against the frontend with node --test e2e/report-week.test.js.
// Only the API is mocked. The router, browser history and date picker are real.
const assert = require('node:assert/strict')
const { test, before, after } = require('node:test')
const { chromium } = require('playwright')

let browser
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
})
after(async () => { await browser?.close() })

async function openReport (t, path) {
  const page = await browser.newPage({
    baseURL: process.env.BASE_URL ?? 'http://localhost:4567',
    timezoneId: 'UTC'
  })
  t.after(() => page.close())
  page.setDefaultTimeout(5000)
  // Friday January 1 belongs to ISO week 53 of the previous year.
  await page.clock.setFixedTime(new Date('2021-01-01T12:00:00Z'))
  await page.route('**/api/**', route => {
    const data = {
      '/api/recent_issues': [{ issue: { id: 1, subject: 'Example' }, activity: { id: 2, name: 'Review' } }],
      '/api/priority_entries': [],
      '/api/activities': { time_entry_activities: [] },
      '/api/time_entries': { total_count: 0, time_entries: [] }
    }
    return route.fulfill({ json: data[new URL(route.request().url()).pathname] ?? [] })
  })
  await page.goto('/report/' + path)
  await page.locator('.week-button').waitFor()
  await page.locator('.loading-overlay').waitFor({ state: 'detached' })
  return page
}

for (const path of ['2024/501', '2021/53', '2024/0', '2024/1.5', 'oops/1', '999999/1']) {
  test('replace invalid report URL ' + path, async t => {
    const page = await openReport(t, path)
    assert.equal(new URL(page.url()).pathname, '/report/2020/53')
    assert.equal(await page.locator('.header-year').innerText(), '2020')
    assert.equal(await page.locator('.week-button').innerText(), 'Week 53')
    assert.match(await page.getByRole('alert').innerText(), /Invalid year or week/)
  })
}

test('a valid week survives navigation across the ISO year boundary', async t => {
  const page = await openReport(t, '2015/53')
  assert.equal(await page.locator('.week-button').innerText(), 'Week 53')
  assert.equal(await page.getByRole('alert').count(), 0)
  await page.getByRole('button', { name: 'switch to next week' }).click()
  await page.waitForURL('**/report/2016/1')
  await page.goBack()
  await page.waitForURL('**/report/2015/53')
  await page.getByText('Week 53', { exact: true }).waitFor()
  assert.equal(await page.locator('.header-year').innerText(), '2015')
  await page.goForward()
  await page.waitForURL('**/report/2016/1')
  await page.getByText('Week 1', { exact: true }).waitFor()
  assert.equal(await page.locator('.header-year').innerText(), '2016')
})
