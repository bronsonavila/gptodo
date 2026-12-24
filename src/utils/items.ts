import type { Item } from '../types'

export const getChildren = (items: Item[], { id }: Item) => items.filter(({ parent }) => parent === id)

// If everything below an item is done, the item is done too
const finishParents = (items: Item[]): Item[] =>
  items.map(item => {
    const children = getChildren(items, item)

    return children.length > 0 && children.every(({ isDone }) => isDone) ? { ...item, isDone: true } : item
  })

// If an item is done, everything below it is done too
export const getItemsWithDone = (items: Item[]): Item[] => {
  const finished = finishParents(items)

  return finished.map(item =>
    finished.some(({ id, isDone }) => id === item.parent && isDone) ? { ...item, isDone: true } : item
  )
}

// A finished item stays finished, even if the last thing below it is removed
export const removeItem = (items: Item[], id: string) =>
  finishParents(items).filter(item => item.id !== id && item.parent !== id)

export const toggleItem = (current: Item[], id: string): Item[] => {
  const items = finishParents(current)
  const parent = items.find(item => item.id === items.find(other => other.id === id)?.parent)

  if (!parent?.isDone) {
    const children = items.filter(item => item.parent === id)
    const isFinished = children.length > 0 && children.every(({ isDone }) => isDone)

    // If everything below the item is done, the item can only be open again if they are too
    return items.map(item => {
      if (item.id === id) return { ...item, isDone: !item.isDone }

      return isFinished && item.parent === id ? { ...item, isDone: false } : item
    })
  }

  // One thing below a finished item is not done after all, so only the others stay done
  return items.map(item => {
    if (item.id === id || item.id === parent.id) return { ...item, isDone: false }

    return item.parent === parent.id ? { ...item, isDone: true } : item
  })
}
