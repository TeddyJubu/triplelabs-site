import { useEffect } from 'react'

export function useRevealOnScroll() {
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>('.reveal, .hero-copy, .team-grid')
    targets.forEach((target) => {
      if (target.hasAttribute('data-reveal-whole')) return
      target.classList.add('t-stagger')
      Array.from(target.children).forEach((child, index) => {
        if (child.hasAttribute('data-blur-text')) return
        child.classList.add('t-stagger-line')
        ;(child as HTMLElement).style.setProperty('--motion-order', String(Math.min(index, 4)))
      })
    })

    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((target) => target.classList.add('revealed', 'is-shown'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('revealed', 'is-shown')
          observer.unobserve(entry.target)
        }),
      { threshold: 0.08 },
    )
    targets.forEach((target) => observer.observe(target))
    return () => observer.disconnect()
  }, [])
}
