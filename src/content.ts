export const tools = ['billhook', 'spade', 'rammer', 'hands', 'pick', 'hammer'] as const
export type Tool = typeof tools[number]
