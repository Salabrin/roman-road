// Opt-in screenshot replay only. Run AFTER the unchanged seed-42 trial.
// These precise aims were selected offline by searching rotations,
// replacements and spare pieces. This is not a casual play measurement.
import { advance, apply, type Order, type Road } from '../src/rules/road.ts'
import { cols } from '../src/rules/joints.ts'
import { tuning as t } from '../src/tuning.ts'

function extend(r:Road){
  let timeMs=1000000
  const wait=(ms:number)=>{advance(r,ms);timeMs+=ms}
  const dig=(x:number,z:number)=>{
    for(let j=0;j<2;j++){
      apply(r,{tool:'spade',timeMs,point:{x,z},from:{x,z:z-1.5}})
      wait(t.strokeMs)
    }
  }
  for(let k=0;k<=12;k++)dig(-2.28+k*.38,3.33)
  for(const x of [-1.81,-1.01]) for(const z of [3.16,3.74]) dig(x,z)
  for(const z of [3.02,3.88])dig(-1.42,z)
  wait(1300)
  if(r.loose.some(s=>s.id===0)){
    apply(r,{tool:'hands',target:'loose',id:0})
    apply(r,{tool:'hands',target:'drop',point:{x:3.6,z:4.5}})
  }
  for(let k=0;k<=12;k++)dig(-2.28+k*.38,3.13)
  for(let k=0;k<8;k++){
    apply(r,{tool:'rammer',point:{x:-2.25+k*0.65,z:3.2},timeMs,holdMs:(r.green+0.09)*t.meterMs})
    wait(1000)
  }
  wait(1800)
}

export function finish(r:Road){
  extend(r)
  let timeMs=1500000
  function wait(ms:number){advance(r,ms);timeMs+=ms}
  function must(order:Order,ms=300){
    if(!apply(r,order)) throw Error('Finish replay failed at '+JSON.stringify(order))
    wait(ms)
  }
  const take=(id:number)=>must({tool:'hands',target:'loose',id})
  function lay(id:number,x:number,z:number,steps:number){
    if(r.held===null) take(id)
    if(r.held!==id) throw Error('Unexpected slab')
    must({tool:'hands',target:'pave',point:{x,z},angle:steps*t.turn})
  }
  function lift(id:number,replace:boolean){
    must({tool:'hands',target:'paved',id})
    if(replace) must({tool:'hands',target:'drop',point:{x:3.5,z:7}})
  }
  function split(id:number,x:number,z:number){
    take(id)
    must({tool:'hands',target:'load'})
    while(r.block.load!==null) must({tool:'hammer',timeMs,facing:{x,z}},t.hammerMs)
    wait(850)
  }
  function mine(id:number){
    const b=r.boulders[0]
    for(let k=0;k<t.chipsPerStone;k++) must({tool:'pick',first:0,timeMs,point:{x:b.x+1.2,z:b.z,y:0.85}},t.pickMs)
    wait(1000)
    split(id,0,1)
  }

  lay(329,-2.322,0.06,36)
  lay(325,2.312,0.7,14)
  lay(341,-1.804,1.2,9)
  lay(345,0.015,1.231,36)
  lay(351,-1.138,1.598,4)
  mine(40)
  split(353,1,0)
  split(356,0,1)
  split(358,1,0)
  split(360,0,1)
  split(361,0,1)
  split(359,1,0)
  split(366,0,1)
  split(357,0,1)
  split(370,1,0)
  split(372,0,1)
  split(354,1,0)
  split(376,0,1)
  split(378,1,0)
  split(377,0,1)
  split(382,1,0)
  lay(364,-1.715,0.68,18)
  lay(362,-2.2,2.097,9)
  lay(363,-0.455,2.181,14)
  lay(385,1.868,2.177,0)
  lay(374,0.529,2.393,14)
  mine(41)
  mine(42)
  mine(43)
  mine(44)
  lift(277,true)
  lay(386,1.46213,0.32364,34)
  lift(273,true)
  lay(387,-0.95193,0.29289,36)
  lift(297,false)
  lay(297,-0.77969,2.01658,4)
  mine(45)
  mine(46)
  lay(390,-2.145,2.9,36)
  lay(393,-1.495,2.9,18)
  lay(391,-0.855,2.9,54)
  lay(395,-0.195,3.02,18)
  lay(394,0.605,2.9,54)
  lay(388,1.175,2.96,0)
  lay(389,1.715,2.96,0)
  lay(347,2.32,2.89,0)
  lay(373,2.345,2.551,4)
  lay(365,-1.771,2.663,0)
  lay(368,-0.712,2.703,0)
  lay(369,-1.16,2.723,9)
  lay(380,-0.413,2.888,0)
  lift(309,false)
  lay(309,1.39191,2.62759,34)
  const bare=r.joints.grid.slice(0,cols*Math.round(3/t.sandPitch)).includes(0)
  if(bare) throw Error('Open ground remains in the first three metres')
}
