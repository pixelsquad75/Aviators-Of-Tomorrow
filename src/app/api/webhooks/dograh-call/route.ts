import { NextResponse } from 'next/server'
import { sendLeadEmailAlert } from '@/lib/email/sendLeadAlert'
import { createStatelessServerClient } from '@/lib/supabase/admin'
import { sanitizeIndianPhone } from '@/lib/utils'
import type { EducationLevel } from '@/types/aviation'

const STREAM_MAP: Record<string, EducationLevel> = {
  '10th': '10th',
  '12th_PCM': '12th_PCM',
  '12th_Non_PCM': '12th_Non_PCM',
  Graduate: 'Graduate',
  CPL_Holder: 'CPL_Holder',
}

const DEVANAGARI_CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n',
  च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh',
  ष: 'sh', स: 's', ह: 'h', ळ: 'l',
  क़: 'q', ख़: 'kh', ग़: 'gh', ज़: 'z', ड़: 'r', ढ़: 'rh', फ़: 'f',
}

const DEVANAGARI_VOWELS: Record<string, string> = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo',
  ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au',
}

const DEVANAGARI_MATRAS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
  'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
  'ं': 'n', 'ँ': 'n', 'ः': 'h',
}

function transliterateDevanagari(input: string): string {
  if (!/[\u0900-\u097F]/.test(input)) return input

  const words = input.split(/(\s+)/)
  return words
    .map((word) => {
      if (!/[\u0900-\u097F]/.test(word)) return word
      let out = ''
      const chars = Array.from(word)
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i]
        const next = chars[i + 1]
        const withNukta = next === '़' ? `${ch}${next}` : ch
        const hasNukta = withNukta !== ch

        if (DEVANAGARI_CONSONANTS[withNukta]) {
          out += DEVANAGARI_CONSONANTS[withNukta]
          if (hasNukta) i++
          const after = chars[i + 1]
          if (after === '्') {
            i++
          } else if (after && DEVANAGARI_MATRAS[after] !== undefined) {
            // Let the matra be handled next
          } else if (after && /[\u0900-\u097F]/.test(after)) {
            out += 'a'
          }
        } else if (DEVANAGARI_VOWELS[ch]) {
          out += DEVANAGARI_VOWELS[ch]
        } else if (DEVANAGARI_MATRAS[ch] !== undefined) {
          out += DEVANAGARI_MATRAS[ch]
        } else if (ch !== '्' && ch !== '़') {
          out += ch
        }
      }
      return out ? out.charAt(0).toUpperCase() + out.slice(1) : ''
    })
    .join('')
}

function toCleanString(value: unknown): string {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed || /^\{\{.*\}\}$/.test(trimmed)) return ''
    return trimmed
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return ''
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function pickField(sources: Record<string, unknown>[], keys: string[]): string {
  for (const source of sources) {
    for (const key of keys) {
      const val = toCleanString(source[key])
      if (val) return val
    }
  }
  return ''
}

