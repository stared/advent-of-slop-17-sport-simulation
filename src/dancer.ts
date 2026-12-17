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
const down = new V(0, -1, 0)
const xAxis = new V(1, 0, 0)
export async function makeDancer(canvas: HTMLCanvasElement) {
  const data = await (await fetch(meshUrl)).arrayBuffer()
  const header = new DataView(data)
  const size = header.getUint32(0, true)
  const anchors = Array.from({ length: count }, (_, i) =>
    new V().fromArray(new Float32Array(data, 8 + i * 12, 3)),
  )
  const rest = new Float32Array(size * 3),
    ids = new Uint8Array(size * 4),
    weights = new Float32Array(size * 4)
  let offset = 8 + 12 * count
  for (let i = 0; i < size; i++, offset += 14) {
    for (let k = 0; k < 3; k++) rest[3 * i + k] = header.getInt16(offset + 2 * k, true) / 16000
    let total = 0
    for (let k = 0; k < 4; k++) {
      ids[i * 4 + k] = header.getUint8(offset + 6 + k)
      total += header.getUint8(offset + 10 + k)
    }
    for (let k = 0; k < 4; k++) {
      weights[i * 4 + k] = header.getUint8(offset + 10 + k) / total
    }
  }
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const positions = new Float32Array(size * 3)
  const indices = new Uint16Array(data, offset)
  const body = surfaceLights(rest, indices)
  // Hide the back sections of the external guides inside the dancer. The
  // particles remain translucent and draw independently of this depth mask.
  const surface = new BufferGeometry()
  const vertices = new BufferAttribute(positions, 3)
  surface.setAttribute('position', vertices)
  surface.setIndex(new BufferAttribute(indices, 1))
  const mask = new Mesh(surface, new MeshBasicMaterial({ colorWrite: false }))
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
    for (const [boneId, level] of [
      [0, 0],
      [1, 3],
      [2, 6],
      [3, 9],
      [4, 14],
    ] as const) {
      const offset = anchors[boneId]!.clone().sub(anchors[0]!)
      offset.y = 0
      const frame = frames[boneId === 3 ? 12 : level]!
      bone(boneId, offset.applyQuaternion(frame).add(spine[level]!), frame)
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
      const handAxis = new V(0.051 * s, -0.098, 0.103).normalize().applyQuaternion(unlock)
      const align = new Quaternion().setFromUnitVectors(handAxis, down).multiply(unlock)
      bone(at + 3, l.wrist, l.palm.clone().multiply(align))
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
      for (let j = 4 * i; j < 4 * i + 4; j++) {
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
