import { Quaternion, Vector3 as V } from 'three'
import { dimensions, hipOffsets, joint } from './rig.ts'

const Y = new V(0, 1, 0),
  X = new V(1, 0, 0)
const tau = Math.PI * 2
const yaw = (a: number) => new Quaternion().setFromAxisAngle(Y, a)
// Zero velocity and acceleration at lift-off and landing.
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
  // At shallow inclinations the travelling turn needs more room on the outside step.
  const travel = travelling ? 0.070 * Math.exp(-3.5 * tilt) : 0
  // Each leg alternates a free swing with a planted turn. Two transfers
  // and one swing fill a half cycle, keeping the loads complementary.
  const width = 0.1 + 0.022 * Math.sin(tilt)
  const flight = 0.34
  const release = (1 - flight) / 2
  const feet = [-1, 1].map((s) => {
    // Change the supporting leg and the landing direction together.
    // Time still advances through lift, placement and transfer.
    const offset = s === direction ? 0 : 0.5
    const cycle = t * 2 - offset
    const step = Math.floor(cycle + 0.5)
    const u = cycle - step
    const contactAngle = (step + offset) * Math.PI
    const swing = clamp((Math.abs(u) - release) / flight)
    const progress = smooth(swing)
    const lift = Math.sin(Math.PI * progress)
    const where = direction * (contactAngle + Math.sign(u) * progress * Math.PI)
    const forward = 0.012 + 0.017 * Math.sin(tilt)
    const ball = new V(
      (s * width + travel) * (1 - 2 * progress) + forward * Math.sign(u) * direction * lift,
      dimensions.ballHeight + 0.028 * lift,
      forward * (1 - 2 * progress) - Math.sign(u) * direction * s * 0.074 * lift,
    ).applyQuaternion(yaw(direction * contactAngle))
    // Bring the foot around while unloaded. Stay on the ball during a pivot.
    const facing = angle * 0.87 + where * 0.13 + s * 0.085
    const load = 0.5 - 0.5 * Math.cos(Math.PI * clamp((release - Math.abs(u)) / (0.5 - flight)))
    // Roll through the forefoot before lift-off and after landing.
    const peel = 0.5 - 0.5 * Math.cos(tau * u)
    return foot(s, ball, facing, 0.025 + 0.31 * peel + 0.10 * lift, load)
  })
  // At each quarter turn the loaded side changes sign. Its lateral
  // offset therefore traces the opposite orbit. Carry the fundamental
  // here and let the pressure solver account for the actual contacts.
  const pivot = new V(direction * width * 0.46, 0, 0).applyQuaternion(yaw(-direction * t * tau))
  // Soften the knees enough to keep the higher hip within leg reach.
  pivot.y = 0.902 + 0.008 * Math.cos(t * tau * 4) - 0.034 * Math.sin(tilt)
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
  // The kneecap follows the horizontal facing of the hip and foot.
  // Flexing the trunk must not turn the knee out at a deep hinge.
  const across = X.clone().applyQuaternion(pelvis)
  const bend = new V(s * 0.17, 0, 1)
    .applyQuaternion(yaw(Math.atan2(-across.z, across.x)))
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
