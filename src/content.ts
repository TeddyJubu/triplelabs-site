export const CONTACT_EMAIL = 'hello@triplelabs.dev'
export const MAILTO = `mailto:${CONTACT_EMAIL}`
export const CONTACT_URL = 'https://triplelabs.dev/#contact'
export const FORMSUBMIT_ACTION = `https://formsubmit.co/${CONTACT_EMAIL}`
export const FORMSUBMIT_PRIVACY_URL = 'https://formsubmit.co/privacy.pdf'

export const STUDIO_SUMMARY =
  'Triple Labs is an independent studio of three: product, design-and-build, and growth. We work with founders, ecommerce brands and agencies on AI, automation and custom software.'
export const PRODUCT_STATUS =
  'We also build our own products, so we know what it’s like to be on your side of the table.'
export const STUDIO_PROMISE =
  'No account managers and no hand-offs. You talk to the people building your project, from the first call to launch day.'

export const SERVICE_NAMES = [
  'AI harness development',
  'Agentic system development',
  'AI systems & support',
  'Automation & integrations',
  'Ecommerce operations',
  'Research & intelligence',
  'Websites & custom software',
]

export const DEFAULT_SERVICE = 'Not sure yet'
export const BRIEF_SERVICES = [DEFAULT_SERVICE, ...SERVICE_NAMES]

export type ServiceTone = 'orange' | 'paper' | 'yellow' | 'ink' | 'sage' | 'blue' | 'peach'

export interface ServiceBand {
  title: string
  label: string
  tone: ServiceTone
  image: string
  imageAlt: string
  description: string
  example: string
  benefit: string
}

export const SERVICE_BANDS: ServiceBand[] = [
  {
    title: 'An assistant that actually knows your business.',
    label: 'AI assistants',
    tone: 'orange',
    image: '/images/service-icons/ai-assistants.webp',
    imageAlt: 'Glowing orange robot with a star on its chest, for AI assistants',
    description:
      'We connect your AI to your documents, tools and data, with clear limits on what it can see and do.',
    example: '“What’s our returns policy?” You get the answer, with a link to the doc it came from.',
    benefit: 'Stop digging through folders.',
  },
  {
    title: 'Hand off the whole job, not just one step.',
    label: 'AI agents',
    tone: 'paper',
    image: '/images/service-icons/ai-agents.webp',
    imageAlt: 'Hooded character working on a glowing tablet, for AI agents',
    description:
      'Agents that research, compare and prepare work across several steps, then bring it back for your sign-off.',
    example:
      'Compare three suppliers. The agent gathers the offers, lines them up, and writes the summary. You make the call.',
    benefit: 'Skip the prep and go straight to the decision.',
  },
  {
    title: 'Every reply drafted before you open the ticket.',
    label: 'Customer support',
    tone: 'yellow',
    image: '/images/service-icons/customer-support.webp',
    imageAlt: 'Cheerful character in a headset waving from a laptop, for customer support',
    description:
      'We read the question, pull the order and your policies, and draft the answer. Your team checks it and hits send.',
    example: 'A return request comes in. The order, the rule and a ready reply are already waiting.',
    benefit: 'Faster replies, and a person still approves every one.',
  },
  {
    title: 'Never copy-paste the same thing twice.',
    label: 'Workflow automation',
    tone: 'ink',
    image: '/images/service-icons/workflow-automation.webp',
    imageAlt: 'Character with a tablet tapping through a play, check and mail flow, for workflow automation',
    description:
      'We wire the tools you already use together so data moves on its own, with AI only where it actually helps.',
    example: 'A form is submitted, the lead lands in your CRM, and a follow-up task is assigned.',
    benefit: 'Less typing, and no dropped balls.',
  },
  {
    title: 'Your store’s back office, in one view.',
    label: 'Shopify & ecommerce',
    tone: 'sage',
    image: '/images/service-icons/shopify-ecommerce.webp',
    imageAlt: 'Lilac character with a Shopify bag and shopping cart cards, for Shopify and ecommerce',
    description: 'Orders, messages and stock issues together, built for Shopify and the tools around it.',
    example: 'A customer asks “where’s my order?”, and the message and the order sit side by side.',
    benefit: 'Your team always knows what needs attention next.',
  },
  {
    title: 'Answers, with the sources attached.',
    label: 'Research',
    tone: 'blue',
    image: '/images/service-icons/research.webp',
    imageAlt: 'Purple character with a magnifying glass and a report, for research',
    description:
      'Research helpers that pull from sources you trust and turn them into a clear, linked report.',
    example: 'See what your competitors offer and charge, in one comparison table.',
    benefit: 'Know what’s confirmed and what still needs a check.',
  },
  {
    title: 'Software shaped around how you work.',
    label: 'Websites & internal tools',
    tone: 'peach',
    image: '/images/service-icons/websites-internal-tools.webp',
    imageAlt: 'Character coding on a laptop beside browser and terminal windows, for websites and internal tools',
    description: 'Websites your customers enjoy, and internal tools your team actually uses.',
    example:
      'Jobs scattered across WhatsApp and spreadsheets become one board with every job, its owner and its next step.',
    benefit: 'One place to work, instead of ten.',
  },
]

