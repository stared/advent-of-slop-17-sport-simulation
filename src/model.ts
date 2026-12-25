import { supportPlan, type Transfer } from './support.ts'
import { groundedFeet, leg, placePelvis, turningStep } from './steps.ts'
import { Vector3 as V, Quaternion } from 'three'
import { dimensions, hands, hipOffsets, joint, link, restSpine, shoulderLevel, spineLength } from './rig.ts'
export const tau = 2 * Math.PI
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1)
const rot = (axis: V, a: number) => new Quaternion().setFromAxisAngle(axis, a)
export type HipPath = 'clockwise' | 'counterclockwise' | 'eight'
export const settings = { figure: 0, hipPath: 'clockwise' as HipPath, reverse: false, amplitude: 36, reach: 0.83, shift: 0.15, delay: 1.4, bend: 90 }
export const period = 4
export const trailSpan = 3 / 4 // leave the next quarter of the cycle clear
export const trailFade = 1.5
const neckLength = dimensions.head
export const ribs = 9
const ribFraction = (ribs * link) / (spineLength + neckLength)

// Set the arrival time for each landmark from its distance along the chain.
export function sideDelay(u: number) {
  return settings.delay * (settings.figure === 3 ? u : 1 - u)
}

function lateralAngles(phase: number) {
  const wave = (u: number) => Math.sin(phase - (tau * sideDelay(u)) / period)
  const hip = settings.shift * wave(0)
  const head = settings.shift * wave(1)
  const straight = settings.shift * Math.cos(Math.PI * settings.delay / period)
  const capacity = settings.figure === 3 ? 0.076 : 0.059
  const bow = capacity * Math.tanh((settings.shift - straight) / capacity)
  // A circular arc with sagitta b and chord L turns through about 8b/L.
  // Distribute that turn as a travelling wave, keeping the sacrum tangent.
  const turn = 8 * bow / (spineLength + neckLength)
  const angles = [0, 0]
  let vertical = link, lateral = 0
  for (let i = 2; i <= 17; i++) {
    const angle = angles[i - 1]! + turn / 16 * wave((i - 1.5) / 16)
    angles.push(angle)
    const length = i === 17 ? neckLength : link
    vertical += length * Math.cos(angle)
    lateral += length * Math.sin(angle)
  }
  // Rotate the chain as a whole to satisfy the two horizontal endpoints.
  const tilt = -Math.asin((head - hip) / Math.hypot(vertical, lateral)) - Math.atan2(lateral, vertical)
  const frame = (i: number) => rot(Z, tilt + angles[i]!)
  return { hip, frame, angles, tilt }
}

// The rib peak depends on the integrated chain, especially at long delays.
// Locate it in the same coordinate that the Front view displays.
export function ribPeak() {
  const right = (t: number) => {
    const { hip, angles, tilt } = lateralAngles(t * tau / period)
    let x = hip
    for (let i = 1; i <= ribs; i++) x -= link * Math.sin(tilt + angles[i]!)
    return x
  }
  let t = period / 4 + sideDelay(ribFraction)
  for (let step = period / 16; step > 0.0001; step /= 2) {
    if (right(t - step) > right(t)) t -= step
    else if (right(t + step) > right(t)) t += step
  }
  return t
}

function lateralWave(phase: number) {
  const { hip, frame } = lateralAngles(phase)
  // Extension and depth are the two components of one weight transfer.
  // Tree pushes off before the sacrum arrives. Snake yields after arrival.
  const arrival = phase - tau * sideDelay(0) / period
  const transfer = arrival + (settings.figure === 3 ? 1 : -1) * 0.28 * settings.delay / 1.8
  const width = settings.shift / 0.18
  const load = Math.sin(transfer)
  const speed = Math.cos(transfer)
  const level = 0.899 - width * (0.008 + 0.033 * speed ** 2)
  const depth = width * (0.034 * load * speed - 0.014 * speed ** 2)
  return {
    pivot: new V(hip, level, depth),
    pelvis: frame(0), frame, neck: frame(17),
  }
}

// A travelling cosine in pitch gives a travelling sine in local bend.
// Use a positive envelope so the ribs bend less without changing timing.
const joints = Array.from({ length: 17 }, (_, i) => {
  const u = (i + 0.5) / 17
  return { u, mobility: 1 + 0.63 * Math.cos(tau * u) }
})
function bendPerSwing(lag: number) {
  // Symmetry cancels the odd component about the middle. Scale the even
  // component so the head receives the same swing as the pelvis.
  const projection = joints.reduce((sum, { u, mobility }) =>
    sum + mobility * Math.cos(lag * (u - 0.5)), 0)
  return 2 * Math.sin(lag / 2) / projection
}

