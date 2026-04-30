import {
  Body, Container, Head, Heading, Html, Preview,
  Section, Text, Hr, Button,
} from '@react-email/components'
import { format } from 'date-fns'
import React from 'react'

const P = { navy: '#030029', peach: '#E09E80', rose: '#C76668', muted: '#6B7280', white: '#FFFFFF', border: '#E5E7EB' }

interface BillingAlertEmailProps {
  patient_name: string
  amount_due: number
  due_date: string      // ISO or YYYY-MM-DD
  bill_reference: string
  currency?: string
  base_url?: string
}

export default function BillingAlertEmail({
  patient_name, amount_due, due_date, bill_reference, currency = 'INR', base_url = process.env.NEXT_PUBLIC_APP_URL ?? '',
}: BillingAlertEmailProps) {
  const isOverdue = new Date(due_date) < new Date()

  return (
    <Html>
      <Head />
      <Preview>Payment due: {currency} {amount_due.toLocaleString()} by {format(new Date(due_date), 'dd MMM yyyy')}</Preview>
      <Body style={{ backgroundColor: '#F9FAFB', fontFamily: 'Inter, Helvetica, Arial, sans-serif', margin: 0, padding: '32px 0' }}>
        <Container style={{ maxWidth: 560, margin: '0 auto', backgroundColor: P.white, borderRadius: 12, overflow: 'hidden', border: `1px solid ${P.border}` }}>
          <Section style={{ backgroundColor: P.navy, padding: '28px 40px' }}>
            <Heading style={{ color: P.peach, fontSize: 24, fontWeight: 700, letterSpacing: 1, margin: 0 }}>MediCRM</Heading>
          </Section>
          <Section style={{ backgroundColor: isOverdue ? '#FEF2F2' : '#FEF3C7', padding: '14px 40px', borderBottom: `1px solid ${P.border}` }}>
            <Text style={{ color: isOverdue ? '#991B1B' : '#92400E', fontWeight: 700, fontSize: 13, margin: 0 }}>
              {isOverdue ? '🔴 Payment Overdue' : '💳 Payment Due Soon'}
            </Text>
          </Section>
          <Section style={{ padding: '32px 40px' }}>
            <Text style={{ fontSize: 15, color: '#111827', margin: '0 0 24px' }}>
              Hi <strong>{patient_name}</strong>, {isOverdue ? 'a payment is overdue for your account.' : 'a payment is due for your account.'}
            </Text>
            <Section style={{ backgroundColor: '#F9FAFB', borderRadius: 8, border: `1px solid ${P.border}`, padding: '20px 24px', marginBottom: 24 }}>
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Amount Due</Text>
              <Text style={{ fontSize: 28, fontWeight: 800, color: P.rose, margin: '4px 0 12px' }}>
                {currency} {amount_due.toLocaleString('en-IN')}
              </Text>
              <Hr style={{ borderColor: P.border, margin: '0 0 12px' }} />
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Due Date</Text>
              <Text style={{ fontSize: 14, fontWeight: 600, color: isOverdue ? P.rose : '#111827', margin: '4px 0 12px' }}>
                {format(new Date(due_date), 'dd MMMM yyyy')}
              </Text>
              <Hr style={{ borderColor: P.border, margin: '0 0 12px' }} />
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Bill Reference</Text>
              <Text style={{ fontSize: 13, fontFamily: 'monospace', color: '#111827', margin: '4px 0 0' }}>{bill_reference}</Text>
            </Section>
            <Button
              href={`${base_url}/dashboard/patient/billing`}
              style={{
                backgroundColor: P.navy, color: P.white, borderRadius: 8, padding: '12px 24px',
                fontSize: 14, fontWeight: 600, textDecoration: 'none', display: 'inline-block',
              }}
            >
              View Bill & Pay
            </Button>
          </Section>
          <Section style={{ backgroundColor: '#F9FAFB', borderTop: `1px solid ${P.border}`, padding: '16px 40px' }}>
            <Text style={{ fontSize: 11, color: P.muted, margin: 0 }}>Automated billing alert from MediCRM. Do not reply.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
