export const tools = ['billhook', 'spade', 'rammer', 'hands'] as const
export const jobs = { billhook: 'clear', spade: 'dig', rammer: 'ram', hands: 'lay' } as const
export type Tool = typeof tools[number]
export type Job = typeof jobs[Tool] | 'done'
export const sequence: Job[] = [...tools.map(tool => jobs[tool]), 'done']
export const ground = 'grass'
