import { Quaternion, Vector3 as V } from 'three'
import { assemblePose, type Pose } from './model.ts'
import { dimensions, shoulderLevel } from './rig.ts'
import { foot } from './steps.ts'

const up = new V(0, 1, 0)
const yaw = (a: number) => new Quaternion().setFromAxisAngle(up, a)
const heading = (q: Quaternion) => {
  const right = new V(1, 0, 0).applyQuaternion(q)
  return Math.atan2(-right.z, right.x)
}
const local = (parent: Quaternion, child: Quaternion) => parent.clone().invert().multiply(child)
const mix = (a: number, b: number, u: number) => a + u * (b - a)
export const ease = (u: number) => u * u * (3 - 2 * u)
const ramp = (t: number, a: number, b: number) => ease(Math.max(0, Math.min(1, (t - a) / (b - a))))

// Move one foot at a time, pivoting on the other forefoot. Take an
// intermediate stance for large turns so the legs don't swap through each other.
type Feet = Pose['limbs']
function steps(from: Feet, to: Feet, start: number, turn: number) {
  const floor = dimensions.ballHeight
  const raised = (feet: Feet) => feet.findIndex(l => l.ball.y > floor + 1e-6)
  const first = raised(from)
  const last = raised(to)
  const lighter = Number(from[0]!.load > 0.5)
  const options = first < 0 ? [lighter, 1 - lighter] : [first]
  // Score candidate steps before playback, including the heel swing
  // around a weight-bearing forefoot.
  let best: ReturnType<typeof planSteps> | undefined
  let clearance = -Infinity
  for (const wide of [false, true]) {
    if (!wide && Math.abs(turn) > 1.65) continue
    for (const side of options) {
      const plan = planSteps(from, to, start, turn, side, last, wide)
      let gap = Infinity
      for (let i = 0; i <= 32; i++) {
        const feet = plan.at(i / 32, ease(i / 32))
        const a = feet[0]!, b = feet[1]!
        gap = Math.min(gap, a.ankle.distanceTo(b.ankle), a.ball.distanceTo(b.ball),
          a.ankle.distanceTo(b.ball), a.ball.distanceTo(b.ankle))
      }
      if (gap > 0.135) return plan
      if (gap > clearance) {
        best = plan
        clearance = gap
      }
    }
  }
  return best!
}

function planSteps(from: Feet, to: Feet, start: number, turn: number, first: number, last: number, wide: boolean) {
  const floor = dimensions.ballHeight
  const order = wide ? [first, 1 - first, first, 1 - first] : [first, 1 - first]
  if (last >= 0 && order.at(-1) !== last) order.push(last)
  const planted = from.map(l => l.ball)
  const angles = [start, start]
  const moves = order.map((side, i) => {
    const a = planted[side]!
    const angle = angles[side]!
    const intermediate = i < order.length - 2
    const landing = intermediate ? ease((i + 1.35) / order.length) : 1
    const target = start + turn * landing
    const b = intermediate
      ? new V(side ? 0.16 : -0.16, floor, 0.115).applyAxisAngle(up, target)
      : to[side]!.ball
    planted[side] = b
    angles[side] = target
    return {
      side, angle, target, distance: a.distanceTo(b),
      a: a.clone().applyAxisAngle(up, -angle),
      b: b.clone().applyAxisAngle(up, -target),
    }
  }).filter(move => move.distance > 1e-6)
  return {
    count: moves.length,
    at(t: number, u: number) {
      const balls = from.map(l => l.ball.clone())
      let load = mix(from[0]!.load, to[0]!.load, u)
      if (moves.length) {
        const time = t * moves.length
        const index = Math.min(moves.length - 1, Math.floor(time))
        const { side, a, b, angle, target, distance } = moves[index]!
        const phase = time - index
        const begin = a.y > floor ? 0 : 0.15
        const end = b.y > floor ? 1 : 0.85
        const swing = ramp(phase, begin, end)
        for (const move of moves.slice(0, index)) balls[move.side]!.copy(move.b).applyAxisAngle(up, move.target)
        const ball = balls[side]!.lerpVectors(a, b, swing).applyAxisAngle(up, mix(angle, target, swing))
        ball.y += Math.min(0.055, distance * 0.32) * Math.sin(Math.PI * swing)
        // The left foot (index 1) swinging means full load on foot 0.
        const before = index ? (moves[index - 1]!.side + side) / 2 : from[0]!.load
        const after = index + 1 < moves.length ? (side + moves[index + 1]!.side) / 2 : to[0]!.load
        load = phase < 0.5
          ? mix(before, side, ramp(phase, 0, 0.15))
          : mix(side, after, ramp(phase, 0.85, 1))
      }
      return balls.map((ball, i) => {
        const a = from[i]!, b = to[i]!
        const pitch = (l: Feet[number]) => 2 * Math.asin(local(l.bearing, l.frame).x)
        const relative = (l: Feet[number], angle: number) => heading(local(yaw(angle), l.bearing))
        const bearing = start + turn * u + mix(relative(a, start), relative(b, start + turn), u)
        return foot(i ? 1 : -1, ball, bearing, mix(pitch(a), pitch(b), u), i ? 1 - load : load)
      })
    },
  }
}

