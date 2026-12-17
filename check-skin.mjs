import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { pose, settings } from './src/model.ts'
import { makeSkin } from './src/skin.ts'

const bytes = readFileSync(new URL('./src/dancer.bin', import.meta.url))
const { rest, positions, indices, skin, transforms, weights, ids, influences } = makeSkin(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
)
const a = new Vector3(),
  b = new Vector3(),
  c = new Vector3()
function area(vertices, i) {
  a.fromArray(vertices, 3 * indices[i])
  b.fromArray(vertices, 3 * indices[i + 1])
  c.fromArray(vertices, 3 * indices[i + 2])
  return b.sub(a).cross(c.sub(a))
}

// Predict the outward normal from the bone rotations at all three corners.
// A flipped or collapsed triangle projects little or no area on that plane.
const faces = []
for (let i = 0; i < indices.length; i += 3) {
  const n = area(rest, i)
  if (a.y < 0.66 || a.y > 1.17 || Math.abs(a.x) > 0.195 || n.lengthSq() < 1e-12) continue
  const bones = new Map()
  for (let corner = i; corner < i + 3; corner++) {
    const start = indices[corner] * influences
    for (let k = start; k < start + influences && weights[k]; k++) {
      const bone = transforms[ids[k]]
      bones.set(bone, (bones.get(bone) ?? 0) + weights[k])
    }
  }
  faces.push({ i, bones: [...bones], normal: n.clone().normalize(), area: n.length() })
}
assert(faces.length > 1800)
let poses = 0
const transformed = new Vector3(),
  out = new Vector3()
for (const controls of [
  { ...settings },
  { amplitude: 55, shift: 0.18, delay: 1.8, size: 1 },
  { amplitude: 0, shift: 0.18, delay: 0, size: 0.5 },
  { amplitude: 27, shift: 0.1, delay: 1.8, size: 0.75 },
])
  for (let figure = 0; figure < 6; figure++) {
    Object.assign(settings, controls, { figure })
    for (let j = 0; j < 80; j++) {
      const p = pose(j / 80)
      skin(p)
      poses++
      for (const f of faces) {
        out.set(0, 0, 0)
        for (const [bone, w] of f.bones)
          out.addScaledVector(transformed.copy(f.normal).transformDirection(bone), w)
        const ratio = area(positions, f.i).dot(out.normalize()) / f.area
        if (!(ratio > 0.02))
          assert.fail(
            `Collapsed hip triangle ${f.i / 3} in figure ${figure} at ${j / 20}s (area ratio ${ratio})`,
          )
      }
    }
  }
console.log(`Checked ${faces.length} waist, hip and thigh triangles in each of ${poses} poses.`)
