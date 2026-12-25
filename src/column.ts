import { Quaternion, Vector3 as V } from 'three'
import { link, restRoot } from './rig.ts'

// Caudal to cranial. Each region occupies an integer number of motion
// intervals. The angles describe the axes of this model's vertebral bodies
// at rest, in degrees from vertical. They are not radiographic Cobb angles.
const regions = [
  { span: 5, axes: [14, 6, 0, -4, -7] },
  { span: 8, axes: [-9, -10, -10, -9, -7, -4, -1, 2, 5, 8, 10, 11] },
  { span: 3, axes: [12, 11, 9, 6, 2, -2, -5] },
]
let start = 0
export const segments = regions.flatMap(({ span, axes }) => {
  const step = span / axes.length
  const region = axes.map((angle, i) => {
    const level = start + (i + 0.5) * step + 0.5
    const base = Math.floor(level)
    return { base, mix: level - base, step, slope: Math.tan(angle * Math.PI / 180) }
  })
  start += span
  return region
})
// Close the resting chain over the head landmark while keeping the
// standing heights of the pelvis, shoulders and head fixed.
const slope = segments.reduce((s, b) => s + b.step * b.slope, 0) / start
const offsets = segments.map(b => new V(0, link * b.step, link * b.step * (b.slope - slope)))
export const bindColumn = [restRoot.clone()]
for (const v of offsets) bindColumn.push(bindColumn.at(-1)!.clone().add(v))

// Sample the same rigid links for the torso landmarks and the surface.
function interval(u: number) {
  const i = bindColumn.findIndex(p => p.y >= restRoot.y + u * link - 1e-8)
  const low = Math.max(0, i - 1)
  return { low, mix: (restRoot.y + u * link - bindColumn[low]!.y) / offsets[low]!.y }
}
const samples = Array.from({ length: 17 }, (_, i) => interval(i))
function landmarksOnColumn(points: V[]) {
  return samples.map(({ low, mix }) => points[low]!.clone().lerp(points[low + 1]!, mix))
}
export const bindSpine = landmarksOnColumn(bindColumn)

export function articulate(pivot: V, frames: Quaternion[], neck: Quaternion) {
  const column = [pivot]
  const rotations = segments.map(({ base, mix }, i) => {
    const q = frames[base]!.clone().slerp(frames[base + 1] ?? neck, mix)
    column.push(offsets[i]!.clone().applyQuaternion(q).add(column[i]!))
    return q
  })
  return { column, rotations, spine: landmarksOnColumn(column) }
}