export async function POST(req: Request) {
  try {
    const expectedSecret = process.env.DOGRAH_WEBHOOK_SECRET
    const isConfigured =
      Boolean(expectedSecret) && !expectedSecret!.includes('your-dograh-webhook-secret')

    if (!isConfigured && process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Webhook authentication is not configured.' },
        { status: 503 }
      )
    }

    if (isConfigured) {
      const provided = req.headers.get('x-dograh-secret')
      if (provided !== expectedSecret) {
        return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 })
      }
    }

    const payload = (await req.json()) as Record<string, unknown>
    const sources: Record<string, unknown>[] = [
      payload,
      asRecord(payload.gathered_context),
      asRecord(payload.extracted_data),
      asRecord(payload.variables),
      asRecord(payload.call_data),
      asRecord(payload.data),
      asRecord(payload.cost_info),
    ].filter((s): s is Record<string, unknown> => s !== null)

    const rawName = transliterateDevanagari(
      pickField(sources, [
        'student_name',
        'caller_name',
        'full_name',
        'name',
        'user_name',
      ])
    )
    const callerName = rawName || 'Voice Caller (No Name)'

    const rawPhone = pickField(sources, [
      'mobile',
      'phone_number',
      'phone',
      'whatsapp_number',
      'contact_number',
      'number',
    ])
    const validPhone = sanitizeIndianPhone(rawPhone)
    const displayPhone = validPhone ?? (rawPhone || 'Not provided')

    const studentEmail = pickField(sources, ['email', 'student_email', 'user_email']) || null
    const rawCity = pickField(sources, ['city', 'address', 'location', 'state'])
    const city = rawCity ? transliterateDevanagari(rawCity) : null
    const streamKey = pickField(sources, ['education', 'qualification', 'stream', 'education_level'])
    const educationLevel: EducationLevel = STREAM_MAP[streamKey] ?? 'Other'
    const interestedProgram =
      transliterateDevanagari(
        pickField(sources, ['course_interest', 'interested_program', 'course', 'program'])
      ) || 'Inbound Voice Call'

    const learningGoal = pickField(sources, ['learning_goal', 'goal'])
    const careerGoal = pickField(sources, ['career_goal'])
    const admissionIntent = pickField(sources, ['admission_intent', 'intent'])
    const enquirySummary = pickField(sources, ['enquiry_summary', 'summary', 'call_summary', 'notes'])
    const durationSeconds = pickField(sources, ['duration_seconds', 'call_duration_seconds', 'duration'])
    const callDisposition = pickField(sources, ['call_disposition', 'disposition', 'status'])
    const recordingUrl = pickField(sources, ['recording_url', 'recording']) || null
    const transcriptUrl = pickField(sources, ['transcript_url', 'transcript']) || null

    const summaryParts = [
      enquirySummary,
      city ? `City/Address: ${city}` : '',
      streamKey ? `Education: ${streamKey}` : '',
      learningGoal ? `Goal: ${learningGoal}` : '',
      careerGoal ? `Career Goal: ${careerGoal}` : '',
      admissionIntent ? `Intent: ${admissionIntent}` : '',
      durationSeconds ? `Duration: ${durationSeconds}s` : '',
      callDisposition ? `Disposition: ${callDisposition}` : '',
      recordingUrl ? `Recording: ${recordingUrl}` : '',
      transcriptUrl ? `Transcript: ${transcriptUrl}` : '',
    ].filter(Boolean)
    const summary = summaryParts.length > 0 ? summaryParts.join(' | ') : null

    const workflowRunId =
      pickField(sources, ['workflow_run_id', 'run_id', 'call_id']) || `voice-${Date.now()}`

    // Persist to Supabase whenever we have a valid Indian phone number
    let leadId = workflowRunId
    let persisted = false
    const supabase = createStatelessServerClient()
    if (supabase && validPhone) {
      const { data, error } = await supabase
        .from('leads')
        .insert({
          full_name: callerName,
          whatsapp_number: validPhone,
          education_level: educationLevel,
          interested_program: interestedProgram,
          source: 'dograh_voice_agent',
          notes: summary,
          status: 'new',
        })
        .select('id')
        .single()

      if (!error && data) {
        leadId = data.id
        persisted = true
      }
    }

    // Always send email alert for every voice call (even if phone number wasn't provided)
    const emailResult = await sendLeadEmailAlert({
      id: leadId,
      fullName: callerName,
      phone: displayPhone,
      email: studentEmail,
      educationLevel: streamKey || educationLevel,
      interestedProgram,
      source: validPhone ? 'dograh_voice_agent' : 'dograh_voice_agent_partial',
      city,
      summary: enquirySummary || null,
      durationSeconds: durationSeconds || null,
      callDisposition: callDisposition || null,
      careerGoal: [learningGoal, careerGoal].filter(Boolean).join(' • ') || null,
      admissionIntent: admissionIntent || null,
      recordingUrl,
      transcriptUrl,
    })

    return NextResponse.json({
      success: true,
      persisted,
      leadId,
      emailSent: emailResult.sent,
      emailProvider: emailResult.provider ?? null,
      captured: {
        hasName: Boolean(rawName),
        hasPhone: Boolean(rawPhone),
        hasCity: Boolean(city),
        hasEducation: Boolean(streamKey),
        hasSummary: Boolean(enquirySummary),
        topLevelKeys: Object.keys(payload),
      },
    })
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 })
  }
}
