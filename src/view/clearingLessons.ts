import type {Tool} from '../content.ts'
import {words} from '../words.ts'
import {tuning as t} from '../tuning.ts'
import {canPull} from '../rules/clearing.ts'
import type {Road} from '../rules/road.ts'

// Keep these reminders local to the play session. A new step can
// replace the previous reminder without restarting it on every frame.
export function clearingLessons(){
  let cut=false,felled=false,pull=false,until=0,line=''
  return (r:Road,aimed:boolean,now:number,tool:Tool)=>{
    let next=''
    if(!cut&&aimed){cut=true;next=words.teachCut}
    if(!felled&&r.plants.some(a=>a.stump)){felled=true;next=words.teachFell}
    if(felled&&!pull&&r.plants.some(a=>canPull(r,a))){pull=true;next=words.teachRoots}
    if(next){line=next;until=now+t.teachClearingMs}
    if(now>=until)line=''
    if((line===words.teachCut&&tool!=='billhook')||
       (line===words.teachFell&&tool==='spade')||
       (line===words.teachRoots&&!r.plants.some(a=>canPull(r,a))))line=''
    return line
  }
}
