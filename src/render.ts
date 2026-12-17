import { Vector3 as V, Quaternion } from 'three'
import { pose, ribs, settings, tau, type Pose } from './model'
export const camera = { yaw: -0.32, pitch: 0.22, zoom: 1 }
export const layers = { Spine: true, Axis: true, Trails: true, Body: true }
let paths: V[][] = []
let snapshots: V[][] = []
function landmarks(p: Pose) {
  return settings.figure < 2
    ? [p.head, ...p.limbs.map(l=>l.wrist)]
    : [p.head, p.spine[ribs]!, p.pivot]
}
export function trace() {
  paths = [[], [], []]
  snapshots = []
  for (let i = 0; i <= 150; i++) {
    const p = pose(i / 150)
    if (i % 15 === 0 && i < 150) snapshots.push(p.spine)
    landmarks(p).forEach((v,j) => paths[j]!.push(v))
  }
}
const up = new V(0, 1, 0)
export function draw(canvas: HTMLCanvasElement, p: Pose, t: number, highlight?: number) {
  const {pivot} = p
  const tracked = landmarks(p)
  const c = canvas.getContext('2d')!,
    w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 2)
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d)
    canvas.height = Math.round(h * d)
  }
  c.setTransform(d, 0, 0, d, 0, 0)
  c.clearRect(0, 0, w, h)
  const k = Math.min(h / 2.25, w / 2.05) * camera.zoom
  const right = new V(Math.cos(camera.yaw), 0, -Math.sin(camera.yaw))
  const vertical = up.clone().applyAxisAngle(right, -camera.pitch)
  function xy(v: V) {
    return [w * 0.5 + k * v.dot(right), h * 0.49 - k * (v.dot(vertical) - 0.91 * vertical.y)] as const
  }
  function line(points: V[], color: string, width = 1) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    for (const v of points) c.lineTo(...xy(v))
    c.stroke()
  }
  function dot(v: V, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(...xy(v), r, 0, tau)
    c.fill()
  }
  function ring(o: V, n: V, r: number, color: string) {
    const dir = new V(1, 0, 0).projectOnPlane(n).normalize()
    if (dir.lengthSq() < 0.5) dir.set(0, 0, 1)
    line(
      Array.from({ length: 101 }, (_, i) =>
        dir
          .clone()
          .applyAxisAngle(n, (i * tau) / 100)
          .multiplyScalar(r)
          .add(o),
      ),
      color,
    )
  }
  for (let j = -12; j <= 12; j++) {
    const u = j * 0.22
    line([new V(u, 0, -2.6), new V(u, 0, 2.6)], '#779fee18')
    line([new V(-2.6, 0, u), new V(2.6, 0, u)], '#779fee18')
  }
  for (const r of [0.36, 0.58, 0.6, 0.92]) ring(new V(), up, r, '#92b9fa47')
  for (let i = 0; i < 80; i++) {
    const a = (i * tau) / 80
    line(
      [0.6, i % 5 ? 0.615 : 0.64].map((r) => new V(r * Math.cos(a), 0, r * Math.sin(a))),
      '#a3bcf567',
    )
  }
  if (layers.Trails)
    paths.forEach((path, j) => {
      line(path, '#fa91bd40')
      for (let i = 1; i <= 88; i++) {
        const n = (Math.floor(t * 150) - i + 150) % 150
        c.globalAlpha = (1 - i / 89) * 0.92
        line([path[n]!, path[n + 1]!], j ? '#ff94bf' : '#ffc2d9', 1.8)
      }
      c.globalAlpha = 1
      dot(tracked[j]!, 3, '#ffb3cb')
    })
  if (layers.Axis) {
    c.setLineDash([5, 5])
    line([new V(), new V(0, 1.94, 0)], '#ceddff66')
    c.setLineDash([])
    const a = p.axis,
      b = pivot.clone().addScaledVector(a, 1.04)
    line([pivot.clone().addScaledVector(a, -1.05), b], '#62efda', 1.5)
    const [x, y] = xy(b),
      [x0, y0] = xy(pivot)
    if (Math.hypot(x - x0, y - y0) < 3) dot(pivot, 9, '#62efda')
    else {
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(y - y0, x - x0))
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-11, 4)
      c.lineTo(-11, -4)
      c.fillStyle = '#62efda'
      c.fill()
      c.restore()
    }
    ring(pivot, a, 0.265, '#62efdaba')
    ring(pivot, a, 0.275, '#62efda50')
  }
  // Procedural skin. Each section carries its own orientation and two radii.
  type Section = [V, Quaternion, number, number]
  let seed = 4391
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function surface(rows: Section[], density = 1) {
    let prev: V[] = []
    for (let i = 1; i < rows.length; i++) {
      const [o, q, rx, rz] = rows[i - 1]!,
        [end, q2, r2, z2] = rows[i]!
      const steps = Math.max(2, Math.ceil(o.distanceTo(end) * 95))
      for (let j = 0; j <= steps; j++) {
        const s = j / steps,
          center = o.clone().lerp(end, s),
          frame = q.clone().slerp(q2, s)
        const u = new V(rx + (r2 - rx) * s, 0, 0).applyQuaternion(frame)
        const v = new V(0, 0, rz + (z2 - rz) * s).applyQuaternion(frame)
        const at = (a: number) =>
          center.clone().addScaledVector(u, Math.cos(a)).addScaledVector(v, Math.sin(a))
        const rim = Array.from({ length: 25 }, (_, l) => at((l * tau) / 24))
        line(rim, '#87baff35', 0.7)
        if (prev.length) for (let l = 0; l < 24; l += 2) line([prev[l]!, rim[l]!], '#96caff36', 0.65)
        prev = rim
        const count = Math.ceil(760 * u.length() * density)
        c.fillStyle = '#719fff65'
        for (let l = 0; l < count; l++) {
          const [x, y] = xy(at(random() * tau))
          const r = 0.55 + random() * 0.95
          c.fillRect(x + random() * 3 - 1.5, y + random() * 3 - 1.5, r, r)
        }
      }
    }
  }
  function segment(a: V, b: V, radii: number[]) {
    const q = new Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())
    surface(radii.map((r, i) => [a.clone().lerp(b, i / (radii.length - 1)), q, r, r * 0.94]))
  }
  if (layers.Body) {
    c.globalCompositeOperation = 'lighter'
    for (const l of p.limbs) {
      segment(l.hip, l.knee, [0.07, 0.086, 0.073, 0.056, 0.046])
      segment(l.knee, l.ankle, [0.046, 0.055, 0.047, 0.03, 0.029])
      segment(l.ankle, l.toe, [0.034, 0.042, 0.037, 0.022])
      segment(l.shoulder, l.elbow, [0.041, 0.051, 0.041, 0.032])
      segment(l.elbow, l.wrist, [0.032, 0.036, 0.027, 0.02])
      segment(l.wrist, l.hand, [0.02, 0.03, 0.022, 0.006])
    }
    const torso: Section[] = []
    for (const [i, x, z] of [
      [-3, 85, 55],
      [-2, 155, 94],
      [0, 166, 108],
      [2, 133, 91],
      [4, 104, 78],
      [7, 124, 91],
      [10, 154, 113],
      [12, 183, 86],
      [13, 131, 65],
      [14, 45, 45],
      [16, 43, 42],
    ] as const) {
      const q = p.frames[Math.max(i, 0)]!
      const o = p.spine[Math.max(i, 0)]!.clone().add(
        new V(0, Math.min(i, 0) * 0.039, 0.026).applyQuaternion(q),
      )
      torso.push([o, q, x / 1000, z / 1000])
    }
    surface(torso)
    const skull = (y: number, z: number, x: number, r: number): Section => [
      new V(0, y, z).applyQuaternion(p.neck).add(p.head),
      p.neck,
      x,
      r,
    ]
    surface([
      skull(-0.102, 0.044, 0.024, 0.034),
      skull(-0.06, 0.012, 0.067, 0.082),
      skull(0, 0, 0.082, 0.102),
      skull(0.055, -0.008, 0.076, 0.087),
      skull(0.094, -0.01, 0.047, 0.061),
      skull(0.109, -0.01, 0.006, 0.009),
    ])
    surface([
      skull(0.016, -0.101, 0.02, 0.02),
      skull(0.066, -0.103, 0.055, 0.057),
      skull(0.11, -0.103, 0.022, 0.025),
    ])
    c.globalCompositeOperation = 'source-over'
  }
  if (layers.Spine) {
    if (!layers.Body && layers.Trails) for (const points of snapshots) line(points, '#ffcb704d', 1.3)
    const sternum = p.spine[12]!
    line(
      p.limbs.map((l) => l.shoulder),
      '#ffd688bc',
      1.6,
    )
    line(
      p.limbs.map((l) => l.hip),
      '#ffd688bc',
      1.6,
    )
    const front = new V(0, 0, 0.135).applyQuaternion(p.frames[12]!).add(sternum)
    line([sternum, front], '#ffd688', 1.6)
    dot(front, 2.6, '#ffe7b0')
    c.shadowBlur = 9
    c.shadowColor = '#ffad43'
    line(p.spine, '#ffc450', 3)
    for (const v of p.spine) {
      dot(v, 3.8, '#ce7723')
      dot(v, 2.9, '#ffedac')
    }
    dot(pivot, 6, '#ffcd68')
    dot(pivot, 3, '#fffbea')
    c.shadowBlur = 0
  }
  if (layers.Trails && settings.figure >= 2) {
    for(const [j,v] of tracked.entries()){
      dot(v, 4.5, '#25162b')
      dot(v, 3, '#ffaccb')
      if (highlight === j) {
        c.beginPath()
        c.arc(...xy(v), 10, 0, tau)
        c.lineWidth = 2
        c.strokeStyle = '#ffaccb'
        c.stroke()
      }
    }
  }
}
