import {
  Body, Container, Head, Heading, Hr, Html, Preview,
  Section, Text, Button,
} from '@react-email/components'
import { format } from 'date-fns'
import React from 'react'

const P = { navy: '#030029', peach: '#E09E80', rose: '#C76668', cream: '#F3F4D7', muted: '#6B7280', white: '#FFFFFF', border: '#E5E7EB' }

interface PrescriptionIssuedEmailProps {
  patient_name: string
  doctor_name: string
  diagnosis: string
  prescription_id: string
  base_url?: string
}

export default function PrescriptionIssuedEmail({
  patient_name, doctor_name, diagnosis, prescription_id, base_url = process.env.NEXT_PUBLIC_APP_URL ?? '',
}: PrescriptionIssuedEmailProps) {
  const downloadUrl = `${base_url}/api/prescriptions/${prescription_id}/pdf`

  return (
    <Html>
      <Head />
      <Preview>New prescription from Dr. {doctor_name}</Preview>
      <Body style={{ backgroundColor: '#F9FAFB', fontFamily: 'Inter, Helvetica, Arial, sans-serif', margin: 0, padding: '32px 0' }}>
        <Container style={{ maxWidth: 560, margin: '0 auto', backgroundColor: P.white, borderRadius: 12, overflow: 'hidden', border: `1px solid ${P.border}` }}>
          <Section style={{ backgroundColor: P.navy, padding: '28px 40px' }}>
            <Heading style={{ color: P.peach, fontSize: 24, fontWeight: 700, letterSpacing: 1, margin: 0 }}>MediCRM</Heading>
          </Section>
          <Section style={{ backgroundColor: P.cream, padding: '14px 40px', borderBottom: `1px solid ${P.border}` }}>
            <Text style={{ color: P.navy, fontWeight: 700, fontSize: 13, margin: 0 }}>💊 New Prescription Issued</Text>
          </Section>
          <Section style={{ padding: '32px 40px' }}>
            <Text style={{ fontSize: 15, color: '#111827', margin: '0 0 24px' }}>
              Hi <strong>{patient_name}</strong>, Dr. <strong>{doctor_name}</strong> has issued you a new prescription.
            </Text>
            <Section style={{ backgroundColor: '#F9FAFB', borderRadius: 8, border: `1px solid ${P.border}`, padding: '20px 24px', marginBottom: 24 }}>
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Diagnosis</Text>
              <Text style={{ fontSize: 16, fontWeight: 700, color: P.navy, margin: '6px 0 0' }}>{diagnosis}</Text>
              <Hr style={{ borderColor: P.border, margin: '14px 0' }} />
              <Text style={{ fontSize: 10, color: P.muted, textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Prescribed by</Text>
              <Text style={{ fontSize: 14, fontWeight: 600, color: '#111827', margin: '4px 0 0' }}>Dr. {doctor_name}</Text>
            </Section>
            <Button
              href={downloadUrl}
              style={{
                backgroundColor: P.rose, color: P.white, borderRadius: 8, padding: '12px 24px',
                fontSize: 14, fontWeight: 600, textDecoration: 'none', display: 'inline-block',
              }}
            >
              Download Prescription PDF
            </Button>
            <Text style={{ fontSize: 12, color: P.muted, marginTop: 16 }}>
              Ref: #{prescription_id.slice(0, 8).toUpperCase()}
            </Text>
          </Section>
          <Section style={{ backgroundColor: '#F9FAFB', borderTop: `1px solid ${P.border}`, padding: '16px 40px' }}>
            <Text style={{ fontSize: 11, color: P.muted, margin: 0 }}>Automated message from MediCRM. Do not reply.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
