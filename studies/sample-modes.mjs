// Stream one JSON record per setting to modes.py. See NOTES.md for the sampling grid.
import { pose, settings } from '../src/model.ts'

const defaults = { ...settings }
const count = 400
function sample(name, figure, level, delay = defaults.delay, reverse = false) {
  Object.assign(settings, defaults, { figure, delay, reverse })
  if (figure < 2) settings.amplitude = level
  else if (figure < 4) settings.shift = level / 100
  else settings.bend = level

  const frames = Array.from({ length: count }, (_, i) => {
    const p = pose(i / count)
    const chain = [...p.frames, p.neck]
    return chain.slice(1).map((q, j) => {
      const d = chain[j].clone().invert().multiply(q)
      // Signed local twist about the selected axis, in degrees.
      return 360 / Math.PI * Math.atan2(figure >= 4 ? d.x : d.z, d.w)
    })
  })
  console.log(JSON.stringify({ name, level, delay, reverse, frames }))
}

for (const reverse of [false, true]) {
  for (const degrees of [0, 5, 10, 15, 20, 25, 30, 36, 40, 45, 50, 55]) {
    sample('Roasted', 0, degrees, defaults.delay, reverse)
    sample('Tilt', 1, degrees, defaults.delay, reverse)
  }
}
for (const bend of [5, 15, 25, 35, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90])
  sample('Rau', 4, bend)
for (let d = 0; d <= 18; d++) {
  for (const cm of [5, 8, 10, 12, 15, 18]) {
    sample('Snake', 2, cm, d / 10)
    sample('Tree', 3, cm, d / 10)
  }
  for (const bend of [5, 15, 25, 35, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90])
    sample('Body roll', 5, bend, d / 10)
}
