// Run with node studies/rau-directions.mjs. Add --roll for Body roll. Sample the posed rig after leg constraints.
import { pose, settings, tau, period } from '../src/model.ts'

// Output arrays in order
// uniform, weighted — best signed span, explained fraction, synchronous fraction, opposite fraction
// hip — height lag vs forward in degrees, pelvic pitch lag vs forward, height power fractions H1 and H2
// sternum, head — height lag of hips vs hip-relative landmark in degrees, relative and world H1
// amplitudes (cm), world vertical range (cm), signed side area (cm²), forward peak time (s)
const figure = process.argv.includes('--roll') ? 5 : 4
const n = 400
const sum = a => a.reduce((s, v) => s + v, 0)
const dot = (a, b) => sum(a.map((x, i) => x * b[i]))
function centred(a) { const mean = sum(a) / a.length; return a.map(x => x - mean) }
const norm = a => Math.hypot(...a)
const degrees = r => r * 360 / tau
const round = x => +x.toFixed(4)
function harmonic(a, k = 1) {
  return [Math.cos, Math.sin].map(f => 2 / n * sum(a.map((x, i) => x * f(tau * k * i / n))))
}
const phase = ([c,s]) => Math.atan2(s,c)
const angle = x => Math.atan2(Math.sin(x), Math.cos(x))
const energy = (a, k) => norm(harmonic(a,k)) ** 2 * n / (2 * dot(a,a))
const lag = (a,b) => degrees(angle(phase(harmonic(a)) - phase(harmonic(b))))
const pitch = q => degrees(2 * Math.atan2(q.x,q.w))

// Project the full matrix onto each travelling sine/cosine pair. Fit gain and time origin.
function spatial(bends, h) {
  const coeff = bends.map(a => harmonic(a))
  const total = 2 * sum(bends.map(a => dot(a,a))) / n
  const w = coeff.map((_,j) => 1 + h * Math.cos(tau * (j + .5) / coeff.length))
  const score = q => {
    let c = 0, s = 0
    coeff.forEach(([x,y],j) => {
      const t = tau * q * (j + .5) / coeff.length
      c += w[j] * (x * Math.cos(t) + y * Math.sin(t))
      s += w[j] * (y * Math.cos(t) - x * Math.sin(t))
    })
    return (c*c+s*s) / (dot(w,w) * total)
  }
  const spans = Array.from({length:257}, (_,i) => (i-128)/128)
  const scores = spans.map(score)
  const best = spans[scores.indexOf(Math.max(...scores))]
  return [best,score(best),score(0),score(-best)].map(round)
}

for (const bend of [5,15,25,35,45,50,55,60,65,70,75,80,85,90]) {
  for (const hipPath of figure === 4 ? ['clockwise','counterclockwise','eight'] : ['clockwise','eight']) {
    Object.assign(settings,{figure,bend,hipPath})
    const poses = Array.from({length:n}, (_,i) => pose(i/n))
    const series = f => centred(poses.map(f))
    const frames = poses.map(p => [...p.frames,p.neck])
    const bends = Array.from({length:17}, (_,j) => centred(frames.map(row =>
      pitch(row[j].clone().invert().multiply(row[j+1])))))
    const z = series(p=>p.hips.z), y = series(p=>p.hips.y)
    const pelvis = series(p=>pitch(p.frames[0]))
    const head = series(p=>pitch(p.neck))
    const landmarks = {}
    for (const name of ['sternum','head']) {
      const vertical = series(p => 100*p[name].y)
      const relative = series(p => 100*(p[name].y-p.hips.y))
      const forward = series(p => 100*p[name].z)
      const area = sum(forward.map((x,i) => x*(vertical[(i+1)%n]-vertical[(i+n-1)%n])))/2
      landmarks[name] = [lag(y,relative),norm(harmonic(relative)),norm(harmonic(vertical)),
        Math.max(...vertical)-Math.min(...vertical),area,
        forward.indexOf(Math.max(...forward))*period/n].map(round)
    }
    console.log(JSON.stringify({bend,hipPath,uniform:spatial(bends,0),weighted:spatial(bends,.63),
      pitchDelay:round(lag(head,pelvis)*period/360),hip:[lag(y,z),lag(pelvis,z),energy(y,1),energy(y,2)].map(round),
      ...landmarks}))
  }
}
