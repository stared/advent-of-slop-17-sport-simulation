import '@fontsource-variable/manrope'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import './style.css'
import { measure, period, pose, settings } from './model'
import { camera, draw, layers, trace } from './render'

const studies = [
  [
    'Roasted',
    'Rotisserie turn',
    'The chest turns around a tilted axis that stays fixed in the room. Watch the shoulders circle while the head stays close to the axis.',
    'M6 32L34 4 M11 13C20 4 41 25 31 31C22 38 3 19 11 13Z',
  ],
  [
    'Tilt',
    'Travelling inclination',
    'The spine keeps its lean relative to the hips. As the hips turn, the head sweeps a wide circle around the vertical axis.',
    'M20 3V37 M20 34L34 10 M4 10A16 5 0 1 0 36 10A16 5 0 1 0 4 10',
  ],
  [
    'Snake',
    'Descending side wave',
    'A sideways bend travels from neck to pelvis. Compare the direction of the upper spine with the lower spine as the wave passes.',
    'M28 4C-8 12 48 28 12 36',
  ],
  [
    'Drzewo',
    'Rising side wave',
    'In this interpretation the lower spine moves first. Follow the bend upward as each section changes direction in turn.',
    'M20 37V23Q19 16 7 11 M20 25Q20 15 34 9 M20 20Q15 10 21 3',
  ],
  [
    'Raul',
    'Spiral wave',
    'This interpretation combines a rising side bend with a forward bend a quarter cycle apart. Look down from above to see the spiral.',
    'M22 37C-20 23 54 18 27 9C10 2 3 18 20 19S44 6 18 3',
  ],
  [
    'Body roll',
    'Descending front wave',
    'The bend passes from the upper spine toward the pelvis. In profile, watch the chest retreat while the lower back is still moving forward.',
    'M3 22C11 -17 24 58 37 17',
  ],
]
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const wave =
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6">' +
  Array.from(
    { length: 6 },
    (_, i) =>
      `<path d="M${3 + i * 3} 38C${13 + i * 3} ${38 - i * 5} ${21 + i * 3} ${10 + i * 5} ${30 + i * 3} 10"/>`,
  ).join('') +
  '</svg>'
const slider = (id: string, name: string, min: number, max: number, value: number) =>
  `<label>${name}<output id="${id}Val"></output></label><input aria-label="${name}" type="range" id="${id}" min="${min}" max="${max}" value="${value}">`
$('#app').innerHTML = `
<header>${wave}<h1>Physics of <i>Zouk</i></h1><button id="info">${icon('M12 11v6 M12 7v.2 M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0')} About the model</button></header>
<div class="layout">
<nav><h3>Movements</h3>${studies.map(([name, , , path], i) => `${i === 0 ? '<small>Rotations</small>' : i === 2 ? '<small>Waves</small>' : ''}<button><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"><path d="${path}"/></svg>${name}<b>›</b></button>`).join('')}</nav>
<section>
<canvas aria-label="Animated 3D dancer. Drag to orbit and scroll to zoom."></canvas>
<div class="views">${['3D', 'Front', 'Side', 'Top'].map((x) => `<button>${x}</button>`).join('')}</div>
<button id="reset" title="Reset camera" aria-label="Reset camera">${icon('M4 10a8 8 0 1 1 1 7 M4 4v6h6')}</button>
<div class="legend">${Object.keys(layers)
  .map(
    (l, i) =>
      `<button style="--key:${['#ffcc6c', '#62efda', '#ff99be', '#92bbff'][i]}" aria-pressed="true"><em></em>${l}</button>`,
  )
  .join('')}</div>
