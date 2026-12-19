// Capture the same WebGL mesh and the same poses as the live simulation.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const site = process.env.VITE_SITE_URL || 'https://p.migdal.pl/advent-of-slop-17-sport-simulation'
const studies = [
  [
    'Roasted',
    [0, 0.5, 1, 1.65, 2.4, 3.25],
    'Does the waist keep its volume as the chest turns around the diagonal? Look at the shoulders, wrists and neck when one arm rises.',
    'Follow a supporting foot into the next step. Do the knee and hip track the pivot as the upper body turns?',
  ],
  [
    'Tilt',
    [0, 0.55, 1.2, 1.85, 2.5, 3.2],
    'Look at the short side of the waist. Does the rib cage have enough room above the pelvis? Check the neck and the raised shoulder.',
    'Watch the head travel forward with the lower shoulder. In profile, does the low hand reach ahead as the high arm opens back?',
  ],
  [
    'Snake',
    [0.4, 1, 1.4, 1.72, 2.4, 3.4],
    'Check the contours on both sides of the sacrum, especially at 1.4 and 3.4 seconds when the hips pass through centre.',
    'The head leads, then the ribs and pelvis follow. Does the bend travel continuously into the weight shift?',
  ],
  [
    'Tree',
    [0, 0.5, 1, 1.68, 2, 2.4],
    'Check the transition from the back into the hips at 0 and 2 seconds. Does the waist stay continuous on the shorter side?',
    'The pelvis leads the ribs and head. Check the sequence from the supporting leg into the pelvis and whether the head follows naturally.',
  ],
  [
    'Rau',
    [0, 0.55, 1.1, 1.75, 2.85, 3.4],
    'Check the hip crease, abdomen and rib cage in profile during the curl. Inspect the chin, elbows and wrists as the torso folds.',
    'Check that both forefeet stay in place. Between 1.1 and 1.75 seconds, does the chest continue forward as the hips start back?',
  ],
  [
    'Body roll',
    [0.38, 0.92, 1.65, 1.92, 2.38, 3.2],
    'Inspect the chest and abdomen from the side as the rib cage draws back. Check the curve at the lower back and the neck.',
    'Follow the curve down the spine. Does the chest draw back as the waist and hips come forward? Check how the knees absorb the transfer.',
  ],
  [
    'Reverse Roasted',
    [0, 0.5, 1, 1.65, 2.4, 3.25],
    'Compare the same times on page 1. The low shoulder now comes forward and the ribs open before folding.',
    'Follow the change of support from the right foot. Does the gaze cross to the other shoulder as the body turns around the diagonal?',
  ],
  [
    'Reverse Tilt',
    [0, 0.55, 1.2, 1.85, 2.5, 3.2],
    'Compare page 2. The same side of the waist stays short as the lean travels in the opposite direction.',
    'The low shoulder sweeps backward with the head. Follow the hand on that side and compare it with the higher arm reaching forward.',
  ],
]

