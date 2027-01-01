import { expect, test } from 'vitest'
import { brush, sample } from '../src/rules/bed.ts'
import { start, advance } from '../src/rules/road.ts'
import { heightAt } from '../src/rules/walking.ts'
import { soilIndex } from '../src/rules/soil.ts'
import { tuning as t } from '../src/tuning.ts'

test('the site shares one ground and dirt lattice, including beyond both gates',()=>{
  const r=start(42)
  for(const p of [{x:-12,z:-8},{x:11,z:45},{x:-9.6,z:19.2}]){
    const from={x:p.x,z:p.z-1}
    expect(sample(p)).toBe(soilIndex(p))
    for(const power of [0,0,2]) brush(r.bed,p,power,[],()=>false,from,0)
    expect(heightAt(r,p)).toBeCloseTo(-t.firmDepth)
    r.physics.toss(700+sample(p),p,{...p,y:0})
    advance(r,2200)
    const s=r.loose.at(-1)!
    expect(s.y).toBeGreaterThan(-t.firmDepth)
    expect(s.y).toBeLessThan(s.height)
  }
})
