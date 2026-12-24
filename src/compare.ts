import '@fontsource-variable/manrope'
import { Vector3 } from 'three'
import { makeDancer } from './dancer'
import { period, pose, settings } from './model'

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const bend = $<HTMLInputElement>('#bend')
const time = $<HTMLInputElement>('#time')
const speed = $<HTMLSelectElement>('select')
const toggle = $('#toggle')
const right = new Vector3(0, 0, 1)
const up = new Vector3(0, 1, 0)
const centre = new Vector3(0, 0.92, 0.14)
const layers = { Body: true, Spine: true, Axis: false, Trails: false, 'Pelvic tilt': false }
const panels = Array.from(document.querySelectorAll('article'), (article, i) => ({
  eight: i === 1,
  canvas: article.querySelector('canvas')!,
  path: article.querySelector('path')!,
  dot: article.querySelector('circle')!,
}))
let seconds = 0
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let dirty = true

// Both panels use the same metre-to-pixel scale and origin.
const xy = (hips: Vector3) => [hips.z * 540, (0.8 - hips.y) * 540] as const
function update(figure: number) {
  settings.figure = figure
  settings.bend = Number(bend.value)
  $('#angle').textContent = bend.value + '°'
  $('#rau').setAttribute('aria-pressed', String(figure === 4))
  $('#roll').setAttribute('aria-pressed', String(figure === 5))
  for (const panel of panels) {
    settings.eight = panel.eight
    const points = Array.from({ length: 160 }, (_, i) => xy(pose(i / 160).hips))
    panel.path.setAttribute('d', 'M' + points.join('L') + 'Z')
  }
  dirty = true
}

function play(on: boolean) {
  playing = on
  toggle.textContent = on ? 'Pause' : 'Play'
}
toggle.onclick = () => play(!playing)
time.oninput = () => {
  play(false)
  seconds = Number(time.value)
  dirty = true
}
$('#rau').onclick = () => update(4)
$('#roll').onclick = () => update(5)
bend.oninput = () => update(settings.figure)
new ResizeObserver(() => { dirty = true }).observe(panels[0]!.canvas)

async function start() {
  const dancers = await Promise.all(panels.map(panel => makeDancer(panel.canvas)))
  let last = performance.now()
  function tick(now: number) {
    if (playing) seconds = (seconds + Math.min(100, now - last) * Number(speed.value) / 1000) % period
    last = now
    if (dirty || playing) {
      time.value = String(seconds)
      $('#clock').textContent = seconds.toFixed(2) + ' s'
      panels.forEach(({ canvas, dot, eight }, i) => {
        settings.eight = eight
        const p = pose(seconds / period)
        const [x, y] = xy(p.hips)
        dot.setAttribute('cx', String(x))
        dot.setAttribute('cy', String(y))
        const size = canvas.clientWidth
        dancers[i]!(p, size, size, size / 2, right, up, centre, seconds / period, layers)
      })
      dirty = false
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
play(playing)
update(location.hash === '#roll' ? 5 : 4)
start().catch(() => { $('section').textContent = 'The comparison needs WebGL. See the matched poses below.' })
