import type { Tool } from './content.ts'

export const words = {
  title: 'Roman Road · One tile at a time',
  stamp: 'Stage 1 · 03',
  tool: { billhook: 'Billhook', rammer: 'Rammer', spade: 'Spade', hands: 'Hands' },
  carried: 'Hands · Stone',
  finished: (count: number, total: number) => `${count} / ${total} tiles`,
  look: 'Click to look   ·   WASD to walk   ·   1–4 or wheel for tools',
  drag: 'Hold right mouse to look   ·   WASD to walk   ·   1–4 or wheel for tools',
  aim: 'Aim at a road tile',
  closer: 'Move closer',
  clear: 'Clear  ·  Click a brush clump',
  ram: 'Ram  ·  Hold and sweep over loose brown soil',
  large: 'Clear  ·  Click twice for large plants',
  lift: 'Dig  ·  Click uncovered stones to lift them out',
  pocket: 'Dig  ·  Look for buried stone under raised soil',
  toHands: 'Dig  ·  Press 4 to lift uncovered stones',
  local: 'Lay stone  ·  Return to the tile you took this stone from',
  dig: 'Dig  ·  Hold and release in the gold zone',
  pile: 'Lay stone  ·  Click a stone on the pile',
  slot: 'Lay stone  ·  Click an empty slot',
  done: 'Tile finished',
  complete: 'The road is finished.',
  need: { clear: 'Clear', ram: 'Ram', dig: 'Dig', lay: 'Lay stone' },
  switchTo: (job: string, key: number, tool: Tool): string =>
    `${job}  ·  Press ${key} for ${words.tool[tool]}`,
}
