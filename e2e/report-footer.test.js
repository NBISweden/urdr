// After building frontend, run "node --test report-footer.test.js" in e2e.
// Serve the build and a long report in memory, without a Redmine session.
const assert = require('node:assert/strict')
const path = require('node:path')
const test = require('node:test')
const { chromium } = require('playwright')

const dist = path.join(__dirname, '../frontend/dist')
const activity = { id: 1, name: 'Development' }
const project = { id: 1, name: 'Test' }
const responses = {
  activities: { time_entry_activities: [activity] },
  priority_entries: [],
  recent_issues: Array.from({ length: 30 }, (_, i) => ({
    issue: { id: i + 1, subject: 'Task ' + i, project },
    activity,
    custom_name: '',
    is_hidden: false
  })),
  time_entries: { time_entries: [], total_count: 0 }
}

test('report totals stay above the footer while scrolling and resizing', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.addInitScript(() => localStorage.setItem('user', '{"login":"demo"}'))
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url())
    if (pathname.includes('/api/')) {
      const json = responses[path.basename(pathname)]
      return json ? route.fulfill({ json }) : route.abort()
    }
    if (pathname.startsWith('/report/')) {
      return route.fulfill({ path: path.join(dist, 'index.html') })
    }
    if (/^\/assets\/[\w.-]+$/.test(pathname)) {
      return route.fulfill({ path: path.join(dist, pathname) })
    }
    return route.abort()
  })
  await page.goto('http://urdr.test/report/2026/12')
  const cells = page.locator('.comment-container input.cell:not([readonly])')
  await cells.nth(100).waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)

  const checkFooter = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.scrollTo({ top: 480, behavior: 'instant' }))
    await page.waitForFunction(() => {
      const footer = document.querySelector('.footer').getBoundingClientRect()
      const total = document.querySelector('.total-row').getBoundingClientRect()
      return window.scrollY > 0 && Math.abs(footer.bottom - window.innerHeight) < 1 &&
        Math.abs(total.bottom - footer.top) < 1
    }, null, { timeout: 3000 })
    for (const selector of ['.quick-add input', '.save-button']) {
      const box = await page.locator(selector).boundingBox()
      assert.ok(box && box.y >= 0 && box.y + box.height <= height, selector)
    }
  }

  await checkFooter(1100, 590)
  await cells.first().fill('2')
  await page.waitForSelector('.unsaved-alert')
  await checkFooter(1100, 590)
  await checkFooter(1100, 800)
  await checkFooter(600, 800)

  // A stacked footer would cover the inputs on a short landscape screen.
  await page.setViewportSize({ width: 640, height: 400 })
  await page.waitForFunction(() => {
    const total = document.querySelector('.total-row').getBoundingClientRect()
    return Math.abs(total.bottom - window.innerHeight) < 1
  }, null, { timeout: 3000 })
  await page.locator('.save-button').scrollIntoViewIfNeeded()
  await page.locator('.save-button').click({ trial: true })
})
