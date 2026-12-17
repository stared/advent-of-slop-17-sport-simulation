import { MathUtils, Vector3 as V } from 'three'
import { settings, type Pose } from './model.ts'

export const turnRadius = 0.175
export const turnSweep = Math.PI * 1.58

// The straight reference passes through the origin used by measure().
// The arrow indicates angular direction. Its radius is purely graphical.
export function guide(p: Pose, right: V, direction?: V) {
  const turn = settings.figure < 2
  const tilt = settings.figure === 1
  const axis = p.axis
  // In Tilt the raised hand can pass directly over the pelvis. Give
  // extended arms more space without moving the arrow as a hand rises.
  const height = tilt ? 1 + 0.25 * settings.reach ** 2 : 0.64
  const center = p.origin.clone().addScaledVector(axis, turn ? height : 0)
  const start = p.origin.clone().addScaledVector(axis, tilt ? 0 : -0.54)
  const end = p.origin.clone().addScaledVector(axis, turn ? height - 0.092 : 0.54)

  // Keep the tip on the near side of the arc, where its tangent is easy
  // to see. Rotating this basis about the axis leaves the plane unchanged.
  const radial = right.clone().cross(axis)
  if (radial.lengthSq() < 1e-8) radial.set(0, 1, 0).cross(axis)
  // Leave the opening toward the dancer when looking down on a lean.
  const facing = direction ? Math.abs(direction.dot(axis)) : 0
  const overhead = tilt ? 0 : MathUtils.smoothstep(direction?.y ?? 0, 0.5, 0.98)
  radial.normalize().applyAxisAngle(axis, 0.59 - Math.PI * overhead)
  const tangent = axis.clone().cross(radial)
  // Give the head room inside the cue when looking down the axis.
  const clearance = tilt ? 0.05 + 0.62 * Math.sin((settings.amplitude * Math.PI) / 180) : 0.33
  const radius = turn ? turnRadius + clearance * MathUtils.smoothstep(facing, 0.59, 0.99) : 0.061
  return { start, end, center, radial, tangent, turn, radius }
}
