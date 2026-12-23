import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { dimensions, link, hipOffsets } from './src/rig.ts'
import { tangentSeconds, transition } from './src/transition.ts'
import { guide } from './src/axis.ts'
import { guides, lockLength, rootAngle, scalp, segments, simulateHair } from './src/hair-physics.ts'
import { pose, measure, settings, period, ribs, ribFraction, sideDelay } from './src/model.ts'

// Validate the loop across parameter ranges. Metres, seconds.
const near = (x, y) => assert(Math.abs(x - y) < 1e-7, `${x} differs from ${y}`)
const variants = [[0, false], [0, true], [1, false], [1, true], [2, false], [3, false], [4, false], [5, false]]
for (const [figure, reverse] of variants) {
  // Tilt starts by travelling forward on the low side. Roasted
  // starts with the low shoulder going back into the fold.
  const sign = (figure === 1 ? -1 : 1) * (reverse ? -1 : 1)
  for (const param of [0, 0.5, 1]) {
    Object.assign(settings, {
      figure, reverse,
      amplitude: 55 * param,
      shift: 0.18 * param,
      delay: 1.8 * param,
      reach: param,
      bend: 5 + 85 * param,
    })
    const start = pose(0),
      end = pose(1)
    near(start.head.distanceTo(end.head), 0)
    if (figure < 2) {
      near(start.limbs[sign < 0 ? 0 : 1].load, 1)
      const quarter = pose(0.25)
      const [right, left] = quarter.limbs
      assert((left.shoulder.z - right.shoulder.z) * -sign > 0.1)
      if (param > 0) {
        assert(start.spine[12].x > start.pivot.x)
        if (figure === 1) assert(left.shoulder.y < right.shoulder.y)
      }
    }
    let last = start
    let transfers = 0,
      angle = 0
    for (let i = 1; i <= 360; i++) {
      const t = i / 360
      const p = pose(t)
      const m = measure(p, t)
      assert(Number.isFinite(m.torque) && Number.isFinite(m.inertia) && m.inertia > 0)
      const g = guide(p)
      near(guide(p, new Vector3(0, 1, 0)).radial.distanceTo(g.radial), 0)
      const prev = guide(last)
      const step = Math.atan2(g.radial.dot(prev.tangent), g.radial.dot(prev.radial))
      angle += step
      near(g.start.clone().sub(p.origin).cross(p.axis).length(), 0)
      near(g.end.clone().sub(p.origin).cross(p.axis).length(), 0)
      near(g.radial.clone().cross(g.tangent).dot(p.axis), sign)
      if (figure < 2) {
        assert(g.turn)
        const overhead = guide(p, undefined, true)
        near(overhead.start.clone().lerp(overhead.end, 0.5).distanceTo(g.center), 0)
        assert(overhead.start.clone().sub(p.head).dot(p.axis) > 0.13)
        assert(step > 0 && step < 0.03)
        near(g.radial.dot(new Vector3(0, 0, 1).applyQuaternion(p.frames[12])), 1)
        assert(g.center.clone().sub(p.head).dot(p.axis) > 0.2)
        if (figure === 1) near(g.start.distanceTo(p.pivot), 0)
      } else {
        near(g.center.distanceTo(p.pivot), 0)
        near(g.start.distanceTo(g.end), 0)
      }
      // These bounds guard against concentrating a whole bend at one
      // control point. They are model tolerances, not clinical ranges.
      assert(p.frames[0].angleTo(p.frames[1]) < 0.09)
      assert(p.frames[16].angleTo(p.neck) < 0.13)
      for (let j = 1; j <= 16; j++) {
        near(p.spine[j].distanceTo(p.spine[j - 1]), link)
        assert(p.frames[j - 1].angleTo(p.frames[j]) < 0.13)
      }
      near(p.limbs[0].load + p.limbs[1].load, 1)
      near(p.hips.distanceTo(p.limbs[0].hip.clone().add(p.limbs[1].hip).multiplyScalar(0.5)), 0)
      const sternum = p.sternum.clone().sub(p.spine[10])
      near(sternum.length(), 0.12)
      near(sternum.dot(new Vector3(0, 0, 1).applyQuaternion(p.frames[10])), 0.12)
      if (p.limbs[0].load > 0.5 !== last.limbs[0].load > 0.5) transfers++
      for (const [j, l] of p.limbs.entries()) {
        near(l.shoulder.distanceTo(l.elbow), dimensions.upperArm)
        near(l.elbow.distanceTo(l.wrist), dimensions.forearm)
        near(l.wrist.distanceTo(l.hand), dimensions.hand)
        const arm = l.wrist.clone().sub(l.elbow)
        assert(arm.angleTo(l.knuckle.clone().sub(l.wrist)) < 0.2)
        if (figure >= 4) assert(l.wrist.distanceTo(p.limbs[1 - j].wrist) > 0.15)
        near(l.hip.distanceTo(p.pivot), hipOffsets[j].length())
        near(l.hip.distanceTo(l.knee), dimensions.thigh)
        near(l.ankle.distanceTo(l.knee), dimensions.shin)
        const leg = l.ankle.clone().sub(l.hip).normalize()
        const knee = l.knee.clone().sub(l.hip).projectOnPlane(leg)
        assert(knee.dot(new Vector3(0, 0, 1).applyQuaternion(l.bearing)) > 0, 'Reversed knee bend')
        assert(l.knee.distanceTo(p.limbs[1 - j].knee) > 0.13)
        if (l.load > 1e-6) {
          near(l.ball.y, dimensions.ballHeight)
          if (last.limbs[j].load > 1e-6) near(last.limbs[j].ball.distanceTo(l.ball), 0)
        }
        if (figure >= 2) near(l.ball.distanceTo(start.limbs[j].ball), 0)
        assert(l.ankle.distanceTo(last.limbs[j].ankle) < 0.03)
      }
      last = p
    }
    near(angle, figure < 2 ? Math.PI * 2 : 0)
    if (figure < 2) assert.equal(transfers, 4)
  }
}
// Compare the tilt against the dancer’s forward direction, independently
// of the arrow. Use the head orbit relative to the moving pelvis.
for (const reverse of [false, true]) {
  Object.assign(settings, { figure: 1, reverse, reach: 0.83, amplitude: 36 })
  const orbit = t => {
    const p = pose(t)
    return p.head.clone().sub(p.pivot)
  }
  for (let i = 0; i < 180; i++) {
    const t = i / 180
    const p = pose(t)
    const travel = new Vector3(0, 0, reverse ? -1 : 1).applyQuaternion(p.frames[12])
    assert(orbit(t + 0.001).sub(orbit(t - 0.001)).dot(travel) > 0)
    const [high, low] = p.limbs
    assert(low.shoulder.y < high.shoulder.y)
    assert(low.wrist.clone().sub(low.shoulder).dot(travel) > 0.04)
    assert(low.hand.clone().sub(high.hand).dot(travel) > 0.35)
  }
}
settings.reverse = false
for (const figure of [2, 3]) {
  for (const shift of [0.05, 0.15, 0.18]) {
    for (const delay of [0.3, 1.4, 1.8]) {
      Object.assign(settings, { figure, delay, shift })
      const first = pose(0.25),
        last = pose(0.25 + delay / period)
      near(first[figure === 2 ? 'head' : 'pivot'].x, shift)
      near(last[figure === 2 ? 'pivot' : 'head'].x, shift)
      const peak = 0.25 + sideDelay(ribFraction) / period
      const ribX = (t) => pose(t).spine[ribs].x
      near(ribX(peak - 0.01), ribX(peak + 0.01))
      assert(ribX(peak) > ribX(peak - 0.01))
      for (let i = 0; i < 180; i++) {
        const { frames, limbs } = pose(i / 180)
        near(frames[0].angleTo(frames[1]), 0)
        for (let j = 1; j < frames.length; j++)
          assert(frames[j].angleTo(frames[j - 1]) < 0.08, 'Local kink in the lateral wave')
        for (const l of limbs) assert(l.hip.distanceTo(l.ankle) < dimensions.thigh + dimensions.shin)
      }
    }
  }
  settings.delay = 0
  const p = pose(0.11)
  near(p.pivot.x, p.spine[ribs].x)
  near(p.pivot.x, p.head.x)
}
Object.assign(settings, { figure: 4, bend: 90 })
const startRau = pose(0)
const drive = pose(0.55 / period)
// Measure the points shown by Trails. Check the order of the wave and guard
// against reintroducing a travelling step or a second dip at the loop seam.
const cycle = () => Array.from({ length: 240 }, (_, i) => pose(i / 240))
const rau = cycle()
const range = (xs) => Math.max(...xs) - Math.min(...xs)
const peak = (part) => {
  const forward = rau.map((p) => p[part].z)
  return forward.indexOf(Math.max(...forward))
}
const heights = rau.map((p) => p.hips.y)
const travel = range(rau.map((p) => p.hips.z))
assert(travel > 0.19 && travel < 0.28)
assert(range(heights) < travel / 2)
const count = heights.length
const crests = heights.filter((y, i) => y > heights[(i + count - 1) % count] && y > heights[(i + 1) % count])
assert.equal(crests.length, 1)
assert(peak('hips') < peak('sternum') && peak('sternum') < peak('head'))
assert(drive.hips.z - startRau.hips.z > 0.135)
// Reach the front of the scoop while the chest is still catching up.
assert(peak('hips') / 60 < 0.95)
assert(pose(0.9 / period).sternum.z - startRau.sternum.z < 0.055)
assert(Math.min(...rau.map(p => 360 / Math.PI * Math.asin(p.frames[0].x))) < -20)
assert(Math.abs(drive.sternum.z - startRau.sternum.z) < 0.025)
assert(pose(1.85 / period).sternum.z > pose(1.55 / period).sternum.z)
assert(pose(1.85 / period).hips.z < pose(1.55 / period).hips.z)
// Separate the bottom of the dip from the back of the sweep. Coincident
// extrema bring the hip trail to a full stop and form a sharp cusp.
const lowest = heights.indexOf(Math.min(...heights))
// The knee yield now overlaps the forward reach. The pelvis moves
// through the bottom and starts rising before the forward reversal.
const through = rau[(lowest + 15) % count].hips
assert(lowest > 0 && lowest < peak('hips'))
assert(startRau.hips.y - heights[lowest] > 0.015)
assert(rau[lowest].hips.z - startRau.hips.z > 0.10)
assert(through.y > heights[lowest] && through.z > rau[lowest].hips.z + 0.01)
assert(rau[peak('sternum')].limbs[1].load > 0.65)
// In the full fold the head drops below the hips, while the hips
// themselves retain the shallow path checked above.
assert(rau.some(p => p.head.y < p.hips.y))
assert(startRau.frames[0].x > 0 && drive.frames[0].x < 0)
assert(drive.limbs[0].ankle.y > startRau.limbs[0].ankle.y)
assert(pose(0.125).pivot.z > pose(0.125).head.z)
assert(pose(0.43).pivot.z < pose(0.43).head.z)
assert(pose(0.65).head.y < pose(0.85).head.y)
// Follow the displayed trails at 60 Hz. Include the step across the seam.
// A tight turn at low speed can look like a peck even at low acceleration.
for (let bend = 5; bend <= 90; bend += 5) {
  Object.assign(settings, { figure: 4, bend, reach: 0.83 })
  const loop = cycle()
  const crest = values => values.indexOf(Math.max(...values))
  const forward = ['hips', 'sternum', 'head'].map(key => crest(loop.map(p => p[key].z)))
  assert(forward[0] < forward[1] && forward[1] < forward[2], 'Rau trail order at ' + bend)
  // The initial tuck used to reverse in the lumbar region before the
  // pelvis. Test both lobes, since the later fold alone missed this.
  const links = Array.from({ length: 18 }, (_, j) => loop.map(p => (p.frames[j] ?? p.neck).x))
  for (const sign of [-1, 1]) {
    const times = links.map(values => crest(values.map(x => sign * x)))
    // Adjacent peaks can share a frame at 60 Hz.
    assert(times.every((t, i) => !i || t >= times[i - 1]), 'Rau spine order at ' + bend)
  }
  const stations = [0, 5, 13, 17].map(j => links[j])
  const tuck = stations.map(values => crest(values.map(x => -x)))
  assert(tuck.every((t, i) => !i || t - tuck[i - 1] >= 5), 'Rau tuck order at ' + bend)
  const pitch = stations.map(crest)
  assert(pitch.every((t, i) => !i || t - pitch[i - 1] >= 9), 'Rau wave spacing at ' + bend)
  for (const [key, limit] of [['head', 2], ['sternum', 1.45], ['hips', 0.8]]) {
    const steps = loop.map((p, i) => p[key].clone().sub(loop[(i + 1) % loop.length][key]))
    for (const [i, step] of steps.entries()) {
      const next = steps[(i + 1) % steps.length]
      assert(step.angleTo(next) < Math.PI / 10, key + ' reversal in Rau at ' + bend)
      assert(step.distanceTo(next) * (loop.length / period) ** 2 < limit, key + ' acceleration in Rau at ' + bend)
    }
  }
}
// Track the forward wave through the trunk, independently of leg support.
for (const bend of [45, 90]) {
  for (const delay of [0, 0.5, 1.8, 1.4]) {
    Object.assign(settings, { figure: 5, bend, delay, reach: 0.83 })
    // Resolve adjacent peaks even at delays shorter than a second.
    const roll = Array.from({ length: 960 }, (_, i) => pose(i / 960))
    const peak = values => values.indexOf(Math.max(...values))
    const peaks = [...roll[0].frames, roll[0].neck].map((_, j) =>
      peak(roll.map(p => (p.frames[j] ?? p.neck).x)))
    near((peaks[0] - peaks[17]) * period / roll.length, delay)
    for (let j = 1; j <= 17; j++)
      assert(delay ? peaks[j] < peaks[j - 1] : peaks[j] === peaks[j - 1])
    // Relative pitch removes the hip hinge. These are animation
    // targets for the rig, measured from its straight reference pose.
    for (const [low, high, flex, extend] of [[0, 5, 34, 18], [5, 13, 22, 14]]) {
      const curve = roll.map(p => 360 / Math.PI *
        (Math.asin(p.frames[high].x) - Math.asin(p.frames[low].x)))
      assert(Math.max(...curve) < flex && Math.min(...curve) > -extend)
      if (delay === 1.4) {
        assert(Math.max(...curve) > flex - 2)
        assert(Math.min(...curve) < 2 - extend)
      }
    }
    if (delay === 1.4) {
      // Compare with the opposite order tested above for Rau. Measure
      // the actual forward positions as well as local spine inclinations.
      const [chest, waist, hips] = [p => p.sternum, p => p.spine[4], p => p.hips]
        .map(point => peak(roll.map(p => point(p).z)))
      assert(chest < waist && waist < hips)
      assert(roll[hips].sternum.z < roll[chest].sternum.z - 0.05)
      const curl = roll[peaks[17]].frames
      for (const i of [1, 6, 11]) assert(curl[i + 5].x > curl[i].x + 0.05)
    }
  }
}
for (const figure of [4, 5]) {
  Object.assign(settings, { figure, bend: 90, delay: 1.4, reach: 0.83 })
  const inclination = () => Math.max(...cycle().map(p => {
    const torso = p.limbs[0].shoulder.clone().lerp(p.limbs[1].shoulder, 0.5).sub(p.hips)
    return Math.atan2(torso.z, torso.y) * 180 / Math.PI
  }))
  for (const bend of [5, 30, 45, 60, 90]) {
    settings.bend = bend
    assert(Math.abs(inclination() - bend) < 0.2)
  }
  if (figure === 5) {
    const loop = cycle()
    const fps = loop.length / period
    for (const key of ['head', 'sternum', 'hips']) {
      const velocity = loop.map((p, i) =>
        p[key].clone().sub(loop[(i + loop.length - 1) % loop.length][key]).multiplyScalar(fps))
      velocity.forEach((v, i) => assert(v.distanceTo(velocity[(i + 1) % loop.length]) * fps < 2, key))
    }
  }
  for (let i = 0; i < 120; i++) {
    settings.reach = 0
    const tucked = pose(i / 120)
    settings.reach = 1
    const open = pose(i / 120)
    for (const [j, l] of open.limbs.entries()) {
      const other = tucked.limbs[j]
      assert(l.shoulder.distanceTo(l.wrist) > other.shoulder.distanceTo(other.wrist) + 0.04)
      assert(l.hand.distanceTo(other.hand) > 0.2)
    }
  }
}
for (const [figure, reverse] of variants) {
  Object.assign(settings, { figure, reverse, reach: 0.83, amplitude: 36, shift: 0.15, bend: 90 })
  const sample = simulateHair()
  for (let k = 0; k < 256; k++) {
    const t = k / 256
    const p = pose(t)
    const nape = sample(new Vector3(), t, Math.floor(guides / 2), 3)
      .sub(p.spine[15])
      .applyQuaternion(p.frames[15].clone().invert())
    assert(nape.z < -0.07, 'The middle layer must stay behind the neck')
    for (let j = 0; j < guides; j++) {
      const root = sample(new Vector3(), t, j, 0)
      near(root.distanceTo(scalp(new Vector3(), p, rootAngle(j), 1)), 0)
      let prev = root,
        length = 0
      for (let i = 1; i <= segments; i++) {
        const node = sample(new Vector3(), t, j, i)
        length += node.distanceTo(prev)
        prev = node
      }
      assert(Math.abs(length - lockLength(j)) < 0.01)
      assert(prev.distanceTo(sample(new Vector3(), t + 1 / 256, j, segments)) < 0.05)
      // Hair can lie across a horizontal back during the fold.
      if (figure === 5) assert(prev.y < root.y + (p.frames[16].x > 0.6 ? 0.05 : 0))
    }
  }
}
// Sample every directed movement pair, including opposite headings,
// airborne starts and targets, and a second selection before landing.
for (let phase = 0; phase < 16; phase++) {
  const tangents = new Map()
  const poses = variants.map(([figure, reverse]) => {
    Object.assign(settings, { figure, reverse })
    const t = phase / 16
    const p = pose(t)
    const dt = tangentSeconds / period
    tangents.set(p, { ahead: pose(t + dt), behind: pose(t - dt) })
    return p
  })
  for (const from of poses) for (const to of poses) {
    if (from === to) continue
    const leaving = tangents.get(from).ahead
    const entering = tangents.get(to).behind
    const moving = transition(from, to, leaving, entering)
    const dt = 0.0001, h = dt * 1000 / moving.duration
    for (const [a,b,c] of [[from, leaving, moving.at(h)], [to, entering, moving.at(1-h)]]) {
      const expected = b.head.clone().sub(a.head).divideScalar(tangentSeconds)
      const actual = c.head.clone().sub(a.head).divideScalar(dt)
      assert(expected.distanceTo(actual) < 0.04, 'Head velocity discontinuity')
    }
    for (const move of [transition(from, to), moving]) {
      assert.equal(move.at(0), from)
      assert.equal(move.at(1), to)
      let last = from
      for (let i = 1; i <= 36; i++) {
        const p = move.at(i / 36)
        near(p.limbs[0].load + p.limbs[1].load, 1)
        assert(p.limbs[0].knee.distanceTo(p.limbs[1].knee) > 0.12)
        assert(p.limbs[0].ankle.distanceTo(p.limbs[1].ankle) > 0.07)
        for (let j = 1; j <= 16; j++) near(p.spine[j].distanceTo(p.spine[j - 1]), link)
        for (const [j, l] of p.limbs.entries()) {
          near(l.hip.distanceTo(l.knee), dimensions.thigh)
          near(l.knee.distanceTo(l.ankle), dimensions.shin)
          near(l.shoulder.distanceTo(l.elbow), dimensions.upperArm)
          near(l.elbow.distanceTo(l.wrist), dimensions.forearm)
          if (l.load > 1e-6) {
            near(l.ball.y, dimensions.ballHeight)
            if (last.limbs[j].load > 1e-6) near(l.ball.distanceTo(last.limbs[j].ball), 0)
          }
        }
        last = p
      }
      const interrupted = move.at(0.38)
      const next = transition(interrupted, poses[4])
      assert(next.at(0.001).head.distanceTo(interrupted.head) < 0.001)
    }
  }
}
console.log('Passed all movement pairs at 16 phases and interrupted transitions.')
console.log('Passed motion, limb length, planted foot, weight transfer, wave timing and hair loop checks.')

