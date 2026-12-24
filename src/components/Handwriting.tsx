import type { Box } from '../types'
import styles from './Handwriting.module.css'
import { useState } from 'react'

interface HandwritingProps {
  box: Box
  photo: string
}

const HEIGHT = 64
const MARGIN = 1.5

// The part of the photo where this item was written
export const Handwriting = ({ box, photo }: HandwritingProps) => {
  const [ratio, setRatio] = useState<number>()
  const height = box.height + MARGIN * 2
  const width = box.width + MARGIN * 2
  const scale = HEIGHT / (height / 100)

  return (
    <div className={styles.crop} style={{ aspectRatio: ratio && `${(width * ratio) / height}`, height: HEIGHT }}>
      <img
        alt="Your handwriting"
        onLoad={({ currentTarget }) => setRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)}
        src={photo}
        style={{
          height: scale,
          transform: `translate(${-(box.left - MARGIN)}%, ${-(box.top - MARGIN)}%)`,
          visibility: ratio ? 'visible' : 'hidden'
        }}
      />
    </div>
  )
}
