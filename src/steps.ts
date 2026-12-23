import { Quaternion, Vector3 as V } from 'three'
import { dimensions, hipOffsets, joint } from './rig.ts'

const Y = new V(0, 1, 0),
  X = new V(1, 0, 0)
const tau = Math.PI * 2
const yaw = (a: number) => new Quaternion().setFromAxisAngle(Y, a)
// Zero velocity and acceleration at lift-off, landing and weight handover.
const smooth = (x: number) => x ** 3 * (10 - 15 * x + 6 * x * x)
const clamp = (x: number) => Math.max(0, Math.min(1, x))

// The ball is the floor contact. The heel can peel up and swivel around it.
// A sole can move across the floor only during the free part of a step.
export function foot(s: number, ball: V, direction: number, rise: number, load: number) {
  const bearing = yaw(direction)
  const frame = bearing.clone().multiply(new Quaternion().setFromAxisAngle(X, rise))
  const ankle = joint('Foot', s).sub(joint('ToeBase', s)).applyQuaternion(frame).add(ball)
  const toe = joint('Toe', s).sub(joint('ToeBase', s)).applyQuaternion(bearing).add(ball)
  return { ball, ankle, toe, frame, bearing, load }
}

export function turningStep(t: number, angle: number, tilt: number, travelling: boolean, direction: number) {
  // Four alternating transfers. The pelvis follows the support change and the
  // next foot collects underneath it before opening for the next placement.
  const feet = [-1, 1].map((s) => {
    // Change the supporting leg and the landing direction together.
    // Time still advances through lift, placement and transfer.
    const offset = s === direction ? 0 : 0.5
    const cycle = t * 2 - offset
    const step = Math.floor(cycle + 0.5)
    const u = cycle - step
    const contactAngle = (step + offset) * Math.PI
    const swing = clamp((Math.abs(u) - 0.36) / 0.28)
    const progress = smooth(swing)
    const lift = Math.sin(Math.PI * progress)
    const where = direction * (contactAngle + Math.sign(u) * progress * Math.PI)
    const ball = new V(
      s * (0.139 - 0.067 * lift),
      dimensions.ballHeight + 0.055 * lift,
      0.052,
    ).applyQuaternion(yaw(where))
    // Bring the foot around while unloaded. Stay on the ball during a pivot.
    const facing = angle * 0.63 + where * 0.37 + s * 0.12
    const load = smooth(clamp((0.36 - Math.abs(u)) / 0.22))
    return foot(s, ball, facing, 0.025 + 0.31 * (1 - load) + 0.15 * lift, load)
  })
  // Smooth the support path over a longer interval than the actual transfer.
  // The hips are already travelling while the free foot is still in the air.
  const roll = 0.5 + direction * 0.5 * Math.cos(t * tau * 2)
  const support = feet[0]!.ball.clone().lerp(feet[1]!.ball, roll)
  const pivot = support.multiplyScalar(0.55)
  // Soften the knees enough to keep the higher hip within leg reach.
  pivot.y = 0.92 + 0.013 * Math.cos(t * tau * 4) - 0.021 * Math.sin(tilt)
  pivot.add(new V(-0.15 * Math.sin(tilt), 0, 0).applyQuaternion(yaw(travelling ? angle : 0)))
  pivot.add(new V(0, 0, -0.058).applyQuaternion(yaw(angle)))
  return { feet, pivot }
}

export function groundedFeet(shift: number, figure: number, size: number, loadFraction?: number) {
  const stagger = figure >= 4
  const balance = loadFraction ?? clamp(0.5 + shift / (figure === 4 ? 0.31 : figure === 5 ? 0.46 : 0.34))
  const width = figure === 4 ? 0.105 : figure === 5 ? 0.128 : 0.195
  // In the staggered stance the rear heel releases as the front leg takes weight.
  const heel = stagger ? size * (0.28 * smooth(clamp(0.5 + shift / 0.34)) + 0.16 * smooth(balance)) : 0
  return [-1, 1].map((s) => {
    const load = s > 0 ? balance : 1 - balance
    const ball = new V(s * width, dimensions.ballHeight, 0.13 + (stagger ? s * 0.16 : 0) + (figure === 5 && s > 0 ? 0.025 * size : 0))
    return foot(s, ball, s * 0.13, s < 0 ? heel : 0, load)
  })
}

// With the feet placed, find the maximum height that both hip sockets
// can reach. A smooth minimum keeps the knees soft through support changes.
export function placePelvis(pivot: V, rotation: Quaternion, feet: ReturnType<typeof groundedFeet>, softness = 0.012) {
  const reach = dimensions.thigh + dimensions.shin
  const hips = hipOffsets.map((offset) => offset.clone().applyQuaternion(rotation))
  for (const [i, offset] of hips.entries()) {
    const ankle = feet[i]!.ankle
    const x = pivot.x + offset.x - ankle.x,
      z = pivot.z + offset.z - ankle.z
    const ceiling = ankle.y - offset.y + Math.sqrt(reach * reach - x * x - z * z)
    pivot.y = (pivot.y + ceiling - Math.hypot(pivot.y - ceiling, softness)) / 2
  }
  return hips.map((offset) => offset.add(pivot))
}

export function leg(hip: V, foot: ReturnType<typeof groundedFeet>[number], pelvis: Quaternion, s: number) {
  const { ankle } = foot
  const along = ankle.clone().sub(hip)
  const length = along.length()
  const direction = along.normalize()
  const bend = new V(s * 0.17, 0, 1)
    .applyQuaternion(pelvis)
    .lerp(new V(0, 0, 1).applyQuaternion(foot.frame), 0.42)
    .projectOnPlane(direction)
    .normalize()
  const { thigh, shin } = dimensions
  const projection = (thigh ** 2 - shin ** 2 + length ** 2) / (2 * length)
  const knee = hip
    .clone()
    .addScaledVector(direction, projection)
    .addScaledVector(bend, Math.sqrt(Math.max(0, thigh ** 2 - projection ** 2)))
  return { knee, ...foot }
}
