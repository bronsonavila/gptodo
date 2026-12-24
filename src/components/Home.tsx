import { ChangeEvent } from 'react'
import { Icon } from './Icon'
import styles from './Home.module.css'

interface HomeProps {
  error: string | null
  onPhoto: (file: File) => void
}

export const Home = ({ error, onPhoto }: HomeProps) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (file) onPhoto(file)

    // So that the same photo can be chosen again
    event.target.value = ''
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.name}>GPToDo</span>
        <a href="https://github.com/bronsonavila/gptodo" rel="noopener noreferrer" target="_blank">
          GitHub
        </a>
      </header>

      <main className={styles.main}>
        <h1>Turn a photo into a checklist</h1>

        <div className={styles.buttons}>
          <label className={`${styles.primary} ${styles.camera}`}>
            <Icon name="camera" />
            Take a photo
            <input accept="image/*" capture="environment" onChange={handleChange} type="file" />
          </label>

          <label className={styles.secondary}>
            Choose a photo
            <input accept="image/*" onChange={handleChange} type="file" />
          </label>
        </div>

        <p className={styles.hint} role="status">
          {error ?? <span>Or drop or paste one here</span>}
        </p>
      </main>
    </div>
  )
}
