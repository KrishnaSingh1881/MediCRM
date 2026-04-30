/**
 * lib/notifications.ts
 * Unified notifyPatient() — supports local dev mode and cloud production.
 *
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │  NOTIFICATION_MODE=local  (default in dev)                          │
 * │    Email → Nodemailer → Mailpit (localhost:1025) → view at :8025    │
 * │    SMS   → console.log (no external call, still inserts DB row)     │
 * ├─────────────────────────────────────────────────────────────────────┤
 * │  NOTIFICATION_MODE=cloud  (production)                              │
 * │    Email → Resend API                                               │
 * │    SMS   → MSG91 Flow API                                           │
 * └─────────────────────────────────────────────────────────────────────┘
 *
 * In ALL modes:
 *   - Two notification rows are inserted (email + sms)
 *   - An interaction row is inserted
 *   - Failures are recorded (status=failed, error column set) — never throws
 */

import { createClient } from '@supabase/supabase-js'
import { render }       from '@react-email/components'
import React            from 'react'
import nodemailer       from 'nodemailer'

import type { NotificationType } from '@/types'

// ─── Logger ──────────────────────────────────────────────────────────────────

const IS_DEV  = process.env.NODE_ENV !== 'production'
const MODE    = (process.env.NOTIFICATION_MODE ?? (IS_DEV ? 'local' : 'cloud')) as 'local' | 'cloud'
const LOG_TAG = '[MediCRM:Notify]'

function log(level: 'info' | 'warn' | 'error', ...args: unknown[]) {
  const ts      = new Date().toISOString()
  const prefix  = `${LOG_TAG}[${level.toUpperCase()}][${ts}]`
  if (level === 'error') console.error(prefix, ...args)
  else if (level === 'warn')  console.warn(prefix, ...args)
  else console.log(prefix, ...args)
}

log('info', `Notification mode: ${MODE.toUpperCase()}`)

// ─── Supabase admin client ────────────────────────────────────────────────────

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)

// ─── Email template builder ───────────────────────────────────────────────────

async function buildEmailContent(type: NotificationType, data: Record<string, any>) {
  log('info', `Building email template for type="${type}"`)
  switch (type) {
    case 'appointment_confirmation': {
      const { default: T } = await import('@/emails/AppointmentConfirmationEmail')
      return {
        html:    await render(React.createElement(T, data as any)),
        subject: `Appointment Confirmed — ${data.scheduled_at ? new Date(data.scheduled_at).toLocaleDateString('en-IN') : ''}`,
      }
    }
    case 'appointment_reminder': {
      const { default: T } = await import('@/emails/AppointmentReminderEmail')
      return { html: await render(React.createElement(T, data as any)), subject: 'Reminder: Appointment Tomorrow' }
    }
    case 'prescription_issued': {
      const { default: T } = await import('@/emails/PrescriptionIssuedEmail')
      return { html: await render(React.createElement(T, data as any)), subject: `New Prescription — ${data.diagnosis ?? ''}` }
    }
    case 'follow_up_reminder': {
      const { default: T } = await import('@/emails/FollowUpReminderEmail')
      return { html: await render(React.createElement(T, data as any)), subject: `Follow-up Reminder for ${data.scheduled_date ?? ''}` }
    }
    case 'billing_alert': {
      const { default: T } = await import('@/emails/BillingAlertEmail')
      return { html: await render(React.createElement(T, data as any)), subject: `Payment Due — ${data.currency ?? 'INR'} ${data.amount_due ?? ''}` }
    }
    default: {
      return { html: `<p>${data.body ?? ''}</p>`, subject: data.subject ?? 'Notification from MediCRM' }
    }
  }
}

// ─── Email dispatch ───────────────────────────────────────────────────────────

