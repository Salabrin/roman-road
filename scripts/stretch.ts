import { start } from '../src/rules/road.ts'
import { pavedLength } from '../src/rules/paving.ts'
import { tuning as t } from '../src/tuning.ts'
import { player } from './player.ts'

const road = start(t.seed)
const bot = player(road, true)
for (let z = 0; z < 36; z += 9) {
  bot.prepare(z, z + 9)
  bot.pave(z, z + 9)
}
const { orders, ms, carrying } = bot.stats()
if (Math.abs(pavedLength(road) - 36) > 1e-6) throw Error('Incomplete road')
console.log(`${orders} orders sent, ${(ms / 10000).toFixed(2)} simulated seconds per 3.6 m, 36 m paved, ${carrying.toFixed(2)} seconds walking with stone`)
