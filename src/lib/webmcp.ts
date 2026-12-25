import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  BRIEF_SERVICES,
  CONTACT_EMAIL,
  CONTACT_URL,
  FAQS,
  MAILTO,
  PRODUCT_STATUS,
  SERVICE_BANDS,
  SERVICE_NAMES,
  STUDIO_SUMMARY,
  TEAM,
} from '../content'
import { validateBrief, type Brief } from './brief'

export const SECTIONS = ['top', 'work', 'services', 'process', 'studio', 'team', 'faq', 'contact']
const TOPICS = ['overview', 'services', 'team', 'faqs']

export type BriefStatus = 'editing' | 'review' | 'sending'

export interface BriefDraft {
  status: 'draft_ready'
  sent: false
  brief: string
}

export interface SiteActions {
  navigate(section: string): { status: 'navigated'; section: string; url: string }
  startBrief(): Promise<{ status: BriefStatus; sent: false }>
  prepareBrief(brief: Brief): Promise<BriefDraft>
}

interface ToolOptions {
  signal?: AbortSignal
}

interface WebMcpTool {
  name: string
  title: string
  description: string
  inputSchema: Record<string, unknown>
  annotations: { readOnlyHint: boolean; untrustedContentHint: boolean; consequentialHint: boolean }
  execute(input: unknown, options?: ToolOptions): Promise<unknown>
}

interface ModelContext {
  registerTool(tool: WebMcpTool, options: { signal: AbortSignal }): Promise<void>
}

function readArguments(input: unknown, accepted: string[]) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Provide an object for the tool arguments.')
  if (Object.keys(input).some((key) => !accepted.includes(key)))
    throw new Error(`Accepted arguments: ${accepted.join(', ') || 'none'}.`)
  return input as Record<string, unknown>
}

const hints = (readOnly: boolean, untrustedContent = false) => ({
  readOnlyHint: readOnly,
  untrustedContentHint: untrustedContent,
  consequentialHint: false,
})

