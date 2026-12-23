'use client'

import { AudioLines, Headset, Loader2, Mic, PhoneCall, PhoneOff, Send, X } from 'lucide-react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FlatInput } from '@/components/ui/FlatInput'
import { GlassCard } from '@/components/ui/GlassCard'
import { GoldCtaButton } from '@/components/ui/GoldCtaButton'
import { openThankYouModal } from '@/components/ui/ThankYouModal'
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { SITE_CONFIG } from '@/lib/constants/site'
import { buildWhatsAppLink } from '@/lib/utils'

const OPEN_VOICE_EVENT = 'aot:open-voice-agent'
const END_VOICE_EVENT = 'aot:end-voice-agent'
export const VOICE_STATUS_EVENT = 'aot:voice-status'

export type DograhCallStatus = 'idle' | 'connecting' | 'connected' | 'error'

/** Opens the Pilot Voice Counselor widget and optionally pre-fills a question. */
export function openPilotCounselorVoice(question?: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_VOICE_EVENT, { detail: { question } }))
  }
}

/** Ends an active Dograh voice conversation from any trigger. */
export function endPilotCounselorVoice(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(END_VOICE_EVENT))
  }
}

const DEFAULT_DOGRAH_EMBED_TOKEN = 'emb_wsKD5DmLnLEFr_knxHlwfmQff7-o8BOIwPxhsCCHXVk'

function getValidDograhToken(): string {
  const envToken = process.env.NEXT_PUBLIC_DOGRAH_AGENT_ID?.trim()
  if (envToken && envToken !== 'your-dograh-agent-id' && envToken.startsWith('emb_')) {
    return envToken
  }
  return DEFAULT_DOGRAH_EMBED_TOKEN
}

/**
 * PixelSquad-inspired bottom-right floating stack (Live Counselor pill + green WhatsApp FAB)
 * with conditional Dograh WebRTC script loading and fallback lead capture drawer.
 */
interface DograhWindowApi {
  init?: () => Promise<void>
  start?: () => Promise<void>
  stop?: () => void
  end?: () => void
  setContext?: (ctx: Record<string, unknown>) => void
  onCallStart?: (cb: () => void) => void
  onCallConnected?: (cb: () => void) => void
  onCallDisconnected?: (cb: () => void) => void
  onCallEnd?: (cb: () => void) => void
  onError?: (cb: (err: unknown) => void) => void
}

