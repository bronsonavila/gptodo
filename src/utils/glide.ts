import { flushSync } from 'react-dom'

const DURATION = 320
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

const getPlaces = () =>
  new Map(
    Array.from(document.querySelectorAll<HTMLElement>('[data-glide]')).map(element => [
      element.dataset.glide,
      { element, top: element.getBoundingClientRect().top }
    ])
  )

// Changes the list at once and lets everything glide from its old place to its new one. Unlike a view transition, this
// starts without a delay, and the buttons are in their new places right away: only what you see moves.
export const glide = (update: () => void) => {
  const focusedId = document.activeElement?.id
  const before = getPlaces()

  flushSync(update)

  // A row that moves to another part of the list loses the focus
  if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true })

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  before.forEach(({ element }) => element.getAnimations().forEach(animation => animation.cancel()))

  getPlaces().forEach(({ element, top }, key) => {
    const old = before.get(key)
    const distance = old ? old.top - top : 0

    if (!old) element.animate({ opacity: [0, 1] }, { duration: DURATION, easing: 'ease' })
    if (!distance) return

    element.animate(
      { transform: [`translateY(${distance}px)`, 'none'] },
      { duration: DURATION, easing: EASING }
    )
  })
}
