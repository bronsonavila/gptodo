import type { Box } from '../types'

export interface Ink extends Box {
  color: string
  // The paper below the writing
  cover: HTMLCanvasElement
  // A picture in which only the writing is not transparent
  mask: string
}

// Around the box, in pixels
const MARGIN_X = 5
const MARGIN_Y = 3
// Less contrast than this is not writing
const MIN_CONTRAST = 22
const SOLID = 60
// How far the soft edge of the writing reaches
const REACH = 2

const getMiddle = (values: number[], part: number) =>
  values.sort((a, b) => a - b)[Math.floor(part * (values.length - 1))]

// Paints paper over the writing, so that it leaves the photo when it lifts off
const createCover = (data: Uint8ClampedArray, alpha: Uint8ClampedArray, width: number, height: number, pieces: number) => {
  const canvas = document.createElement('canvas')
  const cover = new ImageData(width, height)
  const getPiece = (x: number) => Math.floor((x * pieces) / width)
  const isNearInk = (index: number) => {
    const x = index % width

    for (let down = -REACH; down <= REACH; down++) {
      for (let right = Math.max(-REACH, -x); right <= Math.min(REACH, width - 1 - x); right++) {
        if (alpha[index + down * width + right] > 0) return true
      }
    }

    return false
  }
  const near = Uint8Array.from(alpha, (_, index) => Number(isNearInk(index)))
  // Red, green, blue and the number of pixels, for each piece of the width
  const sums = Array.from({ length: pieces }, () => [0, 0, 0, 0])

  near.forEach((isNear, index) => {
    if (isNear) return

    const sum = sums[getPiece(index % width)]

    for (let channel = 0; channel < 3; channel++) sum[channel] += data[index * 4 + channel]

    sum[3]++
  })

  near.forEach((isNear, index) => {
    const sum = sums[getPiece(index % width)]

    if (!isNear || !sum[3]) return

    for (let channel = 0; channel < 3; channel++) cover.data[index * 4 + channel] = sum[channel] / sum[3]

    cover.data[index * 4 + 3] = 255
  })

  canvas.height = height
  canvas.width = width
  canvas.getContext('2d')?.putImageData(cover, 0, 0)

  return canvas
}

// The contrast that best separates two groups of pixels (Otsu's method)
const getThreshold = (contrasts: Float32Array) => {
  const counts = new Array<number>(256).fill(0)

  contrasts.forEach(value => counts[Math.floor(value)]++)

  const sum = counts.reduce((total, count, value) => total + count * value, 0)
  let best = 0
  let lowCount = 0
  let lowSum = 0
  let threshold = 0

  counts.forEach((count, value) => {
    lowCount += count
    lowSum += count * value

    const highCount = contrasts.length - lowCount

    if (!lowCount || !highCount) return

    const score = (lowSum / lowCount - (sum - lowSum) / highCount) ** 2 * lowCount * highCount

    if (score > best) {
      best = score
      threshold = value
    }
  })

  return Math.max(10, threshold)
}

// Removes specks, and parts of the lines above and below that reach into the box
const removeStrays = (alpha: Uint8ClampedArray, width: number, height: number) => {
  const isSeen = new Uint8Array(alpha.length)

  for (let start = 0; start < alpha.length; start++) {
    if (alpha[start] <= SOLID || isSeen[start]) continue

    const stroke = [start]
    let bottom = 0
    let top = height

    isSeen[start] = 1

    for (let next = 0; next < stroke.length; next++) {
      const x = stroke[next] % width
      const y = Math.floor(stroke[next] / width)

      bottom = Math.max(bottom, y)
      top = Math.min(top, y)

      for (let otherY = Math.max(0, y - 1); otherY <= Math.min(height - 1, y + 1); otherY++) {
        for (let otherX = Math.max(0, x - 1); otherX <= Math.min(width - 1, x + 1); otherX++) {
          const other = otherY * width + otherX

          if (alpha[other] <= SOLID || isSeen[other]) continue

          isSeen[other] = 1
          stroke.push(other)
        }
      }
    }

    const isFromAbove = top <= 1 && bottom < height * 0.3
    const isFromBelow = bottom >= height - 2 && top > height * 0.72

    if (isFromAbove || isFromBelow || stroke.length < 4) stroke.forEach(index => (alpha[index] = 0))
  }
}

