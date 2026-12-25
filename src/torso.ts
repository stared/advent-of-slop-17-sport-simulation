import { MathUtils, Quaternion } from 'three'
import { bindColumn } from './column.ts'

const smooth = MathUtils.smoothstep
const base = bindColumn[0]!
const lumbarEnd = 5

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
    depth: number, core: number, offset: number
  }> = []
  for (let i = 0; i < rest.length; i += 3) {
    const x = rest[i]!, y = rest[i + 1]!, z = rest[i + 2]!
    const h = y - base.y
    if (h <= 0 || h >= 0.49) continue
    const start = i / 3 * stride
    let trunk = 0
    for (let k = start; k < start + stride; k++) {
      if (ids[k]! < bindColumn.length) trunk += weights[k]!
    }
    const core = smooth(trunk, 0.5, 0.85) * (1 - smooth(Math.abs(x), 0.045, 0.145)) *
      smooth(h, 0, 0.15) * (1 - smooth(h, 0.36, 0.49))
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

    const j = bindColumn.findIndex(v => v.y >= y)
    const a = bindColumn[j - 1]!, b = bindColumn[j]!
    const u = (y - a.y) / (b.y - a.y)
    const depth = a.z + (b.z - a.z) * u - z
    const back = smooth(depth, 0, 0.04)
    // A tapered, transversely rounded sheet spans the sacrum and ribs.
    // Dimensions in metres, fitted to this mesh. Keep its lateral contours.
    const radius = 0.075 - 0.027 * h - 1.6 * x * x
    sections.push({ i, j, u, x, z, depth, core, offset: core * back * (depth - radius) })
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
    // The exported waist already contains a standing arch. Keep up to
    // 35% of that relief in extension and tension the sheet in flexion.
    q.copy(rotations[0]!).invert().multiply(rotations[lumbarEnd]!)
    const bend = 2 * Math.atan2(q.x * Math.sign(q.w), Math.abs(q.w))
    const tension = 0.65 + 0.35 * smooth(bend, -0.28, 0.25)
    for (const { i, j, u, x, z, depth, core, offset } of sections) {
      const a = gradients[j - 1]!, b = gradients[j]!
      // Change of longitudinal length from bending around X and Z.
      // Widen compressed tissue and narrow stretched tissue smoothly.
      const strain = depth * (a.x + u * (b.x - a.x)) + x * (a.z + u * (b.z - a.z))
      points[i] = x * (1 - 0.28 * core * Math.tanh(strain))
      points[i + 2] = z + tension * offset
    }
    return points
  }
}
