import {test,expect} from 'vitest'
import {clearingLessons} from '../src/view/clearingLessons.ts'
import {words} from '../src/words.ts'
import {tuning as t} from '../src/tuning.ts'
import {start} from './straight.ts'

test('the three clearing reminders expire, never repeat and reset on a new play',()=>{
  const r=start(42),a=r.plants[1],b=r.plants.find((p,i)=>i>1&&p.size===a.size)!
  for(let play=0;play<2;play++){
    const lesson=clearingLessons(),step=t.teachClearingMs+1
    a.stump=b.stump=false
    r.bed.depth.fill(0)
    expect(lesson(r,false,0,'hands')).toBe('')
    expect(lesson(r,true,1,'billhook')).toBe(words.teachCut)
    expect(lesson(r,true,step,'billhook')).toBe('')
    a.stump=true
    expect(lesson(r,false,step+1,'hands')).toBe(words.teachFell)
    expect(lesson(r,false,step*2,'hands')).toBe('')
    r.bed.depth.fill(t.firmDepth)
    expect(lesson(r,false,step*2+1,'hands')).toBe(words.teachRoots)
    b.stump=true
    expect(lesson(r,true,step*3,'billhook')).toBe('')
  }
})
