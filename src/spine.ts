import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3 as V,
} from 'three'
import { randomSequence } from './points'
import type { Pose } from './model'
import { segments } from './column.ts'

// Each vertebra is a small cloud in its own local frame. Most of the
// lights sit on the rounded body. The wings and rear process give the
// cloud a different silhouette from the front and from the side.
function vertebra(rand: () => number) {
  const dots: V[] = []
  for (let i = 0; i < 20; i++) {
    const a = 2.4 * i + rand() * 0.55
    const radius = Math.sqrt(rand())
    dots.push(new V(0.61 * radius * Math.cos(a), 0.65 * (rand() - 0.5), 0.16 + 0.52 * radius * Math.sin(a)))
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const t = (i + rand()) / 6
      dots.push(
        new V(s * (0.25 + 0.8 * t), 0.24 * (rand() - 0.5) + 0.12 * t, -0.23 - 0.42 * t + 0.15 * rand()),
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    dots.push(new V(0.2 * (rand() - 0.5), -0.06 * i, -0.38 - 0.19 * i))
  }
  return dots
}

function sacrum(rand: () => number) {
  return Array.from({ length: 80 }, () => {
    const u = 1 - Math.sqrt(rand())
    return new V(
      (rand() - 0.5) * (0.092 - 0.07 * u),
      0.005 - 0.084 * u,
      -0.01 - 0.03 * u + 0.028 * (rand() - 0.5),
    )
  })
}

const up = new V(0, 1, 0)
export function spineSamples() {
  const rand = randomSequence()
  const bones = segments.map(() => vertebra(rand))
  const base = sacrum(rand)
  const count = base.length + bones.reduce((sum, dots) => sum + dots.length, 0)
  const positions = new BufferAttribute(new Float32Array(count * 3), 3)
  const spark = new BufferAttribute(Float32Array.from({ length: count }, rand), 1)
  const matrix = new Matrix4(),
    size = new V(),
    pos = new V()
  function update(p: Pose) {
    let at = 0
    function place(dots: V[]) {
      for (const dot of dots) {
        pos.copy(dot).applyMatrix4(matrix)
        positions.setXYZ(at++, pos.x, pos.y, pos.z)
      }
    }
    matrix.makeRotationFromQuaternion(p.frames[0]!).setPosition(p.pivot)
    place(base)
    for (const [i, twist] of p.rotations.entries()) {
      const low = p.column[i]!, high = p.column[i + 1]!
      const align = new Quaternion().setFromUnitVectors(
        up.clone().applyQuaternion(twist),
        high.clone().sub(low).normalize(),
      )
      const width = 0.043 - 0.016 * (i / 23)
      size.set(width, low.distanceTo(high), width * 0.77)
      matrix.compose(low.clone().lerp(high, 0.5), align.multiply(twist), size)
      place(bones[i]!)
    }
    positions.needsUpdate = true
  }
  return { positions, spark, update }
}

export function makeSpine() {
  const scene = new Scene()
  const { positions, spark, update } = spineSamples()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('spark', spark)
  const scale = { value: 1 }
  // Both the blue halo and the bright cores emit into the same light buffer.
  for (const core of [false, true]) {
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
      defines: { CORE: core },
      uniforms: { scale },
      vertexShader: `
        uniform float scale;
        attribute float spark;
        varying float brightness;
        void main() {
          brightness=spark;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          #ifdef CORE
            gl_PointSize=scale*(3.5+2.7*spark);
          #else
            gl_PointSize=scale*(11.+3.*spark);
          #endif
        }`,
      fragmentShader: `
        varying float brightness;
        void main(){
          vec2 offset=gl_PointCoord-.5;
          float d=dot(offset,offset);
          #ifdef CORE
            vec3 color=mix(vec3(0.,.03,1.),vec3(.025,.68,1.),pow(brightness,3.));
            gl_FragColor=vec4(color,(.6+brightness)*exp(-70.*d));
          #else
            gl_FragColor=vec4(0.,.018,1.,.085*exp(-20.*d));
          #endif
        }`,
    })
    const points = new Points(geometry, material)
    points.frustumCulled = false
    points.renderOrder = core ? 2 : 1
    scene.add(points)
  }
  function move(p: Pose, pixels: number) {
    scale.value = pixels
    update(p)
  }
  return { scene, move }
}
