import {
  BufferGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3 as V,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Pose } from './model'

// Stylized anatomy based on OpenStax Anatomy & Physiology 2e, figure 7.23.
// Local +Z faces the dancer's front. The projections are enlarged for clarity
// at the whole-body scale. All parts move together in the local spinal frame.
function vertebra() {
  const centre = new LatheGeometry(
    [
      [0, -0.39],
      [0.92, -0.39],
      [1, -0.31],
      [0.92, -0.17],
      [0.9, 0],
      [0.94, 0.19],
      [1, 0.32],
      [0.92, 0.39],
      [0, 0.39],
    ].map(([r, y]) => new Vector2(r, y)),
    20,
  )
    .scale(0.65, 1, 0.48)
    .translate(0, 0, 0.26)
  const parts: BufferGeometry[] = [centre]
  function projection(from: V, to: V, radius: number) {
    const length = to.distanceTo(from)
    const bone = new SphereGeometry(1, 10, 8).scale(radius, length * 0.5 + radius * 0.6, radius)
    const middle = from.clone().lerp(to, 0.5)
    bone.applyQuaternion(
      new Quaternion().setFromUnitVectors(new V(0, 1, 0), to.clone().sub(from).normalize()),
    )
    parts.push(bone.translate(middle.x, middle.y, middle.z))
  }
  for (const s of [-1, 1]) {
    const joint = new V(s * 0.43, 0, -0.49)
    projection(new V(s * 0.39, 0, 0.06), joint, 0.18)
    projection(joint, new V(0, 0, -0.77), 0.15)
    projection(joint, new V(s * 1.12, 0.13, -0.72), 0.14)
    projection(new V(s * 0.39, -0.35, -0.52), new V(s * 0.45, 0.37, -0.43), 0.16)
  }
  projection(new V(0, 0, -0.67), new V(0, -0.29, -1.34), 0.16)
  return mergeGeometries(parts)
}

const boneMaterial = new ShaderMaterial({
  transparent: true,
  vertexShader: `
    varying vec3 n;
    void main() {
      vec3 local=normal;
      vec4 v=vec4(position,1.);
      #ifdef USE_INSTANCING
        mat3 basis=mat3(instanceMatrix);
        local=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
        v=instanceMatrix*v;
      #endif
      n=normalMatrix*local;
      gl_Position=projectionMatrix*modelViewMatrix*v;
    }`,
  fragmentShader: `
    varying vec3 n;
    void main() {
      vec3 N=normalize(n);
      float light=.5+.5*dot(N,normalize(vec3(-.38,.83,.44)));
      float edge=pow(1.-clamp(N.z,0.,1.),2.);
      vec3 col=mix(vec3(.015,.115,.61),vec3(.06,.68,1.),light*light);
      col+=vec3(.29,.50,.42)*(edge+.85*pow(light,14.));
      gl_FragColor=vec4(col,.96);
    }`,
})

// Spread 5 lumbar, 12 thoracic and 7 cervical vertebrae over the same
// 16-link motion path. The smaller neck vertebrae are closer together.
const heights = [...Array(5).fill(0.035), ...Array(12).fill(0.026), ...Array(7).fill(0.0195)]
const up = new V(0, 1, 0)
function location(p: Pose, distance: number) {
  const n = distance / 0.039
  const i = Math.min(15, Math.floor(n))
  const rotation = p.frames[i]!.clone().slerp(p.frames[i + 1]!, n - i)
  const offset = p.spine[i]!.clone().lerp(p.spine[i + 1]!, n - i)
  // Gentle front-to-back curvature within the torso, separate from the
  // larger bends and twists animated by the kinematic chain.
  const depth = -0.012 + 0.022 * Math.sin(distance * 12.3 + 0.28)
  return offset.add(new V(0, 0, depth).applyQuaternion(rotation))
}
export function makeSpine() {
  const scene = new Scene()
  const bones = new InstancedMesh(vertebra(), boneMaterial, heights.length)
  bones.frustumCulled = false
  const sacrum = new Group()
  const base = new CylinderGeometry(0.051, 0.012, 0.08, 12)
    .scale(1, 1, 0.47)
    .rotateX(0.4)
    .translate(0, -0.033, -0.023)
  sacrum.add(new Mesh(base, boneMaterial))
  scene.add(bones, sacrum)
  const matrix = new Matrix4()
  const scale = new V()
  function move(p: Pose) {
    sacrum.position.copy(p.pivot)
    sacrum.quaternion.copy(p.frames[0]!)
    let h = 0
    let low = location(p, 0)
    for (const [i, height] of heights.entries()) {
      const high = location(p, h + height)
      const frame = (h + height / 2) / 0.039
      const j = Math.floor(frame)
      const twist = p.frames[j]!.clone().slerp(p.frames[j + 1]!, frame - j)
      const align = new Quaternion().setFromUnitVectors(
        up.clone().applyQuaternion(twist),
        high.clone().sub(low).normalize(),
      )
      const width = 0.043 - 0.016 * (i / 23)
      scale.set(width, low.distanceTo(high), width * 0.91)
      bones.setMatrixAt(i, matrix.compose(low.lerp(high, 0.5), align.multiply(twist), scale))
      low = high
      h += height
    }
    bones.instanceMatrix.needsUpdate = true
  }
  return { scene, move }
}
