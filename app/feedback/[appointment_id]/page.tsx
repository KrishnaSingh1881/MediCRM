import { createClient } from '@supabase/supabase-js'
import { notFound } from 'next/navigation'
import FeedbackForm from '@/components/modules/feedback/FeedbackForm'
import { format } from 'date-fns'

/**
 * Public feedback page — no auth required.
 * Accessible at /feedback/[appointment_id] from the completion email link.
 */

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)

interface Props { params: Promise<{ appointment_id: string }> }

export default async function FeedbackPage({ params }: Props) {
  const { appointment_id } = await params

  // Fetch appointment details (service-role bypasses auth)
  const { data: appointment } = await supabaseAdmin
    .from('appointments')
    .select('id, patient_id, scheduled_at, status, doctor:doctors(*, profile:profiles(full_name))')
    .eq('id', appointment_id)
    .single()

  if (!appointment || appointment.status !== 'completed') return notFound()

  // Check if feedback already exists
  const { data: existing } = await supabaseAdmin
    .from('feedback')
    .select('id')
    .eq('appointment_id', appointment_id)
    .single()

  const doctorName  = (appointment.doctor as any)?.profile?.full_name ?? 'your doctor'
  const scheduledAt = appointment.scheduled_at

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#030029] via-[#162147] to-[#030029] flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Brand header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-[#E09E80] tracking-wide">MediCRM</h1>
          <p className="text-white/50 text-sm mt-1">Your feedback matters</p>
        </div>

        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8">
          <h2 className="text-xl font-bold text-white mb-1">Rate Your Visit</h2>
          <p className="text-white/60 text-sm mb-6">
            {format(new Date(scheduledAt), 'dd MMMM yyyy')} with Dr. {doctorName}
          </p>

          {existing ? (
            <div className="text-center py-8 space-y-2">
              <p className="text-3xl">✅</p>
              <p className="text-white font-semibold">Feedback already submitted</p>
              <p className="text-white/50 text-sm">Thank you for your response!</p>
            </div>
          ) : (
            <FeedbackFormWrapper
              appointmentId={appointment_id}
              doctorName={doctorName}
              scheduledAt={scheduledAt}
              patientId={appointment.patient_id}
            />
          )}
        </div>
      </div>
    </div>
  )
}

// ─── API route for submission (POST /api/feedback) ─────────────────────────

// Client wrapper to avoid mixing server/client in same file
function FeedbackFormWrapper(props: { appointmentId: string; doctorName: string; scheduledAt: string; patientId: string }) {
  // This is a server component page — FeedbackForm is a client component
  // Next.js handles the boundary automatically
  return <FeedbackForm {...props} />
}
