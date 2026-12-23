import { Vector3 as V } from 'three'
import type { Pose } from './model.ts'

// A periodic feed-forward plan. Keep the floor and the foot placements fixed.
// First estimate the center of pressure implied by the whole moving skeleton,
// then distribute the weight, or carry the trunk over the pivoting foot.
const count = 64
const tau = 2 * Math.PI
function particles(p: Pose): [V, number][] {
  const points: [V, number][] = [...p.masses, [p.hips, 6]]
  for (const l of p.limbs) {
    points.push([l.hip.clone().lerp(l.knee, 0.43), 7],
      [l.knee.clone().lerp(l.ankle, 0.43), 3],
      [l.ankle.clone().lerp(l.ball, 0.5), 1])
  }
  return points
}

// Retain the low frequencies of the transfer. Given a horizontal error in
// pressure, solve dx - h/g * dx'' = error for a periodic pelvis correction.
// Faster changes need less displacement, and correction begins before landing.
function series(values: number[], period: number, mode: 'load' | 'turn' | 'shift') {
  const translate = mode !== 'load'
  const terms = Array.from({ length: translate ? 13 : 7 }, (_, k) => {
    const freq = k * tau
    const response = translate ? 0.8 + 0.083 * (freq / period) ** 2 : 1
    // Keep rapid foot exchanges from jolting the torso four times per turn.
    const smoothing = mode === 'turn' ? 1 + (k / 4) ** 4 : 1
    const scale = (k ? 2 : 1) / (count * response * smoothing)
    let cos = 0, sin = 0
    values.forEach((v, j) => {
      cos += v * Math.cos(freq * j / count)
      sin += v * Math.sin(freq * j / count)
    })
    return { freq, x: scale * cos, y: scale * sin }
  })
  return (t: number) => terms.reduce((a, k) =>
    a + k.x * Math.cos(k.freq * t) + k.y * Math.sin(k.freq * t), 0)
}
export type Transfer = { x: number; z: number; load?: number }
export function supportPlan(period: number, turn: boolean, stagger: boolean, sample: (t: number) => Pose) {
  const poses = Array.from({ length: count }, (_, j) => sample(j / count))
  const points = poses.map(particles)
  const errors = poses.map((p, i) => {
    const before = points[(i + count - 1) % count]!
    const after = points[(i + 1) % count]!
    let normal = 0, x = 0, z = 0
    points[i]!.forEach(([r, m], j) => {
      const a = before[j]![0].clone().add(after[j]![0]).addScaledVector(r, -2).multiplyScalar((count / period) ** 2)
      normal += m * (9.81 + a.y)
      x += m * ((9.81 + a.y) * r.x - r.y * a.x)
      z += m * ((9.81 + a.y) * r.z - r.y * a.z)
    })
    x /= normal
    z /= normal
    if (turn) {
      for (const [j, l] of p.limbs.entries()) {
        const contact = new V(j ? -0.017 : 0.017, 0, -0.020).applyQuaternion(l.bearing).add(l.ball)
        x -= contact.x * l.load
        z -= contact.z * l.load
      }
      return { x: -x, z: -z, load: 0 }
    }
    const a = p.limbs[0]!.ball, b = p.limbs[1]!.ball
    const lateral = (x - a.x) / (b.x - a.x)
    // A staggered stance also allows pressure to roll along each sole.
    const forward = stagger ? (z - a.z + 0.042) / (b.z - a.z) : lateral
    const load = Math.min(0.95, Math.max(0.05, 0.85 * forward + 0.15 * lateral))
    return { x: stagger ? 0.62 * (load - lateral) * (b.x - a.x) : 0, z: 0, load }
  })
  const mode = turn ? 'turn' : 'shift'
  const dx = series(errors.map(e => e.x), period, mode)
  const dz = series(errors.map(e => e.z), period, mode)
  const fraction = series(errors.map(e => e.load), period, 'load')
  return (t: number): Transfer => ({
    x: dx(t), z: dz(t), load: turn ? undefined : Math.max(0, Math.min(1, fraction(t))),
  })
}
