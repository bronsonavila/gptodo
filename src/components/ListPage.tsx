import type { List, Sort } from '../types'
import { getItemsWithDone } from '../utils/items'
import { getSections, getSorts, Section } from '../utils/groups'
import { FormEvent, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { Photo } from './Photo'
import { Row } from './Row'
import { SortButtons } from './SortButtons'
import styles from './ListPage.module.css'

interface ListPageProps {
  // Items that have been read so far
  count: number
  error: string | null
  isEmptyPhoto: boolean
  isReading: boolean
  list: List
  onAdd: (text: string) => void
  onClear: () => void
  onRemove: (id: string) => void
  onRename: (id: string, text: string) => void
  onRetry: () => void
  onSort: (sort: Sort) => void
  onToggle: (id: string) => void
  photo: string | null
}

export const ListPage = ({
  count,
  error,
  isEmptyPhoto,
  isReading,
  list,
  onAdd,
  onClear,
  onRemove,
  onRename,
  onRetry,
  onSort,
  onToggle,
  photo
}: ListPageProps) => {
  const [isScrolled, setIsScrolled] = useState(false)
  const viewer = useRef<HTMLDialogElement>(null)
  const { items } = list
  const sorts = getSorts(list)
  const sort = sorts.includes(list.sort) ? list.sort : 'written'
  const left = getItemsWithDone(items).filter(item => !item.isDone).length

  const sections = getSections(list, sort)
  const done = sections.find(section => section.isDone)
  const open = sections.filter(section => !section.isDone)

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 0)

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const renderSection = ({ isDone, items: rows, name }: Section) => (
    <section className={styles.section} key={isDone ? 'done' : (name ?? 'rest')}>
      {name && (
        <h2 data-appear data-glide={`group-${name}`}>
          {name}
        </h2>
      )}
      <ul>
        {rows.map(item => (
          <Row
            item={item}
            key={item.id}
            onRemove={() => onRemove(item.id)}
            onRename={text => onRename(item.id, text)}
            onToggle={() => onToggle(item.id)}
            photo={photo}
          />
        ))}
      </ul>
    </section>
  )

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const form = event.currentTarget
    const text = String(new FormData(form).get('text')).trim()

    if (!text) return

    onAdd(text)
    form.reset()
  }

  const getTitle = () => {
    if (isReading) return count > 1 ? `${count} items` : 'Reading your list'
    if (items.length === 0) return 'Your list'

    return left === 0 ? 'All done' : `${left} left`
  }

  return (
    <div className={styles.page} data-photo={Boolean(photo)} data-reading={isReading}>
      {photo && (
        <div className={styles.photo}>
          <Photo isReading={isReading} onOpen={() => viewer.current?.showModal()} photo={photo} />
        </div>
      )}

      <div className={styles.list}>
        <header className={styles.header} data-scrolled={isScrolled && !isReading}>
          {photo && !isReading && (
            <button
              aria-label="Show the photo"
              className={styles.thumbnail}
              data-thumbnail
              onClick={() => viewer.current?.showModal()}
              type="button"
            >
              <img alt="" src={photo} />
            </button>
          )}
          <h1 aria-live="polite">{getTitle()}</h1>
          <button className={styles.clear} onClick={onClear} type="button">
            {isReading ? 'Cancel' : 'New list'}
          </button>
        </header>

        {error && (
          <div className={styles.error} role="alert">
            <Icon name="alert" size={20} />
            <p>{error}</p>
            {isEmptyPhoto ? (
              <button onClick={onClear} type="button">
                Try another
              </button>
            ) : (
              <button onClick={onRetry} type="button">
                Try again
              </button>
            )}
          </div>
        )}

        {!isReading && items.length > 2 && <SortButtons onSort={onSort} sort={sort} sorts={sorts} />}

        {open.map(renderSection)}

        {!isReading && (
          <form className={styles.add} data-appear data-glide="add" onSubmit={handleAdd}>
            <Icon name="plus" />
            <input
              aria-label="Add an item"
              autoCapitalize="none"
              autoComplete="off"
              enterKeyHint="done"
              name="text"
              placeholder="Add an item"
            />
          </form>
        )}

        {done && renderSection(done)}
      </div>

      {photo && (
        <dialog className={styles.viewer} onClick={() => viewer.current?.close()} ref={viewer}>
          <img alt="Your list" src={photo} />
          <button aria-label="Close" type="button">
            <Icon name="close" />
          </button>
        </dialog>
      )}
    </div>
  )
}
