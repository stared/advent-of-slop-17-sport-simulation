import { lights } from './points'
import { Vector3 as V } from 'three'
import { period, pose, type Pose } from './model'

// Loose locks swept over the crown. Each point samples an earlier head pose
// down the length of the lock, so the tips follow a turn with a gentle delay.
// This makes the same hair pose reproducible while scrubbing either way.
export function makeHair() {
  const locks = 64,
    crown = 7,
    free = 14,
    rows = crown + free
  const subdivisions = 4
  const { cloud, positions, scale } = lights(locks * rows * subdivisions, 0.42)
  function move(p: Pose, t: number) {
    const base = p.spine[16]!
    const past = Array.from({ length: free + 1 }, (_, i) => pose(t - (0.32 * (i / free)) / period))
    for (let j = 0; j < locks; j++) {
      const a = ((j + 0.5) / locks - 0.5) * Math.PI
      const wave = j * 17.53

      let at = new V()

      const r = Math.cos(a)
      const length = 0.36 + 0.045 * Math.sin(wave) + 0.04 * Math.cos(wave * 2)
      for (let i = 0; i <= rows; i++) {
        const previous = at.clone()
        if (i <= crown) {
          const v = i / crown
          const angle =
            0.58 +
            0.17 * Math.abs(Math.sin(a)) +
            0.035 * Math.sin(wave) * (1 - v) +
            v * (Math.PI + 0.09 - 0.58 - 0.17 * Math.abs(Math.sin(a)))
          const radius = 1 + 0.04 * Math.sin(wave)
          at.set(
            0.088 * Math.sin(a),
            0.11 + 0.101 * r * Math.sin(angle) * radius,
            0.027 + 0.109 * r * Math.cos(angle) * radius,
          )
          at.applyQuaternion(p.neck).add(base)
        } else {
          const k = i - crown
          const v = k / free
          const prior = past[k]!
          const swing = prior.spine[16]!.clone().sub(base)
          const bend = Math.sin(v * 8 + a * 3)
          const dir = new V(
            0.26 * Math.sin(a) + 0.11 * bend,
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
              center === p.spine[14] ? 0.067 : center === p.spine[11] || center === p.spine[8] ? 0.136 : 0.075
            if (distance < radius) at.addScaledVector(d, radius / distance - 1)
          }
        }
        if (i === 0) continue
        for (let sub = 0; sub < subdivisions; sub++) {
          const index = (j * rows + i - 1) * subdivisions + sub
          const t = (sub + 0.5 + 0.45 * Math.sin(23.41 * index)) / subdivisions
          const point = previous.clone().lerp(at, t)
          positions.setXYZ(index, point.x, point.y, point.z)
        }
      }
    }
    positions.needsUpdate = true
  }
  return { cloud, scale, move }
}
