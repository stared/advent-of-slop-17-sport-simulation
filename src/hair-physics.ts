import { Vector3 as V } from 'three'
import { period, pose, type Pose } from './model.ts'

export const guides = 13
export const segments = 9
const rate = 64
const frames = rate * period
const stride = (segments + 1) * 3

// Fixed scalp, from the hairline over the crown to the root of a loose lock.
export function scalp(out: V, p: Pose, angle: number, u: number) {
  const part = 0.74 + 0.16 * Math.abs(Math.sin(angle))
  const a = part + (Math.PI + 0.06 - part) * u
  const r = Math.cos(angle)
  return out
    .set(0.092 * Math.sin(angle), 0.109 + 0.106 * r * Math.sin(a), 0.02 + 0.112 * r * Math.cos(a))
    .applyQuaternion(p.neck)
    .add(p.spine[16]!)
}

export const rootAngle = (j: number) => 2.64 * (j / (guides - 1) - 0.5)
export const lockLength = (j: number) =>
  0.39 + 0.03 * Math.cos(j * 2.7) - 0.044 * Math.abs(Math.sin(rootAngle(j)))

function colliders(p: Pose): [V, number][] {
  const offset = (j: number, x: number, z: number) =>
    new V(x, 0, z).applyQuaternion(p.frames[j]!).add(p.spine[j]!)
  return [
    [new V(0, 0.102, 0.021).applyQuaternion(p.neck).add(p.spine[16]!), 0.096],
    [p.spine[15]!, 0.067],
    [offset(12, 0, 0.024), 0.112],
    [offset(10, 0, 0.034), 0.134],
    [offset(7, 0, 0.039), 0.117],
    [offset(12, -0.1, 0.021), 0.093],
    [offset(12, 0.1, 0.021), 0.093],
    [p.limbs[0]!.shoulder, 0.074],
    [p.limbs[1]!.shoulder, 0.074],
  ]
}

// Damped Verlet integration in world space. A strand is pinned at the scalp,
// has a preferred tangent at its root and can slide over the body.
function chain(j: number, first: Pose) {
  const angle = rootAngle(j)
  const length = lockLength(j) / segments
  const initial = scalp(new V(), first, angle, 1)
  const nodes = Array.from({ length: segments + 1 }, (_, i) => initial.clone().add(new V(0, -i * length, 0)))
  const previous = nodes.map((v) => v.clone())
  const delta = new V(),
    tangent = new V()
  return (p: Pose, spheres: ReturnType<typeof colliders>) => {
    const root = scalp(nodes[0]!, p, angle, 1)
    tangent
      .set(0.24 * Math.sin(angle), -0.92, -0.41)
      .normalize()
      .applyQuaternion(p.neck)
      .multiplyScalar(length)
      .add(root)
    for (let i = 1; i <= segments; i++) {
      const v = nodes[i]!
      delta.subVectors(v, previous[i]!)
      previous[i]!.copy(v)
      v.addScaledVector(delta, 0.958)
      v.y -= 9.81 / (rate * rate)
    }
    nodes[1]!.lerp(tangent, 0.36)
    // Bend resistance spreads changes of direction over adjacent links.
    for (let i = 1; i < segments; i++) {
      delta.addVectors(nodes[i - 1]!, nodes[i + 1]!).multiplyScalar(0.5)
      nodes[i]!.lerp(delta, 0.14)
    }
    for (let pass = 0; pass < 5; pass++) {
      for (let i = 1; i <= segments; i++) {
        const a = nodes[i - 1]!,
          b = nodes[i]!
        // A lock pushed onto a shoulder can buckle. Keep alternate nodes
        // apart with a soft constraint, resisting hairpin bends.
        if (i > 1 && pass < 4) {
          const left = nodes[i - 2]!
          delta.subVectors(b, left)
          const chord = delta.length()
          if (chord < 1.8 * length) {
            delta.multiplyScalar(0.35 * ((1.8 * length) / Math.max(chord, 1e-8) - 1))
            b.add(delta)
            if (i > 2) left.sub(delta)
          }
        }
        delta.subVectors(b, a)
        delta.multiplyScalar(1 - length / Math.max(delta.length(), 1e-8))
        const split = i > 1 && pass < 4
        if (split) a.addScaledVector(delta, 0.5)
        b.addScaledVector(delta, split ? -0.5 : -1)
        for (let k = 0; k < spheres.length; k++) {
          const sphere = spheres[k]!,
            r = sphere[1]
          const d2 = b.distanceToSquared(sphere[0])
          if (d2 < r * r)
            b.addScaledVector(delta.subVectors(b, sphere[0]), r / Math.sqrt(Math.max(1e-12, d2)) - 1)
        }
      }
    }
    return nodes
  }
}

// Bake the four-second loop once per movement. Pre-roll a cycle,
// then overlap the first second so the final step leads into the first.
// Seeking, slow motion and reversing then use the same physical trajectory.
export function simulateHair() {
  const poses = Array.from({ length: frames }, (_, i) => pose(i / frames))
  const body = poses.map(colliders)
  const data = new Float32Array(frames * guides * stride)
  for (let j = 0; j < guides; j++) {
    const advance = chain(j, poses[0]!)
    for (let step = -frames; step < frames + rate; step++) {
      const f = (step + frames) % frames
      const nodes = advance(poses[f]!, body[f]!)
      if (step < 0) continue
      const u = f / rate
      const weight = step < frames ? 1 : 1 - u * u * (3 - 2 * u)
      const base = (f * guides + j) * stride
      for (let i = 0; i < nodes.length; i++) {
        const v = nodes[i]!,
          k = base + 3 * i
        data[k] = data[k]! * (1 - weight) + v.x * weight
        data[k + 1] = data[k + 1]! * (1 - weight) + v.y * weight
        data[k + 2] = data[k + 2]! * (1 - weight) + v.z * weight
      }
    }
  }
  const next = new V()
  return (out: V, t: number, j: number, i: number) => {
    const time = (t - Math.floor(t)) * frames
    const f = Math.floor(time)
    const key = (frame: number) => (frame * guides + j) * stride + i * 3
    return out.fromArray(data, key(f)).lerp(next.fromArray(data, key((f + 1) % frames)), time - f)
  }
}