export interface SystemExample {
  id: string
  type: string
  title: string
  description: string
  tags: string[]
  label: string
  detail: string
  body: string
  steps: string[]
}

export const SYSTEM_EXAMPLES: SystemExample[] = [
  {
    id: 'agents',
    type: 'AGENTIC SYSTEMS',
    title: 'A team of agents. One clear mission.',
    description:
      'A shared workspace where agents research, plan, and prepare deliverables—with visible progress and a person approving the next move.',
    tags: ['Agent orchestration', 'Shared context', 'Approval gates'],
    label: 'Agent workspace',
    detail: 'From a goal to a reviewed deliverable',
    body: 'Give a coordinated group of agents a focused brief. Each agent handles a defined part of the work, shares its findings, and leaves a trace of the tools and sources it used. Your team reviews the result before any external action.',
    steps: [
      'Define the goal, available tools, and boundaries.',
      'Delegate research, analysis, and drafting with shared context.',
      'Review the evidence and approve the final deliverable.',
    ],
  },
  {
    id: 'harness',
    type: 'AI HARNESSES + EVALUATION',
    title: 'The control room behind your AI.',
    description:
      'Connect tools, inspect execution traces, and test changes before release. A practical foundation for AI systems your team can understand and improve.',
    tags: ['MCP & tool access', 'Run traces', 'Evaluation suites'],
    label: 'Harness console',
    detail: 'Make model behavior visible and testable',
    body: 'The model is one part of an AI system. A harness manages its context, tool permissions, execution, and evaluations. This console brings those pieces together so developers can diagnose failures and compare changes against representative tasks.',
    steps: [
      'Connect approved tools and configure context and permissions.',
      'Inspect each model call, tool result, and recovery step.',
      'Run evaluation cases and review failures before release.',
    ],
  },
  {
    id: 'support',
    type: 'AI + ECOMMERCE',
    title: 'A calmer customer support desk.',
    description:
      'Customer context, searchable knowledge, and AI-assisted drafts in one workspace. Your team reviews the reply before anything goes out.',
    tags: ['Shopify context', 'AI-assisted replies', 'Human approval'],
    label: 'Support workspace',
    detail: 'A connected workspace for support teams',
    body: 'Support teams lose time switching between inboxes, order records, and policy documents. This system brings those pieces together, helping an agent understand a request and prepare a grounded response.',
    steps: [
      'Bring the conversation and order context into one view.',
      'Find relevant information in the business knowledge base.',
      'Prepare a reply for a person to review and send.',
    ],
  },
  {
    id: 'research',
    type: 'AUTOMATION + RESEARCH',
    title: 'From a hundred tabs to one clear signal.',
    description:
      'A research workflow that gathers updates, organizes the evidence, and gives you a clear place to review what deserves attention.',
    tags: ['Source collection', 'Structured research', 'Review dashboard'],
    label: 'Research workspace',
    detail: 'A clearer view of what matters',
    body: 'Useful information rarely arrives in one place. A research pipeline collects material from agreed sources and turns it into a structured queue, with references attached so the team can check the evidence.',
    steps: [
      'Collect updates from the sources that matter to the business.',
      'Organize findings with links back to the original material.',
      'Review and prioritize the next actions in a shared workspace.',
    ],
  },
  {
    id: 'commerce',
    type: 'ECOMMERCE OPERATIONS',
    title: 'Your store, minus the chaos.',
    description:
      'Orders, stock exceptions, and fulfilment tasks in one operational view. Give your team a clear queue of what needs attention next.',
    tags: ['Shopify integrations', 'Order context', 'Exception handling'],
    label: 'Store operations',
    detail: 'A shared queue for the work behind each order',
    body: 'Store operations span inventory, fulfilment, and customer communication. An operations workspace brings the relevant records together and highlights exceptions, so the team can resolve issues with the full context in view.',
    steps: [
      'Sync the agreed order and inventory information.',
      'Surface stock issues and fulfilment exceptions in a shared queue.',
      'Review the proposed resolution before updating connected systems.',
    ],
  },
  {
    id: 'workflow',
    type: 'AUTOMATION + INTEGRATIONS',
    title: 'One enquiry in. Every next step handled.',
    description:
      'Turn an incoming project brief into a structured record, a routed task, and a prepared follow-up—with retries and a clear history of each handoff.',
    tags: ['API integrations', 'Event workflows', 'Retries & alerts'],
    label: 'Workflow builder',
    detail: 'Reliable handoffs between the tools you use',
    body: 'A form submission should not begin a chain of copy-and-paste work. This workflow validates the input, updates the right record, and creates a task for the team. Failed steps stay visible and can be retried without repeating completed actions.',
    steps: [
      'Receive and validate the incoming enquiry.',
      'Update the CRM and assign a task to the right person.',
      'Prepare a follow-up for review and track each step.',
    ],
  },
]

