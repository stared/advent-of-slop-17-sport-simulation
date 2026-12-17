import { Vector3 as V, Quaternion } from 'three'
export const tau = 2 * Math.PI
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1)
const rot = (axis: V, a: number) => new Quaternion().setFromAxisAngle(axis, a)
export const pivot = new V(0, 0.91, 0)
export const settings = { figure: 0, amplitude: 36, reach: 0.83, lag: 0.65 }
export const period = 4
export function pose(t: number) {
  const { figure: f, amplitude, reach, lag } = settings
  const a = (amplitude * Math.PI) / 180,
    phase = t * tau
  const spin = phase + 0.32 * Math.sin(phase)
  const turn = f < 2
  const yaw = turn ? spin : 0.12 * Math.sin(phase)
  const pelvis = rot(Y, yaw)
  const axis = [Y.clone().applyQuaternion(rot(Z, -a)), Y, Z, Z, Y, X][f]!
  const spine = [pivot.clone()]
  const frames = [pelvis]
  const masses: [V, number][] = []
  // Integrate local tangents from sacrum to skull base in metres.
  for (let i = 1; i <= 16; i++) {
    const u = i / 16
    let frame: Quaternion
    if (turn) {
      const tilt = -a * Math.min(1, u * 2.7)
      const lean = rot(Z, tilt)
      frame = f === 0 ? lean.multiply(pelvis) : pelvis.clone().multiply(lean)
    } else {
      const p = phase + (f === 2 || f === 5 ? 1 : -1) * u * lag * tau
      const bend = a * Math.sin(p) * (0.65 + 0.38 * u)
      frame = pelvis.clone()
      if (f === 4) frame.multiply(rot(Y, 0.55 * Math.sin(p))).multiply(rot(X, a * 0.76 * Math.cos(p)))
      frame.multiply(rot(f === 5 ? X : Z, bend))
    }
    frames.push(frame)
    const point = spine[i - 1]!.clone().add(new V(0, 0.039, 0).applyQuaternion(frame))
    spine.push(point)
    masses.push([point, 1.55])
  }
  const local = (origin: V, q: Quaternion, x: number, y: number, z: number) =>
    new V(x, y, z).applyQuaternion(q).add(origin)
  const chest = frames[12]!,
    neck = frames[16]!.clone().multiply(rot(X, 0.17 + 0.16 * Math.sin(phase - 0.7)))
  const head = local(spine[16]!, neck, 0, 0.094, 0.035)
  masses.push([head, 4.6])
  const limbs = [-1, 1].map((s) => {
    const shoulder = local(spine[12]!, chest, s * 0.174, 0, 0.022)
    const lift = 0.36 * Math.sin(phase - 0.55) * s - 0.25
    const arm = chest.clone().multiply(rot(Z, s * (reach * 1.35 + lift + 0.34)))
    const elbow = local(shoulder, arm, 0, -0.287, 0.025)
    const fore = arm
      .clone()
      .multiply(rot(X, -0.48 - 0.24 * Math.sin(phase - 1.1)))
      .multiply(rot(Z, s * 0.25))
    const wrist = local(elbow, fore, 0, -0.252, 0)
    const hand = local(wrist, fore, s * -0.042, -0.16, 0.024)
    masses.push(
      [shoulder.clone().lerp(elbow, 0.45), 1.8],
      [elbow.clone().lerp(wrist, 0.45), 1.1],
      [wrist, 0.4],
    )
    const hip = local(pivot, pelvis, s * 0.095, -0.038, 0.018)
    const ankle = local(
      new V(0, 0.072, 0),
      pelvis,
      s * (turn ? (s === 1 ? 0.066 : 0.29) : 0.2),
      0,
      s === 1 ? 0.06 : -0.14,
    )
    const along = ankle.clone().sub(hip)
    const knee = hip
      .clone()
      .lerp(ankle, 0.5)
      .addScaledVector(
        Z.clone().applyQuaternion(pelvis).projectOnPlane(along.clone().normalize()).normalize(),
        Math.sqrt(Math.max(0, 0.425 ** 2 - along.lengthSq() / 4)),
      )
    const toe = local(ankle, pelvis, s * 0.048, -0.044, 0.18)
    return { shoulder, elbow, wrist, hand, hip, knee, ankle, toe }
  })
  return { spine, frames, head, neck, limbs, axis, masses }
}
export type Pose = ReturnType<typeof pose>
export function measure(p: Pose, t: number) {
  const dt = 0.008,
    before = pose(t - dt / period),
    after = pose(t + dt / period)
  let inertia = 0,
    torque = 0
  p.masses.forEach(([point, m], i) => {
    const r = point.clone().sub(pivot)
    inertia += m * r.clone().cross(p.axis).lengthSq()
    const acc = after.masses[i]![0].clone()
      .add(before.masses[i]![0])
      .addScaledVector(point, -2)
      .multiplyScalar(1 / dt ** 2)
    torque += m * r.cross(acc).dot(p.axis)
  })
  return { inertia, torque, tilt: (p.spine[12]!.clone().sub(pivot).angleTo(Y) * 180) / Math.PI }
}
