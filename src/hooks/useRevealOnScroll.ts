import { useEffect } from 'react'

export function useRevealOnScroll() {
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>('.reveal, .hero-copy, .team-grid')
    targets.forEach((target) => {
      if (target.hasAttribute('data-reveal-whole')) return
      target.classList.add('t-stagger')
      let order = 0
      const stagger = (parent: Element) =>
        Array.from(parent.children).forEach((child) => {
          if (child.hasAttribute('data-blur-text') || child.hasAttribute('data-split-text') || child.hasAttribute('data-scroll-reveal')) {
            order++
            return
          }
          if (child.hasAttribute('data-stagger-children') || child.querySelector(':scope > [data-split-text]')) {
            Array.from(child.children).forEach((nested) => {
              if (getComputedStyle(nested).display === 'inline') (nested as HTMLElement).style.display = 'inline-block'
            })
            stagger(child)
            return
          }
          child.classList.add('t-stagger-line')
          ;(child as HTMLElement).style.setProperty('--motion-order', String(Math.min(order++, 4)))
        })
      stagger(target)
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
