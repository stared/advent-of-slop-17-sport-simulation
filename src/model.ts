import { supportPlan, type Transfer } from './support.ts'
import { deepRoll } from './deep-roll.ts'
import { groundedFeet, leg, placePelvis, turningStep } from './steps.ts'
import { Vector3 as V, Quaternion } from 'three'
import { dimensions, hands, hipOffsets, joint, link, restSpine, shoulderLevel, spineLength } from './rig.ts'
export const tau = 2 * Math.PI
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1)
const rot = (axis: V, a: number) => new Quaternion().setFromAxisAngle(axis, a)
export const settings = { figure: 0, reverse: false, amplitude: 36, reach: 0.83, shift: 0.15, delay: 1.4, bend: 90 }
export const period = 4
export const trailSpan = 3 / 4 // leave the next quarter of the cycle clear
export const trailFade = 1.5
const neckLength = dimensions.head
export const ribs = 9
export const ribFraction = (ribs * link) / (spineLength + neckLength)

// Set the arrival time for each landmark from its distance along the chain.
export function sideDelay(u: number) {
  return settings.delay * (settings.figure === 3 ? u : 1 - u)
}

function lateralWave(phase: number) {
  // The head and sacrum set the lean. Bow the trunk through a third
  // landmark at the ribs, keeping its peak at the selected time. A full
  // sinusoid at every level forces the pelvis to tip by 45° at high delay.
  const wave = (u: number) => Math.sin(phase - (tau * sideDelay(u)) / period)
  const hip = settings.shift * wave(0)
  const head = settings.shift * wave(1)
  // Blend a straight line and a cubic with level ends.
  const lean = (u: number) => hip + (head - hip) * (0.52 * u + 0.48 * u * u * (3 - 2 * u))
  const straight = settings.shift * Math.cos((Math.PI * settings.delay) / period)
  // Tree carries more of the pelvic excursion through the ribs. Snake
  // lets the rib cage absorb the head lead before the weight arrives.
  const capacity = settings.figure === 3 ? 0.076 : 0.059
  const bow = capacity * Math.tanh((settings.shift - straight) / capacity)
  const offset = (straight + bow) * wave(ribFraction) - lean(ribFraction)
  const x = (height: number) => {
    const u = height / (spineLength + neckLength)
    return lean(u) + (Math.sin(Math.PI * u) * offset) / Math.sin(Math.PI * ribFraction)
  }
  // Recover the vertical component by inclining each link without stretching it.
  const roll = (start: number, length: number) => rot(Z, -Math.asin((x(start + length) - x(start)) / length))
  // The supporting knee extends into the side reach in Tree. In Snake
  // the legs absorb the arriving weight later, under the returning ribs.
  const arrival = phase - tau * sideDelay(0) / period
  const weight = settings.shift / 0.18
  const extension = Math.sin(arrival + (settings.figure === 3 ? 0.32 : -0.27))
  const depth = 0.022 * Math.sin(2 * arrival + (settings.figure === 3 ? 0.55 : -0.55)) - 0.012
  const level = 0.899 + weight * (0.042 * extension ** 2 - 0.026)
  return {
    pivot: new V(hip, level, weight * depth),
    pelvis: roll(0, link), // sacrum and first link have one continuous tangent
    frame: (i: number) => roll((i - 1) * link, link),
    neck: roll(spineLength, neckLength),
  }
}

