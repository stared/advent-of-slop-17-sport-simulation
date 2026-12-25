import '@fontsource-variable/manrope'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import './style.css'
import { measure, period, pose, settings, ribPeak, hipPeak, rollPeak, sideDelay } from './model'
import { ease, tangentSeconds, transition } from './transition'
import { camera, draw, layers, trace, prepare } from './render'

const turns = [
  { figure: 0, name: 'Roasted', notes: 'The low shoulder moves back. The chest folds around a steady diagonal.' },
  { figure: 0, name: 'Reverse Roasted', notes: 'The low shoulder moves forward. The chest opens around the same diagonal.', reverse: true },
  { figure: 1, name: 'Tilt', notes: 'The low arm reaches forward. Watch the head follow it around the vertical axis.' },
  { figure: 1, name: 'Reverse Tilt', notes: 'The low arm sweeps back with the head. The higher arm reaches forward.', reverse: true },
]
const waves = [
  {
    figure: 2, name: 'Snake',
    notes: 'The head leads the sideways wave. The ribs follow, then the weight settles over the foot.',
  },
  {
    figure: 3, name: 'Tree',
    notes: 'The legs carry the hips across first, the ribs follow and the head arrives last.',
  },
  {
    figure: 4, name: 'Rau',
    notes: 'Trace a clockwise oval in Side view. The hips glide forward, round down at the front and sweep back low. The chest and head follow.',
  },
  {
    figure: 5, name: 'Body roll',
    notes: 'Watch the chest come forward. As it draws back, the waist and hips follow through.',
  },
]
type Study = { figure: number, name: string, notes: string, reverse?: boolean }
const studies: Study[] = [...turns, ...waves]
let current: Study | undefined
const buttons = (group: Study[]) => group.map(({ name }) => `<button>${name}</button>`).join('')
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const sliders = {
  amplitude: ['Inclination', 55, 36, '°', 1],
  shift: ['Side shift', 18, 15, ' cm', 100],
  bend: ['Max bend', 90, 90, '°', 1],
  reach: ['Arm reach', 100, 83, '%', 100],
  delay: ['Spinal wave delay', 18, 14, ' s', 10],
} as const
const parameters = Object.keys(sliders) as (keyof typeof sliders)[]
const views = ['3D', 'Front', 'Side', 'Top', 'Back', 'Orbit']
const chevron = icon('M6 9l6 6 6-6')
$('#app').innerHTML = `
<header><h1>Physics of <i>Zouk</i></h1></header>
<nav aria-label="Movement">
  <div role="group" aria-label="Turns">${buttons(turns)}</div>
  <div role="group" aria-label="Waves">${buttons(waves)}</div>
</nav>
<section>
  <canvas id="floor"></canvas><canvas id="body"></canvas>
  <canvas id="overlay" aria-label="Dancer. Drag to orbit, scroll to zoom, use arrow keys to step through the movement." tabindex="0"></canvas>
</section>
<div class="playback">
<div class="timeline">
  <div id="stops" role="group" aria-label="Pause at a movement phase"></div>
  <input id="time" type="range" min="0" max="${period}" step="0.01" aria-label="Time in movement">
</div>
<div class="transport">
  <button id="prev" title="Previous frame (←)" aria-label="Previous frame">${icon('M15 5l-7 7 7 7')}</button>
  <button id="play"></button>
  <button id="next" title="Next frame (→)" aria-label="Next frame">${icon('M9 5l7 7-7 7')}</button>
  <label><select id="speed" aria-label="Playback speed">${[0.25, 0.5, 1, 1.5].map((x) => `<option value="${x}" ${x === 1 ? 'selected' : ''}>${x}×</option>`).join('')}</select>${chevron}</label>
  <label><select id="view" aria-label="Camera view">${views.map((x, i) => `<option value="${i}" ${x === 'Orbit' ? 'hidden' : ''}>${x}</option>`).join('')}</select>${chevron}</label>
</div>
</div>
<aside>
  <div class="summary"><h2></h2><p id="notes"></p></div>
  <div class="adjust">
    ${parameters
      .map((id) => {
        const [name, max, value] = sliders[id]
        return `<label class="slider"><span id="${id}Label">${name}</span><output id="${id}Val"></output><input id="${id}" type="range" min="${id === 'bend' ? 5 : 0}" max="${max}" value="${value}" aria-labelledby="${id}Label"></label>`
      })
      .join('')}
  </div>
  <div class="legend" role="group" aria-label="Visible layers">${Object.keys(layers)
    .map(
      (l, i) =>
        `<button data-layer="${l}" style="--key:${['#358eff', '#ffbf54', '#ffbf54', '#ff99be', '#92bbff'][i]}" aria-pressed="${layers[l as keyof typeof layers]}"><em>${icon('M5 12l5 5L20 6')}</em>${l}</button>`,
    )
    .join('')}</div>
  <details id="physics"><summary>${icon('M2 18c5 0 5-12 9-12s3 9 6 9 3-6 5-6')}Inertia &amp; torque ${chevron}</summary>
    <div id="plot"></div>
    <p>Drag to pause and explore the 4 s cycle. <span id="reference"></span></p>
  </details>
</aside>
<footer class="credits">
  <button id="info" aria-haspopup="dialog">About &amp; sources</button>
  <div>By <a href="https://p.migdal.pl/" target="_blank" rel="noopener">Piotr Migdał</a> · <a href="https://github.com/stared/advent-of-slop-17-sport-simulation" target="_blank" rel="noopener">GitHub ↗</a></div>
  <div>Inspired by <a href="https://organicflow.pl/en/about" target="_blank" rel="noopener">Pati &amp; Luke’s Organic Flow ↗</a></div>
</footer>
<dialog aria-labelledby="about-title"><button id="close" aria-label="Close">×</button><h2 id="about-title">Physics of Zouk</h2>
<p class="byline">By <a href="https://p.migdal.pl/" target="_blank" rel="noopener">Piotr Migdał</a> <span aria-hidden="true">·</span> <a href="https://github.com/stared/advent-of-slop-17-sport-simulation" target="_blank" rel="noopener">Source on GitHub ↗</a></p>
<p>Pati &amp; Luke’s <a href="https://organicflow.pl/en/about" target="_blank" rel="noopener">Organic Flow</a> influenced how I modeled the connection between weight transfer and movement through the spine.</p>
<p>Drag to orbit. Scroll to zoom. Scrub the timeline or select a phase to pause. With the dancer focused, press Space to play or pause and ← or → to step through the movement.</p>
<details><summary>Movement references ${chevron}</summary>

<p><a href="https://youtu.be/ITRCYkFMqfk">Evelyn &amp; Xandy</a> and Pati &amp; Luke’s <a href="https://youtu.be/TkGseQXCOOw">Organic Flow</a> and <a href="https://youtu.be/LyWCDFwKzdU">Breathe Me</a> inspired the full-body movement. The name “Tree” comes from Pati &amp; Luke.</p>
<p>See <a href="https://youtu.be/woqKd7WHojg?t=104">Julinha on gaze</a>, <a href="https://youtu.be/4oKlVyjJjAM?t=43">Mayara Gazzi’s Tilt drill</a>, <a href="https://youtu.be/NX30io-5lx8?t=60">Helen Avelar’s solo turn</a> and <a href="https://youtu.be/pENXh2wFeGk">Salka and Phillip’s partnered turn</a>. The dancer is adapted from <a href="https://github.com/makehumancommunity/mpfb2">MakeHuman</a> geometry.</p>
<p>Compare <a href="https://youtu.be/LDC2pP3eJts?t=440">Jane’s stationary exercise</a> and <a href="https://youtu.be/I8mTEbtQFps?t=177">Zouk Life Iceland’s solo Rau</a> with <a href="https://youtu.be/WsOm8szGPEU?t=3">Elástico with travelling steps</a>. Watch the feet to separate the step from the wave.</p>
</details>
<details><summary>How the model works ${chevron}</summary>
<p>Each loop isolates a single figure using hand-authored motion. The floor light shows estimated weight transfer. The model uses the motion of the trunk, arms and legs over a full loop to distribute weight between planted feet and balance turns over the supporting foot. In turns, the ball of the supporting foot stays in place while the heel pivots and the free foot steps.</p>
<p>Under Snake and Tree, the three buttons pause when each point reaches the right in Front view. Set the delay to zero to see them arrive together.</p>
<p>Choose another movement or a named phase to see the dancer change pose. The connecting steps are illustrative. Trails and axes return when the new pose settles. Choose a camera view or drag to keep your viewpoint across movements.</p>
</details>
<details><summary>Turns and waves ${chevron}</summary>
<p>Pause Roasted and select Reverse Roasted, or compare Tilt with Reverse Tilt. Both directions start leaning to the dancer’s left. In Tilt the head travels forward and the low arm reaches into the turn. Reverse Tilt takes that side backward. In Roasted the low shoulder goes back first and the hands follow the ribs. Reverse Roasted opens the chest first. The gold arrow follows the turn. Positive torque still uses the upward end of the axis.</p>
<p>In Rau and Body roll, Max bend measures the greatest forward angle from vertical along the line from hips to shoulders. In Side view, 90° puts the shoulders level with the hips. In Body roll, Spinal wave delay sets how long the bend takes to travel from the neck to the pelvis. The whole torso also hinges at the hips. At zero delay it moves as one. Rau follows a fixed hips-first sequence. Switch to Front to see how Arm reach opens the elbows. The free arms follow the ribs with a short delay.</p>
</details>
<details><summary>Spine, trails and axes ${chevron}</summary>
<p>Blue lights form 24 vertebrae and the sacrum. Hide Body and turn on Trails to compare ten spine positions.</p>
<p>In turns, the short gold line above the dancer shows the direction of the axis. The arrow turns with the chest. Hide Body to see the full axis against the spine. In waves, switch on Pelvic tilt to see a short gold arc rock with the pelvis.</p>
<p>Each white tip marks the current position. The pink lights fade over three quarters of a cycle, leaving the next quarter clear. Rotate the view to see how they dim through the body. Pause for names or pick a phase to isolate one point.</p>
<p>In Snake and Tree, follow the head, ribs and sacrum from the front. In Rau and Body roll, follow the head, sternum and midpoint between the hip joints from the side. In turns, the trails follow the head, sternum and wrists.</p>
</details>
<details><summary>Inertia and torque ${chevron}</summary>
<p>Each mass contributes to inertia in proportion to its squared distance from the measurement axis. Try extending the arms in Roasted and compare the curves. Torque shows the net turning effect of forces about that axis.</p>
<p>For positive torque, point your right thumb along the axis. In turns it points toward the upper end of the axis, in Snake and Tree toward the dancer’s front, and in Rau and Body roll toward her left. Your fingers curl in the positive direction.</p>
<p>The model prescribes a four-second cycle. Playback speed changes viewing time only. It sums m r² for inertia and the axial component of r × m a for torque. Positions are relative to the moving axis and accelerations use the room as a fixed frame. Point masses represent trunk (24.8 kg), head (4.6 kg) and arms (3.3 kg each). These are upper-body estimates. They exclude the legs, individual partner forces and joint loads.</p>
</details>
<details><summary>Earlier movement studies ${chevron}</summary>
<p><a href="./waves.html" target="_blank" rel="noopener">Compare both oval directions in Rau and the figure eight in both waves</a> at the same time and bend.</p>
<p>Earlier study · <a href="./scoop-review.html" target="_blank" rel="noopener">Follow the Rau scoop and compare both directions of Roasted and Tilt</a> at matching phases.</p>
<p>Earlier studies · <a href="./movement-review.html" target="_blank" rel="noopener">Compare all eight movements before and after the support changes</a> at matching phases and camera angles.</p>
<p>The earlier <a href="./visual-study.pdf#page=7" target="_blank" rel="noopener">Rau hip paths</a> compare two video estimates with the simulation. The exact shape varies with the dancer, stance and viewing angle. <a href="./rau-trails.png" target="_blank" rel="noopener">Compare the three trails</a> or <a href="./rau-comparison.mp4" target="_blank" rel="noopener">watch Rau before and after at 90°</a>. Follow the <a href="./visual-study.pdf#page=10" target="_blank" rel="noopener">Body roll sequence</a> from the chest to the hips. Compare the <a href="./visual-study.pdf#page=11" target="_blank" rel="noopener">lower back and chest</a> in profile. <a href="./body-roll-comparison.mp4" target="_blank" rel="noopener">Watch both 90° rolls side by side</a>.</p>
</details>
</dialog>`

