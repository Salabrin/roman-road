import type { Tool } from './content.ts'

export const words = {
  title: 'Roman Road · One tile at a time',
  stamp: 'Stage 1 · 05',
  tool: { billhook: 'Billhook', rammer: 'Rammer', spade: 'Spade', hands: 'Hands' },
  carried: 'Hands · Stone',
  finished: (count: number, total: number) => `${count} / ${total} tiles`,
  look: 'Click to look   ·   WASD to walk   ·   1–4 or wheel for tools',
  drag: 'Hold right mouse to look   ·   WASD to walk   ·   1–4 or wheel for tools',
  aim: 'Aim at a road tile',
  closer: 'Move closer',
  clear: 'Clear  ·  Click a brush clump',
  ram: 'Ram  ·  Click once per blow',
  large: 'Clear  ·  Click twice for large plants',
  lift: 'Click to lift the stone',
  pocket: 'Dig  ·  Check raised soil for a stone',
  toHands: 'Press 4 to lift stones',
  dig: 'Dig  ·  Hold and sweep',
  drop: 'Click open ground to set down',
  lay: 'Lay stone  ·  Pick up a stone',
  slot: 'Click an empty slot to pave',
  done: 'Tile finished',
  complete: 'The road is finished.',
  need: { clear: 'Clear', ram: 'Ram', dig: 'Dig', lay: 'Lay stone' },
  switchTo: (job: string, key: number, tool: Tool): string =>
    `${job}  ·  Press ${key} for ${words.tool[tool]}`,
}
