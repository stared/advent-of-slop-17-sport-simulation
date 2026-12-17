import { Matrix4, Quaternion, Vector3 as V } from 'three'
import { landmarks } from './landmarks.ts'

// The mesh and the inverse kinematics share this one reference skeleton.
// Motion frames use +z forward, +y up and +x on the dancer's left.
export function joint(name: keyof typeof landmarks, side = 1) {
  const [x, y, z] = landmarks[name]
  return new V(side * x, y, z)
}
export const restRoot = joint('Hips')
export const dimensions = {
  thigh: joint('UpLeg').distanceTo(joint('Leg')),
  shin: joint('Leg').distanceTo(joint('Foot')),
  upperArm: joint('Arm').distanceTo(joint('ForeArm')),
  forearm: joint('ForeArm').distanceTo(joint('Hand')),
  hand: joint('Hand').distanceTo(joint('Fingertip')),
  head: (joint('Crown').y - joint('Head').y) / 2,
  ballHeight: joint('ToeBase').y,
}
export const hipOffsets = [-1, 1].map((side) => joint('UpLeg', side).sub(restRoot))
export const spineLength = joint('Head').y - restRoot.y
export const link = spineLength / 16
export const shoulderLevel = 12
export const restSpine = Array.from({ length: 17 }, (_, i) => restRoot.clone().add(new V(0, i * link, 0)))

// Local -Y runs along the segment. Its plane of flexion fixes the twist.
export function basis(along: V, forward: V) {
  const y = along.normalize().negate()
  const z = forward.projectOnPlane(y).normalize()
  const x = y.clone().cross(z)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
}

export const hands = [-1, 1].map((side) => {
  const wrist = joint('Hand', side)
  const knuckle = joint('HandMiddle1', side).sub(wrist)
  const across = joint('HandIndex1', side).sub(joint('HandPinky1', side))
  const toPalm = basis(knuckle.clone(), across).invert()
  return {
    toPalm,
    knuckle: knuckle.applyQuaternion(toPalm),
    tip: joint('Fingertip', side).sub(wrist).applyQuaternion(toPalm),
  }
})
