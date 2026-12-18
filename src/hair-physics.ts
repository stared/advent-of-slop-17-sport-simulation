import { Vector3 as V } from 'three'
import { period, pose, type Pose } from './model.ts'

export const guides = 23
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

export const rootAngle = (j: number) => 2.46 * (j / (guides - 1) - 0.5)
export const lockLength = (j: number) =>
  0.445 + 0.008 * Math.cos(j * 1.13) - 0.075 * Math.sin(rootAngle(j)) ** 2

function colliders(p: Pose): [V, number][] {
  const offset = (j: number, x: number, z: number) =>
    new V(x, 0, z).applyQuaternion(p.frames[j]!).add(p.spine[j]!)
  return [
    [new V(0, 0.102, 0.021).applyQuaternion(p.neck).add(p.spine[16]!), 0.096],
    [new V(0, 0.038, 0.024).applyQuaternion(p.neck).add(p.spine[16]!), 0.089],
    [p.spine[16]!, 0.068],
    [p.spine[14]!, 0.078],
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
    tangent = new V(),
    nape = new V()
  function advance(p: Pose, spheres: ReturnType<typeof colliders>, neighbors: V[]) {
    const root = scalp(nodes[0]!, p, angle, 1)
    tangent
      .set(0.23 * Math.sin(angle), -0.92, -0.49)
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
      // Friction between adjacent strands keeps the sheet together
      // near the scalp, but leaves the ends free to fan out.
      v.addScaledVector(delta.subVectors(neighbors[i]!, previous[i]!), 0.043 - (0.035 * i) / segments)
    }
    nodes[1]!.lerp(tangent, 0.36)
    // The central layers rest against the nape even in a deep curl.
    // Side layers can slip past the ears and over the shoulders.
    const wrap = Math.cos(angle) ** 2
    nape
      .set(0.105 * Math.sin(angle), 0, -0.106 * Math.cos(angle))
      .applyQuaternion(p.frames[16]!)
      .add(p.spine[16]!)
    nodes[2]!.lerp(nape, 0.28 * wrap)
    nape
      .set(0.118 * Math.sin(angle), 0, -0.105 * Math.cos(angle))
      .applyQuaternion(p.frames[15]!)
      .add(p.spine[15]!)
    nodes[3]!.lerp(nape, 0.35 * wrap)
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
  }
  return { nodes, advance }
}

// Bake the four-second loop once per movement. Pre-roll a cycle,
// then overlap the first second so the final step leads into the first.
// Seeking, slow motion and reversing then use the same physical trajectory.
export function simulateHair() {
  const poses = Array.from({ length: frames }, (_, i) => pose(i / frames))
  const body = poses.map(colliders)
  const data = new Float32Array(frames * guides * stride)
  const chains = Array.from({ length: guides }, (_, j) => chain(j, poses[0]!))
  const neighbors = chains.map((c) => c.nodes.map((node) => node.clone()))
  for (let step = -frames; step < frames + rate; step++) {
    const f = (step + frames) % frames
    const u = f / rate
    const weight = step < frames ? 1 : 1 - u * u * (3 - 2 * u)
    for (let j = 0; j < guides; j++) {
      const left = chains[Math.max(0, j - 1)]!.nodes
      const right = chains[Math.min(guides - 1, j + 1)]!.nodes
      for (let i = 1; i <= segments; i++) neighbors[j]![i]!.lerpVectors(left[i]!, right[i]!, 0.5)
    }
    for (let j = 0; j < guides; j++) {
      const { nodes, advance } = chains[j]!
      advance(poses[f]!, body[f]!, neighbors[j]!)
      if (step < 0) continue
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
  // Blending two bent chains shortens the links. Restore their lengths
  // from the fixed scalp outward after the overlap has been baked.
  const parent = new V(), child = new V()
  for (let f = 0; f < frames; f++) {
    for (let j = 0; j < guides; j++) {
      const base = (f * guides + j) * stride
      parent.fromArray(data, base)
      for (let i = 1; i <= segments; i++) {
        const k = base + 3 * i
        child.fromArray(data, k).sub(parent).setLength(lockLength(j) / segments)
        parent.add(child).toArray(data, k)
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
