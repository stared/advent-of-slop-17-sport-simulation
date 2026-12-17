import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  Points,
  ShaderMaterial,
  TorusGeometry,
  Vector3 as V,
} from 'three'
import { guide, turnRadius, turnSweep } from './axis'
import type { Pose } from './model'

// Sweep a circular cross-section along the arc. The last part flares
// out and tapers to a point, so the head follows the same curve as the shaft.
function arrowGeometry(radius: number, glow: boolean) {
  const ring = new TorusGeometry(radius, 1, 16, 144, turnSweep)
  const pos = ring.getAttribute('position'),
    uv = ring.getAttribute('uv')
  const head = 0.067 / radius
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i)
    const b = uv.getY(i) * Math.PI * 2
    const tip = (u * 144 - 131) / 13
    const a = tip <= 0 ? ((u * 144) / 131 - 1) * (turnSweep - head) - head : (tip - 1) * head
    const width = glow ? 0.035 : tip <= 0 ? 0.0058 : 0.026 * (1 - tip)
    const r = radius + width * Math.cos(b)
    pos.setXYZ(i, r * Math.cos(a), r * Math.sin(a), width * Math.sin(b))
  }
  ring.computeVertexNormals()
  return ring
}

function gold(kind: 'axis' | 'turn' | 'ring', glow: boolean, opacity = { value: 1 }) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: !glow,
    ...(glow ? { blending: AdditiveBlending } : {}),
    defines: { AXIS: kind === 'axis', TURN: kind === 'turn', GLOW: glow },
    uniforms: { opacity },
    vertexShader: `
      varying vec3 n;
      varying float u;
      void main(){
        n=normalMatrix*normal;
        #ifdef AXIS
          u=uv.y;
        #else
          u=uv.x;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying vec3 n;
      varying float u;
      void main(){
        float fade=opacity;
        #ifdef AXIS
          fade*=smoothstep(0.,.12,u)*smoothstep(0.,.1,1.-u);
        #endif
        #ifdef TURN
          fade*=smoothstep(0.,.24,u)*(.44+.56*u);
        #endif
        vec3 N=normalize(n);
        float front=max(0.,N.z);
        #ifdef GLOW
          #ifdef TURN
            fade*=smoothstep(0.,.065,1.-u);
          #endif
          gl_FragColor=vec4(1.,.51,.075,.53*fade*pow(front,5.));
        #else
          float light=dot(N,normalize(vec3(-.32,.68,.67)));
          vec3 gold=mix(vec3(.91,.42,.045),vec3(1.,.91,.54),.25+.75*front);
          gold+=vec3(.18,.24,.35)*pow(max(light,0.),6.);
          gl_FragColor=vec4(gold,fade);
        #endif
      }`,
  })
}

export function makeAxis() {
  const group = new Group()
  const line = new Group(),
    arrow = new Group(),
    ring = new Group()
  group.add(line, arrow, ring)
  const lineOpacity = { value: 1 },
    ringOpacity = { value: 1 }
  const curves = [true, false].map((glow) => {
    const thickness = glow ? 0.026 : 0.004
    line.add(
      new Mesh(new CylinderGeometry(thickness, thickness, 1, 28, 1, true), gold('axis', glow, lineOpacity)),
    )
    ring.add(
      new Mesh(new TorusGeometry(0.061, glow ? 0.021 : 0.004, 16, 80), gold('ring', glow, ringOpacity)),
    )
    const curve = new Mesh(arrowGeometry(turnRadius, glow), gold('turn', glow))
    arrow.add(curve)
    return { curve, glow }
  })
  let radius = turnRadius
  const up = new V(0, 1, 0)
  const basis = new Matrix4()
  function move(p: Pose, right: V, direction: V) {
    const facing = Math.abs(p.axis.dot(direction))
    const g = guide(p, right, direction)
    if (g.turn && Math.abs(g.radius - radius) > 0.0001) {
      radius = g.radius
      for (const { curve, glow } of curves) {
        curve.geometry.dispose()
        curve.geometry = arrowGeometry(radius, glow)
      }
    }
    line.position.copy(g.start).lerp(g.end, 0.5)
    line.quaternion.setFromUnitVectors(up, p.axis)
    line.scale.y = g.start.distanceTo(g.end)
    line.visible = facing < 0.999
    arrow.visible = g.turn
    ring.visible = !g.turn && facing > 0.04
    const cue = g.turn ? arrow : ring
    cue.position.copy(g.center)
    cue.quaternion.setFromRotationMatrix(basis.makeBasis(g.radial, g.tangent, p.axis))
    lineOpacity.value = 0.82 * Math.min(1, (1 - facing) * 12)
    ringOpacity.value = Math.min(1, facing * 3)
  }
  return { group, move }
}

export function makeTrails() {
  const samples = 1200
  const geometry = new BufferGeometry()
  const points = new BufferAttribute(new Float32Array(samples * 3 * 3), 3)
  geometry.setAttribute('position', points)
  const time = { value: 0 },
    scale = { value: 1 }
  const cloud = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      uniforms: { time, scale },
      vertexShader: `
      uniform float time;
      uniform float scale;
      varying float brightness;
      void main(){
        float age=fract(time-float(gl_VertexID % ${samples})/float(${samples}));
        brightness=.09+.46*pow(1.-age,2.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=scale*7.;
      }`,
      fragmentShader: `
      varying float brightness;
      void main(){
        vec2 delta=gl_PointCoord-.5;
        float r=dot(delta,delta);
        gl_FragColor=vec4(1.,.37,.60,brightness*(exp(-75.*r)+.13*exp(-14.*r)));
      }`,
    }),
  )
  cloud.frustumCulled = false
  let previous: V[][] | undefined
  function move(paths: V[][], t: number, pixels: number) {
    time.value = t
    scale.value = pixels
    if (previous === paths) return
    previous = paths
    const point = new V()
    paths.forEach((path, j) => {
      for (let i = 0; i < samples; i++) {
        const phase = (i * (path.length - 1)) / samples,
          a = Math.floor(phase)
        point.copy(path[a]!).lerp(path[a + 1]!, phase - a)
        points.setXYZ(j * samples + i, point.x, point.y, point.z)
      }
    })
    points.needsUpdate = true
  }
  return { cloud, move }
}
