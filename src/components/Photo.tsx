import styles from './Photo.module.css'
import { useState } from 'react'

interface PhotoProps {
  isReading: boolean
  photo: string
}

// How light the corners of the photo are, from 0 to 255
const getLight = (image: HTMLImageElement) => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  canvas.height = 8
  canvas.width = 8
  context?.drawImage(image, 0, 0, 8, 8)

  const corners = [0, 7, 56, 63].map(index => context?.getImageData(index % 8, Math.floor(index / 8), 1, 1).data)

  return corners.reduce((sum, pixel) => sum + (pixel ? (pixel[0] + pixel[1] + pixel[2]) / 12 : 0), 0)
}

// While the AI reads, corner marks frame the photo
export const Photo = ({ isReading, photo }: PhotoProps) => {
  const [isDark, setIsDark] = useState(false)

  return (
    <div className={styles.photo}>
      <div className={styles.frame}>
        <img
          alt="Your list"
          data-photo-source
          onLoad={({ currentTarget }) => setIsDark(getLight(currentTarget) < 110)}
          src={photo}
        />

        <div aria-hidden="true" className={styles.marks} data-dark={isDark} data-visible={isReading}>
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  )
}
