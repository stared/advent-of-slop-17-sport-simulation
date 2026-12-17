import {
  BufferGeometry,
  BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  Vector3 as V,
  WebGLRenderer,
} from 'three'
import { surfaceLights } from './points'
import { makeSpine } from './spine'
import { makeAxis, makeTrails } from './guides'
import { makeSkin } from './skin'
import { makeHair } from './hair'
import meshUrl from './body.bin?url'
import { settings, type Pose } from './model'

export async function makeDancer(canvas: HTMLCanvasElement) {
  const data = await (await fetch(meshUrl)).arrayBuffer()
  const { rest, indices, positions, skin } = makeSkin(data)
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new Scene()
  const body = surfaceLights(rest, indices)
  // The surface dims occluded particles.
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
  scene.add(mask, body.cloud, hair.cloud)
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0.1, 12)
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
    focus?: number,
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
      vertices.needsUpdate = true
      body.move(positions)
      hair.move(pose, t)
    }
    const wave = settings.figure >= 2
    renderer.clear()
    renderer.render(scene, eye)
    if (layers.Spine) {
      spine.move(pose, body.scale.value)
      renderer.render(spine.scene, eye)
    }
    if (layers.Trails) {
      // The reference points in a wave are inside the dancer. In turns,
      // keep the far side of the wrist orbits behind the body.
      if (wave) renderer.clearDepth()
      trails.move(paths, t, body.scale.value, k * d, focus)
      renderer.render(trails.group, eye)
    }
    if (wave ? layers['Pelvic tilt'] : layers.Axis) {
      axis.move(pose, eye.position.clone().sub(centre).normalize(), k * d)
      renderer.clearDepth()
      renderer.render(axis.group, eye)
    }
  }
}
