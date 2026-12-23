// Run from the repository root with Node's TypeScript support.
// A read-only audit of a prescribed four-second movement. No browser required.
import { pose, settings, period } from '../src/model.ts'
import { dimensions } from '../src/rig.ts'
import { transition } from '../src/transition.ts'

const rate = Number(process.env.SAMPLE_RATE ?? 240)
const n = period * rate
settings.reach = Number(process.env.ARM_REACH ?? 0.83)
const sample = (p, j) => p[(j + n) % n]
const cycle = () => Array.from({ length: n }, (_, j) => pose(j / n))
const degrees = r => r * 180 / Math.PI
const round = x => Math.round(x * 1000) / 1000
const knee = l => degrees(l.knee.clone().sub(l.hip).angleTo(l.ankle.clone().sub(l.knee)))
const rise = l => {
  const d = l.hip.clone().sub(l.ankle)
  return Math.sqrt((dimensions.thigh + dimensions.shin) ** 2 - d.x ** 2 - d.z ** 2) - d.y
}
function extremes(values) {
  const lo = Math.min(...values), hi = Math.max(...values)
  return [lo, values.indexOf(lo) / rate, hi, values.indexOf(hi) / rate].map(round)
}

// Sensitivity check only. Add lumped lower-body masses to the upper-body
// points used by the app. No partner, no other external contact, level floor.
function points(p, scale) {
  const lower = [[p.hips, 6 * scale]]
  for (const l of p.limbs) {
    lower.push([l.hip.clone().lerp(l.knee, 0.43), 7 * scale],
      [l.knee.clone().lerp(l.ankle, 0.43), 3 * scale],
      [l.ankle.clone().lerp(l.ball, 0.5), 1 * scale])
  }
  return p.masses.concat(lower)
}
function support(loop, scale) {
  const data = loop.map(p => points(p, scale))
  return loop.map((p, i) => {
    let vertical = 0, lateral = 0, forward = 0
    for (const [j, [v, m]] of data[i].entries()) {
      const a = sample(data, i - 1)[j][0].clone().add(sample(data, i + 1)[j][0])
        .addScaledVector(v, -2).multiplyScalar(rate ** 2)
      const normal = m * (9.81 + a.y)
      vertical += normal
      lateral += normal * v.x - v.y * m * a.x
      forward += normal * v.z - v.y * m * a.z
    }
    const [rear, front] = p.limbs
    const light = rear.ball.clone().lerp(front.ball, front.load)
    return { x: lateral / vertical, z: forward / vertical, lightX: light.x, lightZ: light.z }
  })
}
// Give each foot an intentionally generous horizontal box around the ball,
// even when the heel is raised. Test 32 directions. A positive gap means
// even the furthest edge cannot supply the required pressure coordinate.
function margins(loop, pressure) {
  const directions = Array.from({ length: 32 }, (_, i) => [Math.cos(i * Math.PI / 16), Math.sin(i * Math.PI / 16)])
  const gaps = loop.map(({limbs}, i) => {
    const {x,z} = pressure[i]
    const boxes = limbs.map(l => {
      const along = l.ball.clone().set(0, 0, 1).applyQuaternion(l.bearing)
      return { along, ball: l.ball, grounded: l.ball.y < dimensions.ballHeight + 0.001 }
    })
    let fixed = 0, free = 0
    for (const [a,b] of directions) {
      const limit = boxes.map(({ball,along}) => {
        const u = a * along.x + b * along.z
        const v = b * along.x - a * along.z
        return a * ball.x + b * ball.z + Math.max(.10 * u, -.21 * u) + .065 * Math.abs(v)
      })
      const need = x * a + z * b
      fixed = Math.max(fixed, need - limit[0] * limbs[0].load - limit[1] * limbs[1].load)
      free = Math.max(free, need - Math.max(...limit.filter((_, j) => boxes[j].grounded)))
    }
    return {fixed,free}
  })
  return ['fixed','free'].map(key => {
    const g = gaps.map(p => p[key])
    const peak = Math.max(...g)
    return {peakCm: round(peak * 100), at: peak ? round(g.indexOf(peak) / rate) : null,
      secondsOver1cm: round(g.filter(x => x > .01).length / rate)}
  })
}

