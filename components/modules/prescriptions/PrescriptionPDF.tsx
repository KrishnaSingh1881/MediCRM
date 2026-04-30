import React from 'react'
import {
  Document, Page, Text, View, StyleSheet, Font,
} from '@react-pdf/renderer'
import type { Prescription, PrescriptionItem, Doctor, Patient, Profile } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Twilight Blossom palette (PDF-safe hex)
// ─────────────────────────────────────────────────────────────────────────────

const P = {
  navy:     '#030029',
  navyMid:  '#162147',
  cream:    '#F3F4D7',
  peach:    '#E09E80',
  rose:     '#C76668',
  muted:    '#6B7280',
  border:   '#E5E7EB',
  white:    '#FFFFFF',
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  page: {
    backgroundColor: P.white,
    paddingVertical: 36,
    paddingHorizontal: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#111827',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: P.peach,
  },
  brandName: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: P.navy,
    letterSpacing: 1,
  },
  brandTagline: {
    fontSize: 8,
    color: P.muted,
    marginTop: 2,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  headerLabel: {
    fontSize: 7,
    color: P.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerValue: {
    fontSize: 9,
    color: '#111827',
    marginTop: 1,
  },

  // Info Cards Row
  infoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  infoCard: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: P.border,
    backgroundColor: '#FAFAFA',
    padding: 10,
  },
  infoCardTitle: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: P.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 5,
  },
  infoLine: {
    fontSize: 9,
    color: '#111827',
    marginBottom: 2,
  },
  infoLineLabel: {
    color: P.muted,
  },

  // Diagnosis section
  diagnosisBox: {
    backgroundColor: P.cream,
    borderRadius: 6,
    padding: 12,
    marginBottom: 16,
  },
  diagnosisLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: P.navyMid,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  diagnosisText: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: P.navy,
  },

  // Rx Title
  rxTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: P.rose,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  // Medicine Table
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: P.navyMid,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 2,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: P.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  tableRowAlt: {
    backgroundColor: '#F9FAFB',
  },
  thText: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: P.white,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  tdText: {
    fontSize: 9,
    color: '#111827',
  },
  col1: { width: '25%' },
  col2: { width: '15%' },
  col3: { width: '20%' },
  col4: { width: '15%' },
  col5: { width: '25%' },

  // Notes
  notesBox: {
    marginTop: 14,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: P.peach,
    backgroundColor: '#FFFBF5',
  },
  notesLabel: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: P.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 9,
    color: '#374151',
    lineHeight: 1.5,
  },

  // Signature
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 28,
  },
  signatureBox: {
    alignItems: 'center',
    width: 140,
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: '#D1D5DB',
    width: '100%',
    marginBottom: 4,
  },
  signatureName: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: P.navy,
  },
  signatureSpecialty: {
    fontSize: 8,
    color: P.muted,
    marginTop: 1,
  },

  // Footer
  footer: {
    marginTop: 'auto',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: P.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 7.5,
    color: P.muted,
  },
  footerBrand: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: P.peach,
  },
})

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface PrescriptionPDFProps {
  prescription: Prescription
  items: PrescriptionItem[]
  doctor: Doctor & { profile: Profile }
  patient: Patient & { profile: Profile }
}

// ─────────────────────────────────────────────────────────────────────────────
// Document
// ─────────────────────────────────────────────────────────────────────────────

