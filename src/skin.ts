import { Matrix4, Quaternion, Vector3 as V } from 'three'
import { joint, link, restRoot, restSpine } from './rig.ts'
import type { Pose } from './model'

// Slots 0–16 follow the spine, 17 follows the head. Each side then
// has one clavicle, three arm and four leg segments including the toes.
const head = restSpine.length
const stride = 8
const influences = 5 // each trunk influence may straddle two links

// In each rest frame -Y points along the limb. The plane of flexion
// determines twist, including the bend already present in the source.
function basis(along: V, forward: V) {
  const y = along.normalize().negate()
  const z = forward.projectOnPlane(y).normalize()
  const x = y.clone().cross(z)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
}

function bindSide(side: number) {
  const shoulder = joint('Arm', side),
    elbow = joint('ForeArm', side),
    wrist = joint('Hand', side)
  const upper = elbow.clone().sub(shoulder),
    lower = wrist.clone().sub(elbow)
  const palm = joint('HandMiddle1', side).sub(wrist)
  const across = joint('HandIndex1', side).sub(joint('HandPinky1', side))
  const hip = joint('UpLeg', side),
    knee = joint('Leg', side),
    ankle = joint('Foot', side)
  const thigh = knee.clone().sub(hip),
    shin = ankle.clone().sub(knee)
  return {
    shoulder,
    elbow,
    wrist,
    hip,
    knee,
    ankle,
    ball: joint('ToeBase', side),
    arm: basis(upper.clone(), lower.clone()).invert(),
    fore: basis(lower, upper.negate()).invert(),
    palm: basis(palm, across).invert(),
    thigh: basis(thigh.clone(), shin.clone().negate()).invert(),
    shin: basis(shin, thigh).invert(),
  }
}
const sides = [bindSide(1), bindSide(-1)]

export function makeSkin(data: ArrayBuffer) {
  const header = new DataView(data)
  const size = header.getUint32(0, true)
  const rest = new Float32Array(3 * size),
    positions = new Float32Array(rest.length)
  const ids = new Uint8Array(size * influences),
    weights = new Float32Array(ids.length)
  let offset = 8
  for (let i = 0; i < size; i++, offset += 14) {
    for (let k = 0; k < 3; k++) rest[3 * i + k] = header.getInt16(offset + 2 * k, true) / 16000
    const start = i * influences
    let at = start,
      total = 0
    for (let k = 0; k < 4; k++) {
      const id = header.getUint8(offset + 6 + k),
        w = header.getUint8(offset + 10 + k)
      if (!w) continue
      total += w
      if (id === 0) {
        const level = Math.min(16, Math.max(0, (rest[3 * i + 1]! - restRoot.y) / link))
        const j = Math.floor(level),
          u = level - j
        ids[at] = j
        weights[at++] = w * (1 - u)
        if (u > 0) {
          ids[at] = j + 1
          weights[at++] = w * u
        }
      } else {
        ids[at] = head + id - 1
        weights[at++] = w
      }
    }
    for (let j = start; j < at; j++) weights[j] = weights[j]! / total
  }
  const indices = new Uint16Array(data, offset)
  const transforms = Array.from({ length: head + 1 + 2 * stride }, () => new Matrix4())
  const rotations = transforms.map(() => new Quaternion())
  const duals = transforms.map(() => new Quaternion())
  function bone(i: number, bind: V, target: V, q: Quaternion) {
    const t = target.clone().sub(bind.clone().applyQuaternion(q))
    transforms[i]!.makeRotationFromQuaternion(q).setPosition(t)
    rotations[i]!.copy(q)
    duals[i]!.set(t.x / 2, t.y / 2, t.z / 2, 0).multiply(q)
  }
  function skin(p: Pose) {
    for (const [j, bind] of restSpine.entries()) {
      const q = p.frames[j]!.clone()
      if (j > 0) q.slerp(p.frames[j + 1] ?? p.neck, 0.5)
      bone(j, bind, p.spine[j]!, q)
    }
    bone(head, joint('Head'), p.spine[16]!, p.neck)
    for (const [i, b] of sides.entries()) {
      const l = p.limbs[1 - i]!,
        at = head + 1 + i * stride
      bone(at, b.shoulder, l.shoulder, l.girdle)
      bone(at + 1, b.shoulder, l.shoulder, l.arm.clone().multiply(b.arm))
      bone(at + 2, b.elbow, l.elbow, l.fore.clone().multiply(b.fore))
      bone(at + 3, b.wrist, l.wrist, l.palm.clone().multiply(b.palm))
      const thigh = l.knee.clone().sub(l.hip),
        shin = l.ankle.clone().sub(l.knee)
      const femur = basis(thigh.clone(), shin.clone().negate())
      const tibia = basis(shin, thigh)
      bone(at + 4, b.hip, l.hip, femur.multiply(b.thigh))
      bone(at + 5, b.knee, l.knee, tibia.multiply(b.shin))
      bone(at + 6, b.ankle, l.ankle, l.frame)
      bone(at + 7, b.ball, l.ball, l.bearing)
    }

    // Dual quaternion skinning (Kavan et al.). Each point receives a
    // rigid motion. Opposite quaternion signs represent the same pose.
    const real = new Quaternion(),
      dual = new Quaternion(),
      point = new V()
    for (let i = 0; i < size; i++) {
      const first = i * influences,
        ref = rotations[ids[first]!]!
      real.set(0, 0, 0, 0)
      dual.set(0, 0, 0, 0)
      for (let j = first; j < first + influences && weights[j]; j++) {
        const id = ids[j]!,
          q = rotations[id]!,
          d = duals[id]!
        const w = ref.dot(q) < 0 ? -weights[j]! : weights[j]!
        real.set(real.x + q.x * w, real.y + q.y * w, real.z + q.z * w, real.w + q.w * w)
        dual.set(dual.x + d.x * w, dual.y + d.y * w, dual.z + d.z * w, dual.w + d.w * w)
      }
      const factor = 2 / real.length()
      point.fromArray(rest, 3 * i).applyQuaternion(real.normalize())
      dual.multiply(real.conjugate())
      positions[3 * i] = point.x + factor * dual.x
      // The sole compresses against the floor when the heel lifts.
      positions[3 * i + 1] = Math.max(0, point.y + factor * dual.y)
      positions[3 * i + 2] = point.z + factor * dual.z
    }
  }
  return { rest, positions, indices, ids, weights, influences, transforms, skin }
}
