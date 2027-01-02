import {expect,test} from 'vitest'
import {start} from '../src/rules/road.ts'
import {loadFactor,walkingSpeed} from '../src/rules/paving.ts'
import {at,box} from '../src/rules/polygon.ts'
import {tuning as t} from '../src/tuning.ts'

test('load and paving multiply, easing toward the resulting pace',()=>{
  const r=start(42),p={x:0,z:1},vertices=box(.5,.5)
  r.paving.push({...p,id:1001,angle:0,vertices:at(vertices,p,0)})
  function check(f:number){
    expect(loadFactor(r)).toBeCloseTo(f)
    expect(walkingSpeed(r,{x:1,z:1},t.speed,1000)).toBeCloseTo(t.speed*f)
    expect(walkingSpeed(r,p,t.speed,1000)).toBeCloseTo(t.speed*f*(1+t.pavingBoost))
    if(f<1)expect(walkingSpeed(r,{x:1,z:1},t.speed,5)).toBeGreaterThan(t.speed*f)
  }
  check(1)
  r.armful.push({...p,id:1,kind:.68,angle:0,flat:false})
  check(1-.15/8)
  r.armful.pop()
  r.line.poles=7
  check(1)
  r.line.poles=0
  r.block.carried=true
  check(.4)
  r.block.carried=false
  r.stack.push(r.buried[0].id)
  check(.9)
  r.stack[0]=r.boulders[0].nextStone
  check(.5)
  r.stack.pop()
  for(const factor of [.85,.75,.65,.55]){
    const id=r.stack.length+1100
    r.slabs.set(id,{vertices,height:t.bedRise})
    r.stack.push(id)
    check(factor)
  }
})
