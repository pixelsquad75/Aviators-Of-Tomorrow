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
    const strField = (key: string): string =>
      typeof payload[key] === 'string' ? payload[key].trim() : ''

    const callerName =
      strField('student_name') || strField('caller_name') || 'Voice Caller (No Name)'

    const rawPhone = strField('mobile') || strField('phone_number')
    const validPhone = sanitizeIndianPhone(rawPhone)
    const displayPhone = validPhone ?? (rawPhone || 'Not provided')

    const streamKey = strField('education') || strField('stream')
    const educationLevel: EducationLevel = STREAM_MAP[streamKey] ?? 'Other'
    const interestedProgram = strField('course_interest') || 'Inbound Voice Call'

    const summaryParts = [
      strField('enquiry_summary') || strField('summary'),
      strField('city') ? `City: ${strField('city')}` : '',
      strField('education') ? `Education: ${strField('education')}` : '',
      strField('learning_goal') ? `Goal: ${strField('learning_goal')}` : '',
      strField('admission_intent') ? `Intent: ${strField('admission_intent')}` : '',
      strField('duration_seconds') ? `Duration: ${strField('duration_seconds')}s` : '',
      strField('call_disposition') ? `Disposition: ${strField('call_disposition')}` : '',
      strField('recording_url') ? `Recording: ${strField('recording_url')}` : '',
      strField('transcript_url') ? `Transcript: ${strField('transcript_url')}` : '',
    ].filter(Boolean)
    const summary = summaryParts.length > 0 ? summaryParts.join(' | ') : null

    const workflowRunId = strField('workflow_run_id') || `voice-${Date.now()}`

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
      educationLevel,
      interestedProgram,
      source: validPhone ? 'dograh_voice_agent' : 'dograh_voice_agent_partial',
    })

    return NextResponse.json({
      success: true,
      persisted,
      leadId,
      emailSent: emailResult.sent,
      emailProvider: emailResult.provider ?? null,
    })
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 })
  }
}
