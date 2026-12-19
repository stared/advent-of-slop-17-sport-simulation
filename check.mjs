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
  const show = (name) => page.locator('#app nav').getByRole('button', { name, exact: true }).click()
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
    assert(await page.locator('[data-layer="Axis"]').isHidden())
    assert.equal(await page.getAttribute('[data-layer="Pelvic tilt"]', 'aria-pressed'), 'false')
    await shot('tree')
    await toggle('Pelvic tilt')
    await page.selectOption('#view', '2')
    await shot('wave')
    await toggle('Pelvic tilt')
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
    // Capture a playback frame without paused landmark labels.
    await page.evaluate(async () => {
      const { draw } = await import('./src/render.ts')
      const { pose } = await import('./src/model.ts')
      draw(document.querySelector('#overlay'), pose(0.015), 0.015, false)
    })
    await page.screenshot({ path: 'public/preview.png' })
    await style.evaluate((el) => el.remove())
    await page.reload()
    await page.waitForSelector('#body[data-engine]')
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
    if (name === 'Rau' || name === 'Body roll') {
      assert(await page.locator('#reach').isVisible())
      await page.locator('#reach').fill('0')
      assert.equal(await page.innerText('#reachVal'), '0%')
      await page.locator('#reach').fill('83')
    }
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
    // At the start the hips are travelling back from the right. The stroke should
    // show through the body and stop at the current position. The left
    // half of the old full loop would show an upcoming movement as well.
    const trails = page.getByRole('button', { name: 'Trails', exact: true })
    await page.goto(server.resolvedUrls.local[0] + '?figure=body-roll')
    await page.waitForSelector('#body[data-engine]')
    assert.equal(await trails.getAttribute('aria-pressed'), 'true')
    const bend = page.locator('#bend')
    assert.deepEqual(await page.locator('#stops button').allTextContents(), ['Curl', 'Ribs', 'Waist', 'Hips'])
    assert.equal(await page.innerText('#bendVal'), '45°')
    await bend.fill('90')
    assert.equal(await page.innerText('#bendVal'), '90°')
    await bend.fill('45')
    async function hipTrailWidth() {
      const png = await page.locator('section').screenshot()
      return page.evaluate(async (data) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        const canvas = document.createElement('canvas')
        const { width: w, height: h } = image
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image, 0, 0)
        const pixels = ctx.getImageData(0, 0, w, h).data
        const scale = Math.min(w / 2.04, h / 2.01)
        const { pose } = await import('./src/model.ts')
        const { y, z } = pose(0.015).hips
        const tip = w / 2 + z * scale
        const hipY = h / 2 + (0.866 - y) * scale
        let past = 0, future = 0
        for (let x = Math.floor(tip - 0.10 * scale); x < tip + 0.13 * scale; x++) {
          for (let y = Math.floor(hipY - 0.04 * scale); y < hipY + 0.04 * scale; y++) {
            const i = 4 * (y * w + x)
            const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
            if (r > b + 15 && b > g + 15) {
              if (x > tip) past++
              else if (x < tip - 6) future++ // Exclude the glowing position marker.
              break
            }
          }
        }
        return { past: past / scale, future: future / scale }
      }, png.toString('base64'))
    }
    for (const viewport of [{ width: 390, height: 850 }, { width: 1200, height: 630 }]) {
      await page.setViewportSize(viewport)
      const { past, future } = await hipTrailWidth()
      assert(past > 0.065, `Only ${past.toFixed(3)} m of the recent hip sweep is visible`)
      assert(future < 0.01, `The trail extends ${future.toFixed(3)} m into the next part of the wave`)
    }
    const { changes, depth } = await page.evaluate(async () => {
      const { lightAddition, lightAtDepth } = await import('./check-light.mjs')
      return { changes: lightAddition(), depth: lightAtDepth() }
    })
    for (const change of Object.values(changes)) {
      assert(change.lit > 100)
      assert.equal(change.dimmed, 0)
    }
    console.log('RGB channel changes after adding lights', changes)
    const [exposed, inside, behind, unobstructed] = depth
    assert(exposed > inside && inside > behind && behind > 0, String(depth))
    assert.equal(unobstructed, exposed)
    console.log('Light in front, inside, behind, and with the slab hidden', depth)
    // Only the paused labels live on the overlay. The tips are in 3D.
    const overlayInk = () => page.locator('#overlay').evaluate(async (canvas) => {
      await new Promise(requestAnimationFrame)
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
      let total = 0
      for (let i = 3; i < data.length; i += 4) if (data[i] > 128) total++
      return total
    })
    await page.click('#play')
    await page.waitForTimeout(200)
    const tips = await overlayInk()
    await page.click('#play')
    await page.waitForTimeout(100)
    assert((await overlayInk()) > tips + 200, 'Pause should label the points')
    await trails.click()
    assert.equal(await overlayInk(), 0)
    assert.deepEqual(await hipTrailWidth(), { past: 0, future: 0 })
    for (const phase of ['Curl', 'Ribs', 'Waist', 'Hips']) {
      await stop(phase)
      assert.equal(await page.textContent('#stops [aria-pressed=true]'), phase)
    }
    await bend.fill('55')
    await show('Rau')
    assert.equal(await page.innerText('#bendVal'), '90°')
    await show('Body roll')
    assert.equal(await page.innerText('#bendVal'), '55°')
    await show('Tree')
    assert.equal(await trails.getAttribute('aria-pressed'), 'false')
    await trails.click()
    const all = await overlayInk()
    await stop('Hips')
    const one = await overlayInk()
    assert(one > 0 && one < all / 2, 'The Hips stop should isolate the hip point')
    await show('Tilt')
    assert.equal(await trails.getAttribute('aria-pressed'), 'true')
    await page.selectOption('#view', '3')
    for (const [width, height] of [[1680, 580], [1200, 630], [901, 650], [768, 900], [390, 850], [320, 640]]) {
      await page.setViewportSize({ width, height })
      let layout
      for (const name of ['Roasted', 'Reverse Roasted', 'Tilt', 'Reverse Tilt']) {
        await show(name)
        assert.equal(await page.innerText('aside h2'), name)
        assert.equal(await page.innerText('nav [aria-pressed=true]'), name)
        assert.equal(await page.inputValue('#view'), '3')
        const boxes = await page.evaluate(() => {
          const elements = document.querySelectorAll('nav button, section, #play, #amplitude, #reach, #physics')
          return [...elements].map(el => {
            const { x, y, width, height } = el.getBoundingClientRect()
            return [x, y + scrollY, width, height]
          })
        })
        assert(await page.evaluate(() =>
          document.querySelector('nav').getBoundingClientRect().top >= document.querySelector('h1').getBoundingClientRect().bottom
        ))
        layout ??= boxes
        assert.deepEqual(boxes, layout, name + ' moved controls at ' + width)
        assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
        if (name === 'Reverse Roasted' && process.argv.includes('--layout'))
          await page.screenshot({ path: '/tmp/turn-menu-' + width + '.png', fullPage: true })
      }
    }
    await show('Rau')
    console.log('Verified hip trail visibility on mobile and desktop and manual layer choice.')
    await page.setViewportSize({ width: 390, height: 850 })
    await page.goto(server.resolvedUrls.local[0] + '?figure=body-roll&bend=90&t=2')
    await page.waitForSelector('#body[data-engine]')
    assert.equal(await page.innerText('#bendVal'), '90°')
    await page.locator('#delay').fill('8')
    await stop('Hips')
    assert.equal(await page.locator('#stops button').last().getAttribute('title'), 'Pause at 2.26 s')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const [figure, view, time] of [
      ['Roasted', 'front', 0],
      ['Tilt', 'side', 1.2],
      ['Reverse Roasted', 'top', 1],
      ['Reverse Tilt', 'front', 2.5],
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
      assert.equal(await trails.getAttribute('aria-pressed'), 'false')
      await page.click('#physics summary')
      await page.waitForFunction((x) => {
        const marker = document.querySelector('.marker')
        return marker && Math.abs(marker.transform.baseVal.getItem(0).matrix.e - x) < 0.001
      }, time * 60)
    }
    console.log('Verified paused review links for all eight movements.')
    // A manually selected camera survives a switch and the phase buttons
    // settle on the requested frame even if another move is in progress.
    await show('Rau')
    await stop('Curl')
    await page.waitForFunction(() => document.querySelector('#inertia').textContent.includes('kg') &&
      !document.querySelector('#inertia').textContent.includes(' to '))
    assert.equal(await page.inputValue('#view'), '1')
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play')
    await page.goto(server.resolvedUrls.local[0] + '?figure=snake&t=1')
    await page.waitForSelector('#body[data-engine]')
    await page.evaluate(async () => { window.testCamera = (await import('./src/render.ts')).camera })
    await show('Rau')
    await page.waitForFunction(() => window.testCamera.yaw < -0.05 && window.testCamera.yaw > -1.5)
    await show('Tilt')
    await page.waitForFunction(() => Math.abs(window.testCamera.yaw - 0.26) < 1e-6)
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play')
    await page.click('#play')
    await show('Body roll')
    await page.waitForFunction(() => Math.abs(window.testCamera.yaw + Math.PI / 2) < 1e-6)
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Pause')
    console.log('Verified phase selection, interrupted camera motion and playback state.')
  }
} finally {
  await browser.close()
  await server.close()
}
