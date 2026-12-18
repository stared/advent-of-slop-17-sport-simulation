import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  LineSegments,
  ShaderMaterial,
  Vector3 as V,
} from 'three'
import { randomSequence } from './points'
import { settings, type Pose } from './model'
import { guides, rootAngle, scalp, segments, simulateHair } from './hair-physics'

// Interpolate across the moving guides and along the full length of each
// strand. The same fibres keep their shape and highlights when scrubbing.
export function makeHair() {
  const rand = randomSequence()
  const crown = 8,
    steps = 44,
    count = 288
  const indices: number[] = []
  const geometry = new BufferGeometry()
  const positions = new BufferAttribute(new Float32Array((steps + 1) * count * 3), 3)
  const shine = new BufferAttribute(new Float32Array((steps + 1) * count), 1)
  const strands = Array.from({ length: count }, (_, j) => {
    const at = ((j + rand()) / count) * (guides - 1)
    const angle = rootAngle(at)
    const phase = rand() * Math.PI * 2
    const length = 1 - 0.23 * rand() ** 2
    const volume = rand()
    const wave = 0.006 + 0.018 * volume
    const brightness = 0.028 + rand() ** 3 * 0.18
    for (let i = 0; i <= steps; i++) {
      const n = j * (steps + 1) + i
      const u = i / steps
      const taper = Math.min(1, (1 - u) * 7)
      const glint = 0.5 + 0.54 * rand() + 0.24 * Math.sin(phase + u * 12)
      shine.setX(
        n,
        brightness * taper * glint * (i < (steps * crown) / (crown + length * segments) ? 0.47 : 1),
      )
      if (i) indices.push(n - 1, n)
    }
    return { at, angle, phase, length, volume, wave }
  })
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('shine', shine)
  const scale = { value: 1 }
  const cloud = new LineSegments(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { scale },
      vertexShader: `
      attribute float shine;
      uniform float scale;
      varying float strength;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        strength=shine*scale;
      }`,
      fragmentShader: `
      varying float strength;
      void main(){gl_FragColor=vec4(.21,.45,1.,.19*strength);}
    `,
    }),
  )
  cloud.frustumCulled = false
  const curves = Array.from({ length: guides }, () => Array.from({ length: segments + 1 }, () => new V()))
  const path = new CatmullRomCurve3(
    Array.from({ length: crown + segments + 1 }, () => new V()),
    false,
    'catmullrom',
  )
  const point = new V(),
    offset = new V(),
    ripple = new V()
  let key = ''
  let sample: ReturnType<typeof simulateHair>
  // Save the last rendered locks in head space, including an interrupted
  // transition. The scalp follows the interpolated skeleton throughout.
  let previous: Pose | undefined
  let source: V[][] | undefined
  let destination: Pose | undefined
  function move(p: Pose, t: number, blend?: import('./render').Blend) {
    const next = JSON.stringify(settings)
    if (key !== next) {
      sample = simulateHair()
      key = next
    }
    const target = blend?.target
    if (target !== destination) {
      destination = target
      if (previous && target) {
        const inverse = previous.neck.clone().invert()
        const base = previous.spine[16]!
        source = curves.map(row => row.map(v => v.clone().sub(base).applyQuaternion(inverse)))
      } else source = undefined
    }
    previous = p
    const inverse = target?.neck.clone().invert()
    for (let j = 0; j < guides; j++) {
      for (let i = 0; i <= segments; i++) {
        const v = sample(curves[j]![i]!, t, j, i)
        if (source && blend && target && inverse) {
          v.sub(target.spine[16]!).applyQuaternion(inverse).lerp(source[j]![i]!, 1 - blend.progress)
          v.applyQuaternion(p.neck).add(p.spine[16]!)
        }
      }
    }

    let index = 0
    for (const { at, angle, phase, length, volume, wave } of strands) {
      const j = Math.floor(at),
        blend = at - j
      const a = curves[j]!,
        b = curves[j + 1]!
      for (let i = 0; i <= crown; i++) {
        const node = path.points[i]!
        scalp(node, p, angle, i / crown)
        // Vary the distance from the skull to form layers over the crown.
        node.lerp(p.head, -volume * 0.12)
      }
      offset.copy(path.points[crown]!).sub(point.lerpVectors(a[0]!, b[0]!, blend))
      for (let i = 1; i <= segments; i++) {
        const u = i / segments
        const node = path.points[crown + i]!
        node.lerpVectors(a[i]!, b[i]!, blend).add(offset)
        ripple
          .set(
            0.037 * Math.sin(angle) * volume + wave * Math.sin(phase + u * 8.5),
            0.004 * Math.cos(phase + u * 4),
            -0.037 * volume + wave * Math.cos(phase + u * 9.5),
          )
          .applyQuaternion(p.neck)
        node.addScaledVector(ripple, Math.sqrt(u))
      }
      for (let i = 0; i <= steps; i++) {
        path.getPoint(((i / steps) * (crown + length * segments)) / (crown + segments), point)
        positions.setXYZ(index++, point.x, point.y, point.z)
      }
    }
    positions.needsUpdate = true
  }
  return { cloud, scale, move }
}
