import { chromium } from 'playwright'
const routes = process.argv.slice(2)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
for (const route of routes) {
  const name = route.replace(/[^a-z0-9]+/gi, '_') || 'home'
  try {
    const res = await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle', timeout: 45000 })
    await page.waitForTimeout(2500)
    await page.screenshot({ path: `../_meta/screens/${name}.png` })
    console.log(`${res?.status()} ${route}`)
  } catch (e) { console.log(`FAIL ${route}: ${e.message.split('\n')[0]}`) }
}
await browser.close()
