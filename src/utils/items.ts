import type { Item } from '../types'

export const getChildren = (items: Item[], { id }: Item) => items.filter(({ parent }) => parent === id)

// If an item is done, everything below it is done too
export const getItemsWithDone = (items: Item[]): Item[] =>
  items.map(item =>
    items.some(({ id, isDone }) => id === item.parent && isDone) ? { ...item, isDone: true } : item
  )

export const removeItem = (items: Item[], id: string) =>
  items.filter(item => item.id !== id && item.parent !== id)

export const toggleItem = (items: Item[], id: string): Item[] => {
  const parent = items.find(item => item.id === items.find(other => other.id === id)?.parent)

  if (!parent?.isDone) return items.map(item => (item.id === id ? { ...item, isDone: !item.isDone } : item))

  // One thing below a finished item is not done after all, so only the others stay done
  return items.map(item => {
    if (item.id === id || item.id === parent.id) return { ...item, isDone: false }

    return item.parent === parent.id ? { ...item, isDone: true } : item
  })
}