const canvas = $<HTMLCanvasElement>('#overlay')
const physics = $<HTMLDetailsElement>('#physics')
const speed = $<HTMLSelectElement>('#speed')
const view = $<HTMLSelectElement>('#view')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let displayed: ReturnType<typeof pose> | undefined
let change: { motion: ReturnType<typeof transition>; elapsed: number; from: typeof camera; to: typeof camera } | undefined
let manualView = false
let t = 0.015,
  playing = !reducedMotion.matches,
  dirty = true

function setView(i: number) {
  view.value = String(i)
  camera.yaw = [0.26, 0, -Math.PI / 2, 0, Math.PI][i]!
  camera.pitch = [0.24, 0, 0, Math.PI / 2, 0][i]!
  camera.zoom = 1
  dirty = true
}
view.onchange = () => {
  manualView = true
  setView(+view.value)
}
function phaseStops() {
  if (settings.figure === 5)
    return [
      { name: 'Curl', seconds: rollPeak(17), point: 0, cue: 'The upper back rounds while the hips stay back.' },
      { name: 'Ribs', seconds: rollPeak(9), point: 1, cue: 'Follow the curve down through the rib cage.' },
      { name: 'Waist', seconds: rollPeak(4), point: 1, cue: 'The upper back opens while the lower back is still tipping forward.' },
      { name: 'Hips', seconds: hipPeak(), point: 2, cue: 'The chest draws back as the hips come through and the knees soften.' },
    ]
  if (settings.figure === 4)
    return [
      {
        name: 'Drive',
        seconds: 0.3,
        point: 2,
        cue: 'The pelvis rolls under as the hips glide forward across the top of the oval.',
      },
      {
        name: 'Catch',
        seconds: period / 4,
        point: 2,
        cue: 'At the front of the oval, the hips move straight down as the knees bend.',
      },
      {
        name: 'Ribs',
        seconds: 1.5,
        point: 1,
        cue: 'The hips sweep back along the lower arc while the ribs come forward.',
      },
      { name: 'Curl', seconds: 2.85, point: 0, cue: 'The back rounds and the chin comes toward the chest.' },
      {
        name: 'Rise',
        seconds: 3.4,
        point: 0,
        cue: 'The lower spine unfolds as the legs lengthen. The head comes up last.',
      },
    ]
  if (settings.figure !== 2 && settings.figure !== 3) return []
  const stops = ['Head', 'Ribs', 'Sacrum'].map((name, point) => ({
    name,
    point,
    seconds: point === 1 ? ribPeak() : period / 4 + sideDelay(point === 0 ? 1 : 0),
    cue: '',
  }))
  return settings.figure === 2 ? stops : stops.reverse()
}
let stops = phaseStops()
let selected = -1
function highlightStop(index: number) {
  selected = index
  const upright = settings.figure < 2 && settings.amplitude === 0
  $('#notes').textContent = upright
    ? 'Both shoulders are level. Increase Inclination to see which shoulder leads the turn.'
    : stops[index]?.cue || current!.notes
  $('#stops')
    .querySelectorAll('button')
    .forEach((el, i) => el.setAttribute('aria-pressed', String(index === i)))
  dirty = true
}
function play(on: boolean) {
  playing = on
  dirty = true
  if (on) {
    highlightStop(-1)
    plot()
  }
  $('#play').innerHTML = on ? icon('M8 5v14 M16 5v14') : icon('M7 4l12 8-12 8Z')
  $('#play').title = on ? 'Pause' : 'Play'
  $('#play').setAttribute('aria-label', on ? 'Pause' : 'Play')
}
const tangentStep = () => tangentSeconds * Number(speed.value) / period
function moveToPose(from: typeof camera, to: typeof camera, leaving?: ReturnType<typeof pose>) {
  if (!displayed || reducedMotion.matches) {
    change = undefined
    return
  }
  const entering = playing ? pose(t - tangentStep()) : undefined
  change = { motion: transition(displayed, pose(t), leaving, entering), elapsed: 0, from, to }
  Object.assign(camera, from)
}
function seek(time: number, index = -1, animate = false) {
  if (animate && selected === index) return
  play(false)
  t = (time + 1) % 1
  highlightStop(index)
  if (animate) moveToPose({ ...camera }, change?.to ?? { ...camera })
  else {
    if (change && !manualView) Object.assign(camera, change.to)
    change = undefined
  }
}
const time = $<HTMLInputElement>('#time')
time.oninput = () => seek(Math.min(0.99999, time.valueAsNumber / period))
const row = $('#stops')
// Keep markers at their measured times even when several peaks coincide.
// Space the captions independently and connect them to their markers.
function positionStops() {
  const width = row.clientWidth
  if (!width || !stops.length) return
  const labels = Array.from(row.querySelectorAll('button'), (button, i) => ({
    button, x: width * stops[i]!.seconds / period,
  })).sort((a, b) => a.x - b.x)
  const gap = 48
  // Center each cluster on its peaks, then keep it inside the track.
  const centers = labels.map(({ x }) => x)
  for (let i = 0; i < labels.length; i++) {
    let start = i
    let sum = labels[i]!.x
    while (start > 0 && centers[start - 1]! + gap > sum / (i - start + 1) - (i - start) * gap / 2)
      sum += labels[--start]!.x
    const first = Math.max(24, Math.min(sum / (i - start + 1) - (i - start) * gap / 2, width - 24 - (i - start) * gap))
    for (let j = start; j <= i; j++) centers[j] = first + (j - start) * gap
  }
  labels.forEach(({ button, x }, i) => {
    const center = centers[i]!
    button.style.left = center + 'px'
    button.style.setProperty('--offset', x - center + 'px')
    button.style.setProperty('--skew', Math.atan2(x - center, 13) + 'rad')
  })
}
new ResizeObserver(positionStops).observe(row)
function updateStops() {
  stops = phaseStops()
  row.replaceChildren()
  stops.forEach(({ name, seconds }, i) => {
    const button = document.createElement('button')
    button.textContent = name
    button.title = 'Pause at ' + seconds.toFixed(2) + ' s'
    button.setAttribute('aria-label', 'Pause at ' + name)
    button.onclick = () => seek(seconds / period, i, true)
    row.append(button)
  })
  positionStops()
  if (selected >= 0) seek(stops[selected]!.seconds / period, selected)
  else highlightStop(-1)
}

