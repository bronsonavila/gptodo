import { Component, ReactNode } from 'react'
import { saveList, savePhoto } from '../utils/storage'
import styles from './CrashScreen.module.css'

interface CrashScreenProps {
  children: ReactNode
}

interface CrashScreenState {
  error: Error | null
}

// Shown instead of an empty page if the app fails. Only a class can catch that.
export class CrashScreen extends Component<CrashScreenProps, CrashScreenState> {
  state: CrashScreenState = { error: null }

  static getDerivedStateFromError(error: Error): CrashScreenState {
    return { error }
  }

  // The saved list may be what makes the app fail, and then reloading does not help
  startOver = async () => {
    saveList(null)
    await savePhoto(null)
    window.location.reload()
  }

  render() {
    const { error } = this.state

    if (!error) return this.props.children

    return (
      <main className={styles.page} role="alert">
        <h1>Something went wrong</h1>
        <p>{error.message}</p>
        <button className={styles.reload} onClick={() => window.location.reload()} type="button">
          Reload
        </button>
        <button className={styles.remove} onClick={this.startOver} type="button">
          Delete list
        </button>
      </main>
    )
  }
}
