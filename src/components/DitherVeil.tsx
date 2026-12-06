import { Mesh, Program, RenderTarget, Renderer, Texture, Triangle } from 'ogl'
import { useEffect, useRef, type CSSProperties } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import {
  DIFFUSION_KERNELS,
  PATTERN_IDS,
  blueNoise,
  coverScale,
  diffuse,
  hexToVec3,
  isDiffusionPattern,
  sampleMatte,
  wanderPoint,
  type DitherPattern,
} from './dither/dithering'
import { DITHER_FRAGMENT_SHADER, TRAIL_FRAGMENT_SHADER, VERTEX_SHADER } from './dither/shaders'

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1737071371043-761e02b1ef95?q=80&w=1400&auto=format&fit=crop'
const MASK_SCALE = 0.5
const MAX_BURSTS = 4
const BURST_DURATION = 1.2
const MASK_HOLD = 1.6
const INTRO_DURATION = 1100

interface DitherSettings {
  fit: 'contain' | 'cover'
  pattern: DitherPattern
  pixelSize: number
  levels: number
  palette: 'duotone' | 'rgb'
  inkColor: string
  paperColor: string
  contrast: number
  brightness: number
  revealRadius: number
  softness: number
  linger: number
  rimColor: string
  rim: number
  reverse: boolean
  wander: boolean
  clickBurst: boolean
}

interface DitherVeilProps extends Partial<DitherSettings> {
  src?: string
  className?: string
  style?: CSSProperties
}

interface Burst {
  x: number
  y: number
  start: number
}