export const loadPhoto = async (source: string) => {
  const image = new Image()

  image.src = source
  await image.decode()

  const canvas = document.createElement('canvas')

  canvas.height = image.naturalHeight
  canvas.width = image.naturalWidth

  const context = canvas.getContext('2d', { willReadFrequently: true })

  context?.drawImage(image, 0, 0)

  return context
}

// Cuts the writing of one item out of the photo. It only looks inside the box, so lines on the paper and shadows do not
// matter. It works for dark writing on light paper and for light writing on a dark board.
export const cutInk = (photo: CanvasRenderingContext2D, box: Box): Ink | undefined => {
  const { height: photoHeight, width: photoWidth } = photo.canvas
  const left = Math.max(0, Math.floor((box.left / 100) * photoWidth) - MARGIN_X)
  const top = Math.max(0, Math.floor((box.top / 100) * photoHeight) - MARGIN_Y)
  const width = Math.min(photoWidth, Math.ceil(((box.left + box.width) / 100) * photoWidth) + MARGIN_X) - left
  const height = Math.min(photoHeight, Math.ceil(((box.top + box.height) / 100) * photoHeight) + MARGIN_Y) - top

  if (height < 6 || width < 6) return undefined

  const { data } = photo.getImageData(left, top, width, height)
  const light = Float32Array.from(
    { length: width * height },
    (_, index) => data[index * 4] * 0.3 + data[index * 4 + 1] * 0.59 + data[index * 4 + 2] * 0.11
  )
  const sorted = light.slice().sort()
  const [darkest, middle, lightest] = [0.03, 0.5, 0.97].map(part => sorted[Math.floor(part * (sorted.length - 1))])
  const direction = middle - darkest >= lightest - middle ? 1 : -1

  // How light the paper is, for each piece of the width
  const pieces = Math.max(1, Math.round(width / Math.max(12, height * 1.2)))
  const lights = Array.from({ length: pieces }, (): number[] => [])

  // Every second pixel is enough
  for (let index = 0; index < light.length; index += 2) {
    lights[Math.floor(((index % width) * pieces) / width)].push(light[index])
  }

  const papers = lights.map(values => getMiddle(values, direction > 0 ? 0.68 : 0.32))
  const getPaper = (x: number) => {
    const place = ((x + 0.5) / width) * pieces - 0.5
    const first = Math.min(pieces - 1, Math.max(0, Math.floor(place)))
    const second = Math.min(pieces - 1, first + 1)
    const share = Math.min(1, Math.max(0, place - first))

    return papers[first] * (1 - share) + papers[second] * share
  }

  const contrasts = light.map((value, index) =>
    Math.min(255, Math.max(0, (getPaper(index % width) - value) * direction))
  )
  const threshold = getThreshold(contrasts)
  const alpha = Uint8ClampedArray.from(contrasts, value => ((value - threshold * 0.72) / (threshold * 0.55)) * 255)

  removeStrays(alpha, width, height)

  const canvas = document.createElement('canvas')
  const color = [0, 0, 0]
  const mask = new ImageData(width, height)
  let contrast = 0
  let total = 0

  alpha.forEach((value, index) => {
    contrast += value * contrasts[index]
    mask.data[index * 4 + 3] = value
    total += value
    color.forEach((_, channel) => (color[channel] += value * data[index * 4 + channel]))
  })

  const share = total / 255 / alpha.length

  // Too little, too much or too weak: this is not writing
  if (share < 0.025 || share > 0.42 || contrast / total < MIN_CONTRAST) return undefined

  canvas.height = height
  canvas.width = width
  canvas.getContext('2d')?.putImageData(mask, 0, 0)

  return {
    color: `rgb(${color.map(value => Math.round(value / total)).join(' ')})`,
    cover: createCover(data, alpha, width, height, pieces),
    height: (height / photoHeight) * 100,
    left: (left / photoWidth) * 100,
    mask: canvas.toDataURL(),
    top: (top / photoHeight) * 100,
    width: (width / photoWidth) * 100
  }
}
