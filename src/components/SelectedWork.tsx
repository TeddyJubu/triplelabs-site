import { ArrowUpRightIcon, ChartLineUpIcon, CameraIcon, ChatCircleDotsIcon } from '@phosphor-icons/react'

const PROJECTS = [
  {
    name: 'TrendRadar',
    label: 'RESEARCH & INTELLIGENCE',
    icon: ChartLineUpIcon,
    tone: 'sage',
    description: 'Track investment themes with source-backed research and a transparent forecast ledger.',
    href: 'https://befitting-panther-390.convex.site/',
    action: 'Explore live demo',
    repo: 'https://github.com/TeddyJubu/TrendRadar',
  },
  {
    name: 'Photograph',
    label: 'CREATIVE SOFTWARE',
    icon: CameraIcon,
    tone: 'peach',
    description: 'A local-first macOS photo editor with non-destructive editing and optional AI assistance.',
    href: 'https://github.com/TeddyJubu/photograph',
    action: 'View project',
  },
  {
    name: 'Wabot Agent',
    label: 'AGENTIC SYSTEMS',
    icon: ChatCircleDotsIcon,
    tone: 'lilac',
    description: 'A WhatsApp-connected AI agent with tool access, durable memory and operator controls.',
    href: 'https://github.com/TeddyJubu/wabot-agent',
    action: 'View project',
  },
] as const

export function SelectedWork() {
  return (
    <section className="selected-work shell" id="work" aria-labelledby="selected-work-title">
      <div className="selected-work-intro">
        <div>
          <span className="eyebrow">SELECTED WORK / BUILT BY OUR TEAM</span>
          <h2 id="selected-work-title">Less talk. <span className="serif">More doing.</span></h2>
        </div>
        <p>Explore a few of our public projects. Real software, not just concepts.</p>
      </div>
      <div className="selected-work-grid">
        {PROJECTS.map(({ name, label, icon: Icon, tone, description, href, action }) => (
          <article className={`selected-work-card selected-work-${tone}`} key={name}>
            <div className="selected-work-top">
              <span className="selected-work-icon"><Icon size={27} weight="duotone" aria-hidden="true" /></span>
              <span className="eyebrow">{label}</span>
            </div>
            <h3>{name}</h3>
            <p>{description}</p>
            <div className="selected-work-links">
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${action}: ${name} (opens in a new tab)`}>
                {action} <ArrowUpRightIcon size={15} aria-hidden="true" />
              </a>
              {name === 'TrendRadar' && <a href="https://github.com/TeddyJubu/TrendRadar" target="_blank" rel="noopener noreferrer" aria-label="TrendRadar source on GitHub (opens in a new tab)">Source <ArrowUpRightIcon size={15} aria-hidden="true" /></a>}
            </div>
          </article>
        ))}
      </div>
      <a className="selected-work-more" href="https://github.com/TeddyJubu" target="_blank" rel="noopener noreferrer">
        More public projects on GitHub <ArrowUpRightIcon size={16} aria-hidden="true" />
      </a>
    </section>
  )
}
