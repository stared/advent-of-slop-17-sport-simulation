import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Points,
  ShaderMaterial,
  Vector3 as V,
} from 'three'
import { axisLights } from './axis'
import type { Pose } from './model'

// Gold lights have a warm falloff and a bright centre. Draw after the
// body and spine so the reference stays legible against either cloud.
export function makeAxis() {
  const geometry = new BufferGeometry()
  const positions = new BufferAttribute(new Float32Array(2048 * 3), 3)
  const lights = new BufferAttribute(new Float32Array(2048 * 2), 2)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('light', lights)
  const scale = { value: 1 }
  const cloud = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: { scale },
      vertexShader: `
      attribute vec2 light;
      uniform float scale;
      varying float opacity;
      varying float marker;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=light.x*scale*6.;
        opacity=light.y;
        marker=step(2.,light.x);
      }`,
      fragmentShader: `
      varying float opacity;
      varying float marker;
      void main(){
        vec2 v=gl_PointCoord-.5;
        float r=dot(v,v);
        float core=1.-smoothstep(.002,.012,r);
        float glow=.34*exp(-24.*r);
        float rim=marker*(1.-smoothstep(.01,.023,r));
        vec3 warm=mix(vec3(1.,.60,.14),vec3(.62,.27,.03),rim);
        vec3 color=mix(warm,vec3(1.,.94,.56),core);
        gl_FragColor=vec4(color,opacity*max(max(core,glow),rim*.93));
      }`,
    }),
  )
  cloud.frustumCulled = false
  function move(p: Pose, direction: V, pixels: number) {
    scale.value = pixels
    let at = 0
    axisLights(p, direction, (v, size, opacity) => {
      positions.setXYZ(at, v.x, v.y, v.z)
      lights.setXY(at++, size, opacity)
    })
    geometry.setDrawRange(0, at)
    positions.needsUpdate = lights.needsUpdate = true
  }
  return { cloud, move }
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
