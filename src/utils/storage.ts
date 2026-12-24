import type { List } from '../types'

const CACHE = 'gptodo-cache'
const LIST = 'gptodo-list'
const PHOTO = 'current-image'

// Lists saved before the redesign
const OLD_LIST = 'todo-list'

interface OldItem {
  completed: boolean
  index: number
  text: string
}

export const saveList = (list: List | null) => {
  try {
    if (list) localStorage.setItem(LIST, JSON.stringify(list))
    else localStorage.removeItem(LIST)
  } catch {
    // Saving is not possible in some private windows
  }
}

export const savePhoto = async (photo: string | null) => {
  try {
    const cache = await caches.open(CACHE)

    if (photo) await cache.put(PHOTO, new Response(photo))
    else await cache.delete(PHOTO)
  } catch {
    // The list still works without its photo
  }
}

export const loadSaved = async (): Promise<{ list: List | null; photo: string | null }> => {
  let list: List | null = null
  let photo: string | null = null

  try {
    list = JSON.parse(localStorage.getItem(LIST) ?? 'null')

    if (list) list = { ...list, groups: list.groups ?? [] }

    const cache = await caches.open(CACHE)

    photo = (await (await cache.match(PHOTO))?.text()) ?? null

    if (!list) {
      const oldItems: OldItem[] = (await (await cache.match(OLD_LIST))?.json()) ?? []

      if (oldItems.length > 0) {
        list = {
          groups: [],
          items: oldItems.map(({ completed, index, text }) => ({ id: `old-${index}`, isDone: completed, text })),
          sort: 'written'
        }
        saveList(list)
      }

      await cache.delete(OLD_LIST)
    }
  } catch {
    // Start with an empty page
  }

  return { list, photo: list ? photo : null }
}
