import { Vector3 as V } from 'three'
import { pose, ribs, settings, tau, type Pose } from './model'
import type { makeDancer } from './dancer'

export const camera = { yaw: -0.38, pitch: 0.12, zoom: 1 }
export const layers = { Spine: true, Axis: true, Trails: false, Body: true }
let paths: V[][] = []
let snapshots: V[][] = []
let overhead = 0
function landmarks(p: Pose) {
  return settings.figure < 2 ? [p.head, ...p.limbs.map((l) => l.wrist)] : [p.head, p.spine[ribs]!, p.pivot]
}
export function trace() {
  paths = [[], [], []]
  snapshots = []
  overhead = 0
  for (let i = 0; i <= 150; i++) {
    const p = pose(i / 150)
    // Fit the whole cycle once so a high hand never pushes the camera around.
    for (const limb of p.limbs) overhead = Math.max(overhead, limb.hand.y - 1.78)
    if (i % 15 === 0 && i < 150) snapshots.push(p.spine)
    landmarks(p).forEach((v, j) => paths[j]!.push(v))
  }
}

const up = new V(0, 1, 0)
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
  if (layers.Trails)
    paths.forEach((path, j) => {
      line(path, '#fa91bd55')
      for (let i = 1; i <= 88; i++) {
        const n = (Math.floor(t * 150) - i + 150) % 150
        c.globalAlpha = (1 - i / 89) * 0.92
        line([path[n]!, path[n + 1]!], j ? '#ff94bf' : '#ffc2d9', 1.8)
      }
      c.globalAlpha = 1
    })

  const body = document.querySelector<HTMLCanvasElement>('#body')!
  body.hidden = !layers.Body
  if (layers.Body && dancer) dancer(p, w, h, k, right, vertical, centre, t)
  c = context(canvas)
  if (layers.Body && !dancer) {
    for (const l of p.limbs) {
      line([l.toe, l.ankle, l.knee, l.hip, pivot], '#98a9de', 6)
      line([l.hand, l.wrist, l.elbow, l.shoulder, p.spine[12]!], '#98a9de', 4)
    }
    line(p.spine, '#98a9de', 6)
    dot(p.head, k * 0.082, '#98a9de')
  }
  if (layers.Axis) {
    const a = p.axis
    const origin = p.origin
    const b = origin.clone().addScaledVector(a, settings.figure === 0 ? 0.56 : 0.905)
    const end = origin.clone().addScaledVector(a, settings.figure === 0 ? -1.25 : -0.9)
    const [x, y] = xy(b),
      [x0, y0] = xy(origin)
    if (Math.hypot(x - x0, y - y0) < 3) {
      c.strokeStyle = '#79eadb'
      c.lineWidth = 1.6
      c.beginPath()
      c.arc(x0, y0, 12, 0, tau)
      c.stroke()
    } else {
      c.setLineDash([6, 5])
      line([end, b], '#76e4d7cc', 1.5)
      c.setLineDash([])
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(y - y0, x - x0))
      c.beginPath()
      c.moveTo(-9, 3)
      c.lineTo(0, 0)
      c.lineTo(-9, -3)
      c.stroke()
      c.restore()
    }
  }
  if (layers.Spine) {
    if (!layers.Body && layers.Trails) for (const points of snapshots) line(points, '#ffcb704d', 1.3)
    if (!layers.Body) {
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
      const sternum = p.spine[12]!
      line([sternum, new V(0, 0, 0.135).applyQuaternion(p.frames[12]!).add(sternum)], '#ffd688', 1.6)
    }
    c.shadowBlur = 8
    c.shadowColor = '#ffad43'
    line(p.spine, '#ffbd67', 2.2)
    for (const v of p.spine) {
      dot(v, 2.7, '#eca854')
      dot(v, 2, '#fff3c9')
    }
    dot(pivot, 4.1, '#ffcd68')
    dot(pivot, 2.2, '#fffbea')
    c.shadowBlur = 0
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
