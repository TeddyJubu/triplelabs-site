export type DiffusionPattern = 'atkinson' | 'floyd'
export type DitherPattern = 'bayer' | 'noise' | 'lines' | DiffusionPattern

export const PATTERN_IDS: Record<string, number> = { bayer: 0, noise: 1, lines: 2 }

type Kernel = [dx: number, dy: number, weight: number][]

export const DIFFUSION_KERNELS: Record<DiffusionPattern, Kernel> = {
  atkinson: [
    [1, 0, 1 / 8],
    [2, 0, 1 / 8],
    [-1, 1, 1 / 8],
    [0, 1, 1 / 8],
    [1, 1, 1 / 8],
    [0, 2, 1 / 8],
  ],
  floyd: [
    [1, 0, 7 / 16],
    [-1, 1, 3 / 16],
    [0, 1, 5 / 16],
    [1, 1, 1 / 16],
  ],
}

export const isDiffusionPattern = (pattern: string): pattern is DiffusionPattern => pattern in DIFFUSION_KERNELS

export const hexToVec3 = (hex: string): [number, number, number] => {
  let value = String(hex || '').replace('#', '')
  if (value.length === 3) value = value.replace(/./g, (c) => c + c)
  const rgb = parseInt(value.slice(0, 6), 16)
  return Number.isNaN(rgb)
    ? [0, 0, 0]
    : [((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255]
}

export const coverScale = (
  canvasWidth: number,
  canvasHeight: number,
  imageWidth: number,
  imageHeight: number,
  contain: boolean,
): [number, number] => {
  const ratio = canvasWidth / canvasHeight / (imageWidth / imageHeight)
  if (contain) return ratio > 1 ? [ratio, 1] : [1, 1 / ratio]
  return ratio > 1 ? [1, 1 / ratio] : [ratio, 1]
}

export const wanderPoint = (time: number, width: number, height: number): [number, number] => [
  width * (0.5 + 0.33 * Math.sin(time * 0.53) + 0.08 * Math.sin(time * 1.31 + 0.6)),
  height * (0.5 + 0.28 * Math.sin(time * 0.71 + 1.1) + 0.07 * Math.cos(time * 1.57)),
]

export const sampleMatte = (ctx: CanvasRenderingContext2D, image: HTMLImageElement, paper: string) => {
  ctx.canvas.width = 32
  ctx.canvas.height = 32
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 32, 32)
  ctx.drawImage(image, 0, 0, 32, 32)
  const data = ctx.getImageData(0, 0, 32, 32).data
  const sum = [0, 0, 0]
  const sumSquares = [0, 0, 0]
  let count = 0
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      if (x > 0 && y > 0 && x < 31 && y < 31) continue
      for (let channel = 0; channel < 3; channel++) {
        const value = data[(y * 32 + x) * 4 + channel] / 255
        sum[channel] += value
        sumSquares[channel] += value * value
      }
      count++
    }
  const matte: [number, number, number] = [sum[0] / count, sum[1] / count, sum[2] / count]
  const deviation =
    matte.reduce((total, mean, channel) => total + Math.sqrt(Math.max(0, sumSquares[channel] / count - mean * mean)), 0) / 3
  return { matte, plain: deviation < 0.06 }
}

let blueNoiseCache: Uint8Array | null = null

export const blueNoise = () => {
  if (blueNoiseCache) return blueNoiseCache
  const size = 64
  const area = size * size
  const wrap = size - 1
  const kernel: number[] = []
  for (let dy = -6; dy <= 6; dy++)
    for (let dx = -6; dx <= 6; dx++) kernel.push(dx, dy, Math.exp(-(dx * dx + dy * dy) / 4.5))

  const energy = new Float32Array(area)
  const points = new Uint8Array(area)
  const splat = (index: number, sign: number) => {
    const x = index % size
    const y = (index - x) / size
    for (let k = 0; k < kernel.length; k += 3)
      energy[((y + kernel[k + 1]) & wrap) * size + ((x + kernel[k]) & wrap)] += sign * kernel[k + 2]
  }
  const extreme = (value: number, tightest: boolean) => {
    let found = 0
    let best = tightest ? -Infinity : Infinity
    for (let i = 0; i < area; i++)
      if (points[i] === value && (tightest ? energy[i] > best : energy[i] < best)) {
        best = energy[i]
        found = i
      }
    return found
  }

  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647)
  const initial = Math.round(area * 0.1)
  for (let placed = 0; placed < initial; ) {
    const index = Math.floor(random() * area)
    if (!points[index]) {
      points[index] = 1
      splat(index, 1)
      placed++
    }
  }
  for (let i = 0; i < area; i++) {
    const cluster = extreme(1, true)
    points[cluster] = 0
    splat(cluster, -1)
    const voidIndex = extreme(0, false)
    points[voidIndex] = 1
    splat(voidIndex, 1)
    if (voidIndex === cluster) break
  }

  const savedPoints = points.slice()
  const savedEnergy = energy.slice()
  const rank = new Uint16Array(area)
  for (let r = initial - 1; r >= 0; r--) {
    const cluster = extreme(1, true)
    points[cluster] = 0
    splat(cluster, -1)
    rank[cluster] = r
  }
  points.set(savedPoints)
  energy.set(savedEnergy)
  for (let r = initial; r < area; r++) {
    const voidIndex = extreme(0, false)
    points[voidIndex] = 1
    splat(voidIndex, 1)
    rank[voidIndex] = r
  }

  const texture = new Uint8Array(area * 4)
  for (let i = 0; i < area; i++) {
    const value = Math.floor((rank[i] / area) * 256)
    texture[i * 4] = value
    texture[i * 4 + 1] = value
    texture[i * 4 + 2] = value
    texture[i * 4 + 3] = 255
  }
  blueNoiseCache = texture
  return texture
}

export const diffuse = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  kernel: Kernel,
  levels: number,
  rgb: boolean,
  tone: (value: number) => number,
) => {
  const channels = rgb ? 3 : 1
  const values = new Float32Array(width * height * channels)
  for (let i = 0; i < width * height; i++) {
    const r = pixels[i * 4] / 255
    const g = pixels[i * 4 + 1] / 255
    const b = pixels[i * 4 + 2] / 255
    if (rgb) {
      values[i * 3] = tone(r)
      values[i * 3 + 1] = tone(g)
      values[i * 3 + 2] = tone(b)
    } else {
      values[i] = tone(0.2126 * r + 0.7152 * g + 0.0722 * b)
    }
  }

  const steps = Math.max(2, Math.round(levels)) - 1
  const output = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const dir = y & 1 ? -1 : 1
    for (let step = 0; step < width; step++) {
      const x = dir > 0 ? step : width - 1 - step
      const index = y * width + x
      for (let channel = 0; channel < channels; channel++) {
        const value = values[index * channels + channel]
        const quantized = Math.min(steps, Math.max(0, Math.round(value * steps))) / steps
        const error = value - quantized
        const byte = Math.round(quantized * 255)
        if (rgb) output[index * 4 + channel] = byte
        else output[index * 4] = output[index * 4 + 1] = output[index * 4 + 2] = byte
        for (const [dx, dy, weight] of kernel) {
          const nx = x + dx * dir
          const ny = y + dy
          if (nx < 0 || nx >= width || ny >= height) continue
          values[(ny * width + nx) * channels + channel] += error * weight
        }
      }
      output[index * 4 + 3] = 255
    }
  }
  return output
}
