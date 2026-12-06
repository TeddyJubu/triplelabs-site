export function BrandLogo({ footer = false }: { footer?: boolean }) {
  return (
    <a href="/" className={`brand ${footer ? 'brand-footer' : ''}`} aria-label="Triple Labs home">
      <img
        className="brand-logo"
        src={footer ? '/images/triple-labs-logo.svg?v=4' : '/images/triple-labs-horizontal.svg?v=4'}
        alt="Triple Labs"
        width={footer ? 1040 : 292}
        height={footer ? 820 : 64}
        decoding="async"
      />
    </a>
  )
}
