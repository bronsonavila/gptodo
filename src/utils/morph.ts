import { flushSync } from 'react-dom'

// The browser moves everything that has a view-transition-name from its old place to its new one
export const morph = (update: () => void) => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update()

  // A newer change may skip this one, which is fine
  // The page stands still until this function is finished, so it must not return a promise
  const change = () => {
    flushSync(() => {
      update()
    })
  }

  document.startViewTransition(change).ready.catch(() => {})
}