// One sample into the outgoing loop and one sample before the incoming
// pose give endpoint tangents in real playback time. Static seeks omit them.
export const tangentSeconds = 1 / 120
export function transition(from: Pose, to: Pose, leaving?: Pose, entering?: Pose) {
  const start = heading(from.frames[0]!)
  const delta = heading(to.frames[0]!) - start
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
  const feet = steps(from.limbs, to.limbs, start, turn)
  const duration = 540 + 110 * feet.count + 95 * Math.abs(turn)
  return {
    to,
    duration,
    at(t: number) {
      if (t <= 0) return from
      if (t >= 1) return to
      const u = ease(t)
      // Interpolate rotations relative to each parent. A half-turn then
      // takes the whole chain the same way, even with a twisted chest.
      function joint(parent: Quaternion, a: Quaternion, b: Quaternion, x: Quaternion, y: Quaternion) {
        return parent.clone().multiply(local(a, x).slerp(local(b, y), u))
      }
      const frames = [joint(yaw(start + turn * u), yaw(start), yaw(start + turn), from.frames[0]!, to.frames[0]!)]
      for (let i = 1; i < from.frames.length; i++) {
        frames.push(joint(frames[i - 1]!, from.frames[i - 1]!, to.frames[i - 1]!, from.frames[i]!, to.frames[i]!))
      }
      const neck = joint(frames[16]!, from.frames[16]!, to.frames[16]!, from.neck, to.neck)
      const arms = from.limbs.map((a, i) => {
        const b = to.limbs[i]!
        const girdle = joint(frames[shoulderLevel]!, from.frames[shoulderLevel]!, to.frames[shoulderLevel]!, a.girdle, b.girdle)
        const arm = joint(girdle, a.girdle, b.girdle, a.arm, b.arm)
        const fore = joint(arm, a.arm, b.arm, a.fore, b.fore)
        const palm = joint(fore, a.fore, b.fore, a.palm, b.palm)
        return { girdle, arm, fore, palm }
      })
      const pivot = from.pivot.clone().lerp(to.pivot, u)
      // Add the endpoint velocities to the parent-relative blend. A
      // short envelope avoids overshooting on longer changes of facing.
      function carry(base: Pose, sample: Pose, x: number) {
        const seconds = duration * x / 1000
        const amount = seconds / tangentSeconds * (1 - x) ** 2 * Math.exp(-5 * seconds)
        pivot.addScaledVector(sample.pivot.clone().sub(base.pivot), amount)
        const drift = (q: Quaternion, a: Quaternion, b: Quaternion) => {
          const delta = b.clone().multiply(a.clone().invert())
          q.premultiply(new Quaternion().slerp(delta, amount).normalize())
        }
        frames.forEach((q, i) => drift(q, base.frames[i]!, sample.frames[i]!))
        drift(neck, base.neck, sample.neck)
        arms.forEach((arm, i) => {
          for (const k of ['girdle', 'arm', 'fore', 'palm'] as const)
            drift(arm[k], base.limbs[i]![k], sample.limbs[i]![k])
        })
      }
      if (leaving) carry(from, leaving, t)
      if (entering) carry(to, entering, 1 - t)
      const lift = Math.sin(Math.PI * u)
      if (feet.count) pivot.y -= 0.03 * lift
      return assemblePose(pivot, frames, neck, feet.at(t, u), arms, to.axis, to.direction, to.origin !== to.pivot, 0.012 * lift)
    },
  }
}
