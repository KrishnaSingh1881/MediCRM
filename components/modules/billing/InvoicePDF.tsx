import {
  Document, Page, Text, View, StyleSheet, Image,
} from '@react-pdf/renderer'
import { format } from 'date-fns'

// ─── Twilight Blossom palette ────────────────────────────────────────────────
const P = {
  navy:   '#030029',
  peach:  '#E09E80',
  rose:   '#C76668',
  cream:  '#F3F4D7',
  muted:  '#6B7280',
  light:  '#F9FAFB',
  border: '#E5E7EB',
  white:  '#FFFFFF',
  black:  '#111827',
}

const styles = StyleSheet.create({
  page:        { backgroundColor: P.white, fontFamily: 'Helvetica', fontSize: 9, color: P.black, paddingHorizontal: 40, paddingVertical: 36 },
  header:      { backgroundColor: P.navy, marginHorizontal: -40, marginTop: -36, paddingHorizontal: 40, paddingVertical: 20, marginBottom: 24 },
  brand:       { color: P.peach, fontSize: 20, fontFamily: 'Helvetica-Bold', letterSpacing: 1 },
  brandSub:    { color: 'rgba(255,255,255,0.5)', fontSize: 8, marginTop: 2 },
  invoiceTag:  { color: P.white, fontSize: 22, fontFamily: 'Helvetica-Bold', textAlign: 'right' },
  invoiceNum:  { color: P.peach, fontSize: 9, textAlign: 'right', marginTop: 2 },
  row:         { flexDirection: 'row' },
  col:         { flex: 1 },
  section:     { marginBottom: 18 },
  label:       { color: P.muted, fontSize: 7, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 3 },
  value:       { fontSize: 9, color: P.black },
  valueBold:   { fontSize: 9, color: P.black, fontFamily: 'Helvetica-Bold' },
  divider:     { borderBottom: 1, borderColor: P.border, marginVertical: 10 },
  // Table
  tableHeader: { flexDirection: 'row', backgroundColor: P.navy, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 3, marginBottom: 2 },
  thText:      { color: P.white, fontSize: 8, fontFamily: 'Helvetica-Bold' },
  tableRow:    { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 5, borderBottom: 1, borderColor: P.border },
  tableRowAlt: { backgroundColor: '#F9FAFB' },
  tdText:      { color: P.black, fontSize: 9 },
  // Totals
  totalBox:    { backgroundColor: P.light, borderRadius: 6, padding: 12, marginTop: 12 },
  totalLabel:  { color: P.muted, fontSize: 8 },
  totalValue:  { fontFamily: 'Helvetica-Bold', fontSize: 10, color: P.black },
  balanceDue:  { fontFamily: 'Helvetica-Bold', fontSize: 14, color: P.rose },
  // Footer
  footer:      { position: 'absolute', bottom: 24, left: 40, right: 40, borderTop: 1, borderColor: P.border, paddingTop: 8 },
  footerText:  { color: P.muted, fontSize: 7, textAlign: 'center' },
})

export interface InvoicePDFProps {
  bill: {
    id: string
    invoice_number: string
    created_at: string
    due_date: string
    status: string
    total_amount: number
    paid_amount: number
    notes?: string
  }
  items: Array<{ description: string; quantity: number; unit_price: number }>
  patient: { full_name: string; email?: string; phone?: string; address?: string }
  payments: Array<{ amount: number; payment_method: string; paid_at: string; reference_number?: string }>
}

