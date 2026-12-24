import type { Box, NewItem } from '../types'

interface ServerEvent {
  error?: string
  text?: string
  thought?: boolean
}

// On localhost, the development server passes this on. See rsbuild.config.ts.
const SERVER = import.meta.env.DEV ? '' : `https://${import.meta.env.PUBLIC_SUPABASE_PROJECT_ID}.supabase.co`

const createBox = (box?: number[]): Box | undefined => {
  if (box?.length !== 4) return undefined

  const [top, left, bottom, right] = box.map(value => Math.min(1000, Math.max(0, value)) / 10)

  return bottom > top && right > left ? { height: bottom - top, left, top, width: right - left } : undefined
}

// Top, left, bottom and right of the box | x if done | number of the group, which can be missing | text, with > if it belongs to
// the item above it
export const createItem = (line: string, groups: string[]): NewItem | undefined => {
  const parts = line.split('|')
  const [box, mark, group] = parts.length > 2 ? parts : []
  // The AI sometimes leaves out the group, or writes something else for none. That must never end up in the text.
  const text = parts.slice(Math.min(3, parts.length - 1)).join('|').trim()

  if (!text.replace(/^[>\s]+/, '')) return undefined

  return {
    box: createBox(box?.split(',').map(Number)),
    group: parts.length > 3 && group?.trim() ? groups[Number(group)] : undefined,
    isDone: mark?.trim().toLowerCase() === 'x',
    isNested: text.startsWith('>'),
    text: text.replace(/^[>\s]+/, '')
  }
}

// Takes the complete texts out of a JSON array that is still arriving
export const takeTexts = (json: string): { rest: string; texts: string[] } => {
  const texts: string[] = []
  let end = 0

  for (const match of json.matchAll(/"(?:\\.|[^"\\])*"/g)) {
    texts.push(JSON.parse(match[0]))
    end = match.index + match[0].length
  }

  return { rest: json.slice(end), texts }
}

const callServer = (body: object, signal?: AbortSignal) =>
  fetch(`${SERVER}/functions/v1/process-image`, {
    body: JSON.stringify(body),
    headers: {
      Authorization: `Bearer ${import.meta.env.PUBLIC_SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json'
    },
    method: 'POST',
    signal
  })

interface ReadOptions {
  onGroups: (groups: string[], hasHeadings: boolean) => void
  signal: AbortSignal
}

// The answer is { hasHeadings: ..., groups: [...], items: [...] }
const ITEMS_START = /^\s*\{\s*"hasHeadings"\s*:\s*(true|false)\s*,\s*"groups"\s*:\s*(\[(?:[^"\]]|"(?:\\.|[^"\\])*")*\])\s*,\s*"items"\s*:\s*\[/

// Asks where an item belongs that was added by hand. Without an answer, it stays below the groups.
export const findGroup = async (text: string, groups: string[]): Promise<string | undefined> => {
  try {
    const response = await callServer({ groups, text })
    const { group } = await response.json()

    return groups.includes(group) ? group : undefined
  } catch {
    return undefined
  }
}

// Gives each item as soon as the AI has read it
export async function* readPhoto(photo: string, { onGroups, signal }: ReadOptions): AsyncGenerator<NewItem> {
  const response = await callServer({ base64Image: photo.split(',')[1] }, signal)

  if (!response.ok || !response.body) throw new Error(`Status ${response.status}`)

  const decoder = new TextDecoder()
  const reader = response.body.getReader()
  let answer = ''
  let buffer = ''
  let groups: string[] | undefined
  let isFinished = false

  while (true) {
    const { done, value } = await reader.read()

    if (done) break

    buffer += decoder.decode(value, { stream: true })

    const lines = buffer.split('\n')

    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue

      if (line === 'data: [DONE]') {
        isFinished = true
        continue
      }

      const event: ServerEvent = JSON.parse(line.slice(6))

      if (event.error) throw new Error(event.error)
      if (!event.text || event.thought) continue

      answer += event.text

      if (!groups) {
        const start = answer.match(ITEMS_START)

        if (!start) continue

        answer = answer.slice(start[0].length)
        groups = JSON.parse(start[2]) as string[]
        onGroups(groups, start[1] === 'true')
      }

      const { rest, texts } = takeTexts(answer)

      answer = rest

      for (const text of texts) {
        const item = createItem(text, groups)

        if (item) yield item
      }
    }
  }

  // Without this, a lost connection would look like a complete list
  if (!isFinished) throw new Error('The answer stopped early')
}
