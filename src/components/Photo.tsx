import { playNightDrive } from '../utils/nightDrive'
import { useEffect, useRef } from 'react'
import styles from './Photo.module.css'

interface PhotoProps {
  isReading: boolean
  onOpen: () => void
  photo: string
}

export const Photo = ({ isReading, onOpen, photo }: PhotoProps) => {
  const image = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const source = image.current

    if (!isReading || !source || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canvas = document.createElement('canvas')
    let isStopped = false
    let stop: (() => void) | undefined

    const place = () =>
      Object.assign(canvas.style, {
        height: `${source.offsetHeight}px`,
        left: `${source.offsetLeft}px`,
        top: `${source.offsetTop}px`,
        width: `${source.offsetWidth}px`
      })
    const observer = new ResizeObserver(place)

    canvas.ariaHidden = 'true'

    source
      .decode()
      .then(() => {
        if (isStopped) return

        stop = playNightDrive(canvas, source)

        if (!stop) return

        observer.observe(source)
        place()
        source.after(canvas)
      })
      // Without the animation, the plain photo stays
      .catch(() => undefined)

    return () => {
      isStopped = true
      canvas.remove()
      observer.disconnect()
      stop?.()
    }
  }, [isReading, photo])

  return (
    <div className={styles.photo}>
      <button aria-label="Show the photo larger" disabled={isReading} onClick={onOpen} type="button">
        <img alt="Your list" data-photo-source ref={image} src={photo} />
      </button>
    </div>
  )
}
