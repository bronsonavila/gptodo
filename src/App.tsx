import type { Item, List } from './types'
import { cutInk, Ink, loadPhoto } from './utils/cutInk'
import { glide } from './utils/glide'
import { Home } from './components/Home'
import { getChildren, getItemsWithDone, removeItem, toggleItem } from './utils/items'
import { ListPage } from './components/ListPage'
import { liftOff } from './utils/liftOff'
import { loadSaved, saveList, savePhoto } from './utils/storage'
import { morph } from './utils/morph'
import { preparePhoto } from './utils/photo'
import { findGroup, readPhoto } from './utils/readPhoto'
import { Undo, UndoMessage } from './components/UndoMessage'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useWakeLock } from './utils/useWakeLock'

export const App = () => {
  const [count, setCount] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [isEmptyPhoto, setIsEmptyPhoto] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isReading, setIsReading] = useState(false)
  const [list, setList] = useState<List | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [undo, setUndo] = useState<Undo | null>(null)
  const reading = useRef<AbortController | null>(null)

  const read = useCallback(async (source: string) => {
    const controller = new AbortController()
    const { signal } = controller

    reading.current?.abort()
    reading.current = controller

    setCount(0)
    setError(null)
    setIsEmptyPhoto(false)
    setIsReading(true)
    setList({ groups: [], items: [], sort: 'group' })
    setPhoto(source)
    setUndo(null)
    window.scrollTo(0, 0)

    const inks = new Map<string, Ink>()
    const result: List = { groups: [], items: [], sort: 'group' }
    let message: string | null = null
    let pixels: CanvasRenderingContext2D | null = null
    let parent: string | undefined

    try {
      const onGroups = (groups: string[], hasHeadings: boolean) => Object.assign(result, { groups, hasHeadings })

      pixels = await loadPhoto(source)

      for await (const { isNested, ...newItem } of readPhoto(source, { onGroups, signal })) {
        if (signal.aborted) return

        const id = crypto.randomUUID()

        if (!isNested) parent = id

        const item: Item = { ...newItem, id, parent: isNested ? parent : undefined }
        const ink = pixels && item.box && cutInk(pixels, item.box)

        if (ink) inks.set(item.id, ink)

        result.items.push(item)
        setCount(result.items.length)
      }

      if (result.items.length === 0) message = 'There is no list in this photo.'
    } catch {
      message = navigator.onLine ? 'This photo could not be read.' : 'You are offline. Your photo is still here.'
    }

    if (signal.aborted) return

    savePhoto(source)
    liftOff(result.items, inks, pixels, () => {
      setError(message)
      setIsEmptyPhoto(message === 'There is no list in this photo.')
      setIsReading(false)
      setList(result)
    })
  }, [])

  const openPhoto = useCallback(
    async (file: Blob) => {
      try {
        const prepared = await preparePhoto(file)

        morph(() => read(prepared))
      } catch {
        setError('This file is not a picture. Try a photo of a list.')
      }
    },
    [read]
  )

  const clear = () => {
    reading.current?.abort()

    if (list && list.items.length > 0 && !isReading) {
      setUndo({
        message: 'List cleared',
        restore: () =>
          morph(() => {
            setList(list)
            setPhoto(photo)
            savePhoto(photo)
          })
      })
    }

    savePhoto(null)
    morph(() => {
      setError(null)
      setIsReading(false)
      setList(null)
      setPhoto(null)
    })
  }

  const changeItems = (change: (items: Item[]) => Item[]) =>
    setList(current => current && { ...current, items: change(current.items) })

  const addItem = async (text: string) => {
    const id = crypto.randomUUID()

    glide(() => changeItems(items => [...items, { id, isDone: false, text }]))

    if (!list || list.groups.length === 0) return

    const group = await findGroup(text, list.groups)

    if (group) glide(() => changeItems(items => items.map(item => (item.id === id ? { ...item, group } : item))))
  }

  const remove = (id: string) => {
    const index = list?.items.findIndex(item => item.id === id) ?? -1
    const item = list?.items[index]

    if (!list || !item) return

    const removed = [item, ...getChildren(list.items, item)]

    glide(() => changeItems(items => removeItem(items, id)))
    setUndo({
      message: `Deleted “${item.text}”`,
      restore: () => glide(() => changeItems(items => [...items.slice(0, index), ...removed, ...items.slice(index)]))
    })
  }

  useEffect(() => {
    loadSaved().then(saved => {
      setList(saved.list)
      setPhoto(saved.photo)
      setIsLoaded(true)
    })
  }, [])

  useEffect(() => {
    if (isLoaded && !isReading) saveList(list)
  }, [isLoaded, isReading, list])

  useEffect(() => {
    const handleDrop = (event: DragEvent) => {
      event.preventDefault()

      const file = event.dataTransfer?.files[0]

      if (file) openPhoto(file)
    }
    const handleOver = (event: DragEvent) => event.preventDefault()
    const handlePaste = (event: ClipboardEvent) => {
      const file = event.clipboardData?.files[0]

      if (file) openPhoto(file)
    }

    // Never replace a list by accident
    if (list) return

    window.addEventListener('dragover', handleOver)
    window.addEventListener('drop', handleDrop)
    window.addEventListener('paste', handlePaste)

    return () => {
      window.removeEventListener('dragover', handleOver)
      window.removeEventListener('drop', handleDrop)
      window.removeEventListener('paste', handlePaste)
    }
  }, [list, openPhoto])

  useWakeLock(getItemsWithDone(list?.items ?? []).some(item => !item.isDone))

  if (!isLoaded) return null

  return (
    <>
      {list ? (
        <ListPage
          count={count}
          error={error}
          isEmptyPhoto={isEmptyPhoto}
          isReading={isReading}
          list={list}
          onAdd={addItem}
          onClear={clear}
          onRemove={remove}
          onRename={(id, text) =>
            changeItems(items => items.map(item => (item.id === id ? { ...item, text } : item)))
          }
          onRetry={() => photo && read(photo)}
          onSort={sort => glide(() => setList({ ...list, sort }))}
          onToggle={id => glide(() => changeItems(items => toggleItem(items, id)))}
          photo={photo}
        />
      ) : (
        <Home error={error} onPhoto={openPhoto} />
      )}

      <UndoMessage onClose={() => setUndo(null)} undo={undo} />
    </>
  )
}
