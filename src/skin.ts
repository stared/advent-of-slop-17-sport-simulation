import { MathUtils, Matrix4, Quaternion, Vector3 as V } from 'three'
import type { Pose } from './model'

// Compressed rest pose and skinning weights derived from MakeHuman's CC0 mesh.
// Six torso bones, then seven bones on each side, all in world coordinates.
const count = 20
const influences = 5 // one torso weight can split across two spine links
const xAxis = new V(1, 0, 0)

// Relax the silhouette across neighbouring triangles, including where the
// pelvis and thigh turn in different directions. Cache the neighbourhoods
// in the rest pose so the same patch is smoothed in every frame.
function surfaceSmoother(rest: Float32Array, indices: Uint16Array) {
  const { smoothstep } = MathUtils
  const neighbours = new Map<number, Set<number>>()
  const strength = new Float32Array(rest.length / 3)
  for (let i = 0; i < rest.length; i += 3) {
    const x = Math.abs(rest[i]!),
      y = rest[i + 1]!
    // Taper into the upper arms, neck and shins. Keep the hands, face
    // and feet untouched. The outer hip needs the most smoothing.
    const body = smoothstep(y, 0.35, 0.5) * (1 - smoothstep(y, 1.39, 1.49)) * (1 - smoothstep(x, 0.27, 0.39))
    if (!body) continue
    const hip = smoothstep(y, 0.55, 0.77) * (1 - smoothstep(y, 1.02, 1.18))
    strength[i / 3] = 0.26 * body * (1 + hip * smoothstep(x, 0.04, 0.12))
    neighbours.set(i, new Set())
  }
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j]! * 3,
        b = indices[i + ((j + 1) % 3)]! * 3
      neighbours.get(a)?.add(b)
      neighbours.get(b)?.add(a)
    }
  }
  const rows = [...neighbours].map(([i, vertices]) => ({
    i,
    adjacent: [...vertices],
    weight: strength[i / 3]! / Math.max(1, vertices.size),
  }))
  const next = new Float32Array(rest.length)
  return (v: Float32Array) => {
    // All vertices read the same pass, so a change cannot propagate
    // farther on one side of the dancer due to the triangle order.
    for (let pass = 0; pass < 3; pass++) {
      for (const { i, adjacent, weight } of rows) {
        for (let k = 0; k < 3; k++) {
          const base = v[i + k]!
          let delta = 0
          for (const j of adjacent) delta += v[j + k]! - base
          next[i + k] = base + weight * delta
        }
      }
      for (const { i } of rows) {
        v[i] = next[i]!
        v[i + 1] = next[i + 1]!
        v[i + 2] = next[i + 2]!
      }
    }
  }
}

// Use the palm itself to orient each hand. The fingertips curve away from
// the wrist, so aiming at a fingertip puts a kink in the back of the hand.
function bindHand(side: number) {
  // Vectors from the wrist to the knuckles on this mesh, in millimetres.
  const middle = new V(41.9 * side, -51.2, 69.4)
  const index = new V(26.6 * side, -42, 87)
  const pinky = new V(50.2 * side, -65.3, 34.8)
  const y = middle.normalize().negate()
  const z = index.sub(pinky).projectOnPlane(y).normalize()
  const x = y.clone().cross(z)
  const fromPalm = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
  const toPalm = fromPalm.clone().invert()
  return { toPalm, fromPalm }
}

