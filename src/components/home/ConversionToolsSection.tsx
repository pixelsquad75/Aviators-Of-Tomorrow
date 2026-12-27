'use client'

import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Play,
  Send,
  Target,
} from 'lucide-react'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { openDemoBookingModal } from '@/components/ui/DemoBookingModal'
import { FlatInput } from '@/components/ui/FlatInput'
import { GoldCtaButton } from '@/components/ui/GoldCtaButton'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { openThankYouModal } from '@/components/ui/ThankYouModal'
import { SITE_CONFIG } from '@/lib/constants/site'
import { formatINR } from '@/lib/utils'
import type { EducationLevel } from '@/types/aviation'

interface MockQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

const MOCK_BANK: Record<'Air Navigation' | 'Aviation Meteorology' | 'Air Regulations', MockQuestion[]> = {
  'Air Navigation': [
    {
      id: 'nav-1',
      prompt: '1 Nautical Mile is equal to how many kilometers?',
      options: ['1.609 km', '1.852 km', '2.050 km', '1.500 km'],
      correctIndex: 1,
      explanation: 'One international nautical mile equals exactly 1.852 kilometers (6,076 ft).',
    },
    {
      id: 'nav-2',
      prompt: 'Using the 1-in-60 rule, a 3° track error over 60 NM produces what cross-track offset?',
      options: ['1.5 NM', '3 NM', '6 NM', '10 NM'],
      correctIndex: 1,
      explanation: 'At 60 NM, 1° equals 1 NM off track; therefore 3° error produces a 3 NM offset.',
    },
    {
      id: 'nav-3',
      prompt: 'Which radio navigation aid operates in the VHF band (108.00 – 117.95 MHz)?',
      options: ['NDB', 'VOR', 'HF ADF', 'LORAN'],
      correctIndex: 1,
      explanation: 'VOR operates on VHF frequencies between 108.00 and 117.95 MHz.',
    },
  ],
  'Aviation Meteorology': [
    {
      id: 'met-1',
      prompt: 'What is the standard ISA sea-level pressure and temperature?',
      options: ['1013.25 hPa & 15°C', '1000 hPa & 20°C', '1020 hPa & 10°C', '1013.25 hPa & 25°C'],
      correctIndex: 0,
      explanation: 'ICAO ISA defines MSL pressure as 1013.25 hPa and temperature as +15°C.',
    },
    {
      id: 'met-2',
      prompt: 'In a METAR report, what does the code "TSRA" indicate?',
      options: ['Light mist', 'Thunderstorm with rain', 'Freezing drizzle', 'Scattered clouds'],
      correctIndex: 1,
      explanation: 'TS stands for Thunderstorm and RA denotes Rain.',
    },
    {
      id: 'met-3',
      prompt: 'When flying from a High pressure area to a Low pressure area without adjusting altimeter, true altitude:',
      options: ['Increases', 'Is lower than indicated', 'Remains constant', 'Doubles'],
      correctIndex: 1,
      explanation: 'High to Low, look out below — true altitude is lower than indicated altitude.',
    },
  ],
  'Air Regulations': [
    {
      id: 'reg-1',
      prompt: 'What is the minimum passing score required in each DGCA CPL theory exam?',
      options: ['50%', '60%', '70%', '75%'],
      correctIndex: 2,
      explanation: 'DGCA requires a minimum of 70% marks in each individual theory subject.',
    },
    {
      id: 'reg-2',
      prompt: 'When two aircraft are approaching head-on at approximately the same level, each shall:',
      options: ['Alter heading to the left', 'Alter heading to the right', 'Climb immediately', 'Maintain course'],
      correctIndex: 1,
      explanation: 'Per ICAO Rules of the Air, both aircraft must alter heading to the right.',
    },
    {
      id: 'reg-3',
      prompt: 'Which ICAO Annex specifically covers Personnel Licensing (CPL / ATPL)?',
      options: ['Annex 1', 'Annex 2', 'Annex 6', 'Annex 8'],
      correctIndex: 0,
      explanation: 'ICAO Annex 1 governs Personnel Licensing across member states.',
    },
  ],
}

export type ConversionToolMode = 'all' | 'quiz' | 'calculator' | 'mock'

/**
 * Phase 3 Interactive Conversion Suite:
 * 60-Sec Eligibility Quiz + Scholarship & CPL Cost Calculator + Live DGCA Mock Test Simulator.
 */