function travellingPitch(phase: number, lag: number, swing: number, bias: number, curve: number) {
  const amplitude = swing * bendPerSwing(lag)
  const angles = [bias + swing * Math.cos(phase)]
  for (const { u, mobility } of joints) {
    // Bias flexion toward the lower back and leave the neck near neutral.
    const mean = curve * (1 + Math.cos(Math.PI * u)) / joints.length
    const bend = amplitude * Math.sin(phase - lag * u)
    angles.push(angles.at(-1)! + mobility * (mean + bend))
  }
  return (i: number) => rot(X, angles[i]!)
}

// Both waves use the hip sockets as the root of the leg chain. Orient
// the sacrum around that midpoint so pitch cannot lift the hip trail.
const hipCentre = hipOffsets[0]!.clone().lerp(hipOffsets[1]!, 0.5)
function standingWave(frame: (i: number) => Quaternion, orbit: number, stride: number,
  radius: number, drop: number, centre: number, slope = 0) {
  // At the forward extremum horizontal speed is zero
  // and vertical speed is negative. The comparison page changes height only.
  const vertical = settings.hipPath === 'eight'
    ? Math.sin(2 * orbit)
    : (settings.hipPath === 'counterclockwise' ? -1 : 1) * Math.cos(orbit)
  const forward = stride * (centre + radius * Math.sin(orbit))
  // A descending roll transfers weight onto a yielding front leg.
  // Incline its oval in proportion to reach. Keep the study eight level.
  const yieldAtFront = settings.hipPath === 'eight' ? 0 : slope * (forward - stride * centre)
  const height = 0.85 + stride * (drop * vertical - 0.077) - yieldAtFront
  const pelvis = frame(0)
  const pivot = new V(0, height, forward).sub(hipCentre.clone().applyQuaternion(pelvis))
  return { pivot, forward, pelvis, frame, neck: frame(17), stride }
}

function stationaryRau(t: number, size: number) {
  const phase = tau * t
  const degree = size * Math.PI / 180
  // Pitch leads the ribs. Bias the swing around a more upright trunk,
  // leaving room to open behind vertical before the ascending curl.
  const frame = travellingPitch(phase - tau * 2.24 / period, tau * 0.75 / period,
    59 * degree, 24 * degree, 13 * degree)
  const orbit = phase + 0.14 * Math.sin(phase)
  return standingWave(frame, orbit, size ** 0.7, 0.147, 0.055, 0.004)
}

function waveTime(i: number) {
  return 0.25 + settings.delay * (1 - i / 17)
}

export function hipPeak() {
  // Leave the hips behind the rib crest by just over a quarter cycle.
  return waveTime(9) + 1.16
}

function bodyRoll(phase: number, size: number) {
  const lag = tau * settings.delay / period
  const mid = phase - tau * waveTime(8.5) / period
  // A common hinge adds no local curvature. Resolve the swing into
  // a travelling component and the remaining in-phase motion about
  // the hips. Bound the total spinal bend even for a long wave.
  const amplitude = 1.04 * size
  const demand = amplitude * joints.length * bendPerSwing(lag)
  const swing = amplitude / (1 + (demand / 1.19) ** 4) ** 0.25
  const hinge = (amplitude - swing * Math.cos(lag / 2)) * Math.cos(mid)
  const frame = travellingPitch(mid - lag / 2, -lag, swing,
    0.59 * size + hinge, 0.14 * lag * swing)
  const orbit = phase - tau * hipPeak() / period + Math.PI / 2
  const stride = Math.sqrt(size)
  return standingWave(frame, orbit, stride, 0.163, 0.052, -0.02 * size, 0.27 * stride)
}

// Read the actual tilt crest after superposing the hinge and wave.
// Four quadrature samples recover the phase of a biased sinusoid.
export function rollPeak(i: number) {
  const size = waveScale()
  const pitch = (quarter: number) => {
    const q = bodyRoll(quarter * tau / 4, size).frame(i)
    return 2 * Math.atan2(q.x, q.w)
  }
  return period * Math.atan2(pitch(1) - pitch(3), pitch(0) - pitch(2)) / tau
}