// One fixed curve per measure. Only the time marker moves during playback.
const graphs = [
  ['inertia', 'Inertia', 'kg·m²'],
  ['torque', 'Net torque', 'N·m'],
] as const
function plot() {
  if (!physics.open) return
  const samples = Array.from({ length: 161 }, (_, i) => measure(pose(i / 160), i / 160))
  $('#plot').innerHTML = graphs
    .map(([id, label, unit]) => {
      const values = samples.map((m) => m[id])
      const min = Math.min(0, ...values),
        max = Math.max(0.001, ...values)
      const y = (v: number) => 46 - (42 * (v - min)) / (max - min)
      const points = values.map((v, i) => i * 1.5 + ',' + y(v)).join(' ')
      const range = Math.min(...values).toFixed(1) + ' to ' + Math.max(...values).toFixed(1)
      return `<div class="graph">${label}<output id="${id}">${range} ${unit}</output>
      <svg viewBox="0 0 240 50" preserveAspectRatio="none" aria-label="${label} from ${range} ${unit} over four seconds">
      <path d="M0 ${y(0)}h240" stroke="#525469"/>
      <polyline fill="none" stroke="#abb4ed" stroke-width="1.5" points="${points}"/>
      <path class="marker" d="M0 0v50" stroke="#ffcf86"/></svg></div>`
    })
    .join('')
  dirty = true
}
const chart = $('#plot')
function scrub(e: PointerEvent) {
  const box = chart.getBoundingClientRect()
  seek(Math.min(0.99999, Math.max(0, (e.clientX - box.left) / box.width)))
}
chart.onpointerdown = (e) => {
  chart.setPointerCapture(e.pointerId)
  scrub(e)
}
chart.onpointermove = (e) => {
  if (chart.hasPointerCapture(e.pointerId)) scrub(e)
}
physics.ontoggle = plot