const server = await createServer({ server: { port: 5198, open: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 1040 }, reducedMotion: 'reduce' })
  page.on('pageerror', (err) => {
    throw err
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#body[data-engine]')
  await page.addStyleTag({
    content: `
    @page {size:1360px 1040px; margin:0}
    body {background:#fff; color:#142039; print-color-adjust:exact; -webkit-print-color-adjust:exact}
    #app,advent-badge{display:none!important}
    article {width:1360px;height:1040px;padding:35px 44px; break-after:page}
    article:last-child{break-after:auto}
    .mast,.title,.notes {display:flex;justify-content:space-between;align-items:baseline}
    .mast {color:#46556e;font-size:17px;border-bottom:1px solid #bec9d8;padding-bottom:10px}
    .title {margin:13px 0 15px}
    .name {font:500 50px/1 'Fraunces Variable'}
    .grid {display:grid;grid-template-columns:120px repeat(6,192px);background:#0d1426;align-items:center;color:#fff}
    .grid span {text-align:center;line-height:36px;font-weight:600;color:#fbd09a}
    .grid b {text-align:center;font-size:17px;font-weight:500;line-height:1.55}
    img {display:block;width:192px}
    .notes {gap:44px;margin:17px 0}
    .notes p {flex:1;color:#253652;font-size:17px;line-height:1.45}
    strong {display:block;font:500 23px/1.5 'Fraunces Variable'}
    .foot {border-top:1px solid #bec9d8;padding-top:10px;color:#42516d;font-size:15px}
  `,
  })
  await page.evaluate(
    async ({ studies, site }) => {
      const { pose, settings, period } = await import('./src/model.ts')
      const { makeDancer } = await import('./src/dancer.ts')
      const canvas = document.createElement('canvas'),
        draw = await makeDancer(canvas)
      const panel = document.createElement('canvas'),
        ctx = panel.getContext('2d')
      for (const [figure, [name, times, shape, motion]] of studies.entries()) {
        settings.bend = figure === 5 ? 45 : 90
        settings.reverse = name.startsWith('Reverse ')
        settings.figure = settings.reverse ? figure - 6 : figure
        const slug = name.toLowerCase().replace(' ', '-')
        const sheet = document.createElement('article')
        sheet.innerHTML = `
        <div class="mast">Physics of Zouk · Anatomy review sheets<span>For review &nbsp; / &nbsp; ${figure + 1} of ${studies.length}</span></div>
        <div class="title"><div class="name">${name}</div><div>Open a frame to inspect it in 3D. Use ← and → to step by 0.05 s or press Play for quarter speed.</div></div>
        <div class="grid"><span>Time</span>${times.map((t) => '<span>' + t.toFixed(2) + ' s</span>').join('')}</div>
        <div class="notes"><p><strong>Body shape</strong>${shape}</p><p><strong>Movement</strong>${motion}</p></div>
        <div class="foot">Four-second model loop at default settings. Blue points trace the model spine. The rear detail follows the pelvis. Please record the time, view and suggested correction.</div>`
        const grid = sheet.querySelector('.grid')
        for (const [view, label, yaw] of [
          ['front', 'Front', 0],
          ['side', 'Side', -Math.PI / 2],
          ['back', 'Rear<br>detail', Math.PI],
        ]) {
          grid.insertAdjacentHTML('beforeend', '<b>' + label + '</b>')
          const detail = view === 'back'
          const w = 384,
            h = detail ? 320 : 476
          panel.width = w
          panel.height = h
          for (const second of times) {
            const t = second / period,
              p = pose(t)
            const right = p.head.clone().set(Math.cos(yaw), 0, -Math.sin(yaw))
            const up = p.head.clone().set(0, 1, 0)
            const center = detail
              ? p.pivot.clone().addScaledVector(up, 0.04)
              : up.clone().multiplyScalar(0.92)
            draw(
              p,
              w,
              h,
              detail ? 585 : 221,
              right,
              up,
              center,
              t,
              { Body: true, Spine: !detail, Axis: false, 'Pelvic tilt': false, Trails: false },
            )
            ctx.fillStyle = '#0d1426'
            ctx.fillRect(0, 0, w, h)
            ctx.drawImage(canvas, 0, 0, w, h)
            const link = document.createElement('a')
            link.href = site + '/?figure=' + slug + '&view=' + view + '&t=' + second
            const img = new Image()
            img.src = panel.toDataURL('image/jpeg', 0.91)
            img.alt = name + ' ' + view + ' at ' + second + ' s'
            link.append(img)
            grid.append(link)
          }
        }
        document.body.append(sheet)
      }
      await Promise.all([...document.querySelectorAll('article img')].map((img) => img.decode()))
      await document.fonts.ready
    },
    { studies, site },
  )
  const sheets = page.locator('article')
  assert.equal(await sheets.count(), studies.length)
  for (const sheet of await sheets.all()) {
    assert.equal(await sheet.locator('a').count(), 18)
    assert(await sheet.evaluate((el) => el.scrollHeight <= el.clientHeight))
  }
  await page.pdf({ path: 'public/review.pdf', preferCSSPageSize: true, printBackground: true })
  console.log('Eight review sheets with 144 links to paused poses.')
} finally {
  await browser.close()
  await server.close()
}
