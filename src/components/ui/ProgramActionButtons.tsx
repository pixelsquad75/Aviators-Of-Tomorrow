'use client'

import { ArrowRight } from 'lucide-react'
import { openDemoBookingModal } from '@/components/ui/DemoBookingModal'
import { GoldCtaButton } from '@/components/ui/GoldCtaButton'
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { SITE_CONFIG } from '@/lib/constants/site'
import { buildWhatsAppLink, cn } from '@/lib/utils'

interface ProgramActionButtonsProps {
  programName?: string
  voiceQuestion?: string
  whatsappMessage?: string
  tone?: 'dark' | 'light'
  className?: string
}

/** Shared client CTA strip connecting Server Component pages to Demo Modal and WhatsApp. */
export function ProgramActionButtons({
  programName,
  whatsappMessage,
  tone = 'dark',
  className,
}: ProgramActionButtonsProps) {
  const isDark = tone === 'dark'
  const waUrl = buildWhatsAppLink(
    SITE_CONFIG.phoneE164,
    whatsappMessage ??
      `Hi Aviators Of Tomorrow, I want complete batch schedule & Class XII scholarship details${
        programName ? ` for ${programName}` : ''
      }.`
  )

  return (
    <div className={cn('flex flex-col flex-wrap gap-3 sm:flex-row sm:items-center', className)}>
      <GoldCtaButton
        type="button"
        onClick={() => openDemoBookingModal(programName)}
        size="lg"
        className="rounded-full px-7"
      >
        <span>Book Free Demo</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </GoldCtaButton>

      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border px-5 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400',
          isDark
            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
            : 'border-emerald-600/30 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
        )}
      >
        <WhatsAppIcon className={cn('h-4 w-4', isDark ? 'text-emerald-300' : 'text-[#16A34A]')} />
        <span>WhatsApp Counselor</span>
      </a>
    </div>
  )
}
