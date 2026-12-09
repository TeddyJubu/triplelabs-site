import { lazy, Suspense, type ComponentType, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { AsteroidBeltPlanetProps, BeltPlanetParams } from './ui/asteroid-belt-planet'

const AsteroidBeltPlanet = lazy<ComponentType<AsteroidBeltPlanetProps>>(() =>
  import('./ui/asteroid-belt-planet').catch(() => ({ default: () => null })),
)

const PAPER = '#f5f4ee'
const STUDIO_NIGHT = '#242723'

const WIDE_QUERY = '(min-width: 1100px)'
const TABLET_QUERY = '(min-width: 768px)'
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)'

type Layout = 'wide' | 'tablet' | 'stacked'

function subscribeLayout(onChange: () => void) {
  const queries = [WIDE_QUERY, TABLET_QUERY, FINE_POINTER_QUERY].map((query) => window.matchMedia(query))
  queries.forEach((query) => query.addEventListener('change', onChange))
  return () => queries.forEach((query) => query.removeEventListener('change', onChange))
}

function readLayout(): Layout {
  if (window.matchMedia(WIDE_QUERY).matches) return 'wide'
  return window.matchMedia(TABLET_QUERY).matches ? 'tablet' : 'stacked'
}

function readFinePointer() {
  return window.matchMedia(FINE_POINTER_QUERY).matches
}

function isLowPower() {
  const nav = navigator as Navigator & { deviceMemory?: number }
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4
}

const FRAMING: Record<Layout, Pick<BeltPlanetParams, 'center' | 'size'>> = {
  wide: { center: [0.27, 0.5], size: 0.74 },
  tablet: { center: [0.5, 0.5], size: 0.96 },
  stacked: { center: [0.5, 0.5], size: 1.04 },
}

export function StudioPlanet() {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const layout = useSyncExternalStore(subscribeLayout, readLayout, () => 'wide' as Layout)
  const finePointer = useSyncExternalStore(subscribeLayout, readFinePointer, () => false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    let idle = 0
    const mount = () => setNear(true)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        if ('requestIdleCallback' in window) idle = window.requestIdleCallback(mount, { timeout: 1200 })
        else mount()
      },
      { rootMargin: '900px 0px' },
    )
    observer.observe(el)
    const ignoreTouch = (event: PointerEvent) => {
      if (event.pointerType === 'touch') event.stopPropagation()
    }
    el.addEventListener('pointerdown', ignoreTouch, { capture: true })
    return () => {
      el.removeEventListener('pointerdown', ignoreTouch, { capture: true })
      observer.disconnect()
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [])

  const params = useMemo<Partial<BeltPlanetParams>>(() => {
    const light = layout === 'stacked' || isLowPower()
    return {
      ink: PAPER,
      background: STUDIO_NIGHT,
      ...FRAMING[layout],
      rocks: light ? 2500 : 5200,
      dust: light ? 0.5 : 1,
    }
  }, [layout])

  return (
    <div ref={ref} className="studio-planet" aria-hidden="true">
      {near ? (
        <Suspense fallback={null}>
          <AsteroidBeltPlanet height="100%" params={params} interactive={finePointer} shatter={false} />
        </Suspense>
      ) : null}
    </div>
  )
}
