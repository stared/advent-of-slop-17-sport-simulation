import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector3 } from 'three'

// Stable samples keep each light attached to the same patch of skin even when
// the dancer bends, the camera orbits, or the viewer scrubs backwards.
export function randomSequence() {
  let seed = 4391
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function lights(count: number, intensity = 1) {
  const rand = randomSequence()
  const geometry = new BufferGeometry()
  const positions = new BufferAttribute(new Float32Array(count * 3), 3)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('spark', new BufferAttribute(Float32Array.from({ length: count }, rand), 1))
  const scale = { value: 1 }
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms: { scale, intensity: { value: intensity } },
    vertexShader: `
      attribute float spark;
      uniform float scale;
      varying float strength;
      void main() {
        strength=spark;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=scale*(2.5+2.3*spark);
      }`,
    fragmentShader: `
      uniform float intensity;
      varying float strength;
      void main(){
        vec2 v=gl_PointCoord-.5;
        float r=dot(v,v);
        float glow=exp(-62.*r)+.013*exp(-15.*r);
        vec3 color=mix(vec3(.10,.24,1.),vec3(.62,.83,1.),strength*strength);
        gl_FragColor=vec4(color, glow*(.33+.53*strength)*intensity);
      }`,
  })
  const cloud = new Points(geometry, material)
  cloud.frustumCulled = false
  return { cloud, positions, scale }
}

export function surfaceLights(rest: Float32Array, indices: Uint16Array) {
  const rand = randomSequence()
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  const vertices: number[] = [],
    weights: number[] = []
  // Weight triangle selection by area. Sampling vertices directly would make
  // the face and fingertips far brighter than the rest of the dancer.
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i]! * 3,
      ib = indices[i + 1]! * 3,
      ic = indices[i + 2]! * 3
    a.fromArray(rest, ia)
    b.fromArray(rest, ib).sub(a)
    c.fromArray(rest, ic).sub(a)
    // The transparent view would otherwise illuminate the inside of the
    // mouth and eye sockets. Omit these interior faces of the rest mesh.
    if (a.y > 1.52 && a.y < 1.64 && Math.abs(a.x) < 0.046 && a.z > 0.03 && a.z < 0.125) continue
    const area = b.cross(c).length() * 0.5
    const density = a.y > 1.52 ? 12500 : 18500
    const n = Math.floor(area * density + rand())
    for (let j = 0; j < n; j++) {
      const u = Math.sqrt(rand()),
        v = rand()
      vertices.push(ia, ib, ic)
      weights.push(1 - u, u * (1 - v), u * v)
    }
  }
  // Keep the translucent glow, but emphasize lights on the visible surface.
  // Without the depth pass two overlapping arms appear twice as bright.
  const points = lights(vertices.length / 3, 0.09)
  const front = new Points(points.cloud.geometry, points.cloud.material.clone())
  front.material.uniforms = { scale: points.scale, intensity: { value: 1.75 } }
  front.material.depthTest = true
  front.frustumCulled = false
  points.cloud.add(front)
  const ids = new Uint32Array(vertices)
  const mix = new Float32Array(weights)
  function move(skin: Float32Array) {
    const output = points.positions.array
    for (let i = 0; i < ids.length; i += 3) {
      const a = ids[i]!,
        b = ids[i + 1]!,
        c = ids[i + 2]!
      const u = mix[i]!,
        v = mix[i + 1]!,
        w = mix[i + 2]!
      for (let j = 0; j < 3; j++) output[i + j] = skin[a + j]! * u + skin[b + j]! * v + skin[c + j]! * w
    }
    points.positions.needsUpdate = true
  }
  return { ...points, move }
}
