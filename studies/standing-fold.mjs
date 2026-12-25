// A constructed palms-down reference for the model in Compare.html.
// Run with Node's TypeScript support to print the 15 cm skin measurement.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Vector3 as V, Quaternion } from 'three'
import { dimensions, hipOffsets, restRoot } from '../src/rig.ts'
import { foot } from '../src/steps.ts'
import { assemblePose, mobility } from '../src/model.ts'
import { makeSkin } from '../src/skin.ts'

const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const pitch = degrees => new Quaternion().setFromAxisAngle(X, degrees * Math.PI / 180)
const feet = [-1, 1].map(s => foot(s, new V(0.105 * s, dimensions.ballHeight, 0.135), 0, 0, 0.5))
const offset = hipOffsets[0].clone().lerp(hipOffsets[1], 0.5)
const length = (dimensions.thigh + dimensions.shin) * Math.cos(2 * Math.PI / 180)
const lumbar = mobility.slice(0, 5).reduce((sum, joint) => sum + joint.flex, 0)

function fold(u, hinge, flex) {
  const back = 0.153 * Math.sin(u * 1.94)
  const ankle = feet[0].ankle
  const height = ankle.y + Math.sqrt(length ** 2 - back ** 2 - (ankle.x - hipOffsets[0].x) ** 2)
  const hip = new V(0, height, ankle.z - back)
  const scale = flex / lumbar * u * (1 + 0.58 * (1 - u))
  let angle = hinge
  const frames = [pitch(angle)]
  for (const joint of mobility) frames.push(pitch(angle += joint.flex * scale))
  const neck = frames.pop()
  const pivot = hip.sub(offset.clone().applyQuaternion(frames[0]))
  const arms = [-1, 1].map(s => {
    const twist = degrees => new Quaternion().setFromAxisAngle(Y, degrees * Math.PI / 180)
    const lean = radians => new Quaternion().setFromAxisAngle(Z, radians)
    return {
      arm: pitch(-3 * u).multiply(lean(s * 0.09)),
      fore: pitch(-9 * u).multiply(lean(s * 0.09)).multiply(twist(-s * 60)),
      palm: pitch(-96 * u ** 2).multiply(twist(-s * 90)),
      girdle: frames[12].clone().multiply(twist(-s * 19 * u)).multiply(lean(s * 0.17 * u)),
    }
  })
  return assemblePose(pivot, frames, neck, feet, arms, X, 1, false, 0)
}

export function standingFold(flex = 56) {
  // Solve the hinge for 22 mm wrist clearance with a small knee bend.
  let lo = 65, hi = 142
  for (let j = 0; j < 20; j++) {
    const mid = (lo + hi) / 2
    if (fold(1, mid, flex).limbs[0].wrist.y > 0.022) lo = mid
    else hi = mid
  }
  return u => fold(u, lo * u, flex)
}

// Intersect the posterior mesh with the midline in material coordinates.
// Reuse those barycentric coordinates at both ends of the fold.
function strip() {
  const data = readFileSync(new URL('../src/body.bin', import.meta.url))
  const { indices, rest, positions, skin } = makeSkin(data.buffer.slice(data.byteOffset, data.byteOffset + data.length))
  const samples = []
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = Array.from(indices.subarray(i, i + 3), k => k * 3)
    const x = rest[a], y = rest[a + 1]
    if (rest[a + 2] > 0 || Math.min(x, rest[b], rest[c]) > 0 || Math.max(x, rest[b], rest[c]) < 0) continue
    const dx = rest[b] - x, dy = rest[b + 1] - y, ex = rest[c] - x, ey = rest[c + 1] - y
    const det = dx * ey - dy * ex
    if (!det) continue
    for (let j = 0; j < 220; j++) {
      const h = restRoot.y + (j - 40) / 1000 - y
      const u = (-x * ey - h * ex) / det, v = (dx * h + dy * x) / det
      if (Math.min(u, v, 1 - u - v) < -1e-6) continue
      const point = arr => new V().fromArray(arr, a).multiplyScalar(1 - u - v)
        .addScaledVector(new V().fromArray(arr, b), u).addScaledVector(new V().fromArray(arr, c), v)
      if (!samples[j] || point(rest).z < samples[j](rest).z) samples[j] = point
    }
  }
  return pose => {
    skin(pose)
    const points = samples.map(sample => sample(positions))
    const distances = [0]
    for (let i = 1; i < points.length; i++)
      distances.push(distances.at(-1) + points[i].distanceTo(points[i - 1]))
    return distances
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arc = strip(), pose = standingFold()
  const start = arc(pose(0)), end = arc(pose(1))
  for (const mm of [-39, -29, -19, -9, 1]) {
    const i = mm + 40, target = start[i] + 0.15
    const j = start.findIndex(d => d >= target)
    const w = (target - start[j - 1]) / (start[j] - start[j - 1])
    const change = end[j - 1] * (1 - w) + end[j] * w - end[i] - 0.15
    console.log(mm, 'mm from root →', (change * 100).toFixed(2), 'cm longer')
  }
}
