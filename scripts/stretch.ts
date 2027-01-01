import {start} from '../src/rules/road.ts'
import {player,shortEnd} from './player.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
const r=start(42,shortEnd)
const report=player(r,name=>console.log(name,performance.now().toFixed(1)))
console.log(r.line.phase,r.line.length,r.line.coins,r.line.laid)
mkdirSync('artifacts/stage2',{recursive:true})
writeFileSync('artifacts/stage2/tape.json',JSON.stringify(report.tape))
