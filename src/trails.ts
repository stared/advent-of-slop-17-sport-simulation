import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  DepthTexture,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  RedFormat,
  ShaderMaterial,
  Vector2,
  Vector3 as V,
  WebGLRenderTarget,
  type OrthographicCamera,
  type Side,
  type WebGLRenderer,
} from 'three'
import { trailFade, trailSpan } from './model'
import { randomSequence } from './points'

// Capture where the camera ray first enters and leaves the posed mesh.
// When an arm crosses the trunk, the arm is the nearest layer.
function surfaceDepth(surface: BufferGeometry, side: Side) {
  const mesh = new Mesh(surface, new MeshBasicMaterial({ side, colorWrite: false }))
  mesh.frustumCulled = false
  const depth = new DepthTexture(1, 1)
  const target = new WebGLRenderTarget(1, 1, { format: RedFormat, depthTexture: depth })
  function capture(renderer: WebGLRenderer, eye: OrthographicCamera, w: number, h: number) {
    target.setSize(w, h)
    renderer.setRenderTarget(target)
    renderer.clearDepth()
    renderer.render(mesh, eye)
  }
  return { depth, capture }
}

// Each sample is a small, isotropic volume of light. Along an orthographic
// ray the 3D Gaussian separates into its screen footprint and a 1D Gaussian
// in depth. Integrate transmission through that depth distribution using
// three-point Gauss-Hermite quadrature (unit normal weights 1:4:1).
const volume = `
  uniform sampler2D entry;
  uniform sampler2D exitDepth;
  uniform vec2 viewport;
  uniform float range;
  const float absorption=7.; // illustrative extinction per metre

  vec2 skin(){
    if (range == 0.) return vec2(12.);
    vec2 uv=gl_FragCoord.xy/viewport;
    float front=texture2D(entry,uv).r;
    float back=texture2D(exitDepth,uv).r;
    return (vec2(front,max(front,back))-gl_FragCoord.z)*range;
  }

  float emission(float sigma, float distance2, vec2 depth){
    vec3 z=vec3(-1.,0.,1.)*sqrt(3.)*sigma;
    vec3 distanceInBody=clamp(z-depth.x,0.,depth.y-depth.x);
    vec3 transmitted=exp(-absorption*distanceInBody);
    return exp(-.5*distance2/(sigma*sigma))*dot(transmitted,vec3(1.,4.,1.)/6.);
  }
`

const samples = 1200
const maxPaths = 4
export interface TrailFrame {
  tracked: V[]
  paths?: V[][]
  tipRadius: number // metres
  focus?: number
}

