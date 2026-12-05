import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type Ref } from 'react'
import {
  DEFAULT_SERVICE,
  FORMSUBMIT_ACTION,
  FORMSUBMIT_PRIVACY_URL,
  MAILTO,
  SERVICE_NAMES,
} from '../content'
import { BriefInputError, formatBrief, validateBrief, type Brief, type BriefField } from '../lib/brief'
import type { BriefDraft, BriefStatus } from '../lib/webmcp'
import { Modal } from './Modal'

export interface BriefController {
  status(): BriefStatus
  prepare(brief: Brief): BriefDraft
}

type SendStatus = 'ready' | 'sending' | 'error' | 'uncertain'

interface BriefFields extends Brief {
  website: string
}

const EMPTY_FIELDS: BriefFields = {
  name: '',
  email: '',
  service: DEFAULT_SERVICE,
  description: '',
  website: '',
}

const FIELD_ERROR_ID = 'brief-field-error'

export function BriefModal({ onClose, controller }: { onClose: () => void; controller: Ref<BriefController> }) {
  const [brief, setBrief] = useState('')
  const [fields, setFields] = useState<BriefFields>(EMPTY_FIELDS)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [errorField, setErrorField] = useState<BriefField | null>(null)
  const [sendStatus, setSendStatus] = useState<SendStatus>('ready')
  const [requestId, setRequestId] = useState('')
  const sendingRef = useRef(false)
  const sendFormRef = useRef<HTMLFormElement>(null)
  const editFormRef = useRef<HTMLFormElement>(null)

  useImperativeHandle(controller, () => ({
    status: () => (sendStatus === 'sending' ? 'sending' : brief ? 'review' : 'editing'),
    prepare(input) {
      if (sendStatus === 'sending' || sendStatus === 'uncertain')
        throw new Error(
          'This enquiry has entered the sending flow. Finish or close it before preparing another brief.',
        )
      const formatted = formatBrief(input)
      if (brief === formatted) return { status: 'draft_ready', sent: false, brief }
      const current = editFormRef.current ? new FormData(editFormRef.current) : null
      const hasDraft =
        current &&
        (['name', 'email', 'description', 'website'].some((key) => String(current.get(key) ?? '').trim()) ||
          current.get('service') !== DEFAULT_SERVICE)
      if (brief || hasDraft)
        throw new Error(
          'A different enquiry is already open. Edit it in the visible form or close it before preparing a new draft.',
        )
      showReview({ ...input, website: '' })
      return { status: 'draft_ready', sent: false, brief: formatted }
    },
  }))

  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted || sendStatus !== 'sending') return
      sendingRef.current = false
      setSendStatus('uncertain')
      setError(
        'You returned from the verification page. If you completed sending, your enquiry may already be on its way. You can copy your brief or contact us below.',
      )
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [sendStatus])

  function showReview(next: BriefFields) {
    setFields(next)
    setRequestId(crypto.randomUUID())
    setError('')
    setErrorField(null)
    setSendStatus('ready')
    setCopied(false)
    setBrief(formatBrief(next))
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      const valid = validateBrief({
        name: data.get('name'),
        email: data.get('email'),
        service: data.get('service'),
        description: data.get('description'),
      })
      showReview({ ...valid, website: String(data.get('website') ?? '') })
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Please check your enquiry details.'
      setError(message)
      if (caught instanceof BriefInputError) {
        setErrorField(caught.field)
        const input = event.currentTarget.elements.namedItem(caught.field) as HTMLInputElement
        input.setCustomValidity(message)
        input.reportValidity()
      }
    }
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sendingRef.current || sendStatus === 'uncertain') return
    try {
      validateBrief({
        name: fields.name,
        email: fields.email,
        service: fields.service,
        description: fields.description,
      })
    } catch (caught) {
      setSendStatus('error')
      setError(caught instanceof Error ? caught.message : 'Please check your enquiry details.')
      return
    }
    sendingRef.current = true
    setSendStatus('sending')
    setError('')
    try {
      sendFormRef.current?.submit()
    } catch {
      setSendStatus('error')
      setError(
        'The sending page could not be opened. Your enquiry has not been sent. Please try again or use the contact link below.',
      )
    } finally {
      sendingRef.current = false
    }
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief)
      setCopied(true)
    } catch {
      setError('Clipboard access is unavailable. Select and copy the brief below.')
    }
  }

  const sending = sendStatus === 'sending'
  const describedBy = (field: BriefField) => (errorField === field ? FIELD_ERROR_ID : undefined)

  return (
    <Modal title={brief ? 'Review your enquiry.' : 'Start with the problem.'} onClose={onClose} busy={sending}>
      {brief ? (
        <div className="brief-result" aria-busy={sending}>
          <p role="status" aria-live="polite">
            {sending
              ? 'Opening FormSubmit’s verification page. Complete its check to send your enquiry.'
              : sendStatus === 'uncertain'
                ? 'Delivery is unconfirmed. Your brief is still available below.'
                : 'Check your details, then continue to FormSubmit to verify and send your enquiry to our team.'}
          </p>
          <pre tabIndex={0}>{brief}</pre>
          <div className="flex flex-wrap gap-3">
            {sendStatus !== 'uncertain' && (
              <form ref={sendFormRef} action={FORMSUBMIT_ACTION} method="POST" onSubmit={send}>
                <input type="hidden" name="name" value={fields.name || 'Not provided'} />
                <input type="hidden" name="email" value={fields.email} />
                <input type="hidden" name="service" value={fields.service} />
                <input type="hidden" name="message" value={fields.description} />
                <input type="hidden" name="reference" value={requestId} />
                <input type="hidden" name="_subject" value="Triple Labs — New project enquiry" />
                <input type="hidden" name="_template" value="table" />
                <input type="hidden" name="_url" value="https://triplelabs.dev/" />
                <input type="hidden" name="_next" value="https://triplelabs.dev/?enquiry=submitted" />
                <input type="hidden" name="_honey" value={fields.website} />
                <button className="button button-orange" type="submit" disabled={sending}>
                  {sending ? 'Opening verification…' : 'Continue to verification'}
                </button>
              </form>
            )}
            <button className="button button-dark" onClick={copyBrief} disabled={sending}>
              {copied ? <CheckIcon /> : <CopyIcon />}
              {copied ? 'Copied to clipboard' : 'Copy brief'}
            </button>
          </div>
          {error && (
            <p className="brief-error" role="alert">
              {error}
            </p>
          )}
          {!sending && (
            <div className="brief-contact-links">
              <a
                className="text-link"
                href={`${MAILTO}?subject=${encodeURIComponent('Triple Labs — Project enquiry')}&body=${encodeURIComponent(brief)}`}
              >
                Email this brief
              </a>
            </div>
          )}
          {(sendStatus === 'ready' || sendStatus === 'error') && (
            <button
              className="text-link"
              onClick={() => {
                setBrief('')
                setError('')
              }}
            >
              Edit enquiry <ArrowLeftIcon />
            </button>
          )}
          <p className="form-note">
            A verification step on FormSubmit completes sending. Delivery is handled by{' '}
            <a href={FORMSUBMIT_PRIVACY_URL} target="_blank" rel="noreferrer">
              FormSubmit
            </a>
            , which retains submissions for 30 days. Please don’t include passwords or sensitive information.
          </p>
        </div>
      ) : (
        <>
          <p className="modal-description">
            Describe what you want to improve. You can review your brief before sending it to our team.
          </p>
          <form
            ref={editFormRef}
            onSubmit={review}
            className="brief-form"
            onInput={(event) => {
              const target = event.target as HTMLInputElement
              target.setCustomValidity?.('')
              setError('')
              setErrorField(null)
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <label>
                Your name (optional)
                <input
                  name="name"
                  aria-invalid={errorField === 'name'}
                  aria-describedby={describedBy('name')}
                  autoComplete="name"
                  placeholder="Your name"
                  maxLength={100}
                  defaultValue={fields.name}
                />
              </label>
              <label>
                Email address
                <input
                  name="email"
                  aria-invalid={errorField === 'email'}
                  aria-describedby={describedBy('email')}
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  maxLength={254}
                  required
                  defaultValue={fields.email}
                />
              </label>
            </div>
            <div className="brief-honeypot" aria-hidden="true">
              <label>
                Leave this field empty
                <input name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
              </label>
            </div>
            <label>
              What can we help with?
              <select
                name="service"
                aria-invalid={errorField === 'service'}
                aria-describedby={describedBy('service')}
                defaultValue={fields.service}
              >
                <option>{DEFAULT_SERVICE}</option>
                {SERVICE_NAMES.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              What would you like to improve?
              <textarea
                name="description"
                rows={4}
                placeholder="Which task takes too much time? What tools do you use, and what would a better result look like?"
                required
                minLength={10}
                maxLength={5000}
                defaultValue={fields.description}
                aria-describedby={describedBy('description')}
                aria-invalid={errorField === 'description'}
                onInput={(event) => {
                  event.currentTarget.setCustomValidity('')
                  setError('')
                }}
              />
            </label>
            {error && (
              <p id={FIELD_ERROR_ID} className="brief-error" role="alert">
                {error}
              </p>
            )}
            <button className="button button-orange w-full" type="submit">
              Review enquiry <ArrowRightIcon />
            </button>
            <p className="form-note">
              When you send, your details go to Triple Labs through{' '}
              <a href={FORMSUBMIT_PRIVACY_URL} target="_blank" rel="noreferrer">
                FormSubmit
              </a>
              , which retains submissions for 30 days. Our site keeps anti-spam and submission-attempt identifiers,
              not your brief contents. Don’t include passwords or sensitive information.
            </p>
          </form>
        </>
      )}
    </Modal>
  )
}
