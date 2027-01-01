import {test,expect} from 'vitest'
import {start,apply,advance} from '../src/rules/road.ts'
import {cartAt} from '../src/rules/line.ts'
import {tuning as t} from '../src/tuning.ts'
import {player,shortEnd} from '../scripts/player.ts'
import {deepStrictEqual} from 'node:assert'

test('a bent road built from a fresh contract pays exactly once and delivers the cart', {timeout:300000},()=>{
  const r=start(42,shortEnd)
  const {tape,...result}=player(r)
  console.log({...result,orders:tape.filter(s=>typeof s!=='number').length,slabs:r.line.laid,metres:r.line.paved,coins:r.line.coins})
  expect(r.line.stretches).toHaveLength(2)
  expect(r.line.phase).toBe('summary')
  expect(r.line.coins).toBe(t.fee)
  expect(r.line.paved).toBe(r.line.length)
  expect(cartAt(r)!.z).toBeCloseTo(shortEnd)
  const copy=start(42,shortEnd)
  for(const step of tape){
    if(typeof step==='number')advance(copy,step)
    else expect(apply(copy,step)).toBe(true)
    if(copy.line.paved<copy.line.length)expect(copy.line.phase).toBe('work')
  }
  advance(copy,10000)
  expect(apply(copy,{tool:'hands',target:'paved',id:copy.paving[0].id})).toBe(false)
  for(const key of ['line','plants','brush','armful','block','bed','soil','loose','paving','joints','slabs'] as const)deepStrictEqual(copy[key],r[key])
})
