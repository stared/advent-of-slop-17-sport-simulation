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
import { guide, pelvicRadius, pelvicSweep, turnRadius, turnSweep } from './axis'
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
  kind: 'axis' | 'turn' | 'pelvis',
  glow: boolean,
  pixels: { value: number },
  opacity = { value: 1 },
) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: kind !== 'pelvis',
    blending: AdditiveBlending,
    defines: { AXIS: kind === 'axis', TURN: kind === 'turn', PELVIS: kind === 'pelvis', GLOW: glow },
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
        #ifdef PELVIS
          intensity=1.-abs(2.*u-1.);
          fade*=smoothstep(0.,.5,intensity);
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
          gl_FragColor=vec4(.8,.19,.012,fade*halo);
        #else
          gl_FragColor=vec4(mix(vec3(2.,.50,.03),vec3(3.,1.4,.22),intensity),fade);
        #endif
      }`,
  })
}

export function makeAxis() {
  const group = new Group()
  const line = new Group(),
    arrow = new Group(),
    arc = new Group()
  group.add(line, arrow, arc)
  const lineOpacity = { value: 1 },
    arcOpacity = { value: 1 }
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
  // Leave the path across the pelvis clear. The middle of the short arc
  // follows the sacrum as it rocks above the axis.
  arc.add(
    new Mesh(
      new TorusGeometry(pelvicRadius, 0.004, 16, 40, pelvicSweep).rotateZ(-pelvicSweep / 2),
      gold('pelvis', false, pixels, arcOpacity),
    ),
    new Points(
      haloGeometry(pelvicRadius, pelvicSweep).rotateZ(pelvicSweep / 2),
      gold('pelvis', true, pixels, arcOpacity),
    ),
  )
  const curve = new Mesh(arrowGeometry(turnRadius), gold('turn', false, pixels))
  const halo = new Points(haloGeometry(turnRadius, turnSweep), gold('turn', true, pixels))
  arrow.add(curve, halo)
  let radius = turnRadius
  const up = new V(0, 1, 0)
  const basis = new Matrix4()
  function move(p: Pose, direction: V, pixelsPerMetre: number, body: boolean) {
    pixels.value = pixelsPerMetre
    const facing = Math.abs(p.axis.dot(direction))
    const g = guide(p, direction, body)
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
    line.visible = g.turn && facing < 0.999
    arrow.visible = g.turn
    arc.visible = !g.turn && facing > 0.04
    const cue = g.turn ? arrow : arc
    cue.position.copy(g.center)
    cue.quaternion.setFromRotationMatrix(basis.makeBasis(g.radial, g.tangent, g.normal))
    lineOpacity.value = 0.82 * Math.min(1, (1 - facing) * 12)
    arcOpacity.value = Math.min(1, facing * 3)
  }
  return { group, move }
}