// In-place Rau. Keep the two forefeet fixed throughout. The stepping entry
// in Jane's lesson at 7:12 adds travel that isn't part of this exercise.
// One pelvic wave travels upward. Delay its arrival and progressively
// attenuate the sharper part of the scoop as it reaches the ribs and head.
// Each station gives its mean pitch (°), swing (°) and phase offset (s).
const rauStations = [
  [28.7486, 43.5, 2.32],
  [38.9468, 52.3572, 2.5744],
  [43.6161, 52.6041, 2.7642],
  [44.3938, 56.5853, 3.0122],
] as const
const hipCentre = hipOffsets[0]!.clone().lerp(hipOffsets[1]!, 0.5)
function stationaryRau(t: number, size: number) {
  // Hip midpoint in metres. Use a shared clock for the reach, knee bend and pelvic pitch.
  const phase = tau * t
  const stride = size ** 0.7
  const forward = stride * (-0.010536
    - 0.013291 * Math.cos(phase) - 0.021781 * Math.cos(2 * phase) - 0.006403 * Math.cos(3 * phase)
    + 0.122949 * Math.sin(phase) + 0.019455 * Math.sin(2 * phase) - 0.001916 * Math.sin(3 * phase))
  // The knees yield through the forward turn. Start lengthening only
  // once the pelvis is travelling back under the advancing ribs.
  const height = 0.766 - 0.069 * Math.cos(phase - 2.24)
    + 0.010 * Math.cos(2 * phase + 1.15) - 0.004 * Math.sin(3 * phase)
  const hips = new V(0, 0.855 + stride * (height - 0.855), forward)
  const angles = rauStations.map(([bias, swing, delay], i) => {
    const a = phase - tau * delay / period
    const scoop = 0.016934 * Math.cos(2 * a) - 0.142693 * Math.sin(2 * a)
      + 0.016933 * Math.cos(3 * a) + 0.076905 * Math.sin(3 * a)
    return bias + swing * (Math.cos(a) + Math.exp(-0.58998 * i) * scoop)
  })
  const pitch = (deg: number) => rot(X, deg * size * Math.PI / 180)
  const rotation = pitch(angles[0]!)
  return {
    pivot: hips.sub(hipCentre.clone().applyQuaternion(rotation)),
    pelvis: rotation,
    forward,
    frame: (i: number) => {
      // Spread each region’s pitch over the same links as Body roll.
      const u = i <= 5 ? (i - 0.45) / 4.55 : i <= 13 ? 1 + (i - 5) / 8 : 2 + (i - 13) / 4
      const j = Math.floor(u)
      return pitch(angles[j]! + (angles[j + 1]! - angles[j]!) * (u - j))
    },
    neck: pitch(angles[3]!),
  }
}

// Approximate the regions of the displayed spine with frames 0–5
// (lumbar), 5–13 (thoracic) and 13–17 (neck and head). Let the rib
// cage move more as a unit and keep the first lumbar joint quiet.
export function rollPeak(i: number) {
  const lumbar = Math.max(0, Math.min(1, (i - 0.45) / 4.55))
  const thoracic = Math.max(0, Math.min(1, (i - 5) / 8))
  const neck = Math.max(0, (i - 13) / 4)
  const u = 0.39 * lumbar + 0.26 * thoracic + 0.35 * neck
  return 0.25 + settings.delay * (1 - u)
}

// Evaluate one cycle of the fitted full-depth roll. Each joint has its
// own four harmonics, so both pitch and speed match at the loop boundary.
function deepPitch(phase: number) {
  const profiles = deepRoll[Math.round(settings.delay * 10)]!
  const cos = [1, 2, 3, 4].map(n => Math.cos(n * phase))
  const sin = [1, 2, 3, 4].map(n => Math.sin(n * phase))
  return (i: number) => {
    const row = profiles[i]!
    let degrees = row[8]!
    for (let j = 0; j < 4; j++) degrees += row[j]! * cos[j]! + row[j + 4]! * sin[j]!
    return (degrees - 90) * Math.PI / 180
  }
}

// Even with simultaneous spine tilts, leave time for the weight transfer.
// A shorter wave moves the hip crest earlier while the knees still absorb
// the weight at the end of the phrase.
export function hipPeak() {
  return rollPeak(0) + 0.95 + 0.6 * Math.max(0, 1 - settings.delay / 1.4)
}