function createTools(actions: SiteActions): WebMcpTool[] {
  const tools: WebMcpTool[] = [
    {
      name: 'get_triple_labs_information',
      title: 'Read Triple Labs information',
      description:
        "Read Triple Labs' public overview, services, team or FAQs. Use topics to request several categories together. Service examples describe possible work; scope and cost are agreed with the team.",
      inputSchema: {
        type: 'object',
        properties: {
          topics: {
            type: 'array',
            items: { type: 'string', enum: [...TOPICS] },
            minItems: 1,
            maxItems: 4,
            uniqueItems: true,
            description: 'Public information to read. Defaults to overview.',
          },
        },
        additionalProperties: false,
      },
      annotations: hints(true),
      async execute(input, options) {
        const args = readArguments(input, ['topics'])
        const topics = args.topics === undefined ? ['overview'] : args.topics
        if (
          !Array.isArray(topics) ||
          topics.length < 1 ||
          topics.length > 4 ||
          new Set(topics).size !== topics.length ||
          topics.some((topic) => !TOPICS.includes(topic))
        )
          throw new Error('Choose one to four different topics: overview, services, team, faqs.')
        options?.signal?.throwIfAborted()

        const result: Record<string, unknown> = {}
        if (topics.includes('overview'))
          result.overview = {
            name: 'Triple Labs',
            description: STUDIO_SUMMARY,
            website: 'https://triplelabs.dev/',
            contactUrl: CONTACT_URL,
            contactEmail: CONTACT_EMAIL,
            emailUrl: MAILTO,
            productStatus: PRODUCT_STATUS,
            projectBrief: {
              required: ['email', 'description'],
              optional: ['name', 'service'],
              services: BRIEF_SERVICES,
              sending:
                "Review the enquiry, then choose Continue to verification and complete FormSubmit's verification.",
            },
          }
        if (topics.includes('services'))
          result.services = SERVICE_NAMES.map((name, index) => ({
            name,
            label: SERVICE_BANDS[index].label,
            description: SERVICE_BANDS[index].description,
            example: SERVICE_BANDS[index].example,
            benefit: SERVICE_BANDS[index].benefit,
          }))
        if (topics.includes('team')) result.team = TEAM.map(({ name, role }) => ({ name, role }))
        if (topics.includes('faqs'))
          result.faqs = FAQS.map(([question, answer]) => ({ question, answer }))
        return result
      },
    },
    {
      name: 'navigate_triple_labs',
      title: 'Go to a Triple Labs section',
      description:
        'Move the visible page to its introduction, selected work, services, process, studio, team, FAQs or contact section. Use when the visitor wants to see a section of the website.',
      inputSchema: {
        type: 'object',
        properties: { section: { type: 'string', enum: [...SECTIONS] } },
        required: ['section'],
        additionalProperties: false,
      },
      annotations: hints(false),
      async execute(input, options) {
        const args = readArguments(input, ['section'])
        if (typeof args.section !== 'string' || !SECTIONS.includes(args.section))
          throw new Error(`Choose a section: ${SECTIONS.join(', ')}.`)
        options?.signal?.throwIfAborted()
        return actions.navigate(args.section)
      },
    },
    {
      name: 'start_project_brief',
      title: 'Open a project brief',
      description:
        "Open Triple Labs' project enquiry form so the visitor can describe their task. Keeps an existing open draft and returns its editing or review state.",
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: hints(false),
      async execute(input, options) {
        readArguments(input, [])
        options?.signal?.throwIfAborted()
        return actions.startBrief()
      },
    },
    {
      name: 'prepare_project_brief',
      title: 'Prepare a project brief for review',
      description:
        "Prepare a draft from the visitor's supplied email and project description, with optional name and service. Shows the enquiry in the existing review dialog for the visitor to check before choosing Continue to verification. Returns a local draft with sent=false. An existing different draft must be edited or closed first.",
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 100, description: "Visitor's name, when supplied. Optional." },
          email: {
            type: 'string',
            format: 'email',
            maxLength: 254,
            description: 'Reply email supplied by the visitor.',
          },
          service: {
            type: 'string',
            enum: BRIEF_SERVICES,
            description: 'Service to discuss. Defaults to Not sure yet.',
          },
          description: {
            type: 'string',
            minLength: 10,
            maxLength: 5000,
            description: "The task, tools used and desired result, in the visitor's own words.",
          },
        },
        required: ['email', 'description'],
        additionalProperties: false,
      },
      annotations: hints(false, true),
      async execute(input, options) {
        const brief = validateBrief(input)
        options?.signal?.throwIfAborted()
        return actions.prepareBrief(brief)
      },
    },
  ]

  return tools.map((tool) => ({
    ...tool,
    async execute(input, options) {
      try {
        return await tool.execute(input, options)
      } catch (error) {
        options?.signal?.throwIfAborted()
        return {
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'This action could not be completed. Please use the visible website controls.',
        }
      }
    },
  }))
}

export function useWebMcpTools(actions: SiteActions) {
  const latest = useRef(actions)
  useLayoutEffect(() => {
    latest.current = actions
  })

  useEffect(() => {
    const modelContext = (document as Document & { modelContext?: ModelContext }).modelContext
    if (!window.isSecureContext || typeof modelContext?.registerTool !== 'function') return

    const controller = new AbortController()
    const tools = createTools({
      navigate: (section) => latest.current.navigate(section),
      startBrief: () => latest.current.startBrief(),
      prepareBrief: (brief) => latest.current.prepareBrief(brief),
    })

    ;(async () => {
      for (const tool of tools) {
        if (controller.signal.aborted) return
        try {
          await modelContext.registerTool(tool, { signal: controller.signal })
        } catch {
          if (!controller.signal.aborted)
            console.warn('Triple Labs WebMCP tool registration unavailable:', tool.name)
        }
      }
    })()

    return () => controller.abort()
  }, [])
}