export default function PrescriptionPDF({ prescription, items, doctor, patient }: PrescriptionPDFProps) {
  const issuedDate = new Date(prescription.created_at)

  return (
    <Document title={`Prescription — ${patient.profile.full_name}`} author="MediCRM" creator="MediCRM">
      <Page size="A4" style={s.page}>

        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.brandName}>MediCRM</Text>
            <Text style={s.brandTagline}>Healthcare Management System</Text>
          </View>
          <View style={s.headerRight}>
            <Text style={s.headerLabel}>Prescription ID</Text>
            <Text style={s.headerValue}>#{prescription.id.slice(0, 8).toUpperCase()}</Text>
            <Text style={[s.headerLabel, { marginTop: 6 }]}>Date Issued</Text>
            <Text style={s.headerValue}>
              {issuedDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
            </Text>
          </View>
        </View>

        {/* Patient + Doctor cards */}
        <View style={s.infoRow}>
          <View style={s.infoCard}>
            <Text style={s.infoCardTitle}>Patient</Text>
            <Text style={[s.infoLine, { fontFamily: 'Helvetica-Bold', fontSize: 10 }]}>
              {patient.profile.full_name}
            </Text>
            {patient.date_of_birth && (
              <Text style={s.infoLine}>
                <Text style={s.infoLineLabel}>DOB: </Text>
                {new Date(patient.date_of_birth).toLocaleDateString('en-IN')}
              </Text>
            )}
            {patient.gender && (
              <Text style={s.infoLine}>
                <Text style={s.infoLineLabel}>Gender: </Text>
                <Text style={{ textTransform: 'capitalize' }}>{patient.gender}</Text>
              </Text>
            )}
            {patient.profile.phone && (
              <Text style={s.infoLine}>
                <Text style={s.infoLineLabel}>Phone: </Text>
                {patient.profile.phone}
              </Text>
            )}
          </View>

          <View style={s.infoCard}>
            <Text style={s.infoCardTitle}>Prescribing Doctor</Text>
            <Text style={[s.infoLine, { fontFamily: 'Helvetica-Bold', fontSize: 10 }]}>
              Dr. {doctor.profile.full_name}
            </Text>
            <Text style={s.infoLine}>
              <Text style={s.infoLineLabel}>Specialization: </Text>
              {doctor.specialization}
            </Text>
            {doctor.qualification && (
              <Text style={s.infoLine}>{doctor.qualification}</Text>
            )}
          </View>
        </View>

        {/* Diagnosis */}
        <View style={s.diagnosisBox}>
          <Text style={s.diagnosisLabel}>Diagnosis</Text>
          <Text style={s.diagnosisText}>{prescription.diagnosis}</Text>
        </View>

        {/* Rx Symbol + Medicine table */}
        <Text style={s.rxTitle}>℞  Medicines</Text>

        {/* Table Header */}
        <View style={s.tableHeader}>
          <Text style={[s.thText, s.col1]}>Medicine</Text>
          <Text style={[s.thText, s.col2]}>Dosage</Text>
          <Text style={[s.thText, s.col3]}>Frequency</Text>
          <Text style={[s.thText, s.col4]}>Duration</Text>
          <Text style={[s.thText, s.col5]}>Instructions</Text>
        </View>

        {/* Medicine rows */}
        {items.map((item, i) => (
          <View key={item.id} style={[s.tableRow, i % 2 !== 0 ? s.tableRowAlt : {}]}>
            <Text style={[s.tdText, s.col1, { fontFamily: 'Helvetica-Bold' }]}>{item.medicine_name}</Text>
            <Text style={[s.tdText, s.col2]}>{item.dosage}</Text>
            <Text style={[s.tdText, s.col3]}>{item.frequency}</Text>
            <Text style={[s.tdText, s.col4]}>{item.duration || '—'}</Text>
            <Text style={[s.tdText, s.col5]}>{item.instructions || '—'}</Text>
          </View>
        ))}

        {/* Additional Notes */}
        {prescription.notes && (
          <View style={s.notesBox}>
            <Text style={s.notesLabel}>Additional Notes</Text>
            <Text style={s.notesText}>{prescription.notes}</Text>
          </View>
        )}

        {/* Signature */}
        <View style={s.signatureRow}>
          <View style={s.signatureBox}>
            <View style={s.signatureLine} />
            <Text style={s.signatureName}>Dr. {doctor.profile.full_name}</Text>
            <Text style={s.signatureSpecialty}>{doctor.specialization}</Text>
            {doctor.qualification && (
              <Text style={[s.signatureSpecialty, { marginTop: 1 }]}>{doctor.qualification}</Text>
            )}
          </View>
        </View>

        {/* Footer */}
        <View style={s.footer}>
          <Text style={s.footerText}>
            {prescription.valid_until
              ? `Valid until: ${new Date(prescription.valid_until).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`
              : 'No expiry date specified'}
          </Text>
          <Text style={s.footerBrand}>MediCRM · Confidential Medical Document</Text>
        </View>

      </Page>
    </Document>
  )
}
