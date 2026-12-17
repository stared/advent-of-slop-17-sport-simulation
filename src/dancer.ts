import {
  BufferGeometry,
  BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Matrix4,
  OrthographicCamera,
  Quaternion,
  Scene,
  Vector3 as V,
  WebGLRenderer,
} from 'three'
import { surfaceLights } from './points'
import { makeSpine } from './spine'
import { makeAxis, makeTrails } from './guides'
import { makeHair } from './hair'
import meshUrl from './dancer.bin?url'
import type { Pose } from './model'

// Compressed rest pose and skinning weights derived from MakeHuman's CC0 mesh.
// Six torso bones, then seven bones on each side, all in world coordinates.
const count = 20
const influences = 5 // one torso weight can split across two spine links
const xAxis = new V(1, 0, 0)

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

export async function makeDancer(canvas: HTMLCanvasElement) {
  const data = await (await fetch(meshUrl)).arrayBuffer()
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
    for (let k = i * influences; k < at; k++) weights[k] = weights[k]! / total
  }
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const positions = new Float32Array(size * 3)
  const indices = new Uint16Array(data, offset)
  const body = surfaceLights(rest, indices)
  // Hide the back sections of the external guides and dim occluded particles.
  const surface = new BufferGeometry()
  const vertices = new BufferAttribute(positions, 3)
  surface.setAttribute('position', vertices)
  surface.setIndex(new BufferAttribute(indices, 1))
  const mask = new Mesh(
    surface,
    new MeshBasicMaterial({
      colorWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  )
  mask.frustumCulled = false
  mask.renderOrder = -1
  renderer.setClearColor(0, 0)
  renderer.autoClear = false
  const spine = makeSpine()
  const axis = makeAxis()
  const trails = makeTrails()
  const hair = makeHair()
  scene.add(mask, body.cloud, hair.cloud, axis.group, trails.cloud)
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0.1, 12)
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
    vertices.needsUpdate = true
    body.move(positions)
  }
  return (
    pose: Pose,
    w: number,
    h: number,
    k: number,
    right: V,
    vertical: V,
    centre: V,
    t: number,
    layers: typeof import('./render').layers,
    paths: V[][],
  ) => {
    const d = Math.min(devicePixelRatio, 2)
    if (canvas.width !== Math.floor(w * d) || canvas.height !== Math.floor(h * d))
      renderer.setSize(w * d, h * d, false)
    eye.left = -w / (2 * k)
    eye.right = -eye.left
    eye.top = h / (2 * k)
    eye.bottom = -eye.top
    eye.position.crossVectors(right, vertical).multiplyScalar(5).add(centre)
    eye.up.copy(vertical)
    eye.lookAt(centre)
    eye.updateProjectionMatrix()
    body.scale.value = hair.scale.value = d * Math.pow(k / 275, 0.82)
    mask.visible = body.cloud.visible = hair.cloud.visible = layers.Body
    if (layers.Body) {
      skin(pose)
      hair.move(pose, t)
    }
    axis.group.visible = layers.Axis
    if (layers.Axis) axis.move(pose, eye.position.clone().sub(centre).normalize())
    trails.cloud.visible = layers.Trails
    if (layers.Trails) trails.move(paths, t, body.scale.value)
    renderer.clear()
    renderer.render(scene, eye)
    if (layers.Spine) {
      // An independent depth pass keeps bone relief visible through the cloud.
      spine.move(pose)
      renderer.clearDepth()
      renderer.render(spine.scene, eye)
    }
  }
}
