import '@fontsource-variable/manrope'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import './style.css'
import { measure, period, pose, settings, ribFraction, sideDelay } from './model'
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
    'Side wave · head first',
    'The hips follow the head. Pick a point to pause as it reaches the right in Front view.',
    'M28 4C-8 12 48 28 12 36',
  ],
  [
    'Drzewo',
    'Tree · hips first',
    'The head follows the hips. Pick a point to pause as it reaches the right in Front view.',
    'M20 37V23Q19 16 7 11 M20 25Q20 15 34 9 M20 20Q15 10 21 3',
  ],
  [
    'Rau',
    'In place · side view',
    'The hips lead. As they move back, the chest catches up. Pause at any stage.',
    'M9 34C4 19 14 4 25 6S38 24 24 25Q15 25 15 15 M9 34L4 29 M9 34L13 28',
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
<aside>
<div class="summary"><h3 id="count"></h3><h2></h2><i id="subtitle"></i><p id="notes"></p></div>
<div id="stops" role="group" aria-label="Pause at a movement phase" hidden></div>
<div class="controls">
<div class="readings">${['Lean', 'Inertia', 'Torque'].map((l, i) => `<div>${l}<strong id="m${i}"></strong>${['deg', 'kg·m²', 'N·m'][i]}</div>`).join('')}</div>
<h3>Parameters<button id="defaults">Reset</button></h3>
<div id="bend">${slider('amplitude', 'Bend angle', 0, 55, 36)}</div>
<div id="sway">${slider('shift', 'Side shift', 0, 18, 15)}</div>
<div id="scale">${slider('size', 'Motion size', 0, 100, 100)}</div>
${slider('reach', 'Arm reach', 0, 100, 83)}
<div id="rollDelay">${slider('lag', 'Wave delay', 0, 100, 65)}</div>
<div id="sideDelay">${slider('delay', 'Head–hip delay', 0, 18, 14)}</div>
<p id="tutorial">Elástico adds travelling steps. <a href="https://www.youtube.com/watch?v=LDC2pP3eJts&amp;t=432s" target="_blank" rel="noopener">Watch Rau at 7:12 ↗</a></p>
</div>
</aside>
</div>
<footer><button id="play"></button><span id="time"></span><input id="seek" aria-label="Cycle position" type="range" min="0" max="1000" value="0"><div class="speeds" aria-label="Playback speed">${[0.25, 0.5, 1, 1.5].map((x) => `<button>${x}×</button>`).join('')}</div></footer>
<dialog><button id="close" aria-label="Close">×</button><h2>About the model</h2>
<p>These are looping movement studies inspired by <a href="https://youtu.be/ITRCYkFMqfk">Evelyn & Xandy</a> and Pati & Luke’s <a href="https://youtu.be/TkGseQXCOOw">Organic Flow</a> and <a href="https://youtu.be/LyWCDFwKzdU">Breathe Me</a>. Each study isolates one movement. The poses and timing are illustrative, with no motion tracking.</p>
<p>Snake and Drzewo (Pati &amp; Luke’s “tree”) use the same sideways path in opposite timing order. Side shift sets how far each point moves from centre. Set the delay to zero to move the hips, ribs and head together.</p>
<p>Rau follows the <a href="https://www.youtube.com/watch?v=LDC2pP3eJts&amp;t=432s">stationary drill at 7:12</a>. The hips move forward and back over staggered feet. The knees bend, the spine rounds and the head comes up last. The travelling version, Elástico, adds steps.</p>
<p>Drag to orbit, scroll to zoom, or use the camera presets. Hide Body with Trails on to compare ten spine positions. Gold crossbars mark hips and shoulders. The short gold pointer faces forward from the chest.</p>
<p>The gold chain follows 16 segments from the sacrum to the base of the skull. Lean measures the line from sacrum to upper chest against vertical. For Body roll, wave delay sets the fraction of a cycle between bends at either end of the spine.</p>
<p>Mint marks the chosen measurement axis through the sacrum. For waves it’s a reference for bending or twisting, since each segment moves differently. Pink traces the head, ribs and hips for waves, or the head and wrists for turns. The measurement axis follows the sacrum as it shifts.</p>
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
// Side-wave stops all mark the same event, the rightmost position in Front view.
function phaseStops() {
  if (settings.figure === 4) return [
    { name: 'Drive', seconds: 0.5, point: 2, cue: 'The hips move forward while the upper body lags behind.' },
    { name: 'Catch', seconds: 1.75, point: 1, cue: 'The knees soften and the hips move back. The chest is still moving forward.' },
    { name: 'Curl', seconds: 2.6, point: 0, cue: 'The back rounds and the chin comes toward the chest.' },
    { name: 'Rise', seconds: 3.4, point: 0, cue: 'The legs straighten and the lower spine unfolds. The head comes up last.' },
  ]
  if (settings.figure !== 2 && settings.figure !== 3) return []
  const stops = ['Head', 'Ribs', 'Hips'].map((name, point) => ({
    name, point, seconds: period / 4 + sideDelay([1, ribFraction, 0][point]!), cue: '',
  }))
  return settings.figure === 2 ? stops : stops.reverse()
}
let stops = phaseStops()
let selected = -1
function highlightStop(index: number) {
  selected = index
  $('#notes').textContent = stops[index]?.cue || studies[settings.figure]![2]!
  $('#stops').querySelectorAll('button').forEach((el, i) => el.setAttribute('aria-pressed',String(index === i)))
  dirty = true
}
function pauseAt(index: number) {
  play(false)
  t = stops[index]!.seconds / period
  highlightStop(index)
}
function updateStops() {
  stops = phaseStops()
  const row = $('#stops')
  row.hidden = !stops.length
  row.replaceChildren()
  stops.forEach(({name,seconds},i) => {
    const button = document.createElement('button')
    button.textContent = name
    button.title = 'Pause at ' + seconds.toFixed(2) + ' s'
    button.setAttribute('aria-pressed',String(i===selected))
    button.onclick = () => pauseAt(i)
    row.append(button)
  })
}
function choose(i: number) {
  const previous = settings.figure
  settings.figure = i
  const [name, subtitle, description] = studies[i]!
  $('h2').textContent = name!
  $('#count').textContent = 'Figure 0' + (i + 1) + ' / 06'
  $('#subtitle').textContent = subtitle!
  $('#notes').textContent = description!
  const lateral = i === 2 || i === 3
  $('#bend').hidden = lateral || i === 4
  $('#scale').hidden = $('#tutorial').hidden = i !== 4
  $('#sway').hidden = $('#sideDelay').hidden = !lateral
  $('#rollDelay').hidden = i !== 5
  const comparing = lateral && (previous === 2 || previous === 3)
  if (!comparing) selected = -1
  updateStops()
  movements(i)
  if (!comparing) view(i >= 4 ? 2 : lateral ? 1 : 0)
  trace()
  dirty = true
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
for (const id of ['amplitude', 'reach', 'lag', 'shift', 'size', 'delay'] as const) {
  const el = $<HTMLInputElement>('#' + id)
  const update = () => {
    settings[id] = +el.value / (id === 'amplitude' ? 1 : id === 'delay' ? 10 : 100)
    const value = id === 'delay' ? settings.delay.toFixed(1) + ' s' :
      el.value + (id === 'amplitude' ? '°' : id === 'shift' ? ' cm' : '%')
    $('#' + id + 'Val').textContent = value
    el.setAttribute('aria-valuetext',value)
    if(id === 'delay'){
      updateStops()
      if(selected >= 0) pauseAt(selected)
    }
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
  if(on && selected >= 0) highlightStop(-1)
  $('#play').innerHTML = on ? '<span>❚❚</span>' : '▶'
  $('#play').setAttribute('aria-label', on ? 'Pause' : 'Play')
}
play(playing)
$('#play').onclick = () => play(!playing)
seek.oninput = () => {
  play(false)
  highlightStop(-1)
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
    draw(canvas, p, t, stops[selected]?.point)
    ;[m.tilt, m.inertia, m.torque].forEach((value, i) => ($('#m' + i).textContent = value.toFixed(1)))
    $('#time').textContent = (t * period).toFixed(2) + ' / 4.00 s'
    seek.value = String(t * 1000)
    fill(seek)
    dirty = false
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
