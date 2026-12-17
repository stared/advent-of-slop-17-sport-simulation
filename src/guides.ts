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
function arrowGeometry(radius: number) {
  const ring = new TorusGeometry(radius, 1, 16, 144, turnSweep)
  const pos = ring.getAttribute('position'),
    uv = ring.getAttribute('uv')
  const head = 0.067 / radius
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i)
    const b = uv.getY(i) * Math.PI * 2
    const tip = (u * 144 - 131) / 13
    const a = tip <= 0 ? ((u * 144) / 131 - 1) * (turnSweep - head) - head : (tip - 1) * head
    const width = tip <= 0 ? 0.003 + 0.003 * u : 0.026 * (1 - tip)
    const r = radius + width * Math.cos(b)
    pos.setXYZ(i, r * Math.cos(a), r * Math.sin(a), width * Math.sin(b))
  }
  return ring
}

// Overlap small pools of emitted light along the centreline. A second
// transparent tube produces a double outline when the ring is edge-on.
function haloGeometry(radius: number, sweep: number) {
  const count = Math.ceil((radius * sweep) / 0.004)
  const geometry = new BufferGeometry()
  const pos = new BufferAttribute(new Float32Array(count * 3), 3)
  const uv = new BufferAttribute(new Float32Array(count * 2), 2)
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count
    const a = sweep * (u - 1)
    pos.setXYZ(i, radius * Math.cos(a), radius * Math.sin(a), 0)
    uv.setXY(i, u, 0)
  }
  geometry.setAttribute('position', pos)
  geometry.setAttribute('uv', uv)
  return geometry
}

function gold(
  kind: 'axis' | 'turn' | 'ring',
  glow: boolean,
  pixels: { value: number },
  opacity = { value: 1 },
) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    defines: { AXIS: kind === 'axis', TURN: kind === 'turn', RING: kind === 'ring', GLOW: glow },
    uniforms: { opacity, pixels },
    vertexShader: `
      uniform float pixels;
      varying float u;
      varying float density;
      void main(){
        #ifdef AXIS
          u=uv.y;
          density=normalize(normalMatrix*normal).z;
        #else
          u=uv.x;
          // Foreshortening packs more samples into each screen pixel.
          vec3 tangent=normalMatrix*normalize(vec3(-position.y,position.x,0.));
          density=max(.22,length(tangent.xy));
          gl_PointSize=pixels*.115;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float density;
      varying float u;
      void main(){
        float fade=opacity;
        #ifdef AXIS
          fade*=smoothstep(0.,.12,u)*smoothstep(0.,.1,1.-u);
        #endif
        float intensity=0.76;
        #ifdef TURN
          intensity=smoothstep(0.,1.,u);
          fade*=smoothstep(0.,.21,u)*(.36+.64*intensity);
        #endif
        #ifdef RING
          // A brighter arc marks the local up direction of the sacrum.
          intensity=pow(.5+.5*cos(u*6.2831853),3.);
          fade*=.32+.68*intensity;
        #endif
        #ifdef GLOW
          #ifdef AXIS
            float d2=max(0.,1.-density*density);
            float halo=.65*exp(-28.*d2)+.32*exp(-4.5*d2);
          #else
            vec2 v=gl_PointCoord-.5;
            float d2=dot(v,v);
            float halo=density*(.14*exp(-100.*d2)+.032*exp(-17.*d2));
          #endif
          gl_FragColor=vec4(1.,.45,.055,fade*halo);
        #else
          gl_FragColor=vec4(mix(vec3(1.,.46,.06),vec3(1.,.79,.38),intensity),fade);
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
  const pixels = { value: 1 }
  for (const glow of [true, false]) {
    const thickness = glow ? 0.038 : 0.0035
    line.add(
      new Mesh(
        new CylinderGeometry(thickness, thickness, 1, 28, 1, true),
        gold('axis', glow, pixels, lineOpacity),
      ),
    )
  }
  ring.add(
    new Mesh(new TorusGeometry(0.061, 0.004, 16, 80), gold('ring', false, pixels, ringOpacity)),
    new Points(haloGeometry(0.061, Math.PI * 2), gold('ring', true, pixels, ringOpacity)),
  )
  const curve = new Mesh(arrowGeometry(turnRadius), gold('turn', false, pixels))
  const halo = new Points(haloGeometry(turnRadius, turnSweep), gold('turn', true, pixels))
  arrow.add(curve, halo)
  let radius = turnRadius
  const up = new V(0, 1, 0)
  const basis = new Matrix4()
  function move(p: Pose, direction: V, pixelsPerMetre: number) {
    pixels.value = pixelsPerMetre
    const facing = Math.abs(p.axis.dot(direction))
    const g = guide(p, direction)
    if (g.turn && Math.abs(g.radius - radius) > 0.0001) {
      radius = g.radius
      curve.geometry.dispose()
      halo.geometry.dispose()
      curve.geometry = arrowGeometry(radius)
      halo.geometry = haloGeometry(radius, turnSweep)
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
  const maxPaths = 4
  const geometry = new BufferGeometry()
  const points = new BufferAttribute(new Float32Array(samples * maxPaths * 3), 3)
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
    geometry.setDrawRange(0, paths.length * samples)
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
