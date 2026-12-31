import { ground, jobs } from '../content.ts'
import type { Job } from '../content.ts'
import { tuning as t } from '../tuning.ts'

function newTile() {
  return {
    ground,
    cut: Array<boolean>(t.clumps).fill(false),
    levelMs: Array<number>(t.bumps).fill(0),
    scoops: 0,
    pile: Array<boolean>(t.slots).fill(true),
    paved: Array<boolean>(t.slots).fill(false),
  }
}

export function start(seed: number) {
  return {
    seed,
    tiles: Array.from({ length: t.tiles }, newTile),
    carrying: false,
  }
}

export type Road = ReturnType<typeof start>
export type Tile = Road['tiles'][number]
export type Order = { tile: number } & (
  | { tool: 'billhook', clump: number }
  | { tool: 'rammer', bump: number, heldMs: number }
  | { tool: 'spade', meter: number }
  | { tool: 'hands', target: 'pile' | 'slot', index: number }
)

export function next(tile: Tile): Job {
  if (tile.cut.includes(false)) return 'clear'
  if (tile.levelMs.some(ms => ms < t.levelMs)) return 'level'
  if (tile.scoops < t.scoops) return 'dig'
  return tile.paved.includes(false) ? 'lay' : 'done'
}

export function finished(road: Road) {
  return road.tiles.filter(tile => next(tile) === 'done').length
}

export function meterAt(heldMs: number) {
  return Math.min(1, Math.max(0, heldMs / t.fillMs))
}

// One order mutates at most one tile. Return whether there was work to animate.
export function apply(road: Road, order: Order): boolean {
  const tile = road.tiles[order.tile]
  if (!tile || next(tile) !== jobs[order.tool]) return false

  switch (order.tool) {
    case 'billhook':
      if (tile.cut[order.clump] !== false) return false
      tile.cut[order.clump] = true
      break
    case 'rammer': {
      const ms = tile.levelMs[order.bump]
      if (!(ms < t.levelMs && order.heldMs > 0 && Number.isFinite(order.heldMs))) return false
      tile.levelMs[order.bump] = Math.min(t.levelMs, ms + order.heldMs)
      break
    }
    case 'spade':
      if (!(order.meter >= 0 && order.meter <= 1)) return false
      tile.scoops = Math.min(t.scoops, tile.scoops +
        (order.meter >= t.fullFrom && order.meter <= t.fullTo ? 1 : 0.5))
      break
    case 'hands':
      if (order.target === 'pile') {
        if (road.carrying || !tile.pile[order.index]) return false
        tile.pile[order.index] = false
        road.carrying = true
      } else {
        if (!road.carrying || tile.paved[order.index] !== false) return false
        tile.paved[order.index] = true
        road.carrying = false
        // A stone can cross between trenches. No tile can run out of stone.
        for (const source of road.tiles)
          if (!source.pile.includes(true) && next(source) === 'lay') source.pile.fill(true)
      }
      break
  }
  return true
}
