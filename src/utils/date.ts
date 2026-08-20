export const dateOnly = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const today = () => dateOnly(new Date())
export const toLocalDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`)
export const daysBetween = (from: string, to: string) => Math.floor((toLocalDate(to).getTime() - toLocalDate(from).getTime()) / 86_400_000)
export const addDays = (value: string, days: number) => { const date = toLocalDate(value); date.setDate(date.getDate() + days); return dateOnly(date) }
export const formatDate = (value: string) => new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' }).format(toLocalDate(value))
