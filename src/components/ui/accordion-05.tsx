import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/react/accordion'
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
      <Accordion defaultValue={defaultValue ? [defaultValue] : []}>
        {items.map((item) => (
          <AccordionItem value={item.id} key={item.id} className="acc05-item border-b">
            <AccordionHeader className="flex">
              <AccordionTrigger
                className="acc05-trigger flex flex-1 items-center justify-between py-4 font-medium"
                aria-label={item.title}
              >
                <span className="acc05-number" aria-hidden="true">
                  {item.id}
                </span>
                <span className="acc05-title">
                  <span className="acc05-title-text">{item.title}</span>
                </span>
              </AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel className="acc05-panel">
              <div className="acc05-answer pb-4 pt-0">
                <p>{item.content}</p>
              </div>
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
