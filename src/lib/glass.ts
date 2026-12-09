const GLASS_SELECTOR = '.glass-ink, .glass-rust, .glass-clear, .button-dark, .button-orange, .header-cta, .ask-launcher'

export function trackGlassHighlight() {
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine)')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let target: HTMLElement | null = null
  let x = 0
  let y = 0

  const paint = () => {
    frame = 0
    if (!target) return
    const rect = target.getBoundingClientRect()
    target.style.setProperty('--glass-x', `${(((x - rect.left) / rect.width) * 100).toFixed(1)}%`)
    target.style.setProperty('--glass-y', `${(((y - rect.top) / rect.height) * 100).toFixed(1)}%`)
  }

  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || !pointer.matches || reducedMotion.matches) return
      if (!(event.target instanceof Element)) return
      target = event.target.closest<HTMLElement>(GLASS_SELECTOR)
      if (!target) return
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    },
    { passive: true },
  )
}
