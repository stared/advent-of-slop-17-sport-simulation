import { MathUtils, Quaternion } from 'three'
import { bindColumn } from './column.ts'

const smooth = MathUtils.smoothstep
const base = bindColumn[0]!
const lumbarEnd = 5
const upperRibs = 15

// Average bending over a band of the trunk. Twist about the long axis
// has no first-order effect on the length of a longitudinal fibre.
const bands = bindColumn.map((_, j) => {
  const lo = Math.max(0, j - 2), hi = Math.min(bindColumn.length - 1, j + 2)
  return { lo, hi, length: bindColumn[hi]!.y - bindColumn[lo]!.y }
})

// Bind the trunk in cross sections. On the central back the vertebrae
// carry the surface. The original weights take over towards the sockets.
export function makeTorso(rest: Float32Array, ids: Uint8Array, weights: Float32Array, stride: number) {
  const sections: Array<{
    i: number, j: number, u: number, x: number, z: number,
    y: number, depth: number, core: number, lift: number, compression: number, traction: number
  }> = []
  for (let i = 0; i < rest.length; i += 3) {
    const x = rest[i]!, y = rest[i + 1]!, z = rest[i + 2]!
    const h = y - base.y
    if (h <= -0.205 || h >= 0.49) continue
    const start = i / 3 * stride
    let trunk = 0
    for (let k = start; k < start + stride; k++) {
      if (ids[k]! < bindColumn.length) trunk += weights[k]!
    }
    if (!trunk) continue
    const j = Math.max(1, bindColumn.findIndex(v => v.y >= y))
    const a = bindColumn[j - 1]!, b = bindColumn[j]!
    const u = Math.max(0, (y - a.y) / (b.y - a.y))
    const depth = a.z + (b.z - a.z) * u - z
    // Fade thigh influence into the sacrum over the full gluteal
    // region. A short transition concentrates strain just below L5.
    const dorsal = smooth(depth, 0, 0.045)
    const ribs = smooth(h, 0.22, 0.37)
    const shoulder = smooth(trunk, 0.5, 0.85)
    const centre = 1 - smooth(Math.abs(x), 0.072 - 0.027 * ribs, 0.155 - 0.01 * ribs)
    const core = centre * (1 - ribs * (1 - shoulder)) * (1 - smooth(h, 0.36, 0.49)) * (
      dorsal * smooth(h, -0.205, 0.04) * smooth(trunk, 0, 0.48) +
      (1 - dorsal) * smooth(h, 0, 0.14) * smooth(trunk, 0.5, 0.85))
    if (!core) continue
    // Compact the retained influences so the skinning loop can stop at zero.
    let at = start
    for (let k = start; k < start + stride; k++) {
      const id = ids[k]!
      const w = weights[k]! * (1 - core + (id < bindColumn.length ? core / trunk : 0))
      if (w > 0) {
        ids[at] = id
        weights[at++] = w
      }
    }
    weights.fill(0, at, start + stride)

    const back = dorsal * core
    // Bind thickness in metres. The two tangential contributions
    // represent local sacral glide and traction from the rib cage.
    // The local contribution decays with distance from the pelvis.
    const radius = 0.082 - 0.04 * h - 1.6 * x * x
    const relief = back * smooth(h, -0.03, 0.15) * (depth - radius)
    const traction = back * smooth(h, 0.045, 0.24)
    const lift = back * smooth(h, -0.053, 0.04) * (0.003 + 0.023 * Math.exp(-Math.max(h, 0) / 0.05))
    const compression = back * smooth(h, -0.08, 0.015) * (1 - smooth(h, 0.05, 0.3)) * 0.019
    sections.push({ i, j, u, x, y, z: z + relief, depth, core, traction, lift, compression })
  }

  const points = rest.slice()
  const gradients = bands.map(() => ({ x: 0, z: 0 }))
  const q = new Quaternion()
  return (rotations: Quaternion[]) => {
    for (const [j, { lo, hi, length }] of bands.entries()) {
      q.copy(rotations[lo]!).invert().multiply(rotations[hi]!)
      const scale = 2 * Math.sign(q.w) / length
      gradients[j]!.x = q.x * scale
      gradients[j]!.z = q.z * scale
    }
    q.copy(rotations[0]!).invert().multiply(rotations[lumbarEnd]!)
    const bend = 2 * Math.atan2(q.x * Math.sign(q.w), Math.abs(q.w))
    // Strain is relative to the pelvis. A rigid hip hinge cannot
    // recruit either sliding mode. Slack tissue in extension has
    // less travel than taut tissue in flexion.
    const limit = bend < 0 ? 0.32 : 1
    const tension = limit * Math.tanh(bend / (0.32 * limit))
    q.copy(rotations[0]!).invert().multiply(rotations[upperRibs]!)
    const stretch = Math.tanh(2 * q.x * Math.sign(q.w))
    // Rib traction grows progressively with total flexion.
    const pull = 0.033 * stretch ** 3

    for (const { i, j, u, x, y, z, depth, core, traction, lift, compression } of sections) {
      const a = gradients[j - 1]!, b = gradients[j]!
      // Change of longitudinal length from bending around X and Z.
      // Widen compressed tissue and narrow stretched tissue smoothly.
      const strain = depth * (a.x + u * (b.x - a.x)) + x * (a.z + u * (b.z - a.z))
      points[i] = x * (1 - 0.28 * core * Math.tanh(strain))
      points[i + 1] = y + tension * lift + pull * traction
      points[i + 2] = z + tension * compression
    }
    return points
  }
}