async function sendEmail(
  to: string,
  subject: string,
  html: string,
): Promise<{ ok: boolean; provider: string; error?: string }> {

  // ── LOCAL: Nodemailer → Mailpit ──────────────────────────────────────────
  if (MODE === 'local') {
    const smtpHost = process.env.SMTP_HOST ?? 'localhost'
    const smtpPort = Number(process.env.SMTP_PORT ?? 1025)

    log('info', `[EMAIL:LOCAL] Connecting to SMTP at ${smtpHost}:${smtpPort}`)

    try {
      const transporter = nodemailer.createTransport({
        host:   smtpHost,
        port:   smtpPort,
        secure: false,
        // No auth needed for Mailpit
        ignoreTLS: true,
      })

      const info = await transporter.sendMail({
        from:    `"MediCRM" <noreply@medicrm.local>`,
        to,
        subject,
        html,
      })

      log('info', `[EMAIL:LOCAL] ✅ Delivered to Mailpit — messageId=${info.messageId}`)
      log('info', `[EMAIL:LOCAL] 🌐 View at http://localhost:${process.env.MAILPIT_UI_PORT ?? 8025}`)
      return { ok: true, provider: 'smtp_local' }
    } catch (err) {
      const msg = String(err)
      log('error', `[EMAIL:LOCAL] ❌ SMTP delivery failed — ${msg}`)
      log('warn',  `[EMAIL:LOCAL] Is Mailpit running? Start it with: docker run -d -p 1025:1025 -p 8025:8025 axllent/mailpit`)
      return { ok: false, provider: 'smtp_local', error: msg }
    }
  }

  // ── CLOUD: Resend ────────────────────────────────────────────────────────
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey || apiKey === 'your_resend_api_key_here') {
    log('warn', `[EMAIL:CLOUD] RESEND_API_KEY not configured — skipping email to ${to}`)
    return { ok: false, provider: 'resend', error: 'RESEND_API_KEY not set' }
  }

  log('info', `[EMAIL:CLOUD] Sending via Resend to ${to} — subject="${subject}"`)

  try {
    const { Resend } = await import('resend')
    const resend     = new Resend(apiKey)
    const result     = await resend.emails.send({
      from:    process.env.RESEND_FROM_EMAIL ?? 'noreply@medicrm.app',
      to,
      subject,
      html,
    })
    if (result.error) {
      log('error', `[EMAIL:CLOUD] ❌ Resend error — ${result.error.message}`)
      return { ok: false, provider: 'resend', error: result.error.message }
    }
    log('info', `[EMAIL:CLOUD] ✅ Sent — id=${result.data?.id}`)
    return { ok: true, provider: 'resend' }
  } catch (err) {
    const msg = String(err)
    log('error', `[EMAIL:CLOUD] ❌ Exception — ${msg}`)
    return { ok: false, provider: 'resend', error: msg }
  }
}

// ─── SMS dispatch ─────────────────────────────────────────────────────────────