export default function InvoicePDF({ bill, items, patient, payments }: InvoicePDFProps) {
  const balance     = bill.total_amount - bill.paid_amount
  const isOverdue   = new Date(bill.due_date) < new Date() && bill.status !== 'paid'
  const hasBalance  = balance > 0

  return (
    <Document title={`Invoice ${bill.invoice_number}`} author="MediCRM">
      <Page size="A4" style={styles.page}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
            <View>
              <Text style={styles.brand}>MediCRM</Text>
              <Text style={styles.brandSub}>Healthcare Management System</Text>
            </View>
            <View>
              <Text style={styles.invoiceTag}>INVOICE</Text>
              <Text style={styles.invoiceNum}>#{bill.invoice_number}</Text>
            </View>
          </View>
        </View>

        {/* ── Dates + Status ── */}
        <View style={[styles.row, styles.section]}>
          <View style={styles.col}>
            <Text style={styles.label}>Issue Date</Text>
            <Text style={styles.valueBold}>{format(new Date(bill.created_at), 'dd MMMM yyyy')}</Text>
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Due Date</Text>
            <Text style={[styles.valueBold, isOverdue ? { color: P.rose } : {}]}>
              {format(new Date(bill.due_date), 'dd MMMM yyyy')}
              {isOverdue ? ' (Overdue)' : ''}
            </Text>
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Status</Text>
            <Text style={[styles.valueBold, { textTransform: 'capitalize' }]}>{bill.status}</Text>
          </View>
        </View>

        {/* ── Patient Info ── */}
        <View style={styles.section}>
          <Text style={styles.label}>Bill To</Text>
          <Text style={styles.valueBold}>{patient.full_name}</Text>
          {patient.phone   && <Text style={styles.value}>{patient.phone}</Text>}
          {patient.email   && <Text style={styles.value}>{patient.email}</Text>}
          {patient.address && <Text style={styles.value}>{patient.address}</Text>}
        </View>

        <View style={styles.divider} />

        {/* ── Items table ── */}
        <View style={styles.section}>
          <View style={styles.tableHeader}>
            <Text style={[styles.thText, { flex: 3 }]}>Description</Text>
            <Text style={[styles.thText, { flex: 1, textAlign: 'center' }]}>Qty</Text>
            <Text style={[styles.thText, { flex: 1.5, textAlign: 'right' }]}>Unit Price</Text>
            <Text style={[styles.thText, { flex: 1.5, textAlign: 'right' }]}>Total</Text>
          </View>
          {items.map((item, i) => (
            <View key={i} style={[styles.tableRow, i % 2 !== 0 ? styles.tableRowAlt : {}]}>
              <Text style={[styles.tdText, { flex: 3 }]}>{item.description}</Text>
              <Text style={[styles.tdText, { flex: 1, textAlign: 'center' }]}>{item.quantity}</Text>
              <Text style={[styles.tdText, { flex: 1.5, textAlign: 'right' }]}>
                ₹{item.unit_price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
              <Text style={[styles.tdText, { flex: 1.5, textAlign: 'right' }]}>
                ₹{(item.quantity * item.unit_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Totals ── */}
        <View style={styles.totalBox}>
          <View style={[styles.row, { justifyContent: 'flex-end', marginBottom: 6 }]}>
            <Text style={[styles.totalLabel, { marginRight: 32 }]}>Subtotal</Text>
            <Text style={styles.totalValue}>
              ₹{bill.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </Text>
          </View>
          {bill.paid_amount > 0 && (
            <View style={[styles.row, { justifyContent: 'flex-end', marginBottom: 6 }]}>
              <Text style={[styles.totalLabel, { marginRight: 32 }]}>Amount Paid</Text>
              <Text style={[styles.totalValue, { color: '#22C55E' }]}>
                − ₹{bill.paid_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            </View>
          )}
          <View style={[styles.row, { justifyContent: 'flex-end', borderTop: 1, borderColor: P.border, paddingTop: 8 }]}>
            <Text style={[styles.totalLabel, { marginRight: 32, fontSize: 10, color: P.black }]}>Balance Due</Text>
            <Text style={hasBalance ? styles.balanceDue : [styles.totalValue, { color: '#22C55E' }]}>
              ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        {/* ── Payment History ── */}
        {payments.length > 0 && (
          <View style={{ marginTop: 18 }}>
            <Text style={[styles.label, { marginBottom: 6 }]}>Payment History</Text>
            {payments.map((p, i) => (
              <View key={i} style={[styles.row, { marginBottom: 4, paddingBottom: 4, borderBottom: 1, borderColor: P.border }]}>
                <Text style={[styles.value, { flex: 2 }]}>{format(new Date(p.paid_at), 'dd MMM yyyy')}</Text>
                <Text style={[styles.value, { flex: 2, textTransform: 'capitalize' }]}>{p.payment_method.replace('_', ' ')}</Text>
                {p.reference_number && <Text style={[styles.value, { flex: 2, color: P.muted }]}>Ref: {p.reference_number}</Text>}
                <Text style={[styles.valueBold, { flex: 1.5, textAlign: 'right' }]}>
                  ₹{p.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Notes */}
        {bill.notes && (
          <View style={{ marginTop: 16 }}>
            <Text style={styles.label}>Notes</Text>
            <Text style={[styles.value, { color: P.muted }]}>{bill.notes}</Text>
          </View>
        )}

        {/* ── Footer ── */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            MediCRM Healthcare Management · Invoice #{bill.invoice_number} · Generated {format(new Date(), 'dd MMM yyyy, HH:mm')}
          </Text>
          <Text style={[styles.footerText, { marginTop: 2, color: P.rose }]}>
            This is a computer-generated invoice and does not require a physical signature.
          </Text>
        </View>

      </Page>
    </Document>
  )
}
