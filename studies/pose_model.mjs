// Export the same side-view observables that the video study uses.
// node studies/pose_model.mjs > DIR/model.json
import { pose, settings, period } from '../src/model.ts'

const records = []
for (const figure of [4,5]) for (const hipPath of ['clockwise','eight']) {
  for (const bend of [25,45,65,90]) {
    Object.assign(settings,{figure,bend,hipPath})
    const frames = Array.from({length:400},(_,i) => {
      const p = pose(i/400)
      const mid = key => p.limbs[0][key].clone().lerp(p.limbs[1][key],.5)
      const points = [mid('ankle'),mid('knee'),p.hips,mid('shoulder'),p.head,...p.limbs.map(l=>l.ankle)]
      return points.map(v=>[v.z,v.y])
    })
    records.push({name:figure===4?'Rau':'Body roll',bend,hipPath,period,frames})
  }
}
console.log(JSON.stringify(records))
