export const tools = ['billhook', 'rammer', 'spade', 'hands'] as const
export const jobs = { billhook: 'clear', rammer: 'level', spade: 'dig', hands: 'lay' } as const
export type Tool = typeof tools[number]
export type Job = typeof jobs[Tool] | 'done'
export const ground = 'grass'