export default function DograhVoiceWidget() {
  const pathname = usePathname()
  const isHome = pathname === '/'
  const embedToken = getValidDograhToken()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [callStatus, setCallStatus] = useState<DograhCallStatus>('idle')
  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )
  const callStatusRef = useRef<DograhCallStatus>('idle')
  const startingRef = useRef(false)

  useEffect(() => {
    callStatusRef.current = callStatus
  }, [callStatus])

  useEffect(() => {
    if (!embedToken || typeof document === 'undefined') return

    const bindDograhCallbacks = () => {
      const api = (window as unknown as { DograhWidget?: DograhWindowApi }).DograhWidget
      if (!api) return
      api.onCallStart?.(() => setCallStatus('connecting'))
      api.onCallConnected?.(() => {
        startingRef.current = false
        setCallStatus('connected')
      })
      api.onCallDisconnected?.(() => {
        startingRef.current = false
        setCallStatus('idle')
      })
      api.onCallEnd?.(() => {
        startingRef.current = false
        setCallStatus('idle')
      })
      api.onError?.(() => {
        startingRef.current = false
        setCallStatus('idle')
      })
    }

    const existing = document.getElementById('dograh-widget')
    if (existing) {
      bindDograhCallbacks()
      return
    }

    const script = document.createElement('script')
    script.id = 'dograh-widget'
    script.src = `https://app.dograh.com/embed/dograh-widget.js?token=${encodeURIComponent(embedToken)}&environment=production&apiEndpoint=https://api.dograh.com`
    script.setAttribute(
      'data-dograh-context',
      JSON.stringify({
        page_url: window.location.href,
        today: new Date().toISOString().slice(0, 10),
      })
    )
    script.async = true
    script.onload = bindDograhCallbacks
    document.body.appendChild(script)

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script)
      }
    }
  }, [embedToken])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(VOICE_STATUS_EVENT, { detail: { status: callStatus } }))
  }, [callStatus])

  useEffect(() => {
    const onEnd = () => {
      const api = (window as unknown as { DograhWidget?: DograhWindowApi }).DograhWidget
      api?.end?.()
      api?.stop?.()
      setCallStatus('idle')
    }
    window.addEventListener(END_VOICE_EVENT, onEnd)
    return () => window.removeEventListener(END_VOICE_EVENT, onEnd)
  }, [])

  useEffect(() => {
    const handleOpen = async (event: Event) => {
      const custom = event as CustomEvent<{ question?: string }>
      const question = custom.detail?.question
      if (question) {
        setSelectedQuestion(question)
      }

      // Guard against rapid clicks or overlapping start calls while connecting/live
      if (
        startingRef.current ||
        callStatusRef.current === 'connecting' ||
        callStatusRef.current === 'connected'
      ) {
        return
      }

      const api = (window as unknown as { DograhWidget?: DograhWindowApi }).DograhWidget
      if (!api?.start) {
        return
      }

      startingRef.current = true
      try {
        setCallStatus('connecting')
        api.setContext?.({
          page_url: window.location.href,
          today: new Date().toISOString().slice(0, 10),
          ...(question ? { question } : {}),
        })
        await api.start()
      } catch {
        setCallStatus('idle')
      } finally {
        startingRef.current = false
      }
    }

    window.addEventListener(OPEN_VOICE_EVENT, handleOpen)
    return () => window.removeEventListener(OPEN_VOICE_EVENT, handleOpen)
  }, [embedToken])

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  async function handleQuickRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setFeedback(null)

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: name,
          whatsapp_number: whatsapp,
          interested_program: '1-on-1 Pilot Counseling',
          source: 'voice_counselor_widget',
          metadata: selectedQuestion ? { question: selectedQuestion } : {},
        }),
      })

      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'Please enter a valid name and 10-digit WhatsApp number.',
        })
      } else {
        const submittedName = name.trim()
        setName('')
        setWhatsapp('')
        setDrawerOpen(false)
        openThankYouModal({ name: submittedName, program: '1-on-1 Pilot Counseling' })
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Network error. Call +91 93106 70588 directly.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const whatsappUrl = buildWhatsAppLink(
    SITE_CONFIG.phoneE164,
    selectedQuestion
      ? `Hi Capt. Siya, my question: ${selectedQuestion}`
      : 'Hi Capt. Siya, I need guidance on DGCA Ground Classes & 2027 Scholarship.'
  )

  return (
    <>
      <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2.5 md:bottom-6 md:right-6">
        <div className={isHome ? 'lg:hidden' : undefined}>
          {callStatus === 'connecting' || callStatus === 'connected' ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-3 rounded-full border border-slate-900/15 bg-gradient-to-b from-white/90 via-white/70 to-slate-200/60 py-1.5 pl-2 pr-2 text-slate-900 shadow-[0_12px_30px_rgba(15,23,42,0.14),inset_0_1.5px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(255,255,255,0.7)] backdrop-blur-2xl"
            >
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/90 shadow-sm">
                <Image
                  src="/images/capt-siya.webp"
                  alt="Capt. Siya Live Voice"
                  width={36}
                  height={36}
                  className="h-full w-full object-cover object-top"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 h-2.5 w-2.5 animate-ping rounded-full bg-emerald-500"
                />
              </span>

              <div className="min-w-0 pr-1">
                <p className="text-xs font-extrabold text-slate-900">Capt. Siya</p>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                  {callStatus === 'connecting' ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin text-amber-600" aria-hidden="true" />
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
                      <AudioLines className="h-3.5 w-3.5 animate-pulse text-emerald-600" aria-hidden="true" />
                      <span>Calling • Live</span>
                    </>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={endPilotCounselorVoice}
                aria-label="End voice call with Capt. Siya"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-rose-300/60 bg-rose-600/90 px-3.5 text-xs font-extrabold text-white shadow-sm backdrop-blur-md transition hover:bg-rose-600"
              >
                <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>End</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openPilotCounselorVoice()}
              aria-label="Talk to Capt. Siya Live"
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full border border-slate-900/15 bg-gradient-to-b from-white/90 via-white/70 to-slate-200/60 py-1.5 pl-2 pr-4 text-left text-slate-900 shadow-[0_12px_30px_rgba(15,23,42,0.14),inset_0_1.5px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(255,255,255,0.7)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-0.5 hover:from-white/95 hover:to-slate-200/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/60"
            >
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/90 shadow-sm">
                <Image
                  src="/images/capt-siya.webp"
                  alt="Capt. Siya Pilot Counselor"
                  width={36}
                  height={36}
                  className="h-full w-full object-cover object-top"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500"
                />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <span>Talk to Capt. Siya</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                  <Mic className="h-3 w-3 text-slate-600" aria-hidden="true" />
                  <span>Live Counselor</span>
                </span>
              </span>
            </button>
          )}
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp with Aviators Of Tomorrow"
          className="hidden h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-white/80 bg-[#25D366] text-white shadow-[0_10px_25px_rgba(37,211,102,0.45)] transition-all duration-200 hover:scale-105 hover:bg-[#1EBE5D] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 md:inline-flex"
        >
          <WhatsAppIcon className="h-7 w-7" />
        </a>
      </div>

      {drawerOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="voice-counselor-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-4 backdrop-blur-sm sm:items-center"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDrawerOpen(false)
          }}
        >
          <GlassCard className="relative w-full max-w-md border-sky-400/40 bg-slate-950/95">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close Pilot Counselor panel"
              className="absolute right-3 top-3 inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-400/40 bg-sky-500/15 text-sky-300">
                <Headset className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 id="voice-counselor-title" className="text-lg font-extrabold text-white">
                  Capt. Siya • Pilot Counseling Desk
                </h2>
                <p className="text-xs font-medium text-emerald-300">
                  {embedToken
                    ? 'Voice Engine Connected • English & Hinglish'
                    : 'Direct Dwarka Counseling Desk • Instant Callback'}
                </p>
              </div>
            </div>

            {selectedQuestion ? (
              <div className="mt-4 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2.5 text-xs text-sky-100">
                <span className="font-bold text-amber-300">Selected Topic:</span>{' '}
                {selectedQuestion}
              </div>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-slate-200">
                Get instant guidance on DGCA 6-subject batches, ₹2,90,000 fee + Class XII
                scholarships, NIOS Non-PCM eligibility, and IndiGo / Air India / Akasa prep.
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3">
              <a
                href={`tel:${SITE_CONFIG.phoneE164}`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-3 text-sm font-bold text-white transition-colors hover:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <PhoneCall className="h-4 w-4 text-sky-300" aria-hidden="true" />
                <span>Call +91 93106</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 text-sm font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <WhatsAppIcon className="h-4 w-4 text-emerald-300" />
                <span>WhatsApp Desk</span>
              </a>
            </div>

            <form
              onSubmit={handleQuickRequest}
              className="mt-5 space-y-3 border-t border-slate-800 pt-4"
            >
              <FlatInput
                label="Your Full Name"
                placeholder="e.g. Rohit Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <FlatInput
                label="WhatsApp Number"
                type="tel"
                inputMode="numeric"
                placeholder="10-digit mobile number"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                required
              />
              {feedback ? (
                <p
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  className={
                    feedback.type === 'error'
                      ? 'text-xs font-semibold text-rose-300'
                      : 'text-xs font-semibold text-emerald-300'
                  }
                >
                  {feedback.text}
                </p>
              ) : !isHome ? (
          <button
            type="button"
            onClick={() => openPilotCounselorVoice()}
            aria-label="Talk to Capt. Siya Live"
            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full border border-white/30 bg-slate-900/75 py-1.5 pl-2 pr-4 text-left text-white shadow-[0_18px_45px_rgba(6,14,30,0.45)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-slate-900/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-amber-300/80">
              <Image
                src="/images/capt-siya.webp"
                alt="Capt. Siya Pilot Counselor"
                width={36}
                height={36}
                className="h-full w-full object-cover object-top"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-slate-950 bg-emerald-400"
              />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                <span>Talk to Capt. Siya</span>
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-200">
                <Mic className="h-3 w-3" aria-hidden="true" />
                <span>Live Counselor</span>
              </span>
            </span>
          </button>
        ) : null}
              <GoldCtaButton type="submit" fullWidth disabled={submitting} className="rounded-full">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Request Instant Pilot Callback</span>
                  </>
                )}
              </GoldCtaButton>
            </form>
          </GlassCard>
        </div>
      ) : null}
    </>
  )
}