// The two waves distribute the fold differently. Calibrate against the
// visible hip-to-shoulder line once for each combination of controls.
const scales = new Map<string, number>()
function waveScale(): number {
  const { figure, bend, reach, delay } = settings
  const key = [figure, bend, reach, figure === 5 ? delay : 0].join('/')
  const cached = scales.get(key)
  if (cached !== undefined) return cached
  let lo = 0, hi = 1.03
  for (let i = 0; i < 12; i++) {
    const scale = (lo + hi) / 2
    const inclination = (t: number) => {
      const p = poseAtScale(t, scale)
      const torso = p.limbs[0]!.shoulder.clone().lerp(p.limbs[1]!.shoulder, 0.5).sub(p.hips)
      return Math.atan2(torso.z, torso.y) * 180 / Math.PI
    }
    let peak = 0, time = 0
    for (let j = 0; j < 24; j++) {
      const angle = inclination(j / 24)
      if (angle > peak) {
        peak = angle
        time = j / 24
      }
    }
    // Refine around the best sample, including across the loop seam.
    for (let step = 1 / 48; step > 0.0005; step /= 2) {
      const left = inclination(time - step), right = inclination(time + step)
      if (Math.max(left, right) > peak) {
        time += left > right ? -step : step
        peak = Math.max(left, right)
      }
    }
    if (peak < bend) lo = scale
    else hi = scale
  }
  const scale = (lo + hi) / 2
  scales.set(key, scale)
  return scale
}

const plans = new Map<string, (t: number) => Transfer>()
export function pose(t: number) {
  const size = settings.figure >= 4 ? waveScale() : 1
  const key = [settings.figure, settings.hipPath, settings.reverse, settings.amplitude, settings.shift,
    settings.bend, settings.delay, settings.reach].join('/')
  let plan = plans.get(key)
  if (!plan) {
    plan = supportPlan(period, settings.figure < 2, settings.figure >= 4, u => poseAtScale(u, size))
    if (plans.size >= 64) plans.clear()
    plans.set(key, plan)
  }
  return poseAtScale(t, size, plan(t))
}

