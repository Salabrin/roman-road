import { start } from '../src/rules/road.ts'
import { finished } from '../src/rules/paving.ts'
import { tuning as t } from '../src/tuning.ts'
import { player } from './player.ts'

const road = start(t.seed)
const bot = player(road, true)
for (let z = 0; z < t.length; z += 9) {
  bot.prepare(z, z + 9)
  bot.pave(z, z + 9)
}
if (!finished(road)) throw Error('Incomplete road')
const { orders, ms, times, strokes, prints, forgiven, beforeOld, beforeNew } = bot.stats()
console.log('Before trace cleanup:',beforeOld,'old vs',beforeNew,'new')
console.log(forgiven,'additional first-time fits versus at most one stray on the same footprints')
const split = Object.entries(times).map(([job,time]) => job+' '+(time/1000).toFixed(2)+'s').join(', ')
console.log(orders+' orders sent, '+strokes+' cuts, '+prints+' prints, '+t.length+' m paved in '+(ms/1000).toFixed(2)+'s, '+split)
