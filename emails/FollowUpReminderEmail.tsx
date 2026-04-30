import {
  Body, Container, Head, Heading, Html, Preview,
  Section, Text, Hr,
} from '@react-email/components'
import { format } from 'date-fns'
import React from 'react'

const P = { navy: '#030029', peach: '#E09E80', muted: '#6B7280', white: '#FFFFFF', border: '#E5E7EB' }

interface FollowUpReminderEmailProps {
  patient_name: string
  doctor_name: string
  scheduled_date: string // YYYY-MM-DD
  reason?: string
}

export default function FollowUpReminderEmail({ patient_name, doctor_name, scheduled_date, reason }: FollowUpReminderEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Follow-up reminder for {format(new Date(scheduled_date), 'dd MMM yyyy')}</Preview>
      <Body style={{ backgroundColor: '#F9FAFB', fontFamily: 'Inter, Helvetica, Arial, sans-serif', margin: 0, padding: '32px 0' }}>
        <Container style={{ maxWidth: 560, margin: '0 auto', backgroundColor: P.white, borderRadius: 12, overflow: 'hidden', border: `1px solid ${P.border}` }}>
          <Section style={{ backgroundColor: P.navy, padding: '28px 40px' }}>
            <Heading style={{ color: P.peach, fontSize: 24, fontWeight: 700, letterSpacing: 1, margin: 0 }}>MediCRM</Heading>
          </Section>
          <Section style={{ backgroundColor: '#EFF6FF', padding: '14px 40px', borderBottom: `1px solid ${P.border}` }}>
            <Text style={{ color: '#1D4ED8', fontWeight: 700, fontSize: 13, margin: 0 }}>📅 Follow-up Reminder</Text>
          </Section>
          <Section style={{ padding: '32px 40px' }}>
            <Text style={{ fontSize: 15, color: '#111827', margin: '0 0 20px' }}>
              Hi <strong>{patient_name}</strong>, you have a scheduled follow-up appointment tomorrow.
            </Text>
            <Section style={{ backgroundColor: '#F9FAFB', borderRadius: 8, border: `1px solid ${P.border}`, padding: '20px 24px' }}>
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Scheduled Date</Text>
              <Text style={{ fontSize: 16, fontWeight: 700, color: P.navy, margin: '4px 0 12px' }}>
                {format(new Date(scheduled_date), 'EEEE, dd MMMM yyyy')}
              </Text>
              <Hr style={{ borderColor: P.border, margin: '0 0 12px' }} />
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Doctor</Text>
              <Text style={{ fontSize: 14, fontWeight: 600, color: '#111827', margin: '4px 0 0' }}>Dr. {doctor_name}</Text>
              {reason && (
                <>
                  <Hr style={{ borderColor: P.border, margin: '12px 0' }} />
                  <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Reason</Text>
                  <Text style={{ fontSize: 13, color: '#374151', margin: '4px 0 0' }}>{reason}</Text>
                </>
              )}
            </Section>
          </Section>
          <Section style={{ backgroundColor: '#F9FAFB', borderTop: `1px solid ${P.border}`, padding: '16px 40px' }}>
            <Text style={{ fontSize: 11, color: P.muted, margin: 0 }}>Automated reminder from MediCRM. Do not reply.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
