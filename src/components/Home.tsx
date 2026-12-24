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
      <main className={styles.main}>
        <h1>Turn a photo into a checklist</h1>

        <div className={styles.buttons}>
          <label className={`${styles.primary} ${styles.camera}`}>
            <Icon name="camera" weight={2} />
            Take a photo
            <input accept="image/*" capture="environment" onChange={handleChange} type="file" />
          </label>

          <label className={styles.secondary}>
            Choose a photo
            <input accept="image/*" onChange={handleChange} type="file" />
          </label>
        </div>

        <div role="status">
          {error ? (
            <p className={styles.error}>
              <Icon name="alert" size={20} />
              {error}
            </p>
          ) : (
            <p className={styles.hint}>Or drop or paste one here</p>
          )}
        </div>
      </main>

      <footer className={styles.footer}>
        <a
          aria-label="GitHub repository"
          href="https://github.com/bronsonavila/gptodo"
          rel="noopener noreferrer"
          target="_blank"
        >
          <svg aria-hidden="true" fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
            <path d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.09.73-.28.73-.55v-1.84c-3.03.64-3.67-1.46-3.67-1.46-.55-1.29-1.28-1.65-1.28-1.65-.92-.65.1-.65.1-.65 1.1 0 1.73 1.1 1.73 1.1.92 1.65 2.57 1.2 3.21.92a2 2 0 0 1 .64-1.47c-2.47-.27-5.04-1.19-5.04-5.5 0-1.1.46-2.1 1.2-2.84a3.76 3.76 0 0 1 0-2.93s.91-.28 3.11 1.1c1.8-.49 3.7-.49 5.5 0 2.1-1.38 3.02-1.1 3.02-1.1a3.76 3.76 0 0 1 .1 2.93c.83.74 1.2 1.74 1.2 2.94 0 4.21-2.57 5.13-5.04 5.4.45.37.82.92.82 2.02v3.03c0 .27.1.64.73.55A11 11 0 0 0 12 1.27" />
          </svg>
        </a>
      </footer>
    </div>
  )
}
