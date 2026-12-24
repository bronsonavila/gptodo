import { useEffect } from 'react'

// Keeps the screen on while there are things left to tick
export const useWakeLock = (isOn: boolean) => {
  useEffect(() => {
    if (!isOn || !navigator.wakeLock) return

    let isStopped = false
    let lock: WakeLockSentinel | undefined

    const start = async () => {
      if (document.visibilityState !== 'visible') return

      try {
        lock = await navigator.wakeLock.request('screen')

        if (isStopped) lock.release()
      } catch {
        // Not allowed, for example when the battery is low
      }
    }

    start()
    document.addEventListener('visibilitychange', start)

    return () => {
      isStopped = true
      lock?.release()
      document.removeEventListener('visibilitychange', start)
    }
  }, [isOn])
}