export function makeSkin(data: ArrayBuffer) {
  const header = new DataView(data)
  const size = header.getUint32(0, true)
  const anchors = Array.from({ length: count }, (_, i) =>
    new V().fromArray(new Float32Array(data, 8 + i * 12, 3)),
  )
  const hands = [bindHand(-1), bindHand(1)]
  // Fit each cross-section of the trunk to the animated centreline. The hip,
  // shoulder and skull landmarks line up with joints 0, 12 and 16.
  const hipY = anchors[0]!.y,
    shoulderY = anchors[7]!.y,
    skullY = anchors[5]!.y
  for (let j = 0; j <= 16; j++) {
    const height =
      j <= 12 ? hipY + ((shoulderY - hipY) * j) / 12 : shoulderY + ((skullY - shoulderY) * (j - 12)) / 4
    anchors.push(new V(0, height, 0.025))
  }
  const rest = new Float32Array(size * 3),
    ids = new Uint8Array(size * influences),
    weights = new Float32Array(size * influences)
  let offset = 8 + 12 * count
  for (let i = 0; i < size; i++, offset += 14) {
    for (let k = 0; k < 3; k++) rest[3 * i + k] = header.getInt16(offset + 2 * k, true) / 16000
    let total = 0,
      torso = 0,
      at = i * influences
    for (let k = 0; k < 4; k++) {
      const id = header.getUint8(offset + 6 + k)
      const w = header.getUint8(offset + 10 + k)
      if (!w) continue
      total += w
      if (id === 9 || id === 16) {
        // Bring the splayed digits closer together beyond the knuckles,
        // keeping the thumb opposed and the wrist seam untouched.
        const { toPalm, fromPalm } = hands[id === 9 ? 1 : 0]!
        const point = new V()
          .fromArray(rest, 3 * i)
          .sub(anchors[id]!)
          .applyQuaternion(toPalm)
        const curl = Math.min(1, Math.max(0, (-point.y - 0.074) / 0.07))
        point.z *= 1 - 0.32 * curl
        point
          .applyQuaternion(fromPalm)
          .add(anchors[id]!)
          .toArray(rest, 3 * i)
      }
      if (id < 5) torso += w
      else {
        ids[at] = id
        weights[at++] = w
      }
    }
    // Keep the sacrum with the pelvis, blend out to the thighs and avoid
    // pulling waist vertices in two directions as the knees bend.
    const first = i * influences
    if ((ids[first] === 10 || ids[first] === 17) && rest[3 * i + 1]! > hipY - 0.28) {
      const y = rest[3 * i + 1]!
      const x = Math.abs(rest[3 * i]!)
      // The inner thigh meets the pelvis lower than the outer thigh.
      // Use one gradual handover at each edge, then interpolate across it.
      const lateral = MathUtils.smoothstep(y, hipY - 0.28, hipY + 0.05)
      const medial = MathUtils.smoothstep(y, hipY - 0.28, hipY - 0.044)
      const share = 1 - MathUtils.lerp(medial, lateral, MathUtils.smoothstep(x, 0.036, 0.118))
      // Share both rotations at the midline. Narrow this band down the
      // legs so each thigh follows its own knee as the feet step apart.
      const halfWidth = 0.046 * MathUtils.smoothstep(y, hipY - 0.28, hipY - 0.144)
      if (x < halfWidth) {
        const right = MathUtils.smoothstep(rest[3 * i]!, -halfWidth, halfWidth)
        at = first
        ids[at] = 17
        weights[at++] = total * share * (1 - right)
        ids[at] = 10
        weights[at++] = total * share * right
      } else {
        for (let j = first; j < at; j++) weights[j] = (weights[j]! * total * share) / (total - torso)
      }
      torso = total * (1 - share)
      if (!share) at = first
    }
    if (torso) {
      const y = rest[3 * i + 1]!,
        z = rest[3 * i + 2]!
      const level =
        y < shoulderY
          ? Math.max(0, (12 * (y - hipY)) / (shoulderY - hipY))
          : 12 + 4 * Math.min(1, (y - shoulderY) / (skullY - shoulderY))
      const j = Math.floor(level)
      ids[at] = count + j
      weights[at++] = torso * (1 - (level - j))
      if (level > j) {
        ids[at] = count + j + 1
        weights[at++] = torso * (level - j)
      }
      // The rest pose arches forward through the waist. Neutralize that
      // built-in curve before adding the wave from the moving spine.
      const waist = Math.exp(-(((y - 1.106) / 0.097) ** 2))
      rest[3 * i + 2] = z - (waist * (0.014 + 0.012 * Math.min(1, Math.max(0, z / 0.12))) * torso) / total
    }
    // Reshape the bind pose once, before sampling surface lights. Bring
    // volume into the flanks and let the thigh taper below the hip.
    // Fade both changes out before reaching the ribs and knees.
    const x = rest[3 * i]!
    const y = rest[3 * i + 1]!
    if (y > 0.47 && y < 1.29 && (torso || ids[first] === 10 || ids[first] === 17)) {
      const { smoothstep } = MathUtils
      const flank = smoothstep(y, 0.94, 1.1) * (1 - smoothstep(y, 1.12, 1.29))
      const thigh = smoothstep(y, 0.47, 0.72) * (1 - smoothstep(y, 0.76, 0.99))
      const outer = smoothstep(Math.abs(x), 0.055, 0.182)
      const hip = Math.exp(-(((y - 0.908) / 0.083) ** 2))
      // Round the arch where the legs join, and undo the small inward
      // ridge one row below it in the source mesh.
      const inner = 1 - smoothstep(Math.abs(x), 0.015, 0.085)
      const crease = Math.exp(-(((y - 0.756) / 0.018) ** 2))
      const arch = Math.exp(-(((y - 0.799) / 0.032) ** 2))
      rest[3 * i] =
        x * (1 + 0.16 * flank + inner * (0.1 * crease - 0.41 * arch)) +
        Math.sign(x) * outer * (0.0065 * hip - 0.016 * thigh)
      const depth = rest[3 * i + 2]!
      // Spread the rear volume over both hips, away from the sacral midline.
      const rear = smoothstep(-depth, 0.006, 0.078) * Math.exp(-(((y - 0.888) / 0.09) ** 2))
      const midline = Math.exp(-((x / 0.044) ** 2))
      const glute = Math.exp(-(((Math.abs(x) - 0.07) / 0.062) ** 2))
      rest[3 * i + 2] =
        depth + (depth - 0.027) * (0.12 * flank - 0.045 * thigh) + 0.017 * rear * (midline - glute)
    }
    for (let k = i * influences; k < at; k++) weights[k] = weights[k]! / total
  }
  const positions = new Float32Array(size * 3)
  const indices = new Uint16Array(data, offset)
  const smooth = surfaceSmoother(rest, indices)
  const transforms = anchors.map(() => new Matrix4())
  function bone(i: number, target: V, q: Quaternion) {
    transforms[i]!.makeRotationFromQuaternion(q).setPosition(
      target.clone().sub(anchors[i]!.clone().applyQuaternion(q)),
    )
  }
  // Swing the limb in its anatomical plane before applying the parent rotation.
  function limb(i: number, target: V, end: V, frame: Quaternion) {
    const from = anchors[i + 1]!.clone().sub(anchors[i]!).normalize().applyQuaternion(frame)
    const to = end.clone().sub(target).normalize()
    bone(i, target, new Quaternion().setFromUnitVectors(from, to).multiply(frame))
  }
  function skin(p: Pose) {
    const { spine, frames } = p
    for (let j = 0; j <= 16; j++) {
      const tangent = frames[j]!.clone().slerp(frames[j + 1] ?? p.neck, j === 0 ? 0.2 : 0.5)
      bone(count + j, spine[j]!, tangent)
    }
    bone(5, spine[16]!, p.neck)
    for (const [j, l] of p.limbs.entries()) {
      const at = j === 0 ? 13 : 6
      const chest = frames[12]!
      const shoulder = anchors[at]!.clone()
        .sub(anchors[at + 1]!)
        .applyQuaternion(chest)
        .add(l.shoulder)
      bone(at, shoulder, chest)
      // The mesh starts in an A pose with partially bent elbows.
      const s = j === 0 ? -1 : 1
      const unbend = new Quaternion().setFromAxisAngle(new V(0, 0, 1), -s * 0.74)
      limb(at + 1, l.shoulder, l.elbow, l.arm.clone().multiply(unbend))
      const unlock = new Quaternion().setFromAxisAngle(xAxis, 0.69).multiply(unbend)
      limb(at + 2, l.elbow, l.wrist, l.fore.clone().multiply(unlock))
      bone(at + 3, l.wrist, l.palm.clone().multiply(hands[j]!.toPalm))
      limb(at + 4, l.hip, l.knee, frames[0]!)
      limb(at + 5, l.knee, l.ankle, frames[0]!)
      bone(at + 6, l.ankle, l.frame)
    }
    for (let i = 0; i < size; i++) {
      const x = rest[3 * i]!,
        y = rest[3 * i + 1]!,
        z = rest[3 * i + 2]!
      let px = 0,
        py = 0,
        pz = 0
      for (let j = influences * i; j < influences * (i + 1); j++) {
        const w = weights[j]!
        if (!w) break
        const m = transforms[ids[j]!]!.elements
        px += w * (x * m[0] + y * m[4] + z * m[8] + m[12])
        py += w * (x * m[1] + y * m[5] + z * m[9] + m[13])
        pz += w * (x * m[2] + y * m[6] + z * m[10] + m[14])
      }
      // Flex the toe section to remain parallel to the floor as the heel lifts.
      if (y < 0.08 && z > 0.15) {
        const l = p.limbs[x < 0 ? 0 : 1]!
        const toe = new V(x - Math.sign(x) * 0.171, y - 0.025, z - 0.158)
          .applyQuaternion(l.bearing)
          .add(l.ball)
        const blend = Math.min(1, (z - 0.15) / 0.02)
        px += (toe.x - px) * blend
        py += (toe.y - py) * blend
        pz += (toe.z - pz) * blend
      }
      positions[3 * i] = px
      positions[3 * i + 1] = Math.max(0, py)
      positions[3 * i + 2] = pz
    }
    smooth(positions)
  }
  return { rest, indices, positions, skin, transforms, weights, ids, influences }
}
