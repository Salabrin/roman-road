// Run unchanged on Stage 2 · 07 and 08. Aim through the centre, never
// select a particular stem. Count notches separately from clean misses.
import {start,apply} from '../src/rules/road.ts'
import {tuning as t} from '../src/tuning.ts'

const road=start(42),plants=road.plants
for(const [index,name,h] of [[56,'grass',t.sheafHeight],[6,'rockrose',t.roseHeight],[52,'lentisk',t.lentiskHeight]]){
  for(const [side,x,z] of [['S',0,-2],['E',2,0],['N',0,2],['W',-2,0]]){
    const a=structuredClone(plants[index])
    road.plants=[a]
    road.brush=[]
    let blows=0,empty=0,miss=0
    while(a.cuts&&blows<24){
      const before=JSON.stringify(a),count=road.brush.length
      const point={x:a.x,z:a.z,y:blows===0?h/2:.13}
      const from={x:a.x+x,z:a.z+z}
      if(!apply(road,{tool:'billhook',point,from,aimed:0,timeMs:road.ready.billhook}))throw Error(name)
      blows++
      if(road.brush.length===count)empty++
      if(JSON.stringify(a)===before){
        miss++
        if(blows>1)break // repeating that same low aim cannot progress
      }
    }
    console.log(name,side,{blows,empty,miss,left:a.cuts})
  }
}
