export const tileTools = ['billhook', 'spade', 'rammer', 'hands'] as const
export const tools = [...tileTools, 'pick'] as const
export const jobs = { billhook: 'clear', spade: 'dig', rammer: 'ram', hands: 'lay' } as const
export type Tool = typeof tools[number]
export type Job = typeof jobs[typeof tileTools[number]] | 'done'
export const sequence: Job[] = [...tileTools.map(tool => jobs[tool]), 'done']
export const ground = 'grass'
