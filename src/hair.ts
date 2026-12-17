import { lights } from './points'
import { Vector3 as V } from 'three'
import { settings, type Pose } from './model'
import { guides, rootAngle, scalp, segments, simulateHair } from './hair-physics'

// Each simulated lock carries several finer strands. The crown and the
// loose strands meet at exactly the same point on the moving scalp.
export function makeHair() {
  const strands = 6,
    crown = 8
  const rows = crown + segments
  const { cloud, positions, scale } = lights(guides * strands * (crown * 2 + segments * 5), 0.42)
  const at = new V(),
    previous = new V(),
    point = new V(),
    offset = new V(),
    ripple = new V()
  let key = ''
  let sample: ReturnType<typeof simulateHair>
  function move(p: Pose, t: number) {
    const next = JSON.stringify(settings)
    if (key !== next) {
      sample = simulateHair()
      key = next
    }
    let index = 0
    for (let j = 0; j < guides * strands; j++) {
      const guide = Math.floor(j / strands)
      const angle = rootAngle(guide) + ((j % strands) - (strands - 1) / 2) * 0.036
      const wave = j * 17.53
      const trim = 0.36 + 0.32 * Math.sin(wave)
      for (let i = 0; i <= rows; i++) {
        previous.copy(at)
        if (i <= crown) {
          scalp(at, p, angle, i / crown)
          if (i === crown) offset.copy(at).sub(sample(point, t, guide, 0))
        } else {
          const k = i - crown
          const v = k / segments
          sample(at, t, guide, k).add(offset)
          // Small waves in each lock and staggered ends break up the outline.
          ripple
            .set(0.009 * Math.sin(wave + v * 7), 0, 0.008 * Math.cos(wave - v * 8))
            .applyQuaternion(p.neck)
          at.addScaledVector(ripple, v)
          if (k === segments) at.lerp(previous, trim)
        }
        if (i === 0) continue
        const subdivisions = i <= crown ? 2 : 5
        for (let sub = 0; sub < subdivisions; sub++) {
          const u = (sub + 0.5 + 0.45 * Math.sin(23.41 * index)) / subdivisions
          point.copy(previous).lerp(at, u)
          positions.setXYZ(index++, point.x, point.y, point.z)
        }
      }
    }
    positions.needsUpdate = true
  }
  return { cloud, scale, move }
}
