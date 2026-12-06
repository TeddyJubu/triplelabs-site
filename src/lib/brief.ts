import { BRIEF_SERVICES, DEFAULT_SERVICE } from '../content'

export interface Brief {
  name: string
  email: string
  service: string
  description: string
}

export type BriefField = keyof Brief

export class BriefInputError extends Error {
  field: BriefField

  constructor(field: BriefField, message: string) {
    super(message)
    this.field = field
    this.name = 'BriefInputError'
  }
}

const MAX_LENGTH: Record<Exclude<BriefField, 'service'>, number> = {
  name: 100,
  email: 254,
  description: 5000,
}

const ACCEPTED_FIELDS: BriefField[] = ['name', 'email', 'service', 'description']

// The WHATWG email syntax that type="email" checks, plus a dot in the domain so a bare host is rejected.
const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/

// Converts an internationalized domain to its ASCII (IDNA) form, so sales@bücher.de checks and sends as sales@xn--bcher-kva.de.
function asciiEmail(email: string) {
  const at = email.lastIndexOf('@')
  const domain = email.slice(at + 1)
  if (at < 1 || !/[^\x00-\x7f]/.test(domain) || /[\s/?#\\:@[\]%]/.test(domain)) return email
  try {
    return `${email.slice(0, at)}@${new URL(`http://${domain}`).hostname}`
  } catch {
    return email
  }
}

export function validateBrief(input: unknown): Brief {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error(
      'Provide an object containing email and description, with optional name and service.',
    )
  const values = input as Record<string, unknown>
  if (Object.keys(values).some((key) => !ACCEPTED_FIELDS.includes(key as BriefField)))
    throw new Error('Only name, email, service and description are accepted.')

  const read = (field: BriefField, fallback?: string) => {
    const value = values[field] === undefined ? fallback : values[field]
    if (typeof value !== 'string') throw new BriefInputError(field, `Provide ${field} as text.`)
    if (field !== 'service' && value.length > MAX_LENGTH[field])
      throw new BriefInputError(field, `Use at most ${MAX_LENGTH[field]} characters for ${field}.`)
    return value.trim()
  }

  const brief: Brief = {
    name: read('name', ''),
    email: read('email'),
    service: read('service', DEFAULT_SERVICE),
    description: read('description'),
  }

  if (brief.name.length > 100 || /[\r\n\x00-\x1f]/.test(brief.name))
    throw new BriefInputError('name', 'Use a name of at most 100 characters, without line breaks.')
  brief.email = asciiEmail(brief.email)
  if (brief.email.length > 254 || !EMAIL_PATTERN.test(brief.email))
    throw new BriefInputError('email', 'Enter a valid email address of at most 254 characters.')
  if (!BRIEF_SERVICES.includes(brief.service))
    throw new BriefInputError('service', 'Choose one of the listed services, or Not sure yet.')
  if (brief.description.length < 10 || brief.description.length > 5000 || /\x00/.test(brief.description))
    throw new BriefInputError(
      'description',
      'Describe your project in 10 to 5000 characters, excluding spaces at the beginning and end.',
    )
  return brief
}

export function formatBrief(brief: Brief) {
  return `Triple Labs — Project enquiry

${brief.name ? `Name: ${brief.name}\n` : ''}Email: ${brief.email}
Project: ${brief.service}

${brief.description}`
}