</section>
<aside><h3 id="count"></h3><h2></h2><i id="subtitle"></i><p id="notes"></p>
<div class="readings">${['Lean', 'Inertia', 'Torque'].map((l, i) => `<div>${l}<strong id="m${i}"></strong>${['deg', 'kg·m²', 'N·m'][i]}</div>`).join('')}</div>
<h3>Parameters<button id="defaults">Reset</button></h3>
${slider('amplitude', 'Bend angle', 0, 55, 36)}
${slider('reach', 'Arm reach', 0, 100, 83)}
<div id="delay">${slider('lag', 'Wave delay', 0, 100, 65)}</div>
</aside>
</div>
<footer><button id="play"></button><span id="time"></span><input id="seek" aria-label="Cycle position" type="range" min="0" max="1000" value="0"><div class="speeds" aria-label="Playback speed">${[0.25, 0.5, 1, 1.5].map((x) => `<button>${x}×</button>`).join('')}</div></footer>
<dialog><button id="close" aria-label="Close">×</button><h2>About the model</h2>
<p>These are looping movement studies inspired by <a href="https://youtu.be/ITRCYkFMqfk">Evelyn & Xandy</a> and Pati & Luke’s <a href="https://youtu.be/TkGseQXCOOw">Organic Flow</a> and <a href="https://youtu.be/LyWCDFwKzdU">Breathe Me</a>. Poses are generated, with no tracking data. Drzewo and Raul are provisional interpretations.</p>
<p>Drag to orbit, scroll to zoom, or use the camera presets. Hide Body with Trails on to compare ten spine positions. Gold crossbars mark hips and shoulders. The short gold pointer faces forward from the chest.</p>
<p>The gold chain follows 16 segments from the sacrum to the base of the skull. Lean measures the line from sacrum to upper chest against vertical. Bend angle sets the peak local inclination. Wave delay is the fraction of a cycle between the ends of the spine.</p>
<p>Mint marks the chosen measurement axis through the sacrum. For waves it’s a reference for bending or twisting, since each segment moves differently. Pink traces the wrists and head over one cycle.</p>
<p>Inertia is Σ m r² with perpendicular distance r to that axis. Net torque is the component of Σ r × m a along it, using 3D position vectors from the sacrum and numerical accelerations. Positive follows the right-hand rule around the arrow. Try extending the arms in Roasted at a paused frame.</p>
<p>The model prescribes motion over four seconds. Playback speed changes viewing time only. Point masses represent the trunk (24.8 kg), head (4.6 kg) and arms (3.3 kg each). Estimates exclude legs, segment thickness, partner forces as separate inputs and floor contact. Feet pivot schematically. These values cannot tell you muscle effort or joint loads.</p></dialog>`
const canvas = $('canvas') as HTMLCanvasElement
let t = 0.045,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  speed = 1,
  dirty = true
function buttons(selector: string, action: (i: number) => void) {
  const list = document.querySelectorAll<HTMLButtonElement>(selector + ' button')
  return (selected: number) => {
    list.forEach((b, i) => {
      b.classList.toggle('active', i === selected)
      b.setAttribute('aria-pressed', String(i === selected))
      b.onclick = () => action(i)
    })
  }
}
function view(i: number) {
  Object.assign(camera, { yaw: [-0.32, 0, -Math.PI / 2, 0][i], pitch: [0.22, 0, 0, Math.PI / 2][i], zoom: 1 })
  views(i)
  dirty = true
}
const views = buttons('.views', view)
function choose(i: number) {
  settings.figure = i
  const [name, subtitle, description] = studies[i]!
  $('h2').textContent = name!
  $('#count').textContent = 'Figure 0' + (i + 1) + ' / 06'
  $('#subtitle').textContent = subtitle!
  $('#notes').textContent = description!
  $('#delay').hidden = i < 2
  movements(i)
  view(i === 5 ? 2 : 0)
  trace()
}
const movements = buttons('#app nav', choose)
choose(0)
const speeds = buttons('.speeds', (i) => {
  speed = [0.25, 0.5, 1, 1.5][i]!
  speeds(i)
})
speeds(2)
document.querySelectorAll<HTMLButtonElement>('.legend button').forEach(
  (b) =>
    (b.onclick = () => {
      const key = b.textContent as keyof typeof layers
      layers[key] = !layers[key]
      b.setAttribute('aria-pressed', String(layers[key]))
      dirty = true
    }),
)
function fill(el: HTMLInputElement) {
  el.style.setProperty('--pos', (100 * Number(el.value)) / Number(el.max) + '%')
}
for (const id of ['amplitude', 'reach', 'lag'] as const) {
  const el = $<HTMLInputElement>('#' + id)
  const update = () => {
    settings[id] = +el.value / (id === 'amplitude' ? 1 : 100)
    $('#' + id + 'Val').textContent = el.value + (id === 'amplitude' ? '°' : '%')
    fill(el)
    trace()
    dirty = true
  }
  el.oninput = update
  update()
}
$('#defaults').onclick = () =>
  document.querySelectorAll<HTMLInputElement>('aside input').forEach((el) => {
    el.value = el.defaultValue
    el.dispatchEvent(new Event('input'))
  })
$('#reset').onclick = () => view(0)
$('#info').onclick = () => $<HTMLDialogElement>('dialog').showModal()
$('#close').onclick = () => $<HTMLDialogElement>('dialog').close()
let last = [0, 0]
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  last = [e.clientX, e.clientY]
}
canvas.onpointermove = (e) => {
  if (!canvas.hasPointerCapture(e.pointerId)) return
  camera.yaw -= (e.clientX - last[0]!) * 0.009
  camera.pitch = Math.max(-0.45, Math.min(Math.PI / 2, camera.pitch + (e.clientY - last[1]!) * 0.009))
  last = [e.clientX, e.clientY]
  views(-1)
  dirty = true
}
canvas.onwheel = (e) => {
  e.preventDefault()
  camera.zoom = Math.max(0.6, Math.min(2, camera.zoom * Math.exp(-e.deltaY * 0.001)))
  dirty = true
}
const seek = $<HTMLInputElement>('#seek')
function play(on: boolean) {
  playing = on
  $('#play').innerHTML = on ? '<span>❚❚</span>' : '▶'
  $('#play').setAttribute('aria-label', on ? 'Pause' : 'Play')
}
play(playing)
$('#play').onclick = () => play(!playing)
seek.oninput = () => {
  play(false)
  t = +seek.value / 1000
  dirty = true
}
window.onkeydown = (e) => {
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault()
    play(!playing)
  }
}
new ResizeObserver(() => (dirty = true)).observe(canvas)
let prev = performance.now()
function tick(now: number) {
  if (playing) t = (t + (Math.min(now - prev, 100) * speed) / 1000 / period) % 1
  prev = now
  if (playing || dirty) {
    const p = pose(t),
      m = measure(p, t)
    draw(canvas, p, t)
    ;[m.tilt, m.inertia, m.torque].forEach((value, i) => ($('#m' + i).textContent = value.toFixed(1)))
    $('#time').textContent = (t * period).toFixed(2) + ' / 4.00 s'
    seek.value = String(t * 1000)
    fill(seek)
    dirty = false
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
