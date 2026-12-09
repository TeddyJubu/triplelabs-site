import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { cn } from '@/lib/utils'

export interface Accordion05Item {
  id: string
  title: string
  content: string
}

export interface Accordion05Props {
  items: Accordion05Item[]
  defaultValue?: string
  className?: string
}

export function Accordion05({ items, defaultValue, className }: Accordion05Props) {
  return (
    <div className={cn('acc05', className)}>
      <Accordion type="single" defaultValue={defaultValue} collapsible>
        {items.map((item) => (
          <AccordionItem value={item.id} key={item.id} className="acc05-item">
            <AccordionTrigger className="acc05-trigger" aria-label={item.title}>
              <span className="acc05-number" aria-hidden="true">
                {item.id}
              </span>
              <span className="acc05-title">
                <span className="acc05-title-text">{item.title}</span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="acc05-answer">
              <p>{item.content}</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
