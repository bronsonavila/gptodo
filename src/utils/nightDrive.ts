// While the AI reads, the photo turns into a late-night drive: dark teal, haze in rose and amber, and lit writing

const VERTEX_SHADER = `
attribute vec2 corner;
varying vec2 place;

void main() {
  place = vec2(corner.x, -corner.y) * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`

const FRAGMENT_SHADER = `
precision highp float;

uniform float glowing;
uniform sampler2D light;
uniform sampler2D photo;
uniform vec2 size;
uniform float time;
varying vec2 place;

float random(vec2 point) {
  return fract(sin(dot(point, vec2(12.9898, 78.233))) * 43758.5453);
}

float haze(vec2 center, float radius) {
  vec2 distance = place - center;

  return exp(-dot(distance, distance) / (radius * radius));
}

void main() {
  float y = place.y * size.y;
  vec4 lit = texture2D(light, place);
  float brightness = dot(texture2D(photo, place).rgb, vec3(0.3, 0.59, 0.11));

  // Slow waves that never line up, so nothing seems to travel down the photo
  float wave = clamp(
    0.5 + 0.5 * sin(y * 0.021 + time * 1.9) * sin(y * 0.034 - time * 1.3)
      + 0.3 * sin(y * 0.013 - time * 2.3) * sin(y * 0.047 + time * 1.7),
    0.0,
    1.0
  );

  // Anything that stands out from its surroundings is lit
  float contrast = smoothstep(0.09, 0.34, abs(brightness - lit.a));
  float writing = glowing * min(1.0, 1.35 * max(contrast * smoothstep(0.02, 0.3, lit.g), lit.r * 0.3));

  float drift = time * 0.55;
  vec2 rose = vec2(1.02 + 0.1 * sin(drift * 1.3), 0.28 + 0.14 * cos(drift));
  vec2 amber = vec2(0.72 + 0.16 * cos(drift * 0.9), 1.02 + 0.08 * sin(drift * 1.4));
  float warmth = clamp(haze(rose, 0.8) + haze(amber, 0.7), 0.0, 1.0);
  vec3 glow = mix(vec3(0.58, 0.9, 0.98), vec3(0.96, 0.7, 0.64), warmth);

  vec3 color = mix(vec3(0.004, 0.016, 0.04), vec3(0.02, 0.17, 0.25), brightness) * (1.1 - 0.35 * place.y);
  color += vec3(0.39, 0.11, 0.2) * haze(rose, 0.56) + vec3(0.41, 0.2, 0.13) * haze(amber, 0.44);
  color += glowing * glow * (lit.g * 0.32 + lit.b * 0.5) * (0.5 + wave);
  color = mix(color, mix(glow, vec3(1.0), 0.72), writing);

  // Scan lines, mostly behind the writing
  float edge = 0.5 + 0.186 * (0.5 - wave);
  float gap = smoothstep(edge - 0.2, edge + 0.24, abs(fract((y + time * 7.0) / 4.0) - 0.5) * 2.0);
  color *= 1.0 - 0.2 * (1.0 - 0.7 * writing) * gap;

  // Film grain
  vec2 speck = floor(place * size * 1.25) + floor(time * 12.0) * vec2(5.0, 9.0);
  color += (random(speck) - 0.5) * 0.1 * (1.0 - 0.6 * writing);

  gl_FragColor = vec4(color, 1.0);
}`

// Three passes of a running average, close to a true blur
const blur = (values: Float32Array, width: number, height: number, radius: number) => {
  const share = 1 / (2 * radius + 1)
  let result = new Float32Array(values.length)
  let source = values.slice()

  const blurLines = (length: number, step: number, lines: number, lineStep: number) => {
    for (let line = 0; line < lines; line++) {
      const first = line * lineStep
      const last = first + (length - 1) * step
      let sum = source[first] * (radius + 1)

      for (let index = 1; index <= radius; index++) sum += source[Math.min(last, first + index * step)]

      for (let index = first; index <= last; index += step) {
        result[index] = sum * share
        sum += source[Math.min(last, index + (radius + 1) * step)] - source[Math.max(first, index - radius * step)]
      }
    }

    ;[result, source] = [source, result]
  }

  for (let pass = 0; pass < 3; pass++) {
    blurLines(width, 1, height, width)
    blurLines(height, width, width, 1)
  }

  return source
}

// Red: what stands out from its surroundings. Green and blue: its glow, near and wide. Alpha: how light the surroundings
// are.
const createLight = ({ data, height, width }: ImageData) => {
  const brightness = Float32Array.from(
    { length: width * height },
    (_, index) => data[index * 4] * 0.3 + data[index * 4 + 1] * 0.59 + data[index * 4 + 2] * 0.11
  )
  const light = new Uint8ClampedArray(data.length)
  const writing = new Float32Array(width * height)

  for (let channel = 0; channel < 3; channel++) {
    const values = writing.map((_, index) => data[index * 4 + channel])
    const surroundings = blur(values, width, height, 14)

    values.forEach((value, index) => {
      writing[index] = Math.max(writing[index], Math.abs(value - surroundings[index]))
    })
  }

  writing.forEach((contrast, index) => {
    const share = Math.min(1, Math.max(0, (contrast - 26) / 60))

    writing[index] = 255 * share * share * (3 - 2 * share)
  })

  const near = blur(writing, width, height, 2)
  const surroundings = blur(brightness, width, height, 14)
  const wide = blur(writing, width, height, 6)

  for (let index = 0; index < writing.length; index++) {
    light[index * 4] = writing[index]
    light[index * 4 + 1] = near[index] * 1.2
    light[index * 4 + 2] = wide[index] * 1.7
    light[index * 4 + 3] = surroundings[index]
  }

  return new Uint8Array(light.buffer)
}

