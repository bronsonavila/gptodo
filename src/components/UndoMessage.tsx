import styles from './UndoMessage.module.css'
import { useEffect, useState } from 'react'

const DURATION = 6000

export interface Undo {
  message: string
  restore: () => void
}

interface UndoMessageProps {
  onClose: () => void
  undo: Undo | null
}

export const UndoMessage = ({ onClose, undo }: UndoMessageProps) => {
  // The last message stays readable while it fades out
  const [shown, setShown] = useState(undo)

  if (undo && undo !== shown) setShown(undo)

  useEffect(() => {
    if (!undo) return

    const timer = setTimeout(onClose, DURATION)

    return () => clearTimeout(timer)
    // A new message starts the time again. Other changes on the page do not.
  }, [undo])

  return (
    <div className={styles.message} data-open={Boolean(undo)} role="status">
      {shown && (
        <>
          <span>{shown.message}</span>
          <button
            onClick={() => {
              shown.restore()
              onClose()
            }}
            type="button"
          >
            Undo
          </button>
        </>
      )}
    </div>
  )
}
