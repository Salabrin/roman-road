import { tuning as t } from '../tuning.ts'

// One press has one release, whether the player or the meter gets there first.
export class Charge {
  #start?: number

  press(now: number) {
    this.#start ??= now
  }

  cancel() {
    this.#start = undefined
  }

  age(now: number) {
    return this.#start === undefined ? undefined : Math.min(t.meterMs, now - this.#start)
  }

  release(now: number, buttonUp = false) {
    const age = this.age(now)
    if (age === undefined || (!buttonUp && age < t.meterMs)) return
    this.cancel()
    return age
  }
}

// Re-arm held work after recovery. A released meter cannot produce a
// second blow on mouse-up. Hands repeat only at a loaded block.
export function repeat(held:boolean,busy:boolean,tool:string,loaded:boolean) {
  if(!held || busy || (tool==='hands' && !loaded)) return
  return tool==='rammer'?'charge':'swing'
}