export function makeTrails(surface: BufferGeometry) {
  const front = surfaceDepth(surface, FrontSide)
  const back = surfaceDepth(surface, BackSide)
  const uniforms = {
    entry: { value: front.depth },
    exitDepth: { value: back.depth },
    viewport: { value: new Vector2() },
    range: { value: 0 },
    time: { value: 0 },
    pixelsPerMetre: { value: 1 },
    tipRadius: { value: 1 },
  }
  const group = new Group()
  const geometry = new BufferGeometry()
  const points = new BufferAttribute(new Float32Array(samples * maxPaths * 3), 3)
  const step = new BufferAttribute(new Float32Array(samples * maxPaths), 1)
  geometry.setAttribute('position', points)
  geometry.setAttribute('travel', step)
  // Small stable differences in the dispersal of each spark keep the
  // tail a cloud of fading positions, including during reverse scrubbing.
  const random = randomSequence()
  const drift = Float32Array.from(points.array, () => random() + random() + random() - 1.5)
  geometry.setAttribute('drift', new BufferAttribute(drift, 3))

  // A trail is a succession of luminous volumes. Keep their centres at
  // past poses and let the light spread and fade with age.
  const path = new Points(geometry, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms,
    vertexShader: `
      uniform float time;
      uniform float pixelsPerMetre;
      attribute float travel;
      attribute vec3 drift;
      varying float strength;
      varying float radius;
      void main(){
        float age=fract(time-float(gl_VertexID % ${samples})/float(${samples}));
        float life=age/${trailSpan};
        radius=max(.002,.58/pixelsPerMetre);
        strength=travel*pow(max(0.,1.-life),${trailFade});
        vec3 centre=position+drift*(.001+.014*life);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(centre,1.);
        gl_PointSize=life<1. ? 24.*radius*pixelsPerMetre : 1.;
      }`,
    fragmentShader: `
      ${volume}
      varying float strength;
      varying float radius;
      void main(){
        if(strength==0.) discard;
        vec2 delta=(gl_PointCoord-.5)*(24.*radius);
        vec2 depth=skin();
        float d2=dot(delta,delta);
        float core=emission(radius,d2,depth);
        float halo=emission(4.*radius,d2,depth);
        // Distribute energy by distance along the curve, so samples
        // crowded together at a change of direction do not form a knot.
        float light=(core+.052*halo)*strength/radius;
        gl_FragColor=vec4(1.,.04,.24,light);
      }`,
  }))
  path.frustumCulled = false
  group.add(path)

  // The actual pose supplies the current lights, independent of how
  // finely the history was sampled.
  const markers = new BufferGeometry()
  const tips = new BufferAttribute(new Float32Array(3 * maxPaths), 3)
  markers.setAttribute('position', tips)
  const heads = new Points(markers, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms,
    vertexShader: `
      uniform float tipRadius;
      uniform float pixelsPerMetre;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=tipRadius*6.*pixelsPerMetre;
      }`,
    fragmentShader: `
      ${volume}
      uniform float tipRadius;
      void main(){
        vec2 delta=(gl_PointCoord-.5)*6.*tipRadius;
        vec2 depth=skin();
        float d2=dot(delta,delta);
        float core=emission(.42*tipRadius,d2,depth);
        float halo=emission(tipRadius,d2,depth);
        vec3 light=vec3(12.,9.,8.)*core+vec3(2.5,.045,.22)*halo;
        gl_FragColor=vec4(light,1.);
      }`,
  }))
  heads.frustumCulled = false
  group.add(heads)

  let previous: V[][] | undefined
  function cache(paths: V[][]) {
    if (previous === paths) return
    previous = paths
    const point = new V()
    paths.forEach((path, j) => {
      for (let i = 0; i < samples; i++) {
        const phase = (i * (path.length - 1)) / samples,
          a = Math.floor(phase)
        point.copy(path[a]!).lerp(path[a + 1]!, phase - a)
        points.setXYZ(j * samples + i, point.x, point.y, point.z)
        step.setX(j * samples + i, path[a]!.distanceTo(path[a + 1]!) * (path.length - 1) / samples)
      }
    })
    points.needsUpdate = true
    step.needsUpdate = true
  }
  function move(
    renderer: WebGLRenderer,
    eye: OrthographicCamera,
    body: boolean,
    t: number,
    { paths, tracked, tipRadius, focus }: TrailFrame,
  ) {
    const viewport = renderer.getDrawingBufferSize(uniforms.viewport.value)
    if (body) {
      const target = renderer.getRenderTarget()
      front.capture(renderer, eye, viewport.x, viewport.y)
      back.capture(renderer, eye, viewport.x, viewport.y)
      renderer.setRenderTarget(target)
    }
    uniforms.range.value = body ? eye.far - eye.near : 0
    uniforms.time.value = t
    uniforms.pixelsPerMetre.value = viewport.y / (eye.top - eye.bottom)
    uniforms.tipRadius.value = tipRadius
    const start = focus ?? 0,
      count = focus === undefined ? tracked.length : 1
    geometry.setDrawRange(start * samples, count * samples)
    markers.setDrawRange(start, count)
    tracked.forEach((p, i) => tips.setXYZ(i, p.x, p.y, p.z))
    tips.needsUpdate = true
    path.visible = !!paths
    if (paths) cache(paths)
  }
  return { group, move }
}
