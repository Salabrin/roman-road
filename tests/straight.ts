import {start as fresh,apply} from '../src/rules/road.ts'
import {tuning as t} from '../src/tuning.ts'
// The original material tests operate on an accepted straight contract.
export function start(seed:number){
  const r=fresh(seed,t.length)
  for(const target of ['accept','poles'] as const)apply(r,{tool:'hands',target})
  apply(r,{tool:'hands',target:'plant',point:{x:0,z:t.length}})
  apply(r,{tool:'hands',target:'leave',point:{x:-3,z:-2}})
  return r
}