const data = {}
for (const [name, figure, reverse] of [
  ['Rau', 4], ['Body roll', 5], ['Snake', 2], ['Tree', 3],
  ['Roasted', 0], ['Reverse Roasted', 0, true], ['Tilt', 1], ['Reverse Tilt', 1, true],
]) {
  const params = figure >= 4 ? [5, 30, 45, 60, 75, 90] : figure >= 2 ? [0, .5, 1, 1.4, 1.8] : [0, 18, 36, 55]
  for (const value of params) {
    Object.assign(settings, { figure, reverse: !!reverse, bend: figure >= 4 ? value : 90,
      delay: figure === 2 || figure === 3 ? value : 1.4, amplitude: figure < 2 ? value : 36 })
    const loop = cycle()
    const result = {}
    for (const [key, fn] of Object.entries({
      hipsZ: p => p.hips.z, hipsY: p => p.hips.y, hipsX: p => p.hips.x, ribsX: p => p.spine[9].x,
      headX: p => p.head.x, headZ: p => p.head.z, sternumZ: p => p.sternum.z,
      shoulderZ: p => (p.limbs[1].shoulder.z + p.limbs[0].shoulder.z) / 2,
      shoulderHeightDifference: p => p.limbs[1].shoulder.y - p.limbs[0].shoulder.y,
      knee0: p => knee(p.limbs[0]), knee1: p => knee(p.limbs[1]), load1: p => p.limbs[1].load,
    })) result[key] = extremes(loop.map(fn))
    if (figure >= 4) {
      const angles = [0, 5, 13, 17].map(j => loop.map(p => degrees(2 * Math.asin((p.frames[j] ?? p.neck).x))))
      result.pitch = angles.map(extremes)
      result.relativePitch = angles.slice(1).map((a, j) => extremes(a.map((x, i) => x - angles[j][i])))
      const heights = loop.map(p => p.hips.y)
      const i = heights.indexOf(Math.max(...heights))
      result.extensionRoom = loop[i].limbs.map(l => round(rise(l) * 100))
    }
    if (figure === 4 && value === 90) {
      result.checkpoints = [0, .33, .61, .89, 1.3, 1.8, 2.69, 3.35].map(t => {
        const p = loop[Math.round(t * rate)]
        return [t, p.hips.z, p.hips.y, ...p.limbs.map(knee)].map(round)
      })
    }
    if (value === (figure >= 4 ? 90 : figure >= 2 ? 1.4 : 36) || (figure >= 4 && value === 45)) {
      result.support = [0.7, 1, 1.3].map(scale => {
        const pressure = support(loop, scale)
        return {scale, bounds: margins(loop, pressure),
          peakZ: extremes(pressure.map(v => v.z)),
          peakLightZ: extremes(pressure.map(v => v.lightZ)),
          positions: [0, .89, 1.3, 1.8, 2.24, 2.69].map(t => {
            const v = pressure[Math.round(t * rate)]
            return [t, v.x, v.z, v.lightX, v.lightZ].map(round)
          })}
      })
    }
    data[name + ' ' + value] = result
  }
}
for (const delay of [0, .5, 1, 1.4, 1.8]) {
  Object.assign(settings, { figure: 2, delay, reverse: false })
  const snake = cycle()
  settings.figure = 3
  const tree = cycle()
  const differences = snake.map((s, i) => {
    const t = sample(tree, Math.round((period / 2 + delay) * rate) - i)
    const points = p => [p.hips, ...p.spine, p.head, ...p.limbs.flatMap(l => [l.knee, l.ankle, l.ball])]
    const target = points(t)
    return Math.max(...points(s).map((v, j) => v.distanceTo(target[j])))
  })
  data['Tree ' + delay].maxMirrorErrorMetres = Math.max(...differences)
}
Object.assign(settings, { figure: 4, bend: 90, delay: 1.4 })
const previous = pose(.5 - 1 / n), from = pose(.5)
Object.assign(settings, { figure: 5, bend: 45 })
const next = pose(.5 + 1 / n), to = pose(.5)
const blend = transition(from, to), h = 1000 / (rate * blend.duration)
data.switchAtTwoSeconds = {durationMs: blend.duration,
  headSpeeds: [[previous, from], [from, blend.at(h)], [blend.at(1 - h), to], [to, next]]
    .map(([a,b]) => round(a.head.distanceTo(b.head) * rate))}
console.log(JSON.stringify(data, null, 2))
