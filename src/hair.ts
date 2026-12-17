import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3 as V } from 'three'
import { period, pose, type Pose } from './model'

// Loose locks swept over the crown. Each point samples an earlier head pose
// down the length of the lock, so the tips follow a turn with a gentle delay.
// This makes the same hair pose reproducible while scrubbing either way.
export function makeHair() {
  const locks = 64,
    crown = 13,
    free = 14,
    rows = crown + free + 1
  const geo = new BufferGeometry()
  const positions = new BufferAttribute(new Float32Array(locks * rows * 2 * 3), 3)
  const uv = new BufferAttribute(new Float32Array(locks * rows * 2 * 2), 2)
  const indices = []
  for (let j = 0; j < locks; j++) {
    for (let i = 0; i < rows; i++) {
      const n = (j * rows + i) * 2
      uv.setXY(n, j, i / rows)
      uv.setXY(n + 1, j + 1, i / rows)
      if (i) indices.push(n - 2, n - 1, n, n - 1, n + 1, n)
    }
  }
  geo.setIndex(indices)
  geo.setAttribute('position', positions)
  geo.setAttribute('uv', uv)
  const mesh = new Mesh(
    geo,
    new ShaderMaterial({
      side: DoubleSide,
      vertexShader: `
    varying vec2 coord;
    varying vec3 norm;
    void main(){
      coord=uv;
      norm=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
      varying vec2 coord;
      varying vec3 norm;
      void main(){
        float x=coord.x;
        vec3 n=normalize(norm);
        float highlight=pow(1.-abs(n.z),2.);
        float strands=.5+.3*sin(4.5*x)+.2*sin(x*17.);
        float sheen=.5+.5*cos(coord.y*20.+sin(x*.22));
        vec3 color=vec3(.11,.12,.24)+vec3(.37,.45,.68)*(strands*.37+(.22+.68*strands)*highlight+.24*sheen);
        gl_FragColor=vec4(color,1.);
      }`,
    }),
  )
  mesh.frustumCulled = false
  function move(p: Pose, t: number) {
    const base = p.spine[16]!
    const past = Array.from({ length: free + 1 }, (_, i) => pose(t - (0.32 * (i / free)) / period))
    for (let j = 0; j < locks; j++) {
      const a = ((j + 0.5) / locks - 0.5) * Math.PI
      const wave = j * 17.53
      for (let edge = 0; edge < 2; edge++) {
        let at = new V()
        const side = edge ? 1 : -1
        const u = a + side * 0.038
        const r = Math.cos(u)
        const length = 0.36 + 0.045 * Math.sin(wave) + 0.04 * Math.cos(wave * 2)
        for (let i = 0; i < rows; i++) {
          const index = (j * rows + i) * 2 + edge
          if (i <= crown) {
            const v = i / crown
            const angle =
              0.58 +
              0.17 * Math.abs(Math.sin(u)) +
              0.035 * Math.sin(wave) * (1 - v) +
              v * (Math.PI + 0.09 - 0.58 - 0.17 * Math.abs(Math.sin(u)))
            const radius = 1.025 + 0.02 * Math.sin(wave)
            at.set(
              0.094 * Math.sin(u),
              0.11 + 0.116 * r * Math.sin(angle) * radius,
              0.027 + 0.125 * r * Math.cos(angle) * radius,
            )
            at.applyQuaternion(p.neck).add(base)
          } else {
            const k = i - crown
            const v = k / free
            const prior = past[k]!
            const swing = prior.spine[16]!.clone().sub(base)
            const bend = Math.sin(v * 8 + a * 3)
            const dir = new V(
              0.26 * Math.sin(a) + 0.11 * bend - side * 0.01 * v,
              -0.68,
              -0.28 + 0.14 * v + 0.19 * Math.sin(v * 10 + wave * 0.04),
            ).applyQuaternion(prior.neck)
            dir.y -= 0.47 + 0.72 * v
            dir.addScaledVector(swing, 5 * v)
            at.addScaledVector(dir.normalize(), length / free)
            // Keep the drape outside the neck, ribs and shoulders.
            for (const center of [
              p.spine[14]!,
              p.spine[11]!,
              p.spine[8]!,
              p.limbs[0]!.shoulder,
              p.limbs[1]!.shoulder,
            ]) {
              const d = at.clone().sub(center)
              const distance = d.length()
              const radius =
                center === p.spine[14]
                  ? 0.067
                  : center === p.spine[11] || center === p.spine[8]
                    ? 0.136
                    : 0.075
              if (distance < radius) at.addScaledVector(d, radius / distance - 1)
            }
          }
          positions.setXYZ(index, at.x, at.y, at.z)
        }
      }
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  }
  return { mesh, move }
}