function poseAtScale(t: number, size: number, transfer?: Transfer) {
  const { figure: f, amplitude } = settings
  const reach = f === 2 || f === 3 ? 0.83 : settings.reach
  const a = (amplitude * Math.PI) / 180,
    phase = t * tau
  // Keep the inclination on the same side. Reversing the yaw changes
  // which shoulder comes through first, even at the same inclination.
  // With the lean on the dancer's left (+X), negative yaw carries
  // the tilted head forward (+Z). Roasted starts by folding instead.
  const forward = f === 1 ? -1 : 1
  const direction = settings.reverse && f < 2 ? -forward : forward
  const spinAt = (p: number) => direction * (p - 0.034 * Math.sin(4 * p))
  const spin = spinAt(phase)
  const twistAt = (p: number, i: number) =>
    spinAt(p - (i / 16) * (0.14 + 0.10 * Math.sin(a)))
  const turn = f < 2
  const side = f === 2 || f === 3 ? lateralWave(phase) : null
  const rau = f === 4 ? stationaryRau(t, size) : null
  const step = turn ? turningStep(t, spin, a, f === 1, direction) : null
  const roll = f === 5 ? bodyRoll(phase, size) : null
  const pivot = step?.pivot ?? side?.pivot ?? rau?.pivot ?? roll!.pivot
  const feet = step?.feet ?? groundedFeet(rau?.forward ?? roll?.forward ?? pivot.x, f, roll?.stride ?? rau?.stride ?? size, transfer?.load)
  if (transfer) {
    pivot.x += transfer.x
    pivot.z += transfer.z
  }
  // Roasted passes through opposite side bends. In Tilt the low
  // shoulder stays low and the gaze stays on the turning side.
  const gaze = direction * (f === 0 ? 0.52 * Math.cos(twistAt(phase, 12)) : 0.28 * Math.tanh(a / 0.12))
  const neckBend = f === 1 ? 0.29 * Math.tanh(a / 0.078) / (1 + 3 * a * a) : 0
  const look = rot(Z, -neckBend).multiply(rot(X, f === 0 ? -0.065 : -0.055)).multiply(rot(Y, gaze))
  function turnFrame(i: number) {
    // Let the pelvis carry part of the inclination, then distribute the
    // rest up to the chest. The axis stays fixed in the room for Roasted.
    const u = Math.min(1, i / 11)
    const upper = f === 0 ? Math.max(0, i - 12) / 4 : 0
    const lean = rot(Z, -a * (0.2 + 0.8 * u) - upper * 0.15 * Math.tanh(a / 0.42))
    const twist = rot(Y, twistAt(phase, i))
    const frame = f === 0 ? lean.multiply(twist) : twist.multiply(lean)
    if (i > 12) frame.multiply(new Quaternion().slerp(look, (i - 12) / 5))
    return frame
  }
  const pelvis = turn ? turnFrame(0) : (side ?? rau ?? roll!).pelvis
  const axis = [Y.clone().applyQuaternion(rot(Z, -a)), Y, Z, Z, X, X][f]!
  const frames = [pelvis]
  for (let i = 1; i <= 16; i++) frames.push(turn ? turnFrame(i) : (side ?? rau ?? roll!).frame(i))
  const chest = frames[shoulderLevel]!
  const neck =
    side?.neck ??
    rau?.neck ??
    roll?.neck ??
    (turn ? frames[16]!.clone().multiply(new Quaternion().slerp(look, 0.2)) : frames[16]!)
  // Free arms respond to the ribs with successively longer delays.
  // Keep gravity in the reference frame as the torso folds over.
  const pitchAt = (seconds: number) => {
    const time = t - seconds / period
    const wave = rau ? stationaryRau(time, size) : bodyRoll(time * tau, size)
    return 2 * Math.asin(wave.frame(shoulderLevel).x)
  }
  const lead = rau || roll ? pitchAt(rau ? 0.16 : 0.10) : 0
  const lag = rau || roll ? pitchAt(rau ? 0.32 : 0.24) : 0
  // In Roasted the arms trail the ribs. In Tilt the low arm reaches
  // into the sweep and the high arm counterbalances it.
  const armOffset = (seconds: number) =>
    twistAt(phase + seconds * tau / period, shoulderLevel) - twistAt(phase, shoulderLevel)
  const arms = [-1, 1].map((s) => {
    // The advancing side changes on reversal. Let that hand anticipate
    // the shoulder in Tilt while the opposite hand trails the turn.
    const leading = s * direction < 0
    const timing = reach * (f === 1 && leading ? 0.18 : -0.13)
    const elbowOffset = turn ? rot(axis, armOffset(0.45 * timing)) : null
    const wristOffset = turn ? rot(axis, armOffset(timing)) : null
    const follow = rau || roll ? Math.sin(lag) : side
      ? Math.sin(phase - tau * sideDelay(ribFraction) / period - 0.32) * settings.shift / 0.18
      : Math.sin(phase - 0.9 + 0.12 * s * direction) * (f === 1 ? 0.55 : 1)
    let arm: Quaternion, fore: Quaternion
    if (rau || roll) {
      const spread = 0.16 + reach * (0.78 - 0.24 * Math.sin(lead) + 0.15 * s)
      const opening = reach ** 2 * (0.79 + 0.31 * s)
      const swing = 0.36 * lead - opening
      arm = rot(X, swing).multiply(rot(Z, s * spread))
      const flex = 0.18 + (1 - reach) * 0.99 + 0.18 * Math.sin(lag)
      fore = rot(X, 0.36 * lag - opening)
        .multiply(rot(Z, s * (spread + 0.38 * (lead - lag))))
        .multiply(rot(X, -flex))
    } else {
      const lift = 0.5 + 0.5 * follow
      const spread = turn
        ? 0.26 + reach * (leading ? 1.16 + 0.5 * lift : 0.56 + 0.5 * (1 - lift))
        : 0.16 + reach * (0.6 + 0.19 * s * follow)
      // Open the two shoulders in opposite directions. As reach falls
      // to zero both elbows gather in front of the ribs.
      const sweep = f === 1 ? 0.36 * reach + s * direction * (0.1 + 0.47 * reach) : 0
      const swing = turn ? -0.28 + sweep : -0.13 - 0.15 * s * follow
      arm = chest
        .clone()
        .multiply(rot(Z, s * spread))
        .multiply(rot(X, swing))
      const flex = turn ? 0.43 + (1 - reach) * 1.15 + 0.22 * Math.cos(phase - 0.4) : 0.43
      fore = arm.clone()
      if (elbowOffset && wristOffset) {
        arm.premultiply(elbowOffset)
        fore.premultiply(wristOffset)
        // Gather both forearms inward at the compact end of Arm reach.
        fore.multiply(rot(Y, -s * 0.85 * (1 - reach)))
      }
      fore.multiply(rot(X, -flex)).multiply(rot(Z, s * (turn ? 0.42 * reach : 0.16)))
    }
    const pronation = -s * (rau ? 0.96 : f === 5 ? 0.42 : 0.71)
    const palm = fore
      .clone()
      .multiply(rot(Y, pronation))
      .multiply(rot(Z, -s * (0.015 + 0.065 * follow)))
      .multiply(rot(X, 0.03 + 0.06 * follow))
    fore.multiply(rot(Y, 0.56 * pronation))
    // The collarbone pivots with the reach. Resolve elevation in the
    // chest frame so leaning the entire body does not shrug the shoulders.
    const armDirection = new V(0, -1, 0).applyQuaternion(arm).applyQuaternion(chest.clone().invert())
    const elevation = Math.acos(Math.max(-1, Math.min(1, -armDirection.y)))
    const girdle = chest
      .clone()
      .multiply(rot(Y, -s * armDirection.z * 0.22))
      .multiply(rot(Z, s * Math.max(0, elevation - Math.PI / 4) * 0.32 * (turn ? Math.tanh(a / 0.27) : 1)))
    return { girdle, arm, fore, palm }
  })
  return assemblePose(pivot, frames, neck, feet, arms, axis, direction, f === 0)
}

