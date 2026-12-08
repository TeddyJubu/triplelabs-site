// Adapted from React Bits Noise (https://reactbits.dev/animations/noise), MIT + Commons Clause, see /public/licenses/react-bits.md.
// Trimmed to the static grain: the same seeded tile, painted once and repeated, with no animation loop,
// dust or scratches. A pointer-transparent layer that spans the whole document, so the grain scrolls with the
// content like printed paper, and is never repainted.
import { useEffect, useRef } from 'react'
import './Noise.css'

const TILE = 256

const generator = (seed: number) => {
  let state = seed >>> 0 || 1
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const paintTile = (contrast: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = TILE
  canvas.height = TILE
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const image = ctx.createImageData(TILE, TILE)
  const data = image.data
  const random = generator(1013904223)
  const range = 0.5 + contrast * 1.1
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.min(1, Math.max(0, 0.5 + (random() + random() - 1) * range)) * 255
    data[i] = value
    data[i + 1] = value
    data[i + 2] = value
    data[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

export function Noise({ opacity = 0.26, contrast = 0.6 }: { opacity?: number; contrast?: number }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const grain = ref.current
    const canvas = paintTile(contrast)
    if (!grain || !canvas) return
    let url = ''
    let alive = true
    canvas.toBlob((blob) => {
      if (!alive || !blob) return
      url = URL.createObjectURL(blob)
      grain.style.backgroundImage = `url("${url}")`
    })
    return () => {
      alive = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [contrast])

  return <div ref={ref} className="noise" style={{ opacity }} aria-hidden="true" />
}
