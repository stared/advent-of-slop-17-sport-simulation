import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({ server: { port: 5197, open: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(2500)
  page.on('pageerror', (err) => {
    throw err
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#m1:not(:empty)')
  await page.evaluate(() => document.fonts.ready)
  if (process.argv.includes('--preview')) await page.screenshot({ path: 'public/preview.png' })
  await page.locator('#reach').press('Home')
  await page.waitForTimeout(100)
  const folded = Number(await page.innerText('#m1'))
  await page.locator('#reach').press('End')
  await page.waitForTimeout(100)
  assert(Number(await page.innerText('#m1')) > folded)
  await page.click('#defaults')
  for (const button of await page.locator('#app nav button').all()) {
    await button.click()
    await page.waitForTimeout(100)
    console.log(
      await page.innerText('h2:first-of-type >> nth=0'),
      await page.evaluate(() => document.body.scrollHeight),
      await page.innerText('#m2'),
    )
    assert(Number.isFinite(Number(await page.innerText('#m2'))))
  }
  const show = name => page.locator('#app nav button').filter({hasText:name}).click()
  const stop = name => page.locator('#stops button').filter({hasText:name}).click()
  const snapshots = process.argv.includes('--study')
  async function capture(name) {
    await page.waitForTimeout(70)
    if(snapshots) await page.screenshot({path:'/tmp/zouk-'+name+'.png',fullPage:true})
  }
  await show('Snake')
  assert.deepEqual(await page.locator('#stops button').allTextContents(),['Head','Ribs','Hips'])
  await stop('Head')
  await capture('snake')
  assert.equal(await page.inputValue('#seek'),'250')
  await show('Drzewo')
  assert.deepEqual(await page.locator('#stops button').allTextContents(),['Hips','Ribs','Head'])
  await capture('tree')
  assert.equal(await page.textContent('#stops [aria-pressed=true]'),'Hips')
  await stop('Head')
  await capture('delayed')
  assert.equal(await page.inputValue('#seek'),'600')
  await page.locator('#delay').press('Home')
  await page.waitForFunction(()=>document.querySelector('#seek').value==='250')
  await page.click('#defaults')
  await show('Rau')
  assert.equal(await page.textContent('.views .active'),'Side')
  for(const name of ['Drive','Catch','Curl','Rise']){
    await stop(name)
    await capture(name)
    assert.equal(await page.getAttribute('#play','aria-label'),'Play')
  }
  await page.click('.legend button:last-child')
  assert.equal(await page.getAttribute('.legend button:last-child', 'aria-pressed'), 'false')
  for (const b of await page.locator('.views button').all()) await b.click()
  await page.click('#play')
  await page.waitForTimeout(500)
  await page.click('#play')
  assert((await page.inputValue('#seek')) > 50)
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
