import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({ server: { port: 5197, open: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4000)
  page.on('pageerror', (err) => {
    throw err
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#body[data-engine]')
  await page.evaluate(() => document.fonts.ready)
  const show = (name) => page.locator('#app nav button').filter({ hasText: name }).click()
  const stop = (name) => page.locator('#stops button').filter({ hasText: name }).click()
  async function capture(name) {
    await page.waitForTimeout(100)
    if (process.argv.includes('--study'))
      await page.screenshot({ path: '/tmp/zouk-' + name + '.png', fullPage: true })
  }
  await capture('start')
  if (process.argv.includes('--preview')) await page.screenshot({ path: 'public/preview.png' })
  await page.click('#physics summary')
  await page.waitForSelector('#inertia')
  await page.locator('#reach').press('Home')
  await page.waitForTimeout(80)
  const folded = parseFloat(await page.innerText('#inertia'))
  await page.locator('#reach').press('End')
  await page.waitForTimeout(80)
  assert(parseFloat(await page.innerText('#inertia')) > folded)
  await page.locator('#reach').fill('83')
  await page.click('.graph svg')
  await capture('physics')
  assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play')
  if (process.argv.includes('--study')) {
    const box = await page.locator('.graph svg').first().boundingBox()
    for (let i = 0; i < 12; i++) {
      await page.mouse.click(box.x + (box.width * i) / 12 + 1, box.y + 22)
      await page.waitForTimeout(80)
      await page.locator('section').screenshot({ path: '/tmp/review-' + i + '.png' })
    }
  }
  await page.click('#physics summary')
  for (const name of ['Roasted', 'Tilt', 'Body roll', 'Snake', 'Drzewo', 'Rau']) {
    await show(name)
    assert.equal(await page.innerText('aside h2'), name)
    console.log(name, await page.evaluate(() => document.body.scrollHeight))
  }
  await show('Snake')
  assert.deepEqual(await page.locator('#stops button').allTextContents(), ['Head', 'Ribs', 'Hips'])
  await stop('Head')
  await capture('snake')
  await show('Drzewo')
  assert.deepEqual(await page.locator('#stops button').allTextContents(), ['Hips', 'Ribs', 'Head'])
  await capture('tree')
  assert.equal(await page.textContent('#stops [aria-pressed=true]'), 'Hips')
  await stop('Head')
  await capture('delayed')
  await page.locator('#delay').press('Home')
  await page.waitForFunction(() => document.querySelector('#delayVal').textContent === '0.0 s')
  await page.locator('#delay').fill('14')
  await show('Rau')
  assert.equal(await page.inputValue('#view'), '2')
  for (const name of ['Drive', 'Catch', 'Curl', 'Rise']) {
    await stop(name)
    await capture(name)
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play')
  }
  await page.click('.legend button:last-child')
  assert.equal(await page.getAttribute('.legend button:last-child', 'aria-pressed'), 'false')
  for (const v of ['0', '1', '2', '3']) await page.selectOption('#view', v)
  await page.click('#play')
  await page.waitForTimeout(500)
  await page.click('#play')
  await page.click('#info')
  await page.click('#close')
  await page.setViewportSize({ width: 390, height: 850 })
  await page.click('.legend button:last-child')
  await show('Drzewo')
  await stop('Hips')
  await capture('phone')
  assert(await page.evaluate(() => document.body.scrollWidth === 390))
} finally {
  await browser.close()
  await server.close()
}
