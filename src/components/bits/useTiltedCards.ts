// Adapted from React Bits TiltedCard (https://reactbits.dev/components/tilted-card), MIT + Commons Clause, see /public/licenses/react-bits.md.
// Uses TiltedCard's damped-spring tilt, lift and glare on existing cards instead of wrapping them, so the
// grid, the reveal and the markup stay as they are. Mouse and trackpad only; touch and reduced motion get none.
import { useEffect, type RefObject } from 'react'

const FINE_POINTER = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

type Spring = { value: number; velocity: number }

function step(spring: Spring, target: number, omega: number, zeta: number, dt: number) {
  const steps = Math.max(1, Math.ceil(dt * 240))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    spring.velocity += (omega * omega * (target - spring.value) - 2 * zeta * omega * spring.velocity) * h
    spring.value += spring.velocity * h
  }
  const settled = Math.abs(target - spring.value) < 0.001 && Math.abs(spring.velocity) < 0.01
  if (settled) {
    spring.value = target
    spring.velocity = 0
  }
  return !settled
}

export interface TiltOptions {
  amplitude?: number
  lift?: number
  scale?: number
  glare?: number
}

export function useTiltedCards(
  ref: RefObject<HTMLElement | null>,
  selector: string,
  { amplitude = 7, lift = 7, scale = 1.015, glare = 0.22 }: TiltOptions = {},
) {
  useEffect(() => {
    const container = ref.current
    if (!container) return
    const query = window.matchMedia(FINE_POINTER)
    const cleanups: (() => void)[] = []

    const attach = () => {
      cleanups.splice(0).forEach((cleanup) => cleanup())
      if (!query.matches) return
      container.querySelectorAll<HTMLElement>(selector).forEach((card) => {
        const rx: Spring = { value: 0, velocity: 0 }
        const ry: Spring = { value: 0, velocity: 0 }
        const up: Spring = { value: 0, velocity: 0 }
        const pointer = { x: 0, y: 0, inside: false }
        let frame = 0
        let last = 0

        const render = () => {
          card.style.transform = `perspective(900px) translateY(${(-lift * up.value).toFixed(2)}px) rotateX(${rx.value.toFixed(3)}deg) rotateY(${ry.value.toFixed(3)}deg) scale(${(1 + (scale - 1) * up.value).toFixed(4)})`
          card.style.setProperty('--tilt-gx', `${(50 + (ry.value / amplitude) * 46).toFixed(1)}%`)
          card.style.setProperty('--tilt-gy', `${(50 - (rx.value / amplitude) * 46).toFixed(1)}%`)
          card.style.setProperty('--tilt-glare', (glare * up.value).toFixed(3))
        }

        const tick = (now: number) => {
          const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
          last = now
          const busy = [
            step(rx, pointer.inside ? -pointer.y * amplitude : 0, 14, 0.82, dt),
            step(ry, pointer.inside ? pointer.x * amplitude : 0, 14, 0.82, dt),
            step(up, pointer.inside ? 1 : 0, 14, 0.9, dt),
          ].some(Boolean)
          render()
          if (busy) {
            frame = requestAnimationFrame(tick)
            return
          }
          frame = 0
          last = 0
          if (!pointer.inside) {
            card.removeAttribute('data-tilting')
            card.style.removeProperty('transform')
            card.style.removeProperty('--tilt-gx')
            card.style.removeProperty('--tilt-gy')
            card.style.removeProperty('--tilt-glare')
          }
        }

        const wake = () => {
          card.setAttribute('data-tilting', '')
          if (!frame) frame = requestAnimationFrame(tick)
        }
        const onMove = (event: PointerEvent) => {
          if (event.pointerType !== 'mouse') return
          const origin = (card.offsetParent ?? document.body).getBoundingClientRect()
          const left = origin.left + card.offsetLeft
          const top = origin.top + card.offsetTop
          pointer.x = Math.max(-1, Math.min(1, ((event.clientX - left) / card.offsetWidth) * 2 - 1))
          pointer.y = Math.max(-1, Math.min(1, ((event.clientY - top) / card.offsetHeight) * 2 - 1))
          pointer.inside = true
          wake()
        }
        const onLeave = () => {
          pointer.inside = false
          wake()
        }

        card.addEventListener('pointermove', onMove)
        card.addEventListener('pointerleave', onLeave)
        cleanups.push(() => {
          cancelAnimationFrame(frame)
          card.removeEventListener('pointermove', onMove)
          card.removeEventListener('pointerleave', onLeave)
          card.removeAttribute('data-tilting')
          card.style.removeProperty('transform')
          card.style.removeProperty('--tilt-gx')
          card.style.removeProperty('--tilt-gy')
          card.style.removeProperty('--tilt-glare')
        })
      })
    }

    attach()
    query.addEventListener('change', attach)
    return () => {
      query.removeEventListener('change', attach)
      cleanups.splice(0).forEach((cleanup) => cleanup())
    }
  }, [ref, selector, amplitude, lift, scale, glare])
}
