import { MathUtils, Vector3 as V } from 'three'
import { settings, type Pose } from './model.ts'

export const turnRadius = 0.175
export const turnSweep = Math.PI * 1.58
export const pelvicRadius = 0.073
export const pelvicSweep = Math.PI * 0.56

// Only turns get a shaft. A wave's measurement axis through the sacrum
// is a convention for the plots, not a pivot constraining the dancer.
export function guide(p: Pose, direction?: V, body = false) {
  const turn = settings.figure < 2
  const tilt = settings.figure === 1
  const axis = p.axis
  // In Tilt the raised hand can pass directly over the pelvis. Give
  // extended arms more space without moving the arrow as a hand rises.
  const height = tilt ? 1 + 0.25 * settings.reach ** 2 : 0.64
  const center = p.origin.clone().addScaledVector(axis, turn ? height : 0)
  // With the dancer visible show only the direction at the centre of the
  // overhead arrow. The full measurement line belongs in the skeleton view.
  const start = turn && body
    ? center.clone().addScaledVector(axis, -0.085)
    : p.origin.clone().addScaledVector(axis, turn && !tilt ? -0.54 : 0)
  const end = turn && body
    ? center.clone().addScaledVector(axis, 0.085)
    : p.origin.clone().addScaledVector(axis, turn ? height - 0.092 : 0)

  // The tip follows the chest's forward direction around the axis.
  // This includes the upper body's lag relative to the stepping feet.
  // In waves the arc is centred on the pelvis's local up direction.
  const radial = turn
    ? new V(0, 0, 1).applyQuaternion(p.frames[12]!)
    : new V(0, 1, 0).applyQuaternion(p.frames[0]!)
  radial.projectOnPlane(axis).normalize()
  const facing = direction ? Math.abs(direction.dot(axis)) : 0
  // The arrow follows the motion. The signed torque convention stays fixed.
  const normal = axis.clone().multiplyScalar(p.direction)
  const tangent = normal.clone().cross(radial)
  // Give the head room inside the cue when looking down the axis.
  const clearance = tilt ? 0.05 + 0.62 * Math.sin((settings.amplitude * Math.PI) / 180) : 0.39
  const radius = turn ? turnRadius + clearance * MathUtils.smoothstep(facing, 0.6, 0.94) : pelvicRadius
  return { start, end, center, radial, tangent, normal, turn, radius }
}