export function DitherVeil({
  src = DEFAULT_IMAGE,
  fit = 'contain',
  pattern = 'floyd',
  pixelSize = 2,
  levels = 2,
  palette = 'duotone',
  inkColor = '#120f17',
  paperColor = '#f4f1ea',
  contrast = 1.15,
  brightness = 0,
  revealRadius = 200,
  softness = 0.6,
  linger = 1,
  rimColor = '#a78bfa',
  rim = 0,
  reverse = false,
  wander = false,
  clickBurst = true,
  className = '',
  style = {},
}: DitherVeilProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const reduceMotion = usePrefersReducedMotion()
  const settingsRef = useRef<DitherSettings | null>(null)
  const wakeRef = useRef<() => void>(() => {})

  useEffect(() => {
    settingsRef.current = {
      fit,
      pattern,
      pixelSize,
      levels,
      palette,
      inkColor,
      paperColor,
      contrast,
      brightness,
      revealRadius,
      softness,
      linger,
      rimColor,
      rim,
      reverse,
      wander,
      clickBurst,
    }
    wakeRef.current()
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container || reduceMotion) return

    let renderer: Renderer
    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
      })
    } catch {
      return
    }
    if (!renderer.isWebgl2) {
      renderer.gl.getExtension('WEBGL_lose_context')?.loseContext()
      return
    }
    const gl = renderer.gl as WebGL2RenderingContext & Renderer['gl']
    const canvas = gl.canvas
    canvas.style.display = 'block'
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    container.appendChild(canvas)

    const floatTargets = renderer.isWebgl2 && !!renderer.getExtension('EXT_color_buffer_float')
    const geometry = new Triangle(gl)
    const dataTexture = () =>
      new Texture(gl, {
        image: new Uint8Array(4),
        width: 1,
        height: 1,
        generateMipmaps: false,
        flipY: false,
        minFilter: gl.NEAREST,
        magFilter: gl.NEAREST,
      })
    const imageTexture = new Texture(gl, { minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR })
    const noiseTexture = dataTexture()
    const diffusedTexture = dataTexture()
    const createTarget = (width: number, height: number) =>
      new RenderTarget(gl, {
        width,
        height,
        depth: false,
        type: floatTargets ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        internalFormat: floatTargets ? gl.RGBA16F : gl.RGBA,
        minFilter: gl.LINEAR,
        magFilter: gl.LINEAR,
      })
    const disposeTarget = (target: RenderTarget) => {
      gl.deleteFramebuffer(target.buffer)
      gl.deleteTexture(target.texture.texture)
    }
    let masks = [createTarget(2, 2), createTarget(2, 2)]

    const trailUniforms = {
      tPrev: { value: masks[0].texture },
      uSize: { value: [1, 1] },
      uFrom: { value: [0, 0] },
      uTo: { value: [0, 0] },
      uRadius: { value: 1 },
      uSoftness: { value: 0.5 },
      uStrength: { value: 0 },
      uFade: { value: 1 },
      uHold: { value: MASK_HOLD },
    }
    const ditherUniforms = {
      tImage: { value: imageTexture },
      tMask: { value: masks[0].texture },
      tNoise: { value: noiseTexture },
      tDiffused: { value: diffusedTexture },
      uResolution: { value: [1, 1] },
      uCover: { value: [1, 1] },
      uLod: { value: 0 },
      uCell: { value: 3 },
      uPattern: { value: 0 },
      uPalette: { value: 0 },
      uLevels: { value: 2 },
      uInk: { value: [0, 0, 0] },
      uPaper: { value: [1, 1, 1] },
      uRimColor: { value: [1, 1, 1] },
      uRim: { value: 0 },
      uContrast: { value: 1 },
      uBrightness: { value: 0 },
      uReverse: { value: 0 },
      uIntro: { value: 0 },
      uHold: { value: MASK_HOLD },
      uMatte: { value: [0, 0, 0] },
      uKey: { value: 0 },
      uSize: { value: [1, 1] },
      uBursts: { value: Array.from({ length: MAX_BURSTS * 4 }, () => 0) },
      uBurstWidth: { value: 60 },
    }
    const createProgram = (fragment: string, uniforms: Record<string, { value: unknown }>) =>
      new Program(gl, { vertex: VERTEX_SHADER, fragment, uniforms, depthTest: false, depthWrite: false })
    const trailMesh = new Mesh(gl, { geometry, program: createProgram(TRAIL_FRAGMENT_SHADER, trailUniforms) })
    const ditherMesh = new Mesh(gl, { geometry, program: createProgram(DITHER_FRAGMENT_SHADER, ditherUniforms) })

    const scratch = document.createElement('canvas')
    const scratchContext = scratch.getContext('2d', { willReadFrequently: true })

    let image: HTMLImageElement | null = null
    let loadedAt = 0
    let diffusedKey = ''
    let diffusionFailed = false
    let width = 1
    let height = 1
    let visible = true
    let frame = 0
    let lastTime = performance.now()
    let lingerUntil = 0
    let presence = 0
    let wanderBlend = 0
    const pointer = { x: 0, y: 0, inside: false, fresh: true, placed: false }
    const brush = { x: 0, y: 0, px: 0, py: 0 }
    const bursts: Burst[] = []

    const resize = () => {
      width = Math.max(1, container.clientWidth)
      height = Math.max(1, container.clientHeight)
      renderer.setSize(width, height)
      ditherUniforms.uResolution.value = [canvas.width, canvas.height]
      trailUniforms.uSize.value = [width, height]
      ditherUniforms.uSize.value = [width, height]
      const maskWidth = Math.max(2, Math.round(width * MASK_SCALE))
      const maskHeight = Math.max(2, Math.round(height * MASK_SCALE))
      if (maskWidth !== masks[0].width || maskHeight !== masks[0].height) {
        masks.forEach(disposeTarget)
        masks = [createTarget(maskWidth, maskHeight), createTarget(maskWidth, maskHeight)]
      }
      if (!pointer.placed) {
        pointer.x = width / 2
        pointer.y = height / 2
      }
    }

    const updateDiffusion = (cell: number, settings: DitherSettings) => {
      if (!image || !scratchContext || !isDiffusionPattern(settings.pattern)) return
      const cols = Math.ceil(canvas.width / cell)
      const rows = Math.ceil(canvas.height / cell)
      const key = [
        settings.pattern,
        settings.levels,
        settings.palette,
        settings.contrast,
        settings.brightness,
        settings.fit,
        cell,
        cols,
        rows,
        canvas.width,
        canvas.height,
      ].join('|')
      if (key === diffusedKey) return
      diffusedKey = key

      const [coverX, coverY] = ditherUniforms.uCover.value
      const naturalWidth = image.naturalWidth
      const naturalHeight = image.naturalHeight
      scratch.width = cols
      scratch.height = rows
      scratchContext.imageSmoothingEnabled = true
      scratchContext.imageSmoothingQuality = 'high'
      const [mr, mg, mb] = ditherUniforms.uMatte.value
      scratchContext.fillStyle = `rgb(${mr * 255}, ${mg * 255}, ${mb * 255})`
      scratchContext.fillRect(0, 0, cols, rows)

      const sourceX = (0.5 - 0.5 * coverX) * naturalWidth
      const sourceY = (0.5 - 0.5 * coverY) * naturalHeight
      const sourceWidth = ((cols * cell) / canvas.width) * coverX * naturalWidth
      const sourceHeight = ((rows * cell) / canvas.height) * coverY * naturalHeight
      const x0 = Math.max(sourceX, 0)
      const y0 = Math.max(sourceY, 0)
      const x1 = Math.min(sourceX + sourceWidth, naturalWidth)
      const y1 = Math.min(sourceY + sourceHeight, naturalHeight)
      if (x1 > x0 && y1 > y0)
        scratchContext.drawImage(
          image,
          x0,
          y0,
          x1 - x0,
          y1 - y0,
          ((x0 - sourceX) / sourceWidth) * cols,
          ((y0 - sourceY) / sourceHeight) * rows,
          ((x1 - x0) / sourceWidth) * cols,
          ((y1 - y0) / sourceHeight) * rows,
        )

      const tone = (value: number) =>
        Math.pow(Math.min(1, Math.max(0, (value - 0.5) * settings.contrast + 0.5 + settings.brightness)), 1.6)
      const pixels = scratchContext.getImageData(0, 0, cols, rows).data
      diffusedTexture.image = diffuse(
        pixels,
        cols,
        rows,
        DIFFUSION_KERNELS[settings.pattern],
        settings.levels,
        settings.palette === 'rgb',
        tone,
      )
      diffusedTexture.width = cols
      diffusedTexture.height = rows
      diffusedTexture.needsUpdate = true
    }

    const render = (time: number) => {
      frame = 0
      const settings = settingsRef.current
      if (!settings) return
      const dt = Math.min(0.05, Math.max(0, (time - lastTime) / 1000))
      lastTime = time
      const wandering = settings.wander && !reduceMotion

      let targetX = pointer.x
      let targetY = pointer.y
      if (!pointer.inside && wandering) {
        wanderBlend = Math.min(1, wanderBlend + dt / 1.2)
        const [wx, wy] = wanderPoint(time / 1000, width, height)
        const ease = wanderBlend * wanderBlend * (3 - 2 * wanderBlend)
        targetX += (wx - targetX) * ease
        targetY += (wy - targetY) * ease
      } else {
        wanderBlend = 0
      }

      presence += ((pointer.inside || wandering ? 1 : 0) - presence) * (1 - Math.exp(-dt / 0.16))
      if (pointer.fresh) {
        brush.x = brush.px = targetX
        brush.y = brush.py = targetY
        pointer.fresh = false
      } else {
        const follow = 1 - Math.exp(-dt / 0.035)
        brush.x += (targetX - brush.x) * follow
        brush.y += (targetY - brush.y) * follow
      }

      const burstValues = ditherUniforms.uBursts.value
      burstValues.fill(0)
      for (let i = bursts.length - 1; i >= 0; i--)
        if ((time - bursts[i].start) / 1000 >= BURST_DURATION) bursts.splice(i, 1)
      bursts.forEach((burst, index) => {
        const progress = Math.max(0, (time - burst.start) / 1000 / BURST_DURATION)
        const reach =
          Math.hypot(Math.max(burst.x, width - burst.x), Math.max(burst.y, height - burst.y)) +
          ditherUniforms.uBurstWidth.value
        burstValues[index * 4] = burst.x
        burstValues[index * 4 + 1] = burst.y
        burstValues[index * 4 + 2] = reach * Math.sin((progress * Math.PI) / 2)
        burstValues[index * 4 + 3] = 1 - progress * progress * progress
      })
      if (presence > 0.002) lingerUntil = time + settings.linger * 1000 + 150

      const minimumFade = floatTargets ? 0 : 1.5 / 255
      const fade = settings.linger > 0 ? dt / settings.linger : 1
      trailUniforms.tPrev.value = masks[0].texture
      trailUniforms.uFrom.value = [brush.px, brush.py]
      trailUniforms.uTo.value = [brush.x, brush.y]
      trailUniforms.uRadius.value = settings.revealRadius * (0.45 + 0.55 * presence)
      trailUniforms.uSoftness.value = settings.softness
      trailUniforms.uStrength.value = presence
      trailUniforms.uFade.value = Math.max(fade, minimumFade)
      ditherUniforms.uBurstWidth.value = Math.max(60, settings.revealRadius * 0.9)
      renderer.render({ scene: trailMesh, target: masks[1] })
      masks.reverse()
      brush.px = brush.x
      brush.py = brush.y

      const cell = Math.max(1, Math.round(settings.pixelSize * renderer.dpr))
      if (image)
        ditherUniforms.uCover.value = coverScale(
          canvas.width,
          canvas.height,
          image.naturalWidth,
          image.naturalHeight,
          settings.fit === 'contain',
        )

      let patternId = PATTERN_IDS[settings.pattern] ?? 0
      if (isDiffusionPattern(settings.pattern)) {
        patternId = 0
        if (image && !diffusionFailed)
          try {
            updateDiffusion(cell, settings)
            patternId = 3
          } catch {
            diffusionFailed = true
          }
      }
      if (patternId === 1 && noiseTexture.width !== 64) {
        noiseTexture.image = blueNoise()
        noiseTexture.width = 64
        noiseTexture.height = 64
        noiseTexture.needsUpdate = true
      }

      const imageScale = image ? (ditherUniforms.uCover.value[0] * image.naturalWidth) / canvas.width : 1
      ditherUniforms.tMask.value = masks[0].texture
      ditherUniforms.uCell.value = cell
      ditherUniforms.uLod.value = Math.log2(Math.max(cell * imageScale, 1))
      ditherUniforms.uPattern.value = patternId
      ditherUniforms.uPalette.value = settings.palette === 'rgb' ? 1 : 0
      ditherUniforms.uLevels.value = Math.max(2, Math.round(settings.levels))
      ditherUniforms.uInk.value = hexToVec3(settings.inkColor)
      ditherUniforms.uPaper.value = hexToVec3(settings.paperColor)
      ditherUniforms.uRimColor.value = hexToVec3(settings.rimColor)
      ditherUniforms.uRim.value = Math.min(Math.max(settings.rim, 0), 0.95)
      ditherUniforms.uContrast.value = settings.contrast
      ditherUniforms.uBrightness.value = settings.brightness
      ditherUniforms.uReverse.value = settings.reverse ? 1 : 0

      const intro = image ? Math.min(1, (time - loadedAt) / INTRO_DURATION) : 0
      ditherUniforms.uIntro.value = 1 - Math.pow(1 - intro, 2)
      renderer.render({ scene: ditherMesh })

      const animating =
        pointer.inside ||
        wandering ||
        presence > 0.002 ||
        bursts.length > 0 ||
        time < lingerUntil ||
        (image && intro < 1)
      if (animating && visible) frame = requestAnimationFrame(render)
    }

    const wake = () => {
      if (frame || !visible) return
      lastTime = performance.now()
      frame = requestAnimationFrame(render)
    }
    wakeRef.current = wake

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => {
      image = img
      imageTexture.image = img
      try {
        if (scratchContext && settingsRef.current) {
          const { matte, plain } = sampleMatte(scratchContext, img, settingsRef.current.paperColor)
          ditherUniforms.uMatte.value = matte
          ditherUniforms.uKey.value = plain ? 1 : 0
        }
      } catch {
        // Cross-origin images can taint the canvas; keep the default matte.
      }
      loadedAt = performance.now()
      wake()
    }
    img.src = src

    const setPointer = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.placed = true
    }
    const onPointerMove = (event: PointerEvent) => {
      setPointer(event)
      if (!pointer.inside) {
        pointer.inside = true
        pointer.fresh = true
      }
      wake()
    }
    const onPointerLeave = () => {
      pointer.inside = false
      wake()
    }
    const onPointerDown = (event: PointerEvent) => {
      onPointerMove(event)
      if (!settingsRef.current?.clickBurst || (event.pointerType === 'mouse' && event.button !== 0)) return
      bursts.push({ x: pointer.x, y: pointer.y, start: performance.now() })
      if (bursts.length > MAX_BURSTS) bursts.shift()
    }

    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerenter', onPointerMove, { passive: true })
    container.addEventListener('pointerdown', onPointerDown, { passive: true })
    container.addEventListener('pointerleave', onPointerLeave, { passive: true })
    container.addEventListener('pointercancel', onPointerLeave, { passive: true })

    const resizeObserver = new ResizeObserver(() => {
      resize()
      wake()
    })
    resizeObserver.observe(container)
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      wake()
    })
    visibilityObserver.observe(container)
    resize()
    wake()

    return () => {
      cancelAnimationFrame(frame)
      wakeRef.current = () => {}
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      img.onload = null
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerenter', onPointerMove)
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointerleave', onPointerLeave)
      container.removeEventListener('pointercancel', onPointerLeave)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.parentNode?.removeChild(canvas)
    }
  }, [src, reduceMotion])

  return <div ref={containerRef} className={`dither-veil ${className}`.trim()} style={style} />
}
