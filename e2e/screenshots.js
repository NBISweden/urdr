// Takes one full-page screenshot of every page in the running dev
// stack and writes them to the shots/ directory under stable names,
// so that successive runs are comparable.
//
// Run it through the compose service:
//
//     docker compose --profile screenshots run --rm screenshots
//
// Everything it does is set from the environment: BASE_URL, SHOTS_DIR,
// URDR_USER and URDR_PASSWORD (the mock's dev/dev by default), VIEWPORT
// as "1440x900", and EU_REPORT_MONTH as "2026/11", which defaults to
// last month.

const { chromium } = require('playwright')
const fs = require('fs')

const baseUrl = process.env.BASE_URL ?? 'http://localhost:4567'
const outDir = process.env.SHOTS_DIR ?? 'shots'

const size = (value, width, height) => {
  const [w, h] = (value ?? '').split('x').map(Number)
  return w > 0 && h > 0 ? { width: w, height: h } : { width, height }
}

const viewport = size(process.env.VIEWPORT, 1440, 900)

// The mock seeds a whole previous month and only part of this one, so
// last month is the one with a full grid to look at.
const now = new Date()
const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
const euMonth =
  process.env.EU_REPORT_MONTH ??
  `${lastMonth.getFullYear()}/${lastMonth.getMonth() + 1}`

const pages = [
  { name: 'report', path: '/report' },
  { name: 'absence', path: '/absence' },
  { name: 'vacation', path: '/vacation' },
  { name: 'help', path: '/help' },
  { name: 'eu-report', path: `/eu-report/${euMonth}` }
]

// The stack may still be starting up; Vite's first page load after a
// cold start is also slow, so be patient.
const waitForApp = async () => {
  const deadline = Date.now() + 120_000
  for (;;) {
    try {
      const response = await fetch(`${baseUrl}/login`)
      if (response.ok) return
    } catch {
      // Not up yet.
    }
    if (Date.now() > deadline) {
      throw new Error(`Gave up waiting for ${baseUrl}`)
    }
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
}

// A page is ready to shoot when the network has gone quiet and no
// loading overlay is left in the DOM.
const settle = async (page) => {
  await page.waitForLoadState('networkidle')
  await page
    .locator('.loading-overlay')
    .waitFor({ state: 'detached', timeout: 30_000 })
    .catch(() => {})
}

(async () => {
  await waitForApp()
  fs.mkdirSync(outDir, { recursive: true })

  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport })

  await page.goto(`${baseUrl}/login`)
  await settle(page)
  await page.screenshot({ path: `${outDir}/login.png`, fullPage: true })
  console.log('login.png')

  // Log in once; the session cookie then carries every other page.
  await page.fill('#username', process.env.URDR_USER ?? 'dev')
  await page.fill('#password', process.env.URDR_PASSWORD ?? 'dev')
  await page.click('.login-button')
  await page.waitForURL('**/report/**')

  for (const target of pages) {
    await page.goto(baseUrl + target.path)
    await settle(page)
    await page.screenshot({
      path: `${outDir}/${target.name}.png`,
      fullPage: true
    })
    console.log(`${target.name}.png`)
  }

  await browser.close()
})()
