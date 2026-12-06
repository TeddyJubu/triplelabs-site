import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { SYSTEM_EXAMPLES, type SystemExample } from '../content'

export function SystemExamples({ onExplore }: { onExplore: (example: SystemExample) => void }) {
  const galleryRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  useEffect(() => {
    const gallery = galleryRef.current
    if (!gallery) return
    const update = () =>
      setEdges({
        start: gallery.scrollLeft <= 2,
        end: gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2,
      })
    gallery.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(gallery)
    update()
    return () => {
      gallery.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [])

  function scrollGallery(direction: number) {
    const gallery = galleryRef.current
    if (!gallery) return
    const [first, second] = Array.from(gallery.children) as HTMLElement[]
    gallery.scrollBy({
      left: direction * (second.offsetLeft - first.offsetLeft),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return (
    <section id="work" className="work-section" hidden>
      <div className="shell">
        <div className="work-heading reveal">
          <div>
            <span className="eyebrow">WHAT IT LOOKS LIKE</span>
            <h2>
              Built for
              <br />
              <span className="serif">real work.</span>
            </h2>
          </div>
          <p>
            Six systems we build often. Explore how yours could look.
            <br />
            Illustrative examples.
          </p>
        </div>
        <div className="gallery-toolbar">
          <span>
            EXPLORE THE SYSTEMS <ArrowRightIcon size={14} />
          </span>
          <div className="gallery-controls">
            <button
              className="icon-button"
              aria-label="Previous examples"
              aria-controls="systems-gallery"
              disabled={edges.start}
              onClick={() => scrollGallery(-1)}
            >
              <ArrowLeftIcon size={20} />
            </button>
            <button
              className="icon-button"
              aria-label="Next examples"
              aria-controls="systems-gallery"
              disabled={edges.end}
              onClick={() => scrollGallery(1)}
            >
              <ArrowRightIcon size={20} />
            </button>
          </div>
        </div>
        <div
          className="projects-grid projects-carousel"
          id="systems-gallery"
          ref={galleryRef}
          role="region"
          aria-label="System examples, scroll horizontally"
          tabIndex={0}
        >
          {SYSTEM_EXAMPLES.map((example, index) => (
            <article key={example.id} className="project">
              <button
                className={`project-visual project-photo project-${example.id}`}
                onClick={() => onExplore(example)}
                aria-label={`Explore ${example.title}`}
              >
                <img
                  src={`/images/system-photos/${example.id}.webp`}
                  alt=""
                  width={1200}
                  height={800}
                  loading="lazy"
                  decoding="async"
                />
                <span className="project-open">
                  <ArrowUpRightIcon size={23} />
                </span>
              </button>
              <div className="project-meta">
                <span className="eyebrow">{example.type}</span>
                <span className="project-index">/ 0{index + 1}</span>
              </div>
              <h3>
                <button onClick={() => onExplore(example)}>{example.title}</button>
              </h3>
              <p>{example.description}</p>
              <div className="tags">
                {example.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
