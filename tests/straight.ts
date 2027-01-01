import {start as fresh,apply} from '../src/rules/road.ts'
import {tuning as t} from '../src/tuning.ts'
// The original material tests operate on an accepted straight contract.
export function start(seed:number){
  const r=fresh(seed,t.length)
  for(const target of ['accept','poles'] as const)apply(r,{tool:'hands',target})
  const n=Math.ceil(t.length/t.maxStretch)
  for(let i=0;i<=n;i++)apply(r,{tool:'hands',target:'plant',point:{x:0,z:i*t.length/n}})
  apply(r,{tool:'hands',target:'leave',point:{x:-3,z:-2}})
  return r
}
