import type { Ink } from './cutInk'
import type { Item } from '../types'
import { copyNightDrive } from './nightDrive'
import { flushSync } from 'react-dom'

const DURATION = 460
const EASING = 'cubic-bezier(0.4, 0, 0.15, 1)'
// The writing while it is lit
const LIT = '#fff1ee'
// Between the first and the last item that lifts off
const SPREAD = 130

// Writing that is not upright cannot turn into text on its way
const isUpright = (items: Item[]) => {
  const boxes = items.flatMap(({ box }) => box ?? [])
  const upward = boxes.filter((box, index) => index > 0 && box.top < boxes[index - 1].top).length

  return upward <= boxes.length / 2
}

const isFlat = ({ box, text }: Item, { height, width }: DOMRect) =>
  !box || text.length < 3 || box.height * height < box.width * width * 1.1

// Shows the finished list. All writing lifts off the photo at the same time and turns into the text of its row.
export const liftOff = (
  items: Item[],
  inks: Map<string, Ink>,
  pixels: CanvasRenderingContext2D | null,
  update: () => void
) => {
  const night = copyNightDrive()
  const nightLayers = night ? [night.dark, night.lit] : []
  const photo = document.querySelector<HTMLImageElement>('[data-photo-source]')
  const from = photo?.getBoundingClientRect()

  flushSync(update)

  if (!photo || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const animations: Animation[] = []
  const layer = document.createElement('div')
  const animate = (element: Element, frames: Keyframe[], delay = 0, duration = DURATION, easing = EASING) =>
    animations.push(element.animate(frames, { delay, duration, easing, fill: 'backwards' }))

  layer.ariaHidden = 'true'
  layer.style.cssText = 'inset: 0; overflow: hidden; pointer-events: none; position: fixed; z-index: 3'
  document.body.append(layer)

  const upright = isUpright(items)
  const canFly = (item: Item) => upright && isFlat(item, from)
  const empty = pixels?.canvas

  // The photo without the writing that is on its way
  if (pixels) {
    items.forEach(item => {
      const ink = inks.get(item.id)

      if (!ink || !canFly(item)) return

      const { height, width } = pixels.canvas

      pixels.drawImage(ink.cover, Math.round((ink.left / 100) * width), Math.round((ink.top / 100) * height))
    })
  }

  // On a phone, the photo becomes the small picture next to the title
  const thumbnail = document.querySelector('[data-thumbnail]')
  const to = thumbnail?.getBoundingClientRect()

  if (thumbnail && to?.width) {
    const getFrame = ({ height, left, top, width }: DOMRect, borderRadius: string) => ({
      borderRadius,
      height: `${height}px`,
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`
    })
    const shrink = (element: HTMLElement) => {
      element.style.cssText = 'max-height: none; max-width: none; object-fit: cover; opacity: 0; position: absolute'
      layer.append(element)
      animate(element, [getFrame(from, '8px'), getFrame(to, '6px')])
    }
    const picture = empty ?? (photo.cloneNode() as HTMLImageElement)

    shrink(picture)
    animate(picture, [{ opacity: 1 }, { opacity: 1 }])
    nightLayers.forEach(shrink)
    animate(thumbnail, [{ opacity: 0 }, { opacity: 0 }])
    document
      .querySelectorAll('header > :not([data-thumbnail])')
      .forEach(element => animate(element, [{ opacity: 0 }, { opacity: 1 }], 220, 240, 'ease'))
  } else {
    const cover = (element: HTMLElement) => {
      element.style.cssText = `border-radius: 8px; height: ${from.height}px; left: ${from.left}px; opacity: 0;
        position: absolute; top: ${from.top}px; width: ${from.width}px`
      layer.append(element)
    }

    if (empty) {
      cover(empty)
      animate(empty, [{ opacity: 1 }, { opacity: 0 }], 300, 340, 'ease')
    }

    nightLayers.forEach(cover)
  }

  // The light leaves with the writing, and then the night ends
  if (night) {
    animate(night.dark, [{ opacity: 1 }, { opacity: 0 }], 0, 300, 'ease')
    animate(night.lit, [{ opacity: 1 }, { opacity: 0 }], 0, 90, 'ease')
  }

  document
    .querySelectorAll('[data-appear]')
    .forEach(element => animate(element, [{ opacity: 0 }, { opacity: 1 }], 200, 240, 'ease'))

  const rows = items
    .flatMap(item => {
      const row = document.querySelector(`[data-glide="${item.id}"]`)?.closest('li')
      const text = row?.querySelector<HTMLElement>('[data-text]')

      return row && text && row.getBoundingClientRect().top < innerHeight ? { item, row, text } : []
    })
    .sort((a, b) => (a.item.box?.top ?? 0) - (b.item.box?.top ?? 0))

  rows.forEach(({ item, row, text }, index) => {
    const delay = (index / Math.max(8, rows.length)) * SPREAD
    const ink = canFly(item) ? inks.get(item.id) : undefined

    animate(row, [{ opacity: 0 }, { opacity: 1 }], delay + 160, 220, 'ease')

    if (!ink) return

    const place = text.getBoundingClientRect()
    const ratio = ((ink.height / 100) * from.height) / ((ink.width / 100) * from.width)
    // Two lines on the photo can be one line in the list
    const width = Math.min(place.width, (place.height * 1.8) / ratio)
    const height = width * ratio
    const scale = ((ink.width / 100) * from.width) / width
    const top = place.top + (place.height - height) / 2
    const x = from.left + (ink.left / 100) * from.width - place.left
    const y = from.top + (ink.top / 100) * from.height - top
    const color = getComputedStyle(text).color
    const writing = document.createElement('div')

    writing.style.cssText = `height: ${height}px; left: ${place.left}px; mask: url(${ink.mask}) 0 0 / 100% 100%;
      opacity: 0; position: absolute; top: ${top}px; transform-origin: 0 0; width: ${width}px`
    layer.append(writing)

    animate(writing, [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'none' }], delay)
    animate(
      writing,
      [
        { backgroundColor: night ? LIT : ink.color, opacity: 1 },
        { backgroundColor: ink.color, offset: 0.3 },
        { backgroundColor: color, offset: 0.5 },
        { backgroundColor: color, offset: 0.74, opacity: 1 },
        { backgroundColor: color, opacity: 0 }
      ],
      delay,
      DURATION,
      'linear'
    )
    animate(text, [{ opacity: 0 }, { offset: 0.72, opacity: 0 }, { opacity: 1 }], delay, DURATION, 'linear')
  })

  // The list can be used at once
  const finish = () => animations.forEach(animation => animation.finish())

  document.addEventListener('pointerdown', finish, { capture: true, once: true })
  Promise.allSettled(animations.map(({ finished }) => finished)).then(() => {
    document.removeEventListener('pointerdown', finish, { capture: true })
    layer.remove()
  })
}
