import {createHash} from 'node:crypto'
import {expect,test} from 'vitest'
import {start,apply} from '../src/rules/road.ts'
import {prepareLift} from '../src/rules/joints.ts'
import {fifty} from '../scripts/fifty.ts'

test.each([false,true])('build 04 joint pixels, ordered sand runs and pay before, during and after lifting the middle slab (preview %s)',preview=>{
  const r=start(42)
  fifty(r)
  function check(hash:string,paved:number){
    const image=createHash('sha256').update(r.joints.grid).update(JSON.stringify([...r.joints.runs]))
    expect(image.digest('hex')).toBe(hash)
    expect(r.line.paved).toBe(paved)
    expect(r.line.coins).toBe(56)
  }
  check('559e232414ff75db2d2075f4b256631954230a7b00417a4dc9ea3e6a266e438a',4.699999999999944)
  if(preview)prepareLift(r,2024)
  expect(apply(r,{tool:'hands',target:'paved',id:2024})).toBe(true)
  check('9dac5ee52d02a28bdbf27d56b4e0baad20498e54e4185a49c2d3e6ffb054661e',3.979999999999959)
  expect(apply(r,{tool:'hands',target:'pave',point:{x:0,z:2.4}})).toBe(true)
  check('0380286ec4861aa99fc502f489cd4b33ae054f105289b6ea95d86a4e61cbb135',4.699999999999944)
})