function refresh() {
  trace()
  plot()
  dirty = true
}
const movements = document.querySelectorAll<HTMLButtonElement>('#app nav button')
const trailsButton = $<HTMLButtonElement>('[data-layer="Trails"]')
const waveBends = new Map([[4, 90], [5, 45]])
let trailsPreference: boolean | undefined
function choose(study: Study, review = false) {
  const { figure: i, reverse = false } = study
  const lateral = i === 2 || i === 3
  const comparing = current && (
    (lateral && (current.figure === 2 || current.figure === 3)) ||
    (i < 2 && current.figure < 2)
  )
  if (current === study) return
  const leaving = playing && displayed && !change ? pose(t + tangentStep()) : undefined
  const from = { ...camera }
  if (settings.figure >= 4) waveBends.set(settings.figure, settings.bend)
  if (i >= 4) {
    settings.bend = waveBends.get(i)!
    const slider = $<HTMLInputElement>('#bend')
    slider.value = String(settings.bend)
    updateSlider('bend')
  }
  current = study
  settings.figure = i
  settings.reverse = reverse
  $('.summary').classList.toggle('turn', i < 2)
  $('[data-layer="Axis"]').hidden = i >= 2
  $('[data-layer="Pelvic tilt"]').hidden = i < 2
  $('#reference').textContent = i < 2
    ? 'Both curves use the gold axis.'
    : 'Both curves use a horizontal axis through the sacrum, running ' +
      (lateral ? 'back to front.' : 'from right to left.')
  // Show the sequence of a wave on first visit. Honour an explicit layer
  // choice across figures, and keep the anatomy review links unobstructed.
  layers.Trails = trailsPreference ?? (i >= 2 && !review)
  trailsButton.setAttribute('aria-pressed', String(layers.Trails))
  $('aside h2').textContent = study.name
  $('#delayLabel').textContent = lateral ? 'Head–sacrum delay' : sliders.delay[0]
  const show = lateral
    ? ['shift', 'delay']
    : i === 4
      ? ['bend', 'reach']
      : i === 5
        ? ['bend', 'delay', 'reach']
        : ['amplitude', 'reach']
  for (const id of parameters) $('#' + id).parentElement!.hidden = !show.includes(id)
  movements.forEach((b, j) => b.setAttribute('aria-pressed', String(studies[j] === study)))
  if (i === 4 && !review) t = 0
  if (!comparing) {
    selected = -1
    if (!manualView) setView(i >= 4 ? 2 : lateral ? 1 : 0)
  }
  updateStops()
  refresh()
  moveToPose(from, comparing && change ? change.to : { ...camera }, leaving)
}
movements.forEach((b, i) => (b.onclick = () => choose(studies[i]!)))
for (const el of document.querySelectorAll<HTMLButtonElement>('.legend button')) {
  el.onclick = () => {
    const key = el.dataset.layer as keyof typeof layers
    layers[key] = !layers[key]
    if (key === 'Trails') trailsPreference = layers.Trails
    el.setAttribute('aria-pressed', String(layers[key]))
    dirty = true
  }
}
function updateSlider(id: keyof typeof sliders) {
  const el = $<HTMLInputElement>('#' + id)
  const [, , , unit, scale] = sliders[id]
  settings[id] = +el.value / scale
  const text = (id === 'delay' ? settings.delay.toFixed(1) : el.value) + unit
  $('#' + id + 'Val').textContent = text
  el.setAttribute('aria-valuetext', text)
  el.style.setProperty('--pos', (100 * (+el.value - +el.min)) / (+el.max - +el.min) + '%')
}
for (const id of parameters) {
  const el = $<HTMLInputElement>('#' + id)
  el.oninput = () => {
    if (change && !manualView) Object.assign(camera, change.to)
    change = undefined
    updateSlider(id)
    if (id === 'delay' || id === 'shift' || settings.figure === 5) updateStops()
    if (id === 'amplitude') highlightStop(-1)
    refresh()
  }
  updateSlider(id)
}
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
  manualView = true
  view.value = '5'
  dirty = true
}
canvas.onwheel = (e) => {
  e.preventDefault()
  camera.zoom = Math.max(0.6, Math.min(2, camera.zoom * Math.exp(-e.deltaY * 0.001)))
  manualView = true
  view.value = '5'
  dirty = true
}
$('#play').onclick = () => play(!playing)
$('#prev').onclick = () => seek(t - 1 / 80)
$('#next').onclick = () => seek(t + 1 / 80)
window.onkeydown = (e) => {
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement ||
    (e.target instanceof Element && !!e.target.closest('summary, a')) ||
    $('dialog').hasAttribute('open')
  )
    return
  if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    play(!playing)
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    seek(t + (e.key === 'ArrowLeft' ? -1 : 1) / 80)
  }
}
// The review sheets link to paused poses. Keep the usual landing view
// and playback preference when there is no review link.
const query = new URLSearchParams(location.search)
const slug = query.get('figure')
const requested = studies.find(({ name }) => name.toLowerCase().replace(' ', '-') === slug)
const review = !!requested && query.has('t')
const requestedBend = Number(query.get('bend'))
if (requested && requested.figure >= 4 && Number.isInteger(requestedBend) && requestedBend >= 5 && requestedBend <= 90)
  waveBends.set(requested.figure, requestedBend)