export type Faq = [question: string, answer: string]

export const FAQS: Faq[] = [
  [
    'Do you have your own products?',
    'Yes. Explore our public projects in Selected work, including our research dashboard and photo editor. Building our own products keeps us sharp on yours.',
  ],
  [
    'Who do you work with?',
    'Founders, ecommerce brands, agencies and small teams. If you can name the task that slows you down, we’re a fit.',
  ],
  [
    'Do we need to know exactly what to build?',
    'No. Show us how things work today. We’ll map it, find the wins, and propose a focused first version.',
  ],
  [
    'How do I start a conversation?',
    `Email ${CONTACT_EMAIL} or fill in the brief on this page. Tell us the task, the tools you use, and the result you want.`,
  ],
  [
    'How much does a project cost?',
    'Every project is quoted up front, with the deliverables, milestones and a fixed price. No surprises.',
  ],
  [
    'Can you work with our existing tools?',
    'Almost always. If a tool has limits, we tell you before we propose anything.',
  ],
  [
    'How do you approach AI and business data?',
    'Your AI sees only what you allow, and anything sensitive needs a person’s approval. You set the rules.',
  ],
  [
    'What happens after launch?',
    'You get a full handover. We can also stay on for monitoring, fixes and improvements.',
  ],
  [
    'What is an AI harness, and how does it relate to agents?',
    'An AI harness is the software around a model that gives it context, connects its tools and manages how it runs. An agent uses that foundation to work through a task over several steps, and we build both with logs and approval points so your team stays in control.',
  ],
]

export const QUESTIONS_WIDGET_FAQS = [
  'Who do you work with?',
  'Do we need to know exactly what to build?',
  'Do you have your own products?',
]

export interface TeamMember {
  name: string
  role: string
  line: string
  initial: string
  portrait?: string
}

export const TEAM: TeamMember[] = [
  {
    name: 'Juthi',
    role: 'Product & delivery lead',
    line: 'Keeps scope tight and launches on time.',
    initial: 'J',
    portrait: '/images/team-juthi',
  },
  {
    name: 'Teddy',
    role: 'Design & engineering',
    line: 'Designs it, builds it, and sweats the details.',
    initial: 'T',
    portrait: '/images/team-teddy',
  },
  {
    name: 'Hossain',
    role: 'Growth & partnerships',
    line: 'Makes sure what we build gets found and used.',
    initial: 'H',
    portrait: '/images/team-hossain',
  },
]

export type ProcessStep = [title: string, text: string]

export const PROCESS_STEPS: ProcessStep[] = [
  ['Understand', 'We listen first: your goals, your tools, and what’s in the way.'],
  [
    'Make a plan',
    'We define the smallest version worth shipping, and put the scope and price in writing.',
  ],
  ['Build together', 'Weekly progress you can click through. You steer as it takes shape.'],
  ['Launch & hand over', 'We launch it, train your team, and hand over everything. It’s yours.'],
]

export const NAV_LINKS: [href: string, label: string][] = [
  ['#work', 'Work'],
  ['#services', 'Services'],
  ['#studio', 'Studio'],
  ['#faq', 'FAQ'],
]