// Compare the entire recovery at several depths. Joint limits and the order
// of forward peaks alone do not describe how the dancer returns upright.
function rollTiming(bend) {
  Object.assign(settings, { figure: 5, bend, reach: 0.83, delay: 1.4 })
  const fps = 240
  const samples = Array.from({ length: period * fps }, (_, i) => {
    const p = pose(i / (period * fps))
    const torso = p.limbs[0].shoulder.clone().lerp(p.limbs[1].shoulder, 0.5).sub(p.hips)
    return {
      lean: Math.atan2(torso.z, torso.y) * 180 / Math.PI,
      angles: [p.frames[0], p.frames[5], p.frames[9], p.frames[13], p.neck]
        .map(q => 360 / Math.PI * Math.asin(q.x)),
      height: p.hips.y,
    }
  })
  const n = samples.length
  const lean = samples.map(p => p.lean)
  const speed = samples.map((_, i) =>
    (lean[(i + 1) % n] - lean[(i + n - 1) % n]) * fps / 2)
  const rise = speed.indexOf(Math.min(...speed))
  const low = Math.min(...samples.map(p => p.height))
  const offsets = samples[0].angles.map((_, j) => {
    const series = samples.map(p => p.angles[j])
    return series.indexOf(Math.min(...series)) / fps
  })
  assert(offsets[0] - offsets[4] > 1, 'The return lost its stagger')
  assert(lean.filter(x => x > 80).length / fps < 0.95, 'The dancer stalled in the deep fold')
  assert(Math.abs(Math.max(...lean) - bend) < 0.1)
  assert(offsets.every((t, i) => !i || t < offsets[i - 1]), 'Check the order of recovery')
  return {
    bend,
    'least lean °': Math.min(...lean).toFixed(1),
    'above 80° (s)': (lean.filter(x => x > 80).length / fps).toFixed(2),
    'fastest rise °/s': (-speed[rise]).toFixed(1),
    'rise peak (s)': (rise / fps).toFixed(2),
    'hips lowest (s)': (samples.findIndex(p => p.height === low) / fps).toFixed(2),
    'minimum pitch (s), pelvis to head': offsets.map(t => t.toFixed(2)).join(' '),
  }
}
console.table([45, 60, 75, 90].map(rollTiming))

// Sweep every delay in the UI. A smooth position curve can still have
// a sharp reversal where a tracked point slows to a stop.
for (const bend of [45, 60, 75, 90]) {
  for (let tenth = 0; tenth <= 18; tenth++) {
    Object.assign(settings, { bend, delay: tenth / 10 })
    const loop = cycle()
    const peak = point => {
      const z = loop.map(p => point(p).z)
      return z.indexOf(Math.max(...z))
    }
    const label = bend + '° at ' + settings.delay + ' s'
    const waist = peak(p => p.spine[4])
    assert(peak(p => p.sternum) < waist && waist < peak(p => p.hips), label)
    for (const key of ['head', 'sternum', 'hips']) {
      const v = loop.map((p, i) => p[key].clone().sub(loop[(i + loop.length - 1) % loop.length][key]))
      for (const [i, step] of v.entries())
        assert(step.angleTo(v[(i + 1) % v.length]) < Math.PI / 6, key + ' reversal at ' + label)
    }
  }
}
console.log('Checked chest-to-hip order and trail turns in 76 complete Body roll cycles.')
