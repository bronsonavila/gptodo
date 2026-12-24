import type { Item } from '../types'
import { flushSync } from 'react-dom'
import { FocusEvent, FormEvent, useEffect, useRef, useState } from 'react'
import { Handwriting } from './Handwriting'
import { Icon } from './Icon'
import styles from './Row.module.css'

interface RowProps {
  item: Item
  onRemove: () => void
  onRename: (text: string) => void
  onToggle: () => void
  photo: string | null
}

export const Row = ({ item, onRemove, onRename, onToggle, photo }: RowProps) => {
  const [isEditing, setIsEditing] = useState(false)
  const [text, setText] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const isPressing = useRef(false)

  const save = () => {
    setIsEditing(false)

    if (!text.trim()) onRemove()
    else if (text.trim() !== item.text) onRename(text.trim())
  }

  const handleBlur = (event: FocusEvent) => {
    if (!isPressing.current && !event.currentTarget.contains(event.relatedTarget)) save()
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    save()
  }

  // A press outside takes the focus away. If that closed the edit, the rows would move and the click would miss. So the
  // edit closes when the click arrives, just before what was clicked responds.
  useEffect(() => {
    if (!isEditing) return

    const handleClick = (event: MouseEvent) => {
      if (!form.current?.contains(event.target as Node)) flushSync(save)
    }
    const handlePress = () => {
      isPressing.current = true
      setTimeout(() => (isPressing.current = false))
    }

    document.addEventListener('click', handleClick, { capture: true })
    document.addEventListener('mousedown', handlePress, { capture: true })

    return () => {
      document.removeEventListener('click', handleClick, { capture: true })
      document.removeEventListener('mousedown', handlePress, { capture: true })
    }
  })

  if (isEditing) {
    return (
      <li className={styles.edit} data-glide={item.id} data-nested={Boolean(item.parent)}>
        <form onBlur={handleBlur} onSubmit={handleSubmit} ref={form}>
          {item.box && photo && <Handwriting box={item.box} photo={photo} />}

          <input
            aria-label="Item"
            autoCapitalize="none"
            autoFocus
            enterKeyHint="done"
            onChange={event => setText(event.target.value)}
            onKeyDown={event => event.key === 'Escape' && setIsEditing(false)}
            value={text}
          />

          <div>
            {/* Safari does not focus a button when it is pressed, so keep the focus in the field */}
            <button onClick={onRemove} onPointerDown={event => event.preventDefault()} type="button">
              Delete
            </button>
            <button type="submit">Done</button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className={styles.row} data-done={item.isDone} data-nested={Boolean(item.parent)}>
      <button aria-checked={item.isDone} className={styles.item} id={item.id} onClick={onToggle} role="checkbox" type="button">
        <span className={styles.content} data-glide={item.id}>
          <span className={styles.box}>
            <Icon name="check" size={20} />
          </span>
          <span>
            <span className={styles.text} data-text>
              {item.text}
            </span>
          </span>
        </span>
      </button>

      <button
        aria-label={`Edit ${item.text}`}
        className={styles.pencil}
        onClick={() => {
          setText(item.text)
          setIsEditing(true)
        }}
        type="button"
      >
        <span data-glide={`${item.id}-pencil`}>
          <Icon name="pencil" size={18} />
        </span>
      </button>
    </li>
  )
}