export function ConversionToolsSection({
  focusTool = 'all',
  embedded = false,
}: {
  focusTool?: ConversionToolMode
  embedded?: boolean
} = {}) {
  const showQuiz = focusTool === 'all' || focusTool === 'quiz'
  const showCalculator = focusTool === 'all' || focusTool === 'calculator'
  const showMock = focusTool === 'all' || focusTool === 'mock'
  // 1. Eligibility Quiz State
  const [quizStep, setQuizStep] = useState<1 | 2 | 3>(1)
  const [eduLevel, setEduLevel] = useState<EducationLevel>('12th_PCM')
  const [targetProgram, setTargetProgram] = useState('DGCA CPL Ground Classes')
  const [quizName, setQuizName] = useState('')
  const [quizPhone, setQuizPhone] = useState('')
  const [quizSubmitting, setQuizSubmitting] = useState(false)
  const [quizResult, setQuizResult] = useState<{ ok: boolean; msg: string } | null>(null)

  // 2. Cost & Scholarship Calculator State
  const [marksBand, setMarksBand] = useState<0 | 1 | 2 | 3 | 4>(0)
  const [flyingTrack, setFlyingTrack] = useState<'india' | 'abroad'>('india')

  // 3. DGCA Mock Test Simulator State
  const [subject, setSubject] = useState<keyof typeof MOCK_BANK>('Air Navigation')
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [mockSubmitting, setMockSubmitting] = useState(false)
  const [mockScoreReport, setMockScoreReport] = useState<{
    score: number
    total: number
    percentage: number
  } | null>(null)

  async function submitEligibilityQuiz(e: FormEvent) {
    e.preventDefault()
    setQuizSubmitting(true)
    setQuizResult(null)
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: quizName,
          whatsapp_number: quizPhone,
          education_level: eduLevel,
          interested_program: targetProgram,
          source: 'eligibility_quiz',
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setQuizResult({ ok: false, msg: json.error || 'Please check name & 10-digit WhatsApp number.' })
      } else {
        const submittedName = quizName.trim()
        setQuizName('')
        setQuizPhone('')
        openThankYouModal({ name: submittedName, program: targetProgram })
      }
    } catch {
      setQuizResult({ ok: false, msg: 'Network error. Please call +91 93106 70588.' })
    } finally {
      setQuizSubmitting(false)
    }
  }

  const scholarshipTiers = [...SITE_CONFIG.scholarship.tiers]
  const scholarshipTier =
    marksBand < scholarshipTiers.length ? scholarshipTiers[marksBand] : null
  const groundFee = scholarshipTier
    ? scholarshipTier.netFeeInr
    : SITE_CONFIG.scholarship.baseFeeInr
  const flyingEstimate = flyingTrack === 'india' ? 4800000 : 4800000
  const totalBudget = groundFee + flyingEstimate

  const questions = MOCK_BANK[subject]

  async function submitMockTest() {
    setMockSubmitting(true)
    let score = 0
    const answerPayload = questions.map((q) => {
      const selected = answers[q.id] ?? -1
      const isCorrect = selected === q.correctIndex
      if (isCorrect) score += 1
      return { questionId: q.id, selectedIndex: selected, isCorrect }
    })

    try {
      await fetch('/api/mock-tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          score,
          total_questions: questions.length,
          answers: answerPayload,
        }),
      })
    } catch {
      // Score still renders cleanly locally even if offline
    } finally {
      setMockScoreReport({
        score,
        total: questions.length,
        percentage: Math.round((score / questions.length) * 100),
      })
      setMockSubmitting(false)
    }
  }

  const cardsGrid = (
    <div
      className={
        embedded
          ? 'grid gap-4'
          : focusTool === 'all'
            ? 'grid gap-6 lg:grid-cols-3'
            : 'mx-auto grid max-w-2xl gap-6'
      }
    >
          {/* 1. 60-Second Eligibility Quiz */}
          {showQuiz ? (
          <div
            id="eligibility-quiz"
            className="scroll-mt-24 flex flex-col justify-between rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.09)] transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_18px_44px_-14px_rgba(10,25,47,0.12)] sm:p-6"
          >
            <div>
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#D4E4FC] bg-[#EAF2FE]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1565D8] text-white shadow-sm">
                    <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#13429E]">
                    Step {quizStep} of 3
                  </p>
                  <h3 className="text-[17px] font-extrabold tracking-tight text-cockpit-navy sm:text-[18px]">
                    60 - Sec Eligibility Quiz
                  </h3>
                </div>
              </div>

              {quizStep === 1 ? (
                <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Academic qualification">
                  <p className="text-[15px] font-bold text-[#0F172A]">
                    1. What is your current academic qualification?
                  </p>
                  {(
                    [
                      ['12th_PCM', '12th Passed / Appearing (PCM)'],
                      ['12th_Non_PCM', '12th Commerce / Arts (Non - PCM)'],
                      ['Graduate', 'Graduate / Engineering'],
                      ['10th', 'Class 10th / Planning Ahead'],
                    ] as const
                  ).map(([val, label]) => {
                    const selected = eduLevel === val
                    return (
                      <button
                        key={val}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setEduLevel(val)}
                        className={`flex min-h-[50px] w-full items-center gap-3.5 rounded-xl border px-4 text-left text-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 ${
                          selected
                            ? 'border-[#1D63D0] bg-[#E8F1FD] font-semibold text-[#0F172A] shadow-[0_1px_4px_rgba(29,99,208,0.12)]'
                            : 'border-slate-200 bg-white font-medium text-[#0F172A] hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? 'border-[#1565D8] bg-[#1565D8] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                        </span>
                        <span>{label}</span>
                      </button>
                    )
                  })}
                </div>
              ) : null}

              {quizStep === 2 ? (
                <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Training pathway">
                  <p className="text-[15px] font-bold text-[#0F172A]">
                    2. Which training pathway interests you most?
                  </p>
                  {[
                    'DGCA CPL Ground Classes',
                    'IndiGo / Air India / Akasa Cadet Prep',
                    'RTR(A) Radio Prep',
                    'Foreign CPL Conversion',
                  ].map((prog) => {
                    const selected = targetProgram === prog
                    return (
                      <button
                        key={prog}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setTargetProgram(prog)}
                        className={`flex min-h-[50px] w-full items-center gap-3.5 rounded-xl border px-4 text-left text-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 ${
                          selected
                            ? 'border-[#1D63D0] bg-[#E8F1FD] font-semibold text-[#0F172A] shadow-[0_1px_4px_rgba(29,99,208,0.12)]'
                            : 'border-slate-200 bg-white font-medium text-[#0F172A] hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? 'border-[#1565D8] bg-[#1565D8] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                        </span>
                        <span>{prog}</span>
                      </button>
                    )
                  })}
                </div>
              ) : null}

              {quizStep === 3 ? (
                <form
                  id="eligibility-quiz-form"
                  onSubmit={submitEligibilityQuiz}
                  className="mt-5 space-y-3"
                >
                  <p className="text-[15px] font-bold text-[#0F172A]">
                    3. Get your customized Pilot Plan on WhatsApp:
                  </p>
                  <FlatInput
                    surface="light"
                    label="Full Name"
                    placeholder="e.g. Rohan Verma"
                    value={quizName}
                    onChange={(e) => setQuizName(e.target.value)}
                    required
                  />
                  <FlatInput
                    surface="light"
                    label="WhatsApp Number"
                    type="tel"
                    inputMode="numeric"
                    placeholder="10-digit mobile number"
                    value={quizPhone}
                    onChange={(e) => setQuizPhone(e.target.value)}
                    required
                  />
                  {quizResult ? (
                    <p
                      role={quizResult.ok ? 'status' : 'alert'}
                      className={`text-xs font-bold ${
                        quizResult.ok ? 'text-emerald-800' : 'text-rose-700'
                      }`}
                    >
                      {quizResult.msg}
                    </p>
                  ) : null}
                </form>
              ) : null}
            </div>

            {quizStep === 1 ? (
              <button
                type="button"
                onClick={() => setQuizStep(2)}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#1248A8] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0E3A8A] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50"
              >
                <span>Next: Select Pathway</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : quizStep === 2 ? (
              <div className="mt-5 grid grid-cols-12 gap-2.5">
                <button
                  type="button"
                  onClick={() => setQuizStep(1)}
                  className="col-span-5 inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-[#F4F7FB] px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuizStep(3)}
                  className="col-span-7 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#1248A8] px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0E3A8A] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 sm:text-sm"
                >
                  <span>Next Step</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-2.5 sm:grid sm:grid-cols-12">
                <button
                  type="button"
                  onClick={() => setQuizStep(2)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-[#F4F7FB] px-4 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 sm:col-span-4 sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <GoldCtaButton
                  type="submit"
                  form="eligibility-quiz-form"
                  fullWidth
                  disabled={quizSubmitting}
                  className="rounded-full sm:col-span-8"
                >
                  {quizSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Checking...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Unlock My Pilot Roadmap</span>
                    </>
                  )}
                </GoldCtaButton>
              </div>
            )}
          </div>
          ) : null}

          {/* 2. Pilot Training & Scholarship Cost Calculator */}
          {showCalculator ? (
          <div
            id="cost-calculator"
            className="scroll-mt-24 flex flex-col justify-between rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.09)] transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_18px_44px_-14px_rgba(10,25,47,0.12)] sm:p-6"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#FCE1BA] bg-[#FEF4E4]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D97706] text-white shadow-sm">
                    <Calculator className="h-4 w-4" aria-hidden="true" />
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C3D02]">
                    Transparent Planner
                  </p>
                  <h3 className="text-[17px] font-extrabold tracking-tight text-cockpit-navy sm:text-[18px]">
                    Scholarship &amp; CPL Budget Calculator
                  </h3>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="marks-band-select" className="block text-sm text-[#0F172A]">
                  <span className="font-bold">Your Class XII Marks</span>{' '}
                  <span className="font-medium text-slate-600">(Stage 1 Scholarship):</span>
                </label>
                <div className="relative">
                  <select
                    id="marks-band-select"
                    value={marksBand}
                    onChange={(e) => setMarksBand(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}
                    className="min-h-[48px] w-full appearance-none rounded-xl border border-slate-200 bg-white pl-4 pr-10 text-sm font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50"
                  >
                    <option value={0}>Above 90% (₹70,000 Scholarship Off)</option>
                    <option value={1}>Above 80% to 90% (₹60,000 Off)</option>
                    <option value={2}>Above 60% to 80% (₹50,000 Off)</option>
                    <option value={3}>50% to 60% (₹40,000 Off)</option>
                    <option value={4}>Standard Admission (Base ₹2,90,000)</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-bold text-[#0F172A]">Flying Training Route:</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      ['india', 'India CPL'],
                      ['abroad', 'Abroad CPL'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={flyingTrack === val}
                      onClick={() => setFlyingTrack(val)}
                      className={`min-h-[48px] rounded-full border px-3 text-xs transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 sm:text-sm ${
                        flyingTrack === val
                          ? 'border-cockpit-navy bg-cockpit-navy font-semibold text-white shadow-sm'
                          : 'border-slate-200 bg-[#F4F7FB] font-medium text-[#0F172A] hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-[#DCEAF9] bg-[#EDF4FC] p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-700">AOT Ground + 30h Sim</span>
                  <span className="font-bold text-[#0F172A]">{formatINR(groundFee)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-700">Est. Flying + Licensing</span>
                  <span className="font-bold text-[#0F172A]">
                    {formatINR(flyingEstimate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#D3E3F5] pt-2.5 text-[15px]">
                  <span className="font-extrabold text-[#0F172A]">Est. Total Journey</span>
                  <span className="font-extrabold text-[#0B479D]">{formatINR(totalBudget)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openDemoBookingModal('DGCA CPL Ground Classes')}
              className="mt-5 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-cockpit-navy px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#112645] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50"
            >
              <span>Get Exact EMI &amp; Scholarship Breakdown</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          ) : null}

          {/* 3. Free DGCA Online Mock Test Simulator */}
          {showMock ? (
          <div
            id="mock-test"
            className="scroll-mt-24 flex flex-col justify-between rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.09)] transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_18px_44px_-14px_rgba(10,25,47,0.12)] sm:p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#C3EBD6] bg-[#E7F8EF]">
                  <Target className="h-6 w-6 text-[#067647]" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#065F46]">
                    70% DGCA Passing Target
                  </p>
                  <h3 className="text-[17px] font-extrabold tracking-tight text-cockpit-navy sm:text-[18px]">
                    Free DGCA Mock Simulator
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Air Navigation', 'Aviation Meteorology', 'Air Regulations'] as const).map(
                  (subj) => (
                    <button
                      key={subj}
                      type="button"
                      aria-pressed={subject === subj}
                      onClick={() => {
                        setSubject(subj)
                        setAnswers({})
                        setMockScoreReport(null)
                      }}
                      className={`min-h-[40px] rounded-full border px-2.5 text-xs transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 lg:min-h-[36px] ${
                        subject === subj
                          ? 'border-cockpit-navy bg-cockpit-navy font-semibold text-white shadow-sm'
                          : 'border-slate-200 bg-[#F4F7FB] font-medium text-[#0F172A] hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {subj.replace('Aviation ', '')}
                    </button>
                  )
                )}
              </div>

              <div className="space-y-2">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-2.5"
                  >
                    <p className="text-xs font-bold leading-snug text-[#0F172A]">
                      Q{idx + 1}. {q.prompt}
                    </p>
                    <div
                      className="mt-1.5 grid grid-cols-2 gap-1.5"
                      role="radiogroup"
                      aria-label={q.prompt}
                    >
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[q.id] === optIdx
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`flex min-h-[36px] items-center gap-2 rounded-lg border px-2.5 py-1 text-left text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50 lg:min-h-[32px] ${
                              selected
                                ? 'border-[#1D63D0] bg-[#E8F1FD] font-semibold text-[#0F172A]'
                                : 'border-slate-200 bg-white font-medium text-[#0F172A] hover:border-slate-300'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                selected
                                  ? 'border-[#1565D8] bg-[#1565D8] text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {selected ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : null}
                            </span>
                            <span className="leading-tight">{opt}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {mockScoreReport ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    Score: {mockScoreReport.score}/{mockScoreReport.total} ({mockScoreReport.percentage}%)
                  </span>
                  <span>
                    {mockScoreReport.percentage >= 70 ? 'DGCA Pass Level!' : 'Needs Practice'}
                  </span>
                </div>
              ) : null}

              <button
                type="button"
                disabled={mockSubmitting}
                onClick={submitMockTest}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#056648] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#04523A] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#056648]">
                  <Play className="ml-0.5 h-2.5 w-2.5 fill-current" aria-hidden="true" />
                </span>
                <span>{mockSubmitting ? 'Scoring...' : 'Check Mock Score'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          ) : null}
        </div>
  )

  if (embedded) {
    return cardsGrid
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#F4F8FD] via-[#EEF4FA] to-[#F7FAFC] py-10 sm:py-14">
      <div className="mx-auto max-w-[1480px] space-y-8 px-4 sm:px-6 lg:px-8">
        {focusTool === 'all' ? (
          <SectionHeading
            tone="light"
            align="center"
            eyebrow="INTERACTIVE ADMISSIONS TOOLS"
            title="Check Eligibility, Calculate Your Fee & Test Your DGCA Readiness"
            description="Built for Indian pilot aspirants and parents — instant answers with zero guesswork."
          />
        ) : null}
        {cardsGrid}
        {focusTool !== 'all' ? (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/eligibility-quiz"
              className={`inline-flex min-h-[48px] items-center rounded-full border px-5 text-sm font-bold transition-colors ${
                focusTool === 'quiz'
                  ? 'border-cockpit-navy bg-cockpit-navy text-white'
                  : 'border-slate-300 bg-white text-cockpit-navy hover:bg-slate-100'
              }`}
            >
              60-Sec Eligibility Quiz
            </Link>
            <Link
              href="/pilot-guide/pilot-training-cost-calculator"
              className={`inline-flex min-h-[48px] items-center rounded-full border px-5 text-sm font-bold transition-colors ${
                focusTool === 'calculator'
                  ? 'border-cockpit-navy bg-cockpit-navy text-white'
                  : 'border-slate-300 bg-white text-cockpit-navy hover:bg-slate-100'
              }`}
            >
              CPL Cost Calculator
            </Link>
            <Link
              href="/free-resources/dgca-mock-test"
              className={`inline-flex min-h-[48px] items-center rounded-full border px-5 text-sm font-bold transition-colors ${
                focusTool === 'mock'
                  ? 'border-cockpit-navy bg-cockpit-navy text-white'
                  : 'border-slate-300 bg-white text-cockpit-navy hover:bg-slate-100'
              }`}
            >
              Free DGCA Mock Test
            </Link>
            <Link
              href="/free-resources/syllabus-download"
              className="inline-flex min-h-[48px] items-center rounded-full border border-slate-300 bg-white px-5 text-sm font-bold text-cockpit-navy transition-colors hover:bg-slate-100"
            >
              Syllabus &amp; Fee PDF
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  )
}
