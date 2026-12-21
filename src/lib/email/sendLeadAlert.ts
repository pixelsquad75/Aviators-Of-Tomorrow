import nodemailer from 'nodemailer'
import { SITE_CONFIG } from '@/lib/constants/site'

export interface LeadEmailPayload {
  id: string
  fullName: string
  phone: string
  email?: string | null
  educationLevel: string
  interestedProgram: string
  source: string
  city?: string | null
  summary?: string | null
  durationSeconds?: string | null
  callDisposition?: string | null
  careerGoal?: string | null
  admissionIntent?: string | null
  recordingUrl?: string | null
  transcriptUrl?: string | null
}

interface SmtpConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isRealValue(value?: string): boolean {
  const trimmed = value?.trim()
  if (!trimmed) return false
  return (
    !trimmed.startsWith('your-') &&
    !trimmed.includes('your-app-password') &&
    !trimmed.includes('your-resend-api-key')
  )
}

function getRecipients(): string[] {
  const raw = process.env.LEAD_ALERT_TO_EMAIL?.trim()
  if (!raw) return []
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function resolveSmtpConfig(): SmtpConfig | null {
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS?.trim()
  if (!isRealValue(user) || !isRealValue(pass) || !user || !pass) {
    return null
  }

  let host = process.env.SMTP_HOST?.trim()
  if (!isRealValue(host) || !host) {
    const lowerUser = user.toLowerCase()
    if (lowerUser.endsWith('@gmail.com') || lowerUser.endsWith('@googlemail.com')) {
      host = 'smtp.gmail.com'
    } else {
      host = 'smtp.hostinger.com'
    }
  }

  const parsedPort = Number(process.env.SMTP_PORT || 465)
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE.trim().toLowerCase() === 'true'
    : port === 465

  return { host, port, secure, user, pass }
}

function resolveResendKey(): string | null {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  return isRealValue(apiKey) && apiKey ? apiKey : null
}

/** Non-sensitive email alert configuration summary for /api/health diagnostics. */
export function getEmailTransportStatus(): {
  configured: boolean
  provider: 'smtp' | 'resend' | 'none'
  recipientCount: number
} {
  const recipientCount = getRecipients().length
  if (recipientCount === 0) {
    return { configured: false, provider: 'none', recipientCount: 0 }
  }
  if (resolveSmtpConfig()) {
    return { configured: true, provider: 'smtp', recipientCount }
  }
  if (resolveResendKey()) {
    return { configured: true, provider: 'resend', recipientCount }
  }
  return { configured: false, provider: 'none', recipientCount }
}

function buildLeadEmailContent(lead: LeadEmailPayload): {
  subject: string
  html: string
  text: string
} {
  const isVoiceCall = lead.source.startsWith('dograh_voice_agent')
  const waDigits = lead.phone.replace(/\D/g, '')
  const hasValidPhone = waDigits.length >= 10
  const safeName = escapeHtml(lead.fullName)
  const safePhone = escapeHtml(lead.phone)
  const safeEmail = escapeHtml(lead.email || 'Not provided')
  const safeEdu = escapeHtml(lead.educationLevel)
  const safeProgram = escapeHtml(lead.interestedProgram)
  const safeSource = escapeHtml(lead.source)
  const timestampIst = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const subject = isVoiceCall
    ? `🎙️ Capt. Siya Call Record: ${lead.fullName} — ${lead.interestedProgram}`
    : `✈️ New Pilot Inquiry: ${lead.fullName} — ${lead.interestedProgram}`
  const headerBadge = isVoiceCall
    ? 'CAPT. SIYA • VOICE CALL RECORD'
    : 'NEW STUDENT LEAD • ADMISSIONS DESK'
  const logoUrl = `${SITE_CONFIG.url}/images/aot-logo.png`

  const extraRows: string[] = []
  const addRow = (label: string, valueHtml: string) => {
    extraRows.push(`
              <tr>
                <td style="padding:12px 16px;color:#A1A1AA;font-weight:700;width:145px;border-bottom:1px solid #262626;">${escapeHtml(label)}</td>
                <td style="padding:12px 16px;color:#F4F4F5;border-bottom:1px solid #262626;">${valueHtml}</td>
              </tr>`)
  }
  if (lead.city) addRow('City / Address', escapeHtml(lead.city))
  if (lead.durationSeconds) addRow('Call Duration', `${escapeHtml(lead.durationSeconds)} sec`)
  if (lead.callDisposition) addRow('Call Outcome', escapeHtml(lead.callDisposition))
  if (lead.careerGoal) addRow('Goal', escapeHtml(lead.careerGoal))
  if (lead.admissionIntent) addRow('Admission Intent', escapeHtml(lead.admissionIntent))
  if (lead.summary) addRow('Call Summary', escapeHtml(lead.summary))
  if (lead.recordingUrl) {
    const safeRec = escapeHtml(lead.recordingUrl)
    addRow(
      'Call Recording',
      `<a href="${safeRec}" style="color:#38BDF8;text-decoration:none;font-weight:700;">Listen to Recording ↗</a>`
    )
  }
  if (lead.transcriptUrl) {
    const safeTrans = escapeHtml(lead.transcriptUrl)
    addRow(
      'Call Transcript',
      `<a href="${safeTrans}" style="color:#38BDF8;text-decoration:none;font-weight:700;">Open Transcript ↗</a>`
    )
  }

  const phoneHtml = hasValidPhone
    ? `<a href="https://wa.me/${waDigits}" style="color:#38BDF8;text-decoration:none;">${safePhone}</a>`
    : `<span style="color:#FBBF24;">${safePhone}</span>`

  const actionButtonsHtml = hasValidPhone
    ? `
            <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin-top:20px;">
              <tr>
                <td align="center">
                  <a href="https://wa.me/${waDigits}" style="display:inline-block;background-color:#F59E0B;color:#000000;font-size:14px;font-weight:800;text-decoration:none;padding:12px 24px;border-radius:999px;margin:4px;">
                    Message on WhatsApp
                  </a>
                  <a href="tel:${escapeHtml(lead.phone)}" style="display:inline-block;background-color:#18181B;color:#FFFFFF;border:1px solid #3F3F46;font-size:14px;font-weight:700;text-decoration:none;padding:11px 24px;border-radius:999px;margin:4px;">
                    Call Student
                  </a>
                </td>
              </tr>
            </table>`
    : ''

  const html = `
    <div style="margin:0;padding:28px 14px;background-color:#000000;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;margin:0 auto;background-color:#0A0A0A;background-image:linear-gradient(160deg,rgba(255,255,255,0.07) 0%,rgba(255,255,255,0.02) 100%);border-radius:20px;overflow:hidden;border:1px solid #262626;box-shadow:0 20px 45px rgba(0,0,0,0.65);">
        <tr>
          <td style="padding:24px 28px 18px;border-bottom:1px solid #262626;text-align:center;">
            <img src="${logoUrl}" alt="${SITE_CONFIG.name}" height="46" style="display:inline-block;height:46px;width:auto;margin:0 auto 12px;" />
            <p style="margin:0;font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#38BDF8;font-weight:800;">
              ${headerBadge}
            </p>
            <h1 style="margin:8px 0 4px;font-size:24px;line-height:1.25;color:#FFFFFF;font-weight:800;">
              ${safeName}
            </h1>
            <p style="margin:0;font-size:14px;color:#FBBF24;font-weight:700;">
              ${safeProgram}
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 28px;">
            <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;background-color:#121212;border:1px solid #262626;border-radius:14px;">
              <tr>
                <td style="padding:12px 16px;color:#A1A1AA;font-weight:700;width:145px;border-bottom:1px solid #262626;">WhatsApp / Phone</td>
                <td style="padding:12px 16px;color:#FFFFFF;font-weight:700;border-bottom:1px solid #262626;">
                  ${phoneHtml}
                </td>
              </tr>
              <tr>
                <td style="padding:12px 16px;color:#A1A1AA;font-weight:700;border-bottom:1px solid #262626;">Student Email</td>
                <td style="padding:12px 16px;color:#F4F4F5;border-bottom:1px solid #262626;">${safeEmail}</td>
              </tr>
              <tr>
                <td style="padding:12px 16px;color:#A1A1AA;font-weight:700;border-bottom:1px solid #262626;">Education Level</td>
                <td style="padding:12px 16px;color:#F4F4F5;border-bottom:1px solid #262626;">${safeEdu}</td>
              </tr>${extraRows.join('')}
              <tr>
                <td style="padding:12px 16px;color:#A1A1AA;font-weight:700;border-bottom:1px solid #262626;">Form Source</td>
                <td style="padding:12px 16px;color:#F4F4F5;border-bottom:1px solid #262626;">${safeSource}</td>
              </tr>
              <tr>
                <td style="padding:12px 16px;color:#A1A1AA;font-weight:700;">Submitted (IST)</td>
                <td style="padding:12px 16px;color:#F4F4F5;">${escapeHtml(timestampIst)}</td>
              </tr>
            </table>
            ${actionButtonsHtml}
          </td>
        </tr>
        <tr>
          <td style="padding:14px 28px;background-color:#050505;border-top:1px solid #262626;text-align:center;font-size:11px;color:#A1A1AA;">
            Aviators Of Tomorrow Pvt. Ltd. • D-406, Ramphal Chowk, Sector 7, Dwarka • Lead ID: <span style="font-family:monospace;color:#E4E4E7;">${escapeHtml(lead.id)}</span>
          </td>
        </tr>
      </table>
    </div>
  `.trim()

  const textLines = [
    `${isVoiceCall ? 'Capt. Siya Call Record' : 'New Student Lead'} — ${SITE_CONFIG.name}`,
    `Name: ${lead.fullName}`,
    hasValidPhone ? `WhatsApp: ${lead.phone} (https://wa.me/${waDigits})` : `WhatsApp: ${lead.phone}`,
    `Student Email: ${lead.email || 'Not provided'}`,
    `Education: ${lead.educationLevel}`,
    ...(lead.city ? [`City / Address: ${lead.city}`] : []),
    `Program: ${lead.interestedProgram}`,
    ...(lead.durationSeconds ? [`Duration: ${lead.durationSeconds}s`] : []),
    ...(lead.callDisposition ? [`Outcome: ${lead.callDisposition}`] : []),
    ...(lead.careerGoal ? [`Goal: ${lead.careerGoal}`] : []),
    ...(lead.admissionIntent ? [`Admission Intent: ${lead.admissionIntent}`] : []),
    ...(lead.summary ? [`Call Summary: ${lead.summary}`] : []),
    ...(lead.recordingUrl ? [`Recording: ${lead.recordingUrl}`] : []),
    ...(lead.transcriptUrl ? [`Transcript: ${lead.transcriptUrl}`] : []),
    `Source: ${lead.source}`,
    `Time (IST): ${timestampIst}`,
    `Lead ID: ${lead.id}`,
  ]

  return { subject, html, text: textLines.join('\n') }
}

/**
 * Dispatches instant HTML + plaintext email alerts via Gmail / Hostinger SMTP (Nodemailer),
 * falling back cleanly to Resend HTTP API if RESEND_API_KEY is configured instead.
 */
export async function sendLeadEmailAlert(lead: LeadEmailPayload): Promise<{
  sent: boolean
  provider?: 'smtp' | 'resend'
  reason?: string
}> {
  const recipients = getRecipients()
  if (recipients.length === 0) {
    return { sent: false, reason: 'LEAD_ALERT_TO_EMAIL is not configured' }
  }

  const content = buildLeadEmailContent(lead)
  const smtp = resolveSmtpConfig()

  let smtpErrorReason: string | null = null

  if (smtp) {
    const envFrom = process.env.LEAD_ALERT_FROM_EMAIL?.trim()
    const smtpFrom =
      envFrom && !envFrom.includes('resend.dev')
        ? envFrom
        : `${SITE_CONFIG.name} <${smtp.user}>`

    try {
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: {
          user: smtp.user,
          pass: smtp.pass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 12000,
      })

      await transporter.sendMail({
        from: smtpFrom,
        to: recipients.join(', '),
        ...(lead.email ? { replyTo: lead.email } : {}),
        subject: content.subject,
        text: content.text,
        html: content.html,
      })

      return { sent: true, provider: 'smtp' }
    } catch (err) {
      smtpErrorReason = err instanceof Error ? err.message : 'SMTP delivery error'
      console.error('[AOT Lead Alert SMTP Error]', smtpErrorReason)
      // Fall through to Resend backup if configured
    }
  }

  const resendKey = resolveResendKey()
  if (resendKey) {
    const resendFrom =
      process.env.LEAD_ALERT_FROM_EMAIL?.trim() ||
      `${SITE_CONFIG.name} <onboarding@resend.dev>`

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: recipients,
          ...(lead.email ? { reply_to: lead.email } : {}),
          subject: content.subject,
          html: content.html,
          text: content.text,
        }),
        signal: AbortSignal.timeout(4000),
      })

      if (res.ok) {
        return { sent: true, provider: 'resend' }
      }
      return { sent: false, reason: `Resend HTTP ${res.status}` }
    } catch {
      return { sent: false, reason: 'Resend request failed or timed out' }
    }
  }

  return {
    sent: false,
    reason:
      smtpErrorReason ??
      'Set SMTP_USER + SMTP_PASS (Gmail/Hostinger) or RESEND_API_KEY in .env.local',
  }
}
