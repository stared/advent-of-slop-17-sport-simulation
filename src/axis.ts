import { Vector3 as V } from 'three'
import { settings, tau, type Pose } from './model.ts'

// A circle in the plane normal to the measurement axis. The radius is
// the actual moment arm at this instant. Its centre can travel with the
// dancer, so this is deliberately separate from the recorded pink trails.
export function orbit(p: Pose, landmark: V) {
  const offset = landmark.clone().sub(p.origin)
  const center = p.origin.clone().addScaledVector(p.axis, offset.dot(p.axis))
  const radial = landmark.clone().sub(center)
  const tangent = p.axis.clone().cross(radial)
  return { center, radial, tangent }
}

type Light = (point: V, size: number, opacity: number) => void

// The same guide samples are used for WebGL and the canvas fallback.
export function axisLights(p: Pose, direction: V, light: Light) {
  const point = new V()
  const projection = p.axis.clone().cross(direction).length()
  function dotted(from: V, length: number, fade: boolean) {
    // When viewed along the axis, let the dots dissolve into one pivot.
    const n = Math.round(Math.abs(length) / 0.046)
    for (let i = 1; i < n; i++) {
      const u = i / n
      const alpha = Math.min(1, projection * 3) * (fade ? 1 - u ** 3 : 1)
      light(point.copy(from).addScaledVector(p.axis, length * u), 3.1, alpha)
    }
  }
  function arc(center: V, radial: V, tangent: V, sweep: boolean) {
    const radius = radial.length()
    if (radius < 0.015) return
    // At grazing angles a ring projects to a straight bar. Fade the
    // sweep so the pivot and direction are still clear in that view.
    const facing = Math.min(1, Math.abs(p.axis.dot(direction)) * 4)
    const n = Math.ceil(2100 * radius)
    for (let i = 0; i < n; i++) {
      const u = i / n
      const a = -tau * u
      point.copy(center).addScaledVector(radial, Math.cos(a)).addScaledVector(tangent, Math.sin(a))
      const weight = sweep ? (1 - u) ** 1.8 : 0.54
      light(point, 1.65, weight * facing)
    }
  }
  if (settings.figure < 2) {
    const tilt = settings.figure === 1
    const target = tilt ? p.head : p.limbs[1]!.shoulder
    const { center, radial, tangent } = orbit(p, target)
    arc(center, radial, tangent, true)
    if (tilt) {
      dotted(center, p.pivot.y - center.y, false)
      light(p.pivot, 5.5, 1)
    } else {
      // Extend the shoulder normal just far enough to compare the
      // diagonal to the pelvis. It need not go through the hips.
      dotted(center, -0.69, true)
      dotted(center, 0.54, true)
    }
    light(center, 4.7, 1)
    light(target, 5.2, 1)
  } else {
    // The waves bend about a horizontal axis through the pelvis. A small
    // ring marks it end-on and turns edge-on as the viewer orbits.
    dotted(p.origin, -0.49, true)
    dotted(p.origin, 0.49, true)
    const up = new V(0, 0.061, 0)
    arc(p.origin, up, p.axis.clone().cross(up), false)
    light(p.origin, 4.5, 1)
  }
}
