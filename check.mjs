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
  async function checkGuides() {
    const shot = async (label) => {
      await page.waitForTimeout(80)
      await page.locator('section').screenshot({ path: '/tmp/guide-' + label + '.png' })
    }
    const toggle = (name) => page.getByRole('button', { name, exact: true }).click()
    await shot('roasted')
    await page.selectOption('#view', '3')
    await shot('roasted-top')
    await page.selectOption('#view', '0')
    await page.locator('#amplitude').fill('55')
    await shot('steep')
    await page.locator('#amplitude').fill('36')
    await toggle('Axis')
    await shot('body')
    await toggle('Body')
    await shot('spine')
    await page.selectOption('#view', '2')
    await shot('profile')
    await toggle('Body')
    await toggle('Axis')
    await shot('side')
    await show('Tilt')
    await shot('tilt')
    await page.locator('#amplitude').fill('0')
    await shot('upright')
    await page.locator('#amplitude').fill('36')
    await page.selectOption('#view', '1')
    await shot('front')
    await page.selectOption('#view', '3')
    await shot('top')
    await show('Tree')
    await shot('tree')
    await page.selectOption('#view', '2')
    await shot('wave')
    await show('Rau')
    await shot('rau')
    await show('Roasted')
  }
  if (process.argv.includes('--study')) {
    const body = page.getByRole('button', { name: 'Body', exact: true })
    await body.click()
    await page.selectOption('#view', '2')
    await capture('spine')
    await page.selectOption('#view', '0')
    await body.click()
  }
  if (process.argv.includes('--preview')) {
    // Photograph the live scene with the title legible even at thumbnail size.
    const trails = page.getByRole('button', { name: 'Trails', exact: true })
    await trails.click()
    const style = await page.addStyleTag({
      content: `
      advent-badge, #app > :is(nav, aside, .transport, #info) { display:none }
      #app { display:block; padding:0; background-position:0 0;
        background: radial-gradient(ellipse 52% 96% at 70% 50%, #202c49, #111629 54%, #090b14) }
      header { top:49%; left:9%; transform:translateY(-50%) }
      h1 { font-size:99px; line-height:1 }
      h1 i { display:block; font-size:172px; letter-spacing:-.06em }
      section { position:absolute; inset:0 0 0 39%; margin:0 }
    `,
    })
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await page.screenshot({ path: 'public/preview.png' })
    await style.evaluate((el) => el.remove())
    await trails.click()
  }
  if (process.argv.includes('--guides')) await checkGuides()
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
  for (const name of ['Roasted', 'Tilt', 'Body roll', 'Snake', 'Tree', 'Rau']) {
    await show(name)
    assert.equal(await page.innerText('aside h2'), name)
    console.log(name, await page.evaluate(() => document.body.scrollHeight))
  }
  if (process.argv.includes('--study')) {
    for (const figure of ['Tilt', 'Snake', 'Tree', 'Rau', 'Body roll']) {
      await show(figure)
      await page.click('#physics summary')
      // Reopening the graph replaces both SVGs on the details toggle.
      const chart = page.locator('#physics[open] .graph svg').first()
      await chart.waitFor({ state: 'visible' })
      const box = await chart.boundingBox()
      assert(box)
      for (let i = 0; i < 12; i++) {
        await page.mouse.click(box.x + (box.width * i) / 12 + 1, box.y + 22)
        await page.waitForTimeout(70)
        await page.locator('section').screenshot({ path: '/tmp/' + figure.split(' ')[0] + '-' + i + '.png' })
      }
      await page.click('#physics summary')
    }
  }
  await show('Snake')
  assert.deepEqual(await page.locator('#stops button').allTextContents(), ['Head', 'Ribs', 'Hips'])
  await stop('Head')
  await capture('snake')
  await show('Tree')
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
  await show('Tree')
  await stop('Hips')
  await capture('phone')
  assert(await page.evaluate(() => document.body.scrollWidth === 390))
  if (process.argv.includes('--review')) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const [figure, view, time] of [
      ['Roasted', 'front', 0],
      ['Tilt', 'side', 1.2],
      ['Snake', 'back', 1.4],
      ['Tree', 'back', 2],
      ['Rau', 'side', 2.6],
      ['Body roll', 'front', 0.35],
    ]) {
      const slug = figure.toLowerCase().replace(' ', '-')
      await page.goto(server.resolvedUrls.local[0] + `?figure=${slug}&view=${view}&t=${time}`)
      await page.waitForSelector('#body[data-engine]')
      assert.equal(await page.innerText('aside h2'), figure)
      assert.equal((await page.innerText('#view option:checked')).toLowerCase(), view)
      assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play')
      assert.equal(await page.inputValue('#speed'), '0.25')
      assert.equal(
        await page.getAttribute('.legend button:first-child', 'aria-pressed'),
        String(view !== 'back'),
      )
      assert.equal(await page.getAttribute('.legend button:nth-child(2)', 'aria-pressed'), 'false')
      await page.click('#physics summary')
      await page.waitForFunction((x) => {
        const marker = document.querySelector('.marker')
        return marker && Math.abs(marker.transform.baseVal.getItem(0).matrix.e - x) < 0.001
      }, time * 60)
    }
    console.log('Verified paused review links for all six figures.')
  }
} finally {
  await browser.close()
  await server.close()
}
