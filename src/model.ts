import { groundedFeet, leg, turningStep } from './steps.ts'
import { Vector3 as V, Quaternion } from 'three'
export const tau = 2 * Math.PI
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1)
const rot = (axis: V, a: number) => new Quaternion().setFromAxisAngle(axis, a)
export const settings = { figure: 0, amplitude: 36, reach: 0.83, lag: 0.65, shift: 0.15, delay: 1.4, size: 1 }
export const period = 4
const link = 0.039,
  neckLength = 0.094
const spineLength = 16 * link
export const ribs = 9
export const ribFraction = (ribs * link) / (spineLength + neckLength)

// Use the same lateral path in both directions. Each landmark is driven by its
// distance along the chain, so the delay applies to positions, not just angles.
export function sideDelay(u: number) {
  return settings.delay * (settings.figure === 3 ? u : 1 - u)
}

function lateralWave(phase: number) {
  const x = (height: number) =>
    settings.shift * Math.sin(phase - (tau * sideDelay(height / (spineLength + neckLength))) / period)
  // Recover the vertical component by inclining each link without stretching it.
  // At the slider limits the maximum slope is 0.18 * 2π * 0.45 / 0.718 < 1.
  const roll = (start: number, length: number) => rot(Z, -Math.asin((x(start + length) - x(start)) / length))
  return {
    pivot: new V(x(0), 0.882 + 0.026 * (x(0) / 0.18) ** 2, 0),
    frame: (i: number) => roll((i - 1) * link, link),
    neck: roll(spineLength, neckLength),
  }
}

// Stationary Rau, from the side. These are control poses for a periodic cubic
// B-spline, estimated from the sequence at 7:12–7:16 of the tutorial.
// Forward and downward sacrum travel (m), then inclinations from vertical (°).
// Positive pitch is forward. The lower back recovers before the upper back.
const rauControls = [
  // forward, down, lumbar, ribs, neck base, head, rear heel lift (m)
  [0, 0.01, 0, 0, 0, 0, 0.025],
  [0.14, 0.015, -8, -20, -10, 2, 0.065],
  [0.075, 0, 8, -14, -22, -24, 0.055],
  [-0.13, 0.095, 51, 17, -7, -15, 0.022],
  [-0.19, 0.19, 62, 39, 22, 4, 0.01],
  [-0.17, 0.215, 37, 66, 85, 100, 0.014],
  [-0.11, 0.19, 13, 51, 74, 90, 0.019],
  [-0.04, 0.07, -5, 12, 37, 57, 0.025],
]
function stationaryRau(t: number) {
  const n = rauControls.length
  const p = t * n,
    i = Math.floor(p),
    u = p - i
  const weights = [(1 - u) ** 3, 4 - 6 * u * u + 3 * u ** 3, 1 + 3 * u + 3 * u * u - 3 * u ** 3, u ** 3]
  const sample = (column: number) =>
    (weights.reduce((sum, w, j) => sum + w * rauControls[(((i + j - 1) % n) + n) % n]![column]!, 0) *
      settings.size) /
    6
  const pitch = (deg: number) => rot(X, (deg * Math.PI) / 180)
  const low = sample(2),
    mid = sample(3),
    high = sample(4)
  return {
    pivot: new V(0, 0.908 - sample(1), sample(0)),
    heel: sample(6),
    frame: (index: number) => {
      const s = (index - 1) / 15
      return pitch((1 - s) ** 2 * low + 2 * s * (1 - s) * mid + s * s * high)
    },
    neck: pitch(sample(5)),
  }
}

