import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Ray, Vector3 } from 'three'
import { restRoot } from './src/rig.ts'
import { pose, settings } from './src/model.ts'
import { makeSkin } from './src/skin.ts'

const bytes = readFileSync(new URL('./src/body.bin', import.meta.url))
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

// Opposite thighs can intersect even when every individual face points
// outwards. Test the edges against the opposite surface, omitting only
// pairs joined at a vertex. Use boxes to skip distant pairs.
const thighs = [[], []]
for (let i = 0; i < indices.length; i += 3) {
  const corners = Array.from(indices.subarray(i, i + 3))
  const points = corners.map((j) => new Vector3().fromArray(rest, 3 * j))
  if (!points.some((v) => v.y > 0.54 && v.y < 0.83 && Math.abs(v.x) < 0.1)) continue
  const side = Number(points.some((v) => v.x > 0))
  thighs[side].push({ i, corners, points, box: new Box3() })
}
const ray = new Ray(),
  hit = new Vector3()
function crosses({ points }, other) {
  for (let i = 0; i < 3; i++) {
    const from = points[i],
      to = points[(i + 1) % 3]
    ray.origin.copy(from)
    ray.direction.subVectors(to, from).normalize()
    if (
      ray.intersectTriangle(...other.points, false, hit) &&
      hit.distanceToSquared(from) < from.distanceToSquared(to)
    )
      return true
  }
  return false
}
function checkContact(figure, t) {
  for (const side of thighs)
    for (const { points, corners, box } of side) {
      for (let i = 0; i < 3; i++) points[i].fromArray(positions, 3 * corners[i])
      box.setFromPoints(points)
    }
  for (const left of thighs[0])
    for (const right of thighs[1]) {
      if (!left.box.intersectsBox(right.box) || left.corners.some((v) => right.corners.includes(v))) continue
      if (crosses(left, right) || crosses(right, left))
        assert.fail(`Thigh intersection in figure ${figure} at ${t}s, faces ${left.i / 3} and ${right.i / 3}`)
    }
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
const variants = [[0, false], [0, true], [1, false], [1, true], [2, false], [3, false], [4, false], [5, false]]
for (const controls of [
  { ...settings },
  { ...settings, bend: 45 },
  { ...settings, bend: 90, delay: 0 },
  { ...settings, bend: 75, delay: 0.8 },
  { amplitude: 55, shift: 0.18, delay: 1.8, bend: 90 },
  { amplitude: 0, shift: 0.18, delay: 0, bend: 45 },
  { amplitude: 27, shift: 0.1, delay: 1.8, bend: 68 },
])
  for (const [figure, reverse] of variants) {
    Object.assign(settings, controls, { figure, reverse })
    for (let j = 0; j < 80; j++) {
      const p = pose(j / 80)
      skin(p)
      checkContact(figure, j / 20)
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

// Inspect both sides of the rendered contour in a reproducible level stance.
// These are shape regression checks in metres for this mesh.

Object.assign(settings, { figure: 3, shift: 0 })
const level = pose(0)
skin(level)

function radii(height, mesh = positions, inner = false) {
  const y = (mesh === rest ? restRoot : level.pivot).y + height
  const side = inner ? [Infinity, Infinity] : [0, 0]
  for (const { i } of faces)
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j] * 3,
        b = indices[i + ((j + 1) % 3)] * 3
      const ay = mesh[a + 1],
        by = mesh[b + 1]
      if (y < Math.min(ay, by) || y >= Math.max(ay, by)) continue
      const x = mesh[a] + ((mesh[b] - mesh[a]) * (y - ay)) / (by - ay)
      const s = Number(x > 0)
      side[s] = (inner ? Math.min : Math.max)(side[s], Math.abs(x))
    }
  return side
}
const profile = Array.from({ length: 15 }, (_, j) => radii(0.18 - 0.02 * j))
// Below the arch the inner edges should open gradually, in both the
// original mesh and the weight-bearing stance. A local reversal here
// previously formed a visible bump on each side.
for (const mesh of [rest, positions]) {
  const inner = Array.from({ length: 10 }, (_, i) => radii(-0.15 - 0.01 * i, mesh, true))
  for (const side of [0, 1])
    for (let i = 1; i < inner.length; i++) {
      const step = inner[i][side] - inner[i - 1][side]
      assert(step > 0 && step < 0.007, 'Abrupt change in inner thigh contour')
    }
}
for (const side of [0, 1]) {
  const edge = profile.map((pair) => pair[side])
  assert(Math.abs(edge[0] - 0.128) < 0.006, 'Unexpected waist width')
  assert(Math.abs(edge[12] - radii(-0.06, rest)[side]) < 0.006, 'Hip width changed under load')
  for (let i = 1; i < edge.length - 1; i++) {
    const deviation = edge[i] - (edge[i - 1] + edge[i + 1]) / 2
    assert(Math.abs(deviation) < 0.002, 'Corner on outer hip')
  }
}
