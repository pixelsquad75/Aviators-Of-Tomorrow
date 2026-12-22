'use client'

import {
  Clock,
  Headset,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { ProgramActionButtons } from '@/components/ui/ProgramActionButtons'
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { VOICE_STATUS_EVENT, type DograhCallStatus } from '@/components/voice/DograhVoiceWidget'
import { SITE_CONFIG } from '@/lib/constants/site'
import { useSectionVisibility } from '@/lib/hooks/useSectionVisibility'
import { buildWhatsAppLink } from '@/lib/utils'
import type { AviationProgram } from '@/types/aviation'

interface ProgramHeroSectionProps {
  program: AviationProgram
  desktopVideoSrc?: string
  desktopPosterSrc?: string
  mobileVideoSrc?: string
  mobilePosterSrc?: string
}

/**
 * Program detail Hero section mirroring the homepage HeroSection layout:
 * light editorial column, centered desktop/mobile video stage with 4-sided white vignette,
 * floating right highlights & voice counselor card, and bottom career guidance bar.
 */
export function ProgramHeroSection({
  program,
  desktopVideoSrc = '/videos/aot-hero.mp4',
  desktopPosterSrc = '/videos/aot-hero-poster.webp',
  mobileVideoSrc = '/videos/aot-hero-mobile.mp4',
  mobilePosterSrc = '/videos/aot-hero-mobile-poster.webp',
}: ProgramHeroSectionProps) {
  const { ref: sectionRef, isVisible } = useSectionVisibility<HTMLElement>(0.2)
  const desktopVideoRef = useRef<HTMLVideoElement>(null)
  const mobileVideoRef = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const [voiceActive, setVoiceActive] = useState(false)

  useEffect(() => {
    const onStatus = (event: Event) => {
      const status = (event as CustomEvent<{ status?: DograhCallStatus }>).detail?.status
      if (!status) return
      const activeCall = status === 'connecting' || status === 'connected'
      setVoiceActive(activeCall)
      if (activeCall) {
        setMuted(true)
        if (desktopVideoRef.current) {
          desktopVideoRef.current.muted = true
          desktopVideoRef.current.pause()
        }
        if (mobileVideoRef.current) {
          mobileVideoRef.current.muted = true
          mobileVideoRef.current.pause()
        }
      }
    }
    window.addEventListener(VOICE_STATUS_EVENT, onStatus)
    return () => window.removeEventListener(VOICE_STATUS_EVENT, onStatus)
  }, [])

  const syncSingleActiveVideo = useCallback(
    (nextMuted: boolean) => {
      if (typeof window === 'undefined') return
      const isDesktop = window.matchMedia('(min-width: 1024px)').matches
      const active = isDesktop ? desktopVideoRef.current : mobileVideoRef.current
      const inactive = isDesktop ? mobileVideoRef.current : desktopVideoRef.current

      if (inactive) {
        inactive.muted = true
        inactive.pause()
      }
      if (active) {
        active.muted = voiceActive ? true : nextMuted
        if (!isVisible || voiceActive) {
          active.pause()
        } else if (active.paused) {
          active.play().catch(() => undefined)
        }
      }
    },
    [isVisible, voiceActive]
  )

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    syncSingleActiveVideo(muted)

    const onViewportChange = () => syncSingleActiveVideo(muted)
    const onOtherVideoUnmuted = (e: Event) => {
      const source = (e as CustomEvent<string>).detail
      if (source !== 'program-hero') {
        setMuted(true)
        syncSingleActiveVideo(true)
      }
    }

    mediaQuery.addEventListener('change', onViewportChange)
    window.addEventListener('aot:video-unmute', onOtherVideoUnmuted)
    return () => {
      mediaQuery.removeEventListener('change', onViewportChange)
      window.removeEventListener('aot:video-unmute', onOtherVideoUnmuted)
    }
  }, [muted, syncSingleActiveVideo])

  function toggleMute() {
    const nextMuted = !muted
    setMuted(nextMuted)
    syncSingleActiveVideo(nextMuted)
    if (!nextMuted) {
      window.dispatchEvent(new CustomEvent('aot:video-unmute', { detail: 'program-hero' }))
    }
  }

  function replayVideos() {
    if (typeof window === 'undefined') return
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches
    const active = isDesktop ? desktopVideoRef.current : mobileVideoRef.current
    const inactive = isDesktop ? mobileVideoRef.current : desktopVideoRef.current

    if (inactive) {
      inactive.muted = true
      inactive.pause()
    }
    if (active) {
      active.currentTime = 0
      active.muted = muted
      active.play().catch(() => undefined)
    }
  }

  const whatsappUrl = buildWhatsAppLink(
    SITE_CONFIG.phoneE164,
    `Hi Aviators Of Tomorrow, I need pilot career guidance for ${program.title} & 2027 Scholarship.`
  )

  const titleWords = program.title.trim().split(/\s+/)
  const leadTitle = titleWords.slice(0, -2).join(' ')
  const accentTitle = titleWords.slice(-2).join(' ')

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-white lg:min-h-[720px]">
      {/* Right-Aligned Background Video Stage (10% top, bottom, left & right white fade) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[130px] top-[24px] z-10 hidden overflow-hidden lg:flex lg:items-end lg:justify-end lg:pr-6 xl:pr-10">
        <div className="relative aspect-video h-full max-w-[78%] overflow-hidden">
          <video
            ref={desktopVideoRef}
            src={desktopVideoSrc}
            poster={desktopPosterSrc}
            autoPlay
            loop
            muted={muted}
            playsInline
            preload="metadata"
            onPlay={() => syncSingleActiveVideo(muted)}
            className="h-full w-full object-contain object-bottom"
          >
            <track kind="captions" src="/videos/aot-hero.vtt" srcLang="en" label="Captions" />
          </video>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'linear-gradient(to bottom, #ffffff 0%, rgba(255,255,255,0.68) 4%, rgba(255,255,255,0.22) 7.5%, rgba(255,255,255,0) 10%), linear-gradient(to top, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.35) 1.5%, rgba(255,255,255,0) 4%), linear-gradient(to right, #ffffff 0%, rgba(255,255,255,0.68) 4%, rgba(255,255,255,0.22) 7.5%, rgba(255,255,255,0) 10%), linear-gradient(to left, #ffffff 0%, rgba(255,255,255,0.68) 4%, rgba(255,255,255,0.22) 7.5%, rgba(255,255,255,0) 10%)',
            }}
          />
        </div>
      </div>

      {/* Desktop Mute & Replay Controls above grid (z-30 so header mega-menu backdrop blurs them) */}
      <div className="pointer-events-auto absolute bottom-[142px] right-[calc(26%+150px)] z-[35] hidden items-center gap-2.5 lg:flex">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute video' : 'Mute video'}
          className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/75 px-4 text-xs font-bold text-white shadow-lg backdrop-blur-md transition-colors hover:bg-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-sky-300" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          )}
          <span>{muted ? 'Unmute' : 'Mute'}</span>
        </button>

        <button
          type="button"
          onClick={replayVideos}
          aria-label="Replay video"
          className="inline-flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/75 px-4 text-xs font-bold text-white shadow-lg backdrop-blur-md transition-colors hover:bg-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <RotateCcw className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <span>Replay</span>
        </button>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_20%,rgba(14,165,233,0.10),rgba(245,158,11,0.04)_40%,transparent_72%)] lg:hidden"
      />

      <div className="relative mx-auto max-w-[1480px] px-4 pb-10 pt-20 sm:px-6 md:pt-24 lg:px-8 lg:pb-10 lg:pt-[108px]">

        <Breadcrumbs
          tone="light"
          className="relative z-30 mb-1"
          items={[
            { name: 'Home', path: '/' },
            { name: 'Programs', path: '/programs' },
            { name: program.shortTitle, path: program.path },
          ]}
        />

        <div className="relative z-30 grid items-center gap-8 lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div className="relative z-30 min-w-0 space-y-5 lg:col-span-6">
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-hero-pill px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.03em] text-cockpit-navy sm:px-4 sm:text-xs sm:tracking-[0.04em]">
              <span>{program.examTarget}</span>
              <span aria-hidden="true">•</span>
              <span>{SITE_CONFIG.stats.passRate} SUCCESS TRACK</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-[-0.02em] text-cockpit-navy sm:text-5xl">
              {leadTitle ? `${leadTitle} ` : ''}
              <span className="aot-hero-headline-gradient inline-block cursor-default bg-[length:200%_100%] bg-left bg-clip-text text-transparent transition-[background-position] duration-700 ease-out hover:bg-right">
                {accentTitle}
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg">
              {program.directAnswer}
            </p>

            {/* Mobile Video Stage */}
            <div className="relative -mx-4 aspect-[720/590] overflow-hidden sm:mx-0 sm:rounded-2xl lg:hidden">
              <video
                ref={mobileVideoRef}
                src={mobileVideoSrc}
                poster={mobilePosterSrc}
                autoPlay
                loop
                muted={muted}
                playsInline
                preload="auto"
                onPlay={() => syncSingleActiveVideo(muted)}
                className="h-full w-full object-cover object-bottom"
              >
                <track kind="captions" src="/videos/aot-hero.vtt" srcLang="en" label="Captions" />
              </video>
              <div className="absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
                <button
                  type="button"
                  onClick={replayVideos}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/75 px-3.5 text-xs font-bold text-white backdrop-blur-md"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/75 px-3.5 text-xs font-bold text-white backdrop-blur-md"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  )}
                  <span>{muted ? 'Unmute' : 'Mute'}</span>
                </button>
              </div>
            </div>

            {/* 2 Key Program Specs Strip */}
            <div className="grid max-w-md grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-sky-800">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Duration</span>
                </div>
                <p className="mt-1 text-sm font-extrabold text-cockpit-navy">{program.duration}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-800">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Batch Cap</span>
                </div>
                <p className="mt-1 text-sm font-extrabold text-cockpit-navy">
                  {SITE_CONFIG.stats.batchSize}
                </p>
              </div>
            </div>

            {/* Dual/Triple Pill CTAs */}
            <ProgramActionButtons
              tone="light"
              programName={program.title}
              voiceQuestion={`Tell me about ${program.title}, batch dates, and Class XII scholarship eligibility.`}
            />
          </div>
        </div>

        {/* Career Guidance Anchor Bar Directly Beneath Hero */}
        <div className="relative z-20 mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-md sm:flex-row sm:items-center sm:px-6 lg:mt-10">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-800">
              <Headset className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-cockpit-navy sm:text-base">
                Need {program.shortTitle} Guidance?
              </p>
              <p className="text-xs text-slate-700 sm:text-sm">
                Speak to our Dwarka Sector 7 counselors for 12th eligibility, Class 2 Medicals &amp;
                scholarship slabs.
              </p>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cockpit-navy to-aviation-sky px-6 text-sm font-bold text-white shadow-md transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/60 sm:w-auto"
          >
            <span>Talk to Counselor</span>
            <WhatsAppIcon className="h-4 w-4 text-emerald-300" />
          </a>
        </div>
      </div>
    </section>
  )
}