choose(requested ?? studies[0]!, review)
if (review) {
  const seconds = Number(query.get('t'))
  const angle = views.findIndex((v) => v !== 'Orbit' && v.toLowerCase() === query.get('view'))
  if (angle >= 0) {
    manualView = true
    setView(angle)
  }
  if (seconds >= 0 && seconds < period) seek(seconds / period)
  speed.value = '0.25'
  const keys = document.querySelectorAll<HTMLButtonElement>('.legend button')
  for (const key of keys)
    if (key.dataset.layer === 'Axis' || (angle === 4 && key.dataset.layer === 'Spine')) key.click()
}
play(playing)
new ResizeObserver(() => (dirty = true)).observe(canvas)
let prev = performance.now()
function tick(now: number) {
  const dt = Math.min(now - prev, 100)
  prev = now
  if (playing && !change) t = (t + dt * Number(speed.value) / 1000 / period) % 1
  if (playing || dirty || change) {
    let fraction = 1
    if (change) {
      change.elapsed += dt
      fraction = Math.min(1, change.elapsed / change.motion.duration)
      const { from, to } = change
      if (!manualView) {
        camera.yaw = from.yaw + (to.yaw - from.yaw) * ease(fraction)
        camera.pitch = from.pitch + (to.pitch - from.pitch) * ease(fraction)
      }
    }
    const p = change ? change.motion.at(fraction) : pose(t)
    time.value = String(t * period)
    time.style.setProperty('--pos', t * 100 + '%')
    time.setAttribute('aria-valuetext', time.value + ' seconds')
    displayed = p
    if (fraction === 1) change = undefined
    const blend = change ? { target: change.motion.to, progress: ease(fraction) } : undefined
    draw(canvas, p, t, !playing, stops[selected]?.point, blend)
    if (physics.open) {
      for (const path of document.querySelectorAll('.marker'))
        path.setAttribute('transform', 'translate(' + t * 240 + ' 0)')
      if (!playing && !change && chart.children.length) {
        const m = measure(p, t)
        for (const [id, , unit] of graphs) $('#' + id).textContent = m[id].toFixed(1) + ' ' + unit
      }
    }
    dirty = false
  }
  requestAnimationFrame(tick)
}
prepare($<HTMLCanvasElement>('#body'))
  .catch(console.error)
  .finally(() => {
    prev = performance.now()
    requestAnimationFrame(tick)
  })