// Motion loops and transitions share one skeleton and the same leg solver.
export function assemblePose(
  pivot: V,
  frames: Quaternion[],
  neck: Quaternion,
  feet: ReturnType<typeof groundedFeet>,
  arms: { girdle: Quaternion; arm: Quaternion; fore: Quaternion; palm: Quaternion }[],
  axis: V,
  direction: number,
  diagonal: boolean,
  softness = 0.012,
) {
  const pelvis = frames[0]!
  const hipsInSpace = placePelvis(pivot, pelvis, feet, softness)
  const spine = [pivot]
  const masses: [V, number][] = []
  for (const frame of frames.slice(1)) {
    const point = spine.at(-1)!.clone().add(new V(0, link, 0).applyQuaternion(frame))
    spine.push(point)
    masses.push([point, 1.55])
  }
  const local = (origin: V, q: Quaternion, x: number, y: number, z: number) =>
    new V(x, y, z).applyQuaternion(q).add(origin)
  // Sternum: front of the mid-chest, on the rib-bearing level of the spine.
  // It is the leading chest point in Body roll and Rau.
  const sternum = local(spine[10]!, frames[10]!, 0, 0, 0.12)
  const chest = frames[shoulderLevel]!
  const head = local(spine[16]!, neck, 0, neckLength, 0.035)
  masses.push([head, 4.6])
  const limbs = arms.map(({ girdle, arm, fore, palm }, i) => {
    const s = i === 0 ? -1 : 1
    const clavicle = joint('Clavicle', s)
      .sub(restSpine[shoulderLevel]!)
      .applyQuaternion(chest)
      .add(spine[shoulderLevel]!)
    const shoulder = joint('Arm', s).sub(joint('Clavicle', s)).applyQuaternion(girdle).add(clavicle)
    const elbow = local(shoulder, arm, 0, -dimensions.upperArm, 0)
    const wrist = local(elbow, fore, 0, -dimensions.forearm, 0)
    const knuckle = hands[i]!.knuckle.clone().applyQuaternion(palm).add(wrist)
    const hand = hands[i]!.tip.clone().applyQuaternion(palm).add(wrist)
    masses.push(
      [shoulder.clone().lerp(elbow, 0.45), 1.8],
      [elbow.clone().lerp(wrist, 0.45), 1.1],
      [wrist, 0.4],
    )
    const hip = hipsInSpace[i]!
    return {
      girdle,
      shoulder,
      elbow,
      wrist,
      knuckle,
      hand,
      arm,
      fore,
      palm,
      hip,
      ...leg(hip, feet[i]!, pelvis, s),
    }
  })
  // Midpoint between the hip joints: the centre of the pelvis, below the
  // sacrum pivot and in front of the coccyx. Use it as the hip trail point.
  const hips = limbs[0]!.hip.clone().add(limbs[1]!.hip).multiplyScalar(0.5)
  return {
    spine,
    frames,
    head,
    neck,
    limbs,
    axis,
    direction,
    masses,
    pivot,
    sternum,
    hips,
    origin: diagonal ? spine[10]! : pivot,
  }
}
export type Pose = ReturnType<typeof pose>
export function measure(p: Pose, t: number) {
  const dt = 0.008,
    before = pose(t - dt / period),
    after = pose(t + dt / period)
  let inertia = 0,
    torque = 0
  p.masses.forEach(([point, m], i) => {
    // Use world acceleration, with moment arms relative to the current axis.
    const r = point.clone().sub(p.origin)
    inertia += m * r.clone().cross(p.axis).lengthSq()
    const acc = after.masses[i]![0].clone()
      .add(before.masses[i]![0])
      .addScaledVector(point, -2)
      .multiplyScalar(1 / dt ** 2)
    torque += m * r.cross(acc).dot(p.axis)
  })
  return { inertia, torque }
}
