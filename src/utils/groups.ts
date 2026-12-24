import type { Item, List, Sort } from '../types'
import { getChildren, getItemsWithDone } from './items'

export interface Section {
  isDone?: boolean
  items: Item[]
  name?: string
}

// Headings that the AI made do not help on a short list, or if many of them have only one item
const hasGroups = ({ groups, hasHeadings, items: all }: List) => {
  const items = all.filter(({ parent }) => !parent)
  const counts = groups.map(name => items.filter(({ group }) => group === name).length).filter(count => count > 0)
  const singles = counts.filter(count => count === 1).length

  return hasHeadings ? counts.length > 0 : counts.length > 1 && items.length >= 7 && singles <= items.length / 5
}

// The headings of the page already belong to the list as it was written
export const getSorts = (list: List): Sort[] =>
  hasGroups(list) && !list.hasHeadings ? ['group', 'written', 'alphabet'] : ['written', 'alphabet']

const sortByText = (items: Item[]) => [...items].sort((a, b) => a.text.localeCompare(b.text))

const getOpenSections = (list: List, items: Item[], sort: Sort): Section[] => {
  const { groups } = list

  if (sort === 'alphabet') return [{ items: sortByText(items) }]
  if ((sort === 'written' && !list.hasHeadings) || !hasGroups(list)) return [{ items }]

  const named: Section[] = groups.map(name => ({ items: items.filter(({ group }) => group === name), name }))
  const rest: Section = { items: items.filter(({ group }) => !group || !groups.includes(group)) }

  // Items above the first heading of the page stay above it
  return list.hasHeadings && !list.items[0].group ? [rest, ...named] : [...named, rest]
}

// What is done goes to the end of the list, whatever the order. Items below another item always stay below it.
export const getSections = (list: List, sort: Sort): Section[] => {
  const items = getItemsWithDone(list.items)
  const top = items.filter(({ parent }) => !parent)
  const done = top.filter(item => item.isDone)
  const open = top.filter(item => !item.isDone)
  const [{ items: doneItems } = { items: [] }] = getOpenSections({ ...list, groups: [] }, done, sort)

  const addChildren = (item: Item) => {
    const children = getChildren(items, item)
    const sorted = sort === 'alphabet' ? sortByText(children) : children

    return [item, ...sorted.filter(child => !child.isDone), ...sorted.filter(child => child.isDone)]
  }

  return [...getOpenSections(list, open, sort), { isDone: true, items: doneItems }]
    .filter(section => section.items.length > 0)
    .map(section => ({ ...section, items: section.items.flatMap(addChildren) }))
}