async function sendSms(
  phone: string,
  type: NotificationType,
  templateData: Record<string, any>,
): Promise<{ ok: boolean; provider: string; error?: string }> {

  // ── LOCAL: console.log only ───────────────────────────────────────────────
  if (MODE === 'local') {
    const preview = Object.entries(templateData)
      .map(([k, v]) => `${k}="${v}"`)
      .join(', ')

    log('info', `[SMS:LOCAL] 📱 Would send SMS to ${phone}`)
    log('info', `[SMS:LOCAL]   type="${type}" | ${preview}`)
    log('info', `[SMS:LOCAL] ℹ️  SMS is console-only in local mode. Set NOTIFICATION_MODE=cloud for real SMS.`)
    return { ok: true, provider: 'console' }
  }

  // ── CLOUD: MSG91 ──────────────────────────────────────────────────────────
  const authKey = process.env.MSG91_AUTH_KEY
  if (!authKey || authKey === 'your_msg91_api_key_here') {
    log('warn', `[SMS:CLOUD] MSG91_AUTH_KEY not configured — skipping SMS to ${phone}`)
    return { ok: false, provider: 'msg91', error: 'MSG91_AUTH_KEY not set' }
  }

  const flowId = process.env[`MSG91_FLOW_${type.toUpperCase()}`] ?? process.env.MSG91_FLOW_GENERAL
  if (!flowId) {
    log('warn', `[SMS:CLOUD] No MSG91 flow ID for type="${type}" — skipping`)
    return { ok: false, provider: 'msg91', error: `MSG91_FLOW_${type.toUpperCase()} not configured` }
  }

  const mobile = phone.startsWith('+') ? phone.replace('+', '') : `91${phone}`
  log('info', `[SMS:CLOUD] Sending via MSG91 — flow=${flowId}, mobile=${mobile}`)

  try {
    const res = await fetch('https://api.msg91.com/api/v5/flow/', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', authkey: authKey },
      body:    JSON.stringify({
        flow_id: flowId,
        sender:  process.env.MSG91_SENDER_ID ?? 'MEDICRM',
        mobiles: mobile,
        ...templateData,
      }),
    })
    const body = await res.json()
    if (!res.ok || body.type === 'error') {
      log('error', `[SMS:CLOUD] ❌ MSG91 error — ${body.message}`)
      return { ok: false, provider: 'msg91', error: body.message ?? 'MSG91 error' }
    }
    log('info', `[SMS:CLOUD] ✅ Sent — requestId=${body.request_id}`)
    return { ok: true, provider: 'msg91' }
  } catch (err) {
    const msg = String(err)
    log('error', `[SMS:CLOUD] ❌ Exception — ${msg}`)
    return { ok: false, provider: 'msg91', error: msg }
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────

interface NotifyPatientParams {
  patient_id: string
  type:       NotificationType
  data:       Record<string, any>
}

export async function notifyPatient({ patient_id, type, data }: NotifyPatientParams): Promise<void> {
  const startTime = Date.now()
  log('info', `━━━ notifyPatient START ━━━ patient=${patient_id} type="${type}"`)

  // 1. Fetch patient contact details
  const { data: patient, error: fetchErr } = await supabaseAdmin
    .from('patients')
    .select('profile:profiles(email, full_name, phone)')
    .eq('id', patient_id)
    .single()

  if (fetchErr) {
    log('error', `Failed to fetch patient ${patient_id} — ${fetchErr.message}`)
  }

  const profile  = (patient as any)?.profile
  const email    = profile?.email     as string | undefined
  const phone    = profile?.phone     as string | undefined
  const fullName = profile?.full_name as string | undefined

  log('info', `Patient resolved — name="${fullName}" email="${email ?? '—'}" phone="${phone ?? '—'}"`)

  const templateData = { ...data, patient_name: fullName ?? 'Patient' }

  // 2. Build email content (shared between email send and notification row)
  const { html: emailHtml, subject: emailSubject } = await buildEmailContent(type, templateData)
    .catch((err) => {
      log('error', `Template build failed — ${err}`)
      return { html: '', subject: 'Notification from MediCRM' }
    })

  // 3. Send Email
  let emailResult: { ok: boolean; provider: string; error?: string } = {
    ok: false, provider: 'skipped',
    error: email ? undefined : 'No email address on record',
  }
  if (email) {
    emailResult = await sendEmail(email, emailSubject, emailHtml)
  } else {
    log('warn', `[EMAIL] Skipped — patient has no email address`)
  }

  // 4. Send SMS
  let smsResult: { ok: boolean; provider: string; error?: string } = {
    ok: false, provider: 'skipped',
    error: phone ? undefined : 'No phone number on record',
  }
  if (phone) {
    smsResult = await sendSms(phone, type, templateData)
  } else {
    log('warn', `[SMS] Skipped — patient has no phone number`)
  }

  // 5. Insert notification rows (email + sms + in_app)
  log('info', `Inserting notification rows — email:${emailResult.ok ? '✅' : '❌'} sms:${smsResult.ok ? '✅' : '❌'}`)

  const { error: insertErr } = await supabaseAdmin.from('notifications').insert([
    {
      patient_id,
      type,
      channel:   'email',
      subject:   emailSubject,
      status:    email ? (emailResult.ok ? 'sent' : 'failed') : 'failed',
      error:     emailResult.error ?? null,
      provider:  emailResult.provider,
      sent_at:   emailResult.ok ? new Date().toISOString() : null,
    },
    {
      patient_id,
      type,
      channel:   'sms',
      subject:   type,
      status:    phone ? (smsResult.ok ? 'sent' : 'failed') : 'failed',
      error:     smsResult.error ?? null,
      provider:  smsResult.provider,
      sent_at:   smsResult.ok ? new Date().toISOString() : null,
    },
    {
      patient_id,
      type,
      channel:  'in_app',
      subject:  emailSubject,
      status:   'sent',
      provider: 'internal',
      sent_at:  new Date().toISOString(),
    },
  ])

  if (insertErr) {
    log('error', `Failed to insert notification rows — ${insertErr.message}`)
  } else {
    log('info', `Notification rows inserted successfully`)
  }

  // 6. Insert interaction row
  const { error: interactionErr } = await supabaseAdmin.from('interactions').insert({
    patient_id,
    type:         'reminder',
    title:        `Notification: ${type.replace(/_/g, ' ')}`,
    description:  emailSubject,
    triggered_by: null,
  })

  if (interactionErr) {
    log('warn', `Failed to insert interaction row — ${interactionErr.message}`)
  }

  const elapsed = Date.now() - startTime
  log('info', `━━━ notifyPatient DONE ━━━ elapsed=${elapsed}ms`)
}
