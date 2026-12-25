// Frame-to-frame decomposition of the existing two-link leg solver.
// Run with node studies/leg-drivers.mjs. No change to pose generation.
import { pose, settings, period, tau } from '../src/model.ts'
import { leg } from '../src/steps.ts'

const count = 400
const sum = a => a.reduce((s,x) => s+x,0)
const round = x => +x.toFixed(3)
const peak = a => round(a.indexOf(Math.max(...a))*period/count)
function projection(a) {
  const x = a.map(v => v-sum(a)/count)
  const power = sum(x.map(v => v*v))
  return [1,2].map(k => {
    const [c,s] = [Math.cos, Math.sin].map(f => sum(x.map((v,i)=>v*f(k*i*tau/count))))
    return round(200*(c*c+s*s)/(count*power))
  })
}

// Average marginal changes over all 5! orders of replacing inputs.
// Bits 0 to 4 indicate forward, vertical, lateral, foot and pelvic orientation.
const bits = Array.from({length:32},(_,m)=>m)
const weights = bits.map(m => [1/5,1/20,1/30,1/20,1/5,0][m.toString(2).split('1').length-1])
function contributions(a,b,j) {
  const r = a.limbs[j], q = b.limbs[j]
  const z = bits.map(m => {
    const hip = r.hip.clone()
    if (m&1) hip.z = q.hip.z
    if (m&2) hip.y = q.hip.y
    if (m&4) hip.x = q.hip.x
    const foot = m&8 ? q : r
    return leg(hip,{frame:foot.frame,ankle:foot.ankle},(m&16 ? b : a).frames[0],2*j-1).knee.z
  })
  return [1,2,4,8,16].map(bit => sum(bits.map(m => (m&bit) ? 0 : weights[m]*(z[m|bit]-z[m]))))
}

for (const figure of [4,5]) for (const hipPath of ['clockwise','eight']) {
  for (const bend of [25,45,65,90]) {
    Object.assign(settings,{figure,bend,hipPath})
    const poses = Array.from({length:count},(_,i)=>pose(i/count))
    const hips = poses.map(p=>p.hips.z)
    for (const j of [0,1]) {
      const knee = poses.map(p=>p.limbs[j].knee.z)
      const cm = [0,0,0,0,0]
      let opposite = 0, distance = 0, total = 0
      for (let i=0;i<count;i++) {
        const next = (i+1)%count
        const delta = knee[next]-knee[i]
        total += Math.abs(delta)
        if ((hips[next]-hips[i])*delta >= 0) continue
        opposite++
        distance += Math.abs(delta)
        contributions(poses[i],poses[next],j).forEach((v,m) => cm[m]+=100*v*Math.sign(delta))
      }
      console.log(JSON.stringify({figure,hipPath,bend,j,hipPeak:peak(hips),kneePeak:peak(knee),
        powerPercent:projection(knee),oppositeSeconds:round(period*opposite/count),
        oppositeFraction:round(distance/total),oppositeCm:round(100*distance),driversCm:cm.map(round)}))
    }
  }
}