// The upper spine rounds first. Keep the pelvis back while the chest
// comes through, then let the knees yield as the hips travel forward.
function bodyRoll(phase: number, size: number) {
  const lag = tau * settings.delay / period
  const stride = Math.sqrt(size)
  const advance = Math.cos(phase - tau * hipPeak() / period)
  const forward = 0.155 * stride * advance
  const lowPoint = Math.max(3.2, hipPeak() + 0.6)
  // Short delays put the deepest fold earlier. Straighten the legs
  // sooner to leave space between the abdomen and the thighs.
  const compression = (1 + Math.cos(phase - tau * lowPoint / period)) / 2
  const sink = 0.146 * stride * compression ** (1 + 1.5 * Math.max(0, 1 - settings.delay / 0.6))
  // Make space for the descending trunk by sitting back into the hinge.
  // Keep the pelvis travelling as the spine unrolls over the front leg.
  const hinge = (1 - advance) / 2
  const hips = new V(0, 0.864 - sink, forward - 0.036 * size ** 2 * hinge)
  // Phase separation times swing bounds the pitch change along the
  // chain. Cap it so a deeper hip hinge cannot overextend the chest.
  // Above 45°, crossfade the two complete cycles. The shallow wave
  // retains its own scale while the hip excursion follows the slider.
  const blend = Math.max(0, (settings.bend - 45) / 45)
  const deep = blend ? deepPitch(phase) : null
  const amplitude = 0.99 * (size * 45 / Math.max(45, settings.bend)) ** 0.7
  const swing = Math.min(amplitude, 1.17 / Math.max(1, lag))
  const spread = lag * swing
  // Recover the remaining depth at the hips. This common rotation
  // vanishes with zero velocity and acceleration at both wave peaks.
  const x = phase - tau * (0.25 + settings.delay / 2) / period
  const edge = Math.cos(lag / 2)
  const recovery = Math.max(0, (edge - Math.cos(x)) / (1 + edge))
  const lift = (amplitude - swing) * 1.36 * recovery ** 2.1
  const frame = (i: number) => {
    // Bias the excursion toward flexion. At full spread the lower
    // back moves about +33°/−18° and the chest about +21°/−13°.
    const curve = 0.115 * Math.min(i - 5, 0) / 5 + 0.06 * Math.max(0, Math.min(1, (i - 5) / 8))
    const wave = phase - tau * rollPeak(i) / period
    const shallow = curve * spread - lift + swing * (Math.cos(wave) - 1)
    const pitch = deep ? shallow + blend * (deep(i) - shallow) : shallow
    return rot(X, 1.72 * size + pitch)
  }
  const pelvis = frame(0)
  return {
    pivot: hips.sub(hipCentre.clone().applyQuaternion(pelvis)),
    forward, pelvis, frame, neck: frame(17), stride,
  }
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
  const key = [settings.figure, settings.reverse, settings.amplitude, settings.shift,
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
  const spinAt = (p: number) => direction * (p - 0.012 * Math.sin(4 * p))
  const spin = spinAt(phase)
  const twistAt = (p: number, i: number) =>
    spinAt(p - (i / 16) * 0.21)
  const turn = f < 2
  const side = f === 2 || f === 3 ? lateralWave(phase) : null
  const rau = f === 4 ? stationaryRau(t, size) : null
  const step = turn ? turningStep(t, spin, a, f === 1, direction) : null
  const roll = f === 5 ? bodyRoll(phase, size) : null
  const pivot = step?.pivot ?? side?.pivot ?? rau?.pivot ?? roll!.pivot
  const feet = step?.feet ?? groundedFeet(rau?.forward ?? roll?.forward ?? pivot.x, f, roll?.stride ?? size, transfer?.load)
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
  const timing = f === 1 ? reach : -reach
  const elbowOffset = turn ? rot(axis, armOffset(0.06 * timing)) : null
  const wristOffset = turn ? rot(axis, armOffset(0.13 * timing)) : null
  const arms = [-1, 1].map((s) => {
    const follow = rau || roll ? Math.sin(lag) : side
      ? Math.sin(phase - tau * sideDelay(ribFraction) / period - 0.32) * settings.shift / 0.18
      : Math.sin(phase - 0.9 + 0.12 * s * direction)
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
        ? 0.26 + reach * (s * direction < 0 ? 1.16 + 0.5 * lift : 0.56 + 0.5 * (1 - lift))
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
