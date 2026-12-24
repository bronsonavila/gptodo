// Where the words are in the photo, as percentages of its size
export interface Box {
  height: number
  left: number
  top: number
  width: number
}

export interface Item {
  box?: Box
  // One of the groups of the list
  group?: string
  id: string
  isDone: boolean
  // The id of the item that this one is written below, such as "pack for camping" for "tent"
  parent?: string
  text: string
}

export type NewItem = Omit<Item, 'id' | 'parent'> & { isNested: boolean }

export type Sort = 'alphabet' | 'group' | 'written'

export interface List {
  // The headings on the page, or else groups that the AI made for this list
  groups: string[]
  hasHeadings?: boolean
  items: Item[]
  sort: Sort
}