const getPixels = (image: HTMLImageElement, width: number, height: number) => {
  const canvas = document.createElement('canvas')

  canvas.height = height
  canvas.width = width

  const context = canvas.getContext('2d')

  context?.drawImage(image, 0, 0, width, height)

  return context?.getImageData(0, 0, width, height)
}

const copy = (canvas: HTMLCanvasElement) => {
  const result = document.createElement('canvas')

  result.height = canvas.height
  result.width = canvas.width
  result.getContext('2d')?.drawImage(canvas, 0, 0)

  return result
}

let copyFrame: (() => { dark: HTMLCanvasElement; lit: HTMLCanvasElement }) | undefined

// What is on the photo now, with and without the light of the writing
export const copyNightDrive = () => copyFrame?.()

// Plays on the canvas until the returned function is called
export const playNightDrive = (canvas: HTMLCanvasElement, image: HTMLImageElement) => {
  const context = canvas.getContext('webgl', { alpha: false })
  const height = Math.round(image.clientHeight)
  const scale = Math.min(2, devicePixelRatio)
  const width = Math.round(image.clientWidth)

  if (!context || !height || !width) return undefined

  canvas.height = Math.round(height * scale)
  canvas.width = Math.round(width * scale)

  const photo = getPixels(image, canvas.width, canvas.height)
  const small = getPixels(image, width, height)
  const program = context.createProgram()

  if (!photo || !small) return undefined

  const addShader = (type: number, source: string) => {
    const shader = context.createShader(type)

    if (!shader) return

    context.shaderSource(shader, source)
    context.compileShader(shader)
    context.attachShader(program, shader)
  }

  addShader(context.VERTEX_SHADER, VERTEX_SHADER)
  addShader(context.FRAGMENT_SHADER, FRAGMENT_SHADER)
  context.linkProgram(program)

  if (!context.getProgramParameter(program, context.LINK_STATUS)) return undefined

  context.useProgram(program)

  const addTexture = (name: string, unit: number, pixels: ArrayBufferView, textureWidth: number, textureHeight: number) => {
    const { CLAMP_TO_EDGE, LINEAR, RGBA, TEXTURE_2D, UNSIGNED_BYTE } = context

    context.activeTexture(context.TEXTURE0 + unit)
    context.bindTexture(TEXTURE_2D, context.createTexture())
    context.texParameteri(TEXTURE_2D, context.TEXTURE_MAG_FILTER, LINEAR)
    context.texParameteri(TEXTURE_2D, context.TEXTURE_MIN_FILTER, LINEAR)
    context.texParameteri(TEXTURE_2D, context.TEXTURE_WRAP_S, CLAMP_TO_EDGE)
    context.texParameteri(TEXTURE_2D, context.TEXTURE_WRAP_T, CLAMP_TO_EDGE)
    context.texImage2D(TEXTURE_2D, 0, RGBA, textureWidth, textureHeight, 0, RGBA, UNSIGNED_BYTE, pixels)
    context.uniform1i(context.getUniformLocation(program, name), unit)
  }

  addTexture('photo', 0, new Uint8Array(photo.data.buffer), canvas.width, canvas.height)
  addTexture('light', 1, createLight(small), width, height)

  // One triangle that covers the canvas
  const corner = context.getAttribLocation(program, 'corner')

  context.bindBuffer(context.ARRAY_BUFFER, context.createBuffer())
  context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), context.STATIC_DRAW)
  context.enableVertexAttribArray(corner)
  context.vertexAttribPointer(corner, 2, context.FLOAT, false, 0, 0)
  context.uniform2f(context.getUniformLocation(program, 'size'), width, height)
  context.viewport(0, 0, canvas.width, canvas.height)

  const glowing = context.getUniformLocation(program, 'glowing')
  const start = performance.now()
  const time = context.getUniformLocation(program, 'time')
  let frame = 0

  const draw = (light: number) => {
    context.uniform1f(glowing, light)
    context.uniform1f(time, (performance.now() - start) / 1000)
    context.drawArrays(context.TRIANGLES, 0, 3)

    return canvas
  }
  const play = () => {
    draw(1)
    frame = requestAnimationFrame(play)
  }

  play()
  copyFrame = () => ({ dark: copy(draw(0)), lit: copy(draw(1)) })

  return () => {
    copyFrame = undefined
    cancelAnimationFrame(frame)
    context.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
