import {
  Body, Container, Head, Heading, Hr, Html, Preview,
  Section, Text, Row, Column, Img,
} from '@react-email/components'
import { format } from 'date-fns'
import React from 'react'

// ─── Twilight Blossom palette ────────────────────────────────────────────────
const P = {
  navy:    '#030029',
  peach:   '#E09E80',
  rose:    '#C76668',
  cream:   '#F3F4D7',
  muted:   '#6B7280',
  white:   '#FFFFFF',
  border:  '#E5E7EB',
}

interface AppointmentConfirmationEmailProps {
  patient_name: string
  doctor_name: string
  specialization?: string
  scheduled_at: string   // ISO string
  reason?: string
  appointment_id: string
}

export default function AppointmentConfirmationEmail({
  patient_name,
  doctor_name,
  specialization,
  scheduled_at,
  reason,
  appointment_id,
}: AppointmentConfirmationEmailProps) {
  const apptDate = new Date(scheduled_at)

  return (
    <Html>
      <Head />
      <Preview>Appointment confirmed — {format(apptDate, 'dd MMM yyyy, h:mm a')}</Preview>
      <Body style={{ backgroundColor: '#F9FAFB', fontFamily: 'Inter, Helvetica, Arial, sans-serif', margin: 0, padding: '32px 0' }}>
        <Container style={{ maxWidth: 560, margin: '0 auto', backgroundColor: P.white, borderRadius: 12, overflow: 'hidden', border: `1px solid ${P.border}` }}>

          {/* Header */}
          <Section style={{ backgroundColor: P.navy, padding: '28px 40px' }}>
            <Heading style={{ color: P.peach, fontSize: 24, fontWeight: 700, letterSpacing: 1, margin: 0 }}>
              MediCRM
            </Heading>
            <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, margin: '4px 0 0' }}>
              Healthcare Management System
            </Text>
          </Section>

          {/* Confirmation badge */}
          <Section style={{ backgroundColor: P.cream, padding: '14px 40px', borderBottom: `1px solid ${P.border}` }}>
            <Text style={{ color: P.navy, fontWeight: 700, fontSize: 13, margin: 0 }}>
              ✅ Appointment Confirmed
            </Text>
          </Section>

          {/* Body */}
          <Section style={{ padding: '32px 40px' }}>
            <Text style={{ fontSize: 15, color: '#111827', margin: '0 0 24px' }}>
              Hi <strong>{patient_name}</strong>, your appointment has been confirmed.
            </Text>

            {/* Details card */}
            <Section style={{ backgroundColor: '#F9FAFB', borderRadius: 8, border: `1px solid ${P.border}`, padding: '20px 24px', marginBottom: 24 }}>
              <Row style={{ marginBottom: 12 }}>
                <Column>
                  <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Date</Text>
                  <Text style={{ fontSize: 15, color: '#111827', fontWeight: 600, margin: '4px 0 0' }}>
                    {format(apptDate, 'EEEE, dd MMMM yyyy')}
                  </Text>
                </Column>
                <Column>
                  <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Time</Text>
                  <Text style={{ fontSize: 15, color: '#111827', fontWeight: 600, margin: '4px 0 0' }}>
                    {format(apptDate, 'h:mm a')}
                  </Text>
                </Column>
              </Row>
              <Hr style={{ borderColor: P.border, margin: '12px 0' }} />
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Doctor</Text>
              <Text style={{ fontSize: 14, color: '#111827', fontWeight: 600, margin: '4px 0 0' }}>
                Dr. {doctor_name}{specialization ? ` — ${specialization}` : ''}
              </Text>
              {reason && (
                <>
                  <Hr style={{ borderColor: P.border, margin: '12px 0' }} />
                  <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Reason</Text>
                  <Text style={{ fontSize: 13, color: '#374151', margin: '4px 0 0' }}>{reason}</Text>
                </>
              )}
            </Section>

            <Text style={{ fontSize: 13, color: P.muted }}>
              Please arrive 10 minutes before your scheduled time. Reference: #{appointment_id.slice(0, 8).toUpperCase()}
            </Text>
          </Section>

          {/* Footer */}
          <Section style={{ backgroundColor: '#F9FAFB', borderTop: `1px solid ${P.border}`, padding: '16px 40px' }}>
            <Text style={{ fontSize: 11, color: P.muted, margin: 0 }}>
              This is an automated message from MediCRM. Please do not reply to this email.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