export function pose(t: number) {
  const { figure: f, amplitude, reach, lag } = settings
  const a = (amplitude * Math.PI) / 180,
    phase = t * tau
  const spin = phase - 0.055 * Math.sin(4 * phase)
  const turn = f < 2
  const side = f === 2 || f === 3 ? lateralWave(phase) : null
  const rau = f === 4 ? stationaryRau(t) : null
  const step = turn ? turningStep(t, spin, a, f === 1) : null
  const pulse = Math.sin(phase)
  const pivot =
    step?.pivot ?? side?.pivot ?? rau?.pivot ?? new V(0, 0.88 - 0.045 * Math.cos(phase) * a, 0.15 * a * pulse)
  // A small lead in floor pressure anticipates the pelvis in the rising wave.
  const pressure = f === 3 ? settings.shift * Math.sin(phase + 0.24) : pivot.x
  const feet = step?.feet ?? groundedFeet(pressure, pivot.z, (rau?.heel ?? 0) / 0.13, !!rau, f === 5)
  const pelvis = turn
    ? rot(Y, spin)
    : side
      ? rot(Z, 0.55 * pivot.x)
      : rot(X, rau ? -0.8 * pivot.z : -0.27 * a * pulse)
  const axis = [Y.clone().applyQuaternion(rot(Z, -a)), Y, Z, Z, X, X][f]!
  const spine = [pivot]
  const frames = [pelvis]
  const masses: [V, number][] = []
  // Integrate local tangents from sacrum to skull base in metres.
  for (let i = 1; i <= 16; i++) {
    const u = i / 16
    let frame: Quaternion
    if (turn) {
      const tilt = -a * Math.min(1, u * 2.7)
      const lean = rot(Z, tilt)
      const twist = rot(Y, spin - u * (0.21 + 0.07 * Math.cos(phase * 4)))
      frame = f === 0 ? lean.multiply(twist) : twist.multiply(lean)
    } else if (side) {
      frame = side.frame(i)
    } else if (rau) {
      frame = rau.frame(i)
    } else {
      frame = rot(X, a * Math.sin(phase + u * lag * tau) * (0.65 + 0.38 * u))
    }
    frames.push(frame)
    const point = spine[i - 1]!.clone().add(new V(0, link, 0).applyQuaternion(frame))
    spine.push(point)
    masses.push([point, 1.55])
  }
  const local = (origin: V, q: Quaternion, x: number, y: number, z: number) =>
    new V(x, y, z).applyQuaternion(q).add(origin)
  const chest = frames[12]!
  const neck =
    side?.neck ??
    rau?.neck ??
    frames[16]!
      .clone()
      .multiply(rot(X, turn ? 0.15 + 0.18 * Math.sin(phase - 0.7) : 0))
      .multiply(rot(Y, turn ? 0.35 : 0))
  const head = local(spine[16]!, neck, 0, neckLength, 0.035)
  masses.push([head, 4.6])
  const limbs = [-1, 1].map((s) => {
    const shoulder = local(spine[12]!, chest, s * 0.174, 0, 0.022)
    // Carry the hands with a slight delay and soften each wrist separately.
    // In profile the far arm reaches a little farther forward.
    const follow = Math.sin(phase - 0.9 + 0.12 * s)
    let arm: Quaternion, fore: Quaternion
    if (rau) {
      const sway = settings.size * Math.sin(phase + 0.28 + s * 0.1)
      const lift = settings.size * Math.sin(phase - 0.11 + s * 0.08)
      arm = rot(X, 0.06 - 0.41 * sway - 0.14 * s).multiply(rot(Z, s * (0.21 + 0.47 * reach)))
      fore = rot(X, -1.82 - 0.57 * lift - 0.14 * s + 0.28 * (1 - reach)).multiply(rot(Z, -s * 0.31))
    } else if (f === 5) {
      const swing = 0.22 * a * follow
      arm = rot(X, 0.23 - 0.27 * s - swing).multiply(rot(Z, s * 0.38))
      fore = rot(X, -0.23 - 0.32 * s - 1.4 * swing).multiply(rot(Z, s * 0.07))
    } else {
      const lift = 0.5 + 0.5 * follow
      const spread = turn
        ? 0.26 + reach * (s < 0 ? 1.16 + 0.5 * lift : 0.56 + 0.5 * (1 - lift))
        : 0.16 + reach * 0.6
      arm = chest
        .clone()
        .multiply(rot(Z, s * spread))
        .multiply(rot(X, turn ? -0.28 : -0.08))
      const flex = turn ? 0.43 + (1 - reach) * 1.15 + 0.22 * Math.cos(phase - 0.4) : 0.43
      fore = arm
        .clone()
        .multiply(rot(X, -flex))
        .multiply(rot(Z, s * (turn ? 0.42 : 0.16)))
    }
    const roll = -s * (rau ? 0.96 : f === 5 ? 0.42 : 0.71)
    const palm = fore
      .clone()
      .multiply(rot(Y, roll))
      .multiply(rot(Z, -s * (0.015 + 0.065 * follow)))
      .multiply(rot(X, 0.03 + 0.06 * follow))
    fore.multiply(rot(Y, 0.56 * roll))
    const elbow = local(shoulder, arm, 0, -0.266, 0)
    const wrist = local(elbow, fore, 0, -0.237, 0)
    const hand = local(wrist, palm, 0, -0.172, 0)
    masses.push(
      [shoulder.clone().lerp(elbow, 0.45), 1.8],
      [elbow.clone().lerp(wrist, 0.45), 1.1],
      [wrist, 0.4],
    )
    const hip = local(pivot, pelvis, s * 0.095, -0.038, 0.018)
    return {
      shoulder,
      elbow,
      wrist,
      hand,
      arm,
      fore,
      palm,
      hip,
      ...leg(hip, feet[s < 0 ? 0 : 1]!, pelvis, s),
    }
  })
  return { spine, frames, head, neck, limbs, axis, masses, pivot, origin: f === 0 ? spine[10]! : pivot }
}
export type Pose = ReturnType<typeof pose>
export function measure(p: Pose, t: number) {
  const dt = 0.008,
    before = pose(t - dt / period),
    after = pose(t + dt / period)
  let inertia = 0,
    torque = 0
  p.masses.forEach(([point, m], i) => {
    // Use world acceleration, with moment arms relative to the current axis.
    const r = point.clone().sub(p.origin)
    inertia += m * r.clone().cross(p.axis).lengthSq()
    const acc = after.masses[i]![0].clone()
      .add(before.masses[i]![0])
      .addScaledVector(point, -2)
      .multiplyScalar(1 / dt ** 2)
    torque += m * r.cross(acc).dot(p.axis)
  })
  return { inertia, torque }
}
