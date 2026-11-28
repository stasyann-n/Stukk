import type { Message } from '../types/demo'

const fiveMinutes = 5 * 60 * 1000

interface MessageRun {
  author: string
  messages: Message[]
}

interface MessageDay {
  date: number | null
  label: string
  runs: MessageRun[]
}

export function messageTimestamp(value: unknown): number | null {
  return typeof value === 'number' && value >= 0 && Number.isFinite(new Date(value).getTime()) ? value : null
}

export function migrateMessages(history: Record<string, Message[]> | undefined): Record<string, Message[]> {
  return Object.fromEntries(Object.entries(history ?? {}).flatMap(([thread, messages]) => Array.isArray(messages)
    ? [[thread, messages.filter((message) => message && typeof message.text === 'string')
      .map((message) => ({ ...message, createdAt: messageTimestamp(message.createdAt) }))]]
    : []))
}

export function groupMessages(messages: readonly Message[], timeZone?: string): MessageDay[] {
  const dateFormat = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric', timeZone })
  const days: MessageDay[] = []
  let day: MessageDay | undefined

  for (const message of messages) {
    const date = messageTimestamp(message.createdAt)
    const label = date === null ? 'Дата невідома' : dateFormat.format(date)
    if (!day || day.label !== label) {
      day = { date, label, runs: [] }
      days.push(day)
    }

    const run = day.runs.at(-1)
    const previous = run?.messages.at(-1)?.createdAt
    if (run?.author === message.author && date !== null && previous != null &&
      date >= previous && date - previous <= fiveMinutes) {
      run.messages.push(message)
    } else {
      day.runs.push({ author: message.author, messages: [message] })
    }
  }

  return days
}

const timeFormat = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
export const formatMessageTime = (date: number) => timeFormat.format(date)
