import { Vector3 as V } from 'three'
import { pose, ribs, settings, tau, type Pose } from './model'
import { spineSamples } from './spine'
import { guide, pelvicSweep, turnRadius, turnSweep } from './axis'
import type { makeDancer } from './dancer'

export const camera = { yaw: -0.38, pitch: 0.12, zoom: 1 }
export const layers = { Spine: true, Axis: true, Trails: false, Body: true }
let paths: V[][] = []
let snapshots: V[][] = []
let overhead = 0
function landmarks(p: Pose) {
  // Turns: head, chest and both wrists show the upper body orbiting the axis.
  // Side waves: keep the model's ribs and sacrum landmarks used by the stops.
  // Rau and Body roll: sternum leads the chest, hips are the midpoint of the
  // hip joints rather than the sacrum pivot.
  if (settings.figure < 2) return [p.head, p.sternum, ...p.limbs.map((l) => l.wrist)]
  if (settings.figure < 4) return [p.head, p.spine[ribs]!, p.pivot]
  return [p.head, p.sternum, p.hips]
}
export function trace() {
  paths = landmarks(pose(0)).map(() => [])
  snapshots = []
  overhead = 0
  for (let i = 0; i <= 150; i++) {
    const p = pose(i / 150)
    // Fit the whole cycle once so a high hand never pushes the camera around.
    for (const limb of p.limbs) overhead = Math.max(overhead, limb.hand.y - 1.78)
    if (settings.figure < 2) {
      const { center } = guide(p)
      const top = center.y + turnRadius * Math.sqrt(1 - p.axis.y ** 2)
      overhead = Math.max(overhead, top - 1.74)
    }
    if (i % 15 === 0 && i < 150) snapshots.push(p.spine)
    landmarks(p).forEach((v, j) => paths[j]!.push(v))
  }
}

const up = new V(0, 1, 0)
let fallbackSpine: ReturnType<typeof spineSamples> | undefined
let dancer: Awaited<ReturnType<typeof makeDancer>> | undefined
export async function prepare(canvas: HTMLCanvasElement) {
  const rig = await import('./dancer')
  dancer = await rig.makeDancer(canvas)
}
export function draw(canvas: HTMLCanvasElement, p: Pose, t: number, highlight?: number) {
  const { pivot } = p
  const tracked = landmarks(p)
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 2)
  function context(element: HTMLCanvasElement) {
    const c = element.getContext('2d')!
    if (element.width !== Math.round(w * d) || element.height !== Math.round(h * d)) {
      element.width = Math.round(w * d)
      element.height = Math.round(h * d)
    }
    c.setTransform(d, 0, 0, d, 0, 0)
    c.clearRect(0, 0, w, h)
    return c
  }
  let c = context(document.querySelector<HTMLCanvasElement>('#floor')!)
  const k = Math.min(h / (2.01 + overhead), w / 2.04) * camera.zoom
  const right = new V(Math.cos(camera.yaw), 0, -Math.sin(camera.yaw))
  const vertical = up.clone().applyAxisAngle(right, -camera.pitch)
  const centre = new V(0, 0.866 + overhead / 2, 0)
  function xy(v: V) {
    return [w * 0.5 + k * v.dot(right), h * 0.5 - k * (v.dot(vertical) - centre.y * vertical.y)] as const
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
  // Diffuse pool of light shows which foot bears the weight.
  if (layers.Body)
    for (const l of p.limbs) {
      const [x, y] = xy(new V(l.ball.x, 0, l.ball.z))
      c.save()
      c.translate(x, y)
      c.scale(1, Math.max(0.15, Math.sin(camera.pitch)))
      const width = k * (0.12 + 0.09 * l.load)
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, width)
      glow.addColorStop(0, 'rgba(255,215,146,' + (0.06 + 0.7 * l.load) + ')')
      glow.addColorStop(0.38, 'rgba(235,163,105,' + (0.03 + 0.25 * l.load) + ')')
      glow.addColorStop(1, 'rgba(235,163,105,0)')
      c.fillStyle = glow
      c.fillRect(-width, -width, width * 2, width * 2)
      c.restore()
    }
  function drawTrails() {
    c.save()
    c.lineCap = 'round'
    paths.forEach((path, j) => {
      line(path, '#fa91bd55')
      for (let i = 1; i <= 88; i++) {
        const n = (Math.floor(t * 150) - i + 150) % 150
        c.globalAlpha = (1 - i / 89) * 0.92
        line([path[n]!, path[n + 1]!], j ? '#ff94bf' : '#ffc2d9', 1.8)
      }
      c.globalAlpha = 1
    })
    c.restore()
  }
  if (!dancer && layers.Trails && settings.figure < 2) drawTrails()

  dancer?.(p, w, h, k, right, vertical, centre, t, layers, paths)
  c = context(canvas)
  if (layers.Body && !dancer) {
    for (const l of p.limbs) {
      line([l.toe, l.ankle, l.knee, l.hip, pivot], '#98a9de', 6)
      line([l.hand, l.knuckle, l.wrist, l.elbow, l.shoulder, p.spine[12]!], '#98a9de', 4)
    }
    if (!layers.Spine) line(p.spine, '#98a9de', 6)
    dot(p.head, k * 0.082, '#98a9de')
  }
  if (layers.Spine) {
    if (!layers.Body && layers.Trails) for (const points of snapshots) line(points, '#5cadff52', 1.3)
    if (!dancer) {
      fallbackSpine ??= spineSamples()
      const { positions, spark, update } = fallbackSpine
      update(p)
      const point = new V()
      c.shadowBlur = 4
      c.shadowColor = '#006bff'
      for (let i = 0; i < positions.count; i++) {
        const strength = spark.getX(i)
        dot(
          point.fromBufferAttribute(positions, i),
          ((0.44 + 0.6 * strength) * k) / 275,
          strength > 0.83 ? '#69deff' : '#167aff',
        )
      }
      c.shadowBlur = 0
    }
  }
  if (!dancer && layers.Trails && settings.figure >= 2) drawTrails()
  if (!dancer && layers.Axis) {
    c.save()
    c.shadowColor = '#ff992a'
    c.shadowBlur = 6
    const g = guide(p, right.clone().cross(vertical))
    c.lineCap = 'round'
    line([g.start, g.end], '#ffcb79cc', 2)
    const arc = Array.from({ length: 81 }, (_, i) => {
      const a = g.turn ? (i / 80 - 1) * turnSweep : (i / 80 - 0.5) * pelvicSweep
      return g.center
        .clone()
        .addScaledVector(g.radial, g.radius * Math.cos(a))
        .addScaledVector(g.tangent, g.radius * Math.sin(a))
    })
    line(arc, '#ffdf89', 2)
    if (g.turn) {
      const [x, y] = xy(arc[80]!),
        [a, b] = xy(arc[78]!)
      c.translate(x, y)
      c.rotate(Math.atan2(y - b, x - a))
      c.fillStyle = '#ffdf89'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-14, -5)
      c.lineTo(-14, 5)
      c.fill()
    }
    c.restore()
  }
  for (const [j, v] of tracked.entries()) {
    if (layers.Trails || highlight === j) {
      dot(v, 4, '#25162b')
      dot(v, 2.7, '#ffaccb')
    }
    if (highlight === j) {
      c.beginPath()
      c.arc(...xy(v), 10, 0, tau)
      c.lineWidth = 1.75
      c.strokeStyle = '#ffaccb'
      c.stroke()
    }
  }
}
