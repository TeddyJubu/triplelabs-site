import { useEffect, useRef, useState } from 'react'

// Below-the-fold code loads when its element comes within this distance of the viewport, or as soon as the
// visitor first scrolls, taps or presses a key, so it is ready well before it can be seen.
export const NEAR_MARGIN = '300px 0px'

const INTENT_EVENTS = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'pointerover', 'keydown']
const waiting = new Set<() => void>()
let listening = false
let intentSeen = false

function onIntent() {
  intentSeen = true
  INTENT_EVENTS.forEach((type) => window.removeEventListener(type, onIntent, true))
  const callbacks = [...waiting]
  waiting.clear()
  callbacks.forEach((callback) => callback())
}

/** Calls callback once, on the visitor's first scroll, tap, hover or key press. Returns a cancel function. */
export function onFirstInteraction(callback: () => void) {
  if (intentSeen) {
    callback()
    return () => {}
  }
  waiting.add(callback)
  if (!listening) {
    listening = true
    INTENT_EVENTS.forEach((type) => window.addEventListener(type, onIntent, { capture: true, passive: true }))
  }
  return () => {
    waiting.delete(callback)
  }
}

/** Calls onNear once, when el nears the viewport or on the visitor's first interaction. Returns a cancel function. */
export function whenNearViewport(el: Element, onNear: () => void, rootMargin = NEAR_MARGIN) {
  if (intentSeen || typeof IntersectionObserver === 'undefined') {
    onNear()
    return () => {}
  }
  let done = false
  const fire = () => {
    if (done) return
    stop()
    onNear()
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) fire()
    },
    { rootMargin },
  )
  observer.observe(el)
  const cancelIntent = onFirstInteraction(fire)
  const stop = () => {
    done = true
    observer.disconnect()
    cancelIntent()
  }
  return stop
}

/** True once the referenced element nears the viewport (see whenNearViewport). */
export function useNearViewport<T extends Element>(rootMargin = NEAR_MARGIN) {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    return whenNearViewport(el, () => setNear(true), rootMargin)
  }, [rootMargin])

  return [ref, near] as const
}
