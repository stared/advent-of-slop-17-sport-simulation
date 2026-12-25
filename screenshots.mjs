import { chromium } from 'playwright'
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
  if (process.argv.includes('--preview')) {
    // Photograph the live scene with the title legible even at thumbnail size.
    const trails = page.getByRole('button', { name: 'Trails', exact: true })
    await trails.click()
    await page.addStyleTag({
      content: `
      advent-badge, #app > :is(nav, aside, .playback, .credits) { display:none }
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
  } else {
    for (const figure of ['roasted', 'reverse-roasted', 'tilt', 'reverse-tilt', 'snake', 'tree', 'rau', 'body-roll']) {
      for (let frame = 0; frame < 12; frame++) {
        const t = frame / 3
        await page.goto(server.resolvedUrls.local[0] + '?figure=' + figure + '&t=' + t)
        await page.waitForSelector('#body[data-engine]')
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        await page.locator('section').screenshot({ path: '/tmp/zouk-' + figure + '-' + frame + '.png' })
      }
    }
  }
} finally {
  await browser.close()
  await server.close()
}
