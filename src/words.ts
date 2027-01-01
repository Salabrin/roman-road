import type { Tool } from './content.ts'

export const words = {
  title: 'Roman Road',
  stamp: 'Stage 1 · 16',
  tool: { billhook: 'Billhook', rammer: 'Rammer', spade: 'Spade', hands: 'Hands', pick: 'Pick', hammer: 'Hammer' },
  carried: 'Hands · Stone',
  finished: (count: number, total: number) => `${Number(count.toFixed(1))} / ${total} m`,
  look: 'Click to look   ·   WASD to walk   ·   1–6 or wheel for tools',
  drag: 'Hold right mouse to look   ·   WASD to walk   ·   1–6 or wheel for tools',
  mine: 'Hold to mine',
  pick: '5  ·  Pick',
  clear: 'Clear  ·  Click a brush clump',
  ram: 'Ram  ·  Hold, then release in green',
  large: 'Clear  ·  Click twice for large plants',
  lift: 'Click to lift the stone',
  dig: 'Dig  ·  Hold to dig',
  toss: 'Click to toss  ·  Look down to set down',
  place: 'Click to set down',
  dress: 'Press 6 for the hammer, then aim at the stone and hold to dress it.',
  teach: 'Brown means dig, rough means ram, flat means pave.',
  wider: 'Make the window wider.',
  complete: 'The road is finished.',
}
