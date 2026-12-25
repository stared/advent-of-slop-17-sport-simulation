import { articulate, bindSpine, segments } from './column.ts'
import { supportPlan, type Transfer } from './support.ts'
import { groundedFeet, leg, placePelvis, turningStep } from './steps.ts'
import { Vector3 as V, Quaternion } from 'three'
import { dimensions, hands, hipOffsets, joint, link, restRoot, shoulderLevel, spineLength } from './rig.ts'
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
  const angles = [0]
  for (const { u, side } of mobility) {
    angles.push(angles.at(-1)! + turn * side * wave(u))
  }
  let vertical = neckLength * Math.cos(angles[17]!)
  let lateral = neckLength * Math.sin(angles[17]!)
  for (const { base, mix, step } of segments) {
    const angle = angles[base]! * (1 - mix) + angles[base + 1]! * mix
    vertical += step * link * Math.cos(angle)
    lateral += step * link * Math.sin(angle)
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
    const { hip, frame } = lateralAngles(t * tau / period)
    const frames = Array.from({ length: 17 }, (_, i) => frame(i))
    return hip + articulate(new V(), frames, frame(17)).spine[ribs]!.x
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

// Share curvature between the regions of the spine. The cosine
// tapers join the lumbar, rib and neck regions without a hinge at
// either boundary. Totals refer to rotations from the standing bind.
export const mobility = Array.from({ length: 17 }, (_, i) => {
  const level = i + 0.5
  const taper = (at: number, width: number) =>
    (1 + Math.cos(Math.PI * Math.min(1, Math.max(0, (level - at) / width)))) / 2
  const lumbar = taper(2, 6)
  const neck = 1 - taper(11, 4)
  const ribs = 1 - lumbar - neck
  return {
    u: level / 17,
    // Side bending is shared by the lumbar spine and neck. The ribs
    // are less mobile. These weights sum to one over the 17 intervals.
    side: (1 + 0.21 * Math.cos(tau * level / 17)) / 17,
    flex: (8.8 + 5.2 * Math.sin(Math.PI * level / 9)) * lumbar + 3.6 * ribs + 4.5 * neck,
    extend: 3 * lumbar + 2.4 * ribs + 6 * neck,
  }
})

// A common rotation cannot change the local bend. Superpose a fold
// mode synchronized with trunk inclination and a travelling wave.
// Both use the same temporal fundamental, even at maximum depth.
function sagittal(phase: number, size: number, ascending: boolean) {
  const delay = ascending ? 0.75 : settings.delay
  const span = tau * delay / period
  const crest = ascending ? 3.24 : waveTime(0) - period / 4
  const wave = phase - tau * crest / period
  // For a small wave the bend scales with the excursion. In a deep
  // fold the hips take the remaining angle as spinal mobility runs out.
  // When the roll delay reaches zero, the spine moves as a single unit.
  const demand = size * (ascending ? 2.12 : 2.45 * Math.sin(span / 2))
  const magnitude = demand / (1 + demand ** 4) ** 0.25
  const peak = ascending ? 2.53 : waveTime(8.5)
  const inclination = Math.cos(phase - tau * peak / period)
  // A larger excursion recruits more simultaneous flexion.
  const fold = 0.32 * size
  const angles = [0]
  let total = 0
  for (const { u, flex, extend } of mobility) {
    const travel = Math.cos(wave + (ascending ? -span : span) * u)
    const drive = (1 - fold) * travel + fold * inclination
    const bend = ((flex - extend) + (flex + extend) * drive) / 2
    angles.push(angles.at(-1)! + magnitude * bend)
    if (angles.length <= shoulderLevel + 1) total += angles.at(-1)!
  }
  const tilt = size * (34 + 59 * inclination)
  const hinge = tilt - total / shoulderLevel
  return (i: number) => rot(X, (hinge + angles[i]!) * Math.PI / 180)
}

// Both waves use the hip sockets as the root of the leg chain. Orient
// the sacrum around that midpoint so pitch cannot lift the hip trail.
const hipCentre = hipOffsets[0]!.clone().lerp(hipOffsets[1]!, 0.5)
function standingWave(frame: (i: number) => Quaternion, orbit: number, stride: number,
  radius: number, drop: number, centre: number) {
  // At the forward extremum horizontal speed is zero
  // and vertical speed is negative. The comparison page changes height only.
  const vertical = settings.hipPath === 'eight'
    ? Math.sin(2 * orbit)
    : (settings.hipPath === 'counterclockwise' ? -1 : 1) * Math.cos(orbit)
  const forward = stride * (centre + radius * Math.sin(orbit))
  const height = 0.85 + stride * (drop * vertical - 0.077)
  const pelvis = frame(0)
  const pivot = new V(0, height, forward).sub(hipCentre.clone().applyQuaternion(pelvis))
  return { pivot, forward, pelvis, frame, neck: frame(17), stride }
}

function stationaryRau(t: number, size: number) {
  const phase = tau * t
  const frame = sagittal(phase, size, true)
  return standingWave(frame, phase, size ** 0.7, 0.16, 0.064, 0.004)
}

function waveTime(i: number) {
  return 0.25 + settings.delay * (1 - i / 17)
}

export function hipPeak() {
  // At moderate depth the shoulders lead the hips by about a sixth
  // of a cycle. Deep folds need more time for the ribs to retreat
  // before the hips arrive or the pressure moves beyond the front foot.
  return waveTime(9) + 0.94 + 0.44 * (settings.bend / 90) ** 4
}

function bodyRoll(phase: number, size: number) {
  const frame = sagittal(phase, size, false)
  const orbit = phase - tau * hipPeak() / period + Math.PI / 2
  const stride = Math.sqrt(size)
  return standingWave(frame, orbit, stride, 0.145, 0.054, -0.012 * size)
}

// Read the actual tilt crest after superposing the hinge and wave.
// Four quadrature samples recover the phase of a biased sinusoid.
export function rollPeak(i: number) {
  const size = waveScale()
  const pitch = (quarter: number) => {
    const q = bodyRoll(quarter * tau / 4, size).frame(i)
    return 2 * Math.atan2(q.x, q.w)
  }
  const phase = Math.atan2(pitch(1) - pitch(3), pitch(0) - pitch(2))
  return period * ((phase + tau) % tau) / tau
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
    const height = Math.min(1, i / shoulderLevel)
    // Integrate a cosine curvature profile, easing into the shoulder girdle.
    const u = height + Math.sin(Math.PI * height) / Math.PI * 0.62
    const neckLevel = Math.max(0, i - 12) / 4
    const upper = f === 0 ? neckLevel * neckLevel : 0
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
  const { column, rotations, spine } = articulate(pivot, frames, neck)
  const masses: [V, number][] = spine.slice(1).map(point => [point, 1.55])
  const local = (origin: V, q: Quaternion, x: number, y: number, z: number) =>
    new V(x, y, z).applyQuaternion(q).add(origin)
  // Sternum: front of the mid-chest, on the rib-bearing level of the spine.
  // It is the leading chest point in Body roll and Rau.
  const sternum = local(spine[10]!, frames[10]!, 0, 0, 0.12 + restRoot.z - bindSpine[10]!.z)
  const chest = frames[shoulderLevel]!
  const head = local(spine[16]!, neck, 0, neckLength, 0.035)
  masses.push([head, 4.6])
  const limbs = arms.map(({ girdle, arm, fore, palm }, i) => {
    const s = i === 0 ? -1 : 1
    const clavicle = joint('Clavicle', s)
      .sub(bindSpine[shoulderLevel]!)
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
    spine, column, rotations,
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
