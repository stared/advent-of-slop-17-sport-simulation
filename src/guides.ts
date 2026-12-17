import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  ShaderMaterial,
  TorusGeometry,
  Vector3 as V,
} from 'three'
import { settings, type Pose } from './model'

// A world-space shaft, with a bright core and a translucent outer cylinder.
// The shell gets fainter at grazing angles. End-on we see the collar instead.
export function makeAxis() {
  const group = new Group()
  const up = new V(0, 1, 0)
  const gold = new MeshBasicMaterial({ color: 0xffcf76 })
  const core = new Mesh(
    new CylinderGeometry(0.0045, 0.0045, 1, 16),
    new MeshBasicMaterial({ color: 0xffedac }),
  )
  const tip = new Mesh(new ConeGeometry(0.019, 0.052, 24), gold)
  const collar = new Mesh(
    new TorusGeometry(0.066, 0.0045, 8, 48),
    new MeshBasicMaterial({ color: 0xffc15d, transparent: true, depthWrite: false }),
  )
  collar.renderOrder = 5
  collar.rotation.x = Math.PI / 2
  const halo = new Mesh(
    new CylinderGeometry(0.052, 0.052, 1, 48, 1, true),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
      varying float distanceFromAxis;
      void main(){
        vec3 axis=normalMatrix*vec3(0.,1.,0.);
        vec3 n=normalMatrix*normal;
        distanceFromAxis=dot(n.xy,vec2(axis.y,-axis.x))/max(.001,length(axis.xy));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying float distanceFromAxis;
      void main(){
        float d=abs(distanceFromAxis);
        float glow=.93*exp(-7.*d)+.28*exp(-4.*d*d);
        gl_FragColor=vec4(1.,.51,.07,glow);
      }`,
    }),
  )
  group.add(core, halo, tip, collar)
  function move(p: Pose, direction: V) {
    group.position.copy(p.origin)
    group.quaternion.setFromUnitVectors(up, p.axis)
    const positive = settings.figure === 0 ? 0.6 : 0.92
    const negative = settings.figure === 0 ? 1.27 : 0.9
    const projected = p.axis.clone().cross(direction).length()
    core.scale.y = halo.scale.y = positive + negative - 0.04
    core.position.y = halo.position.y = (positive - negative - 0.04) / 2
    tip.position.y = positive - 0.026
    collar.position.y = p.axis.dot(direction) > 0 ? positive - 0.065 : -negative + 0.065
    collar.visible = projected < 0.28
    halo.visible = projected > 0.02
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
