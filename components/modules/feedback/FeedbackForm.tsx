'use client'

import React, { useState } from 'react'
import { format } from 'date-fns'
import { Loader2, MessageSquareWarning } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import StarRating from '@/components/modules/feedback/StarRating'

const schema = z.object({
  rating:    z.number().min(1, 'Please select a rating').max(5),
  comment:   z.string().optional(),
  complaint: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

interface FeedbackFormProps {
  appointmentId: string
  doctorName: string
  scheduledAt: string   // ISO string
  patientId: string
  onSuccess?: () => void
}

export default function FeedbackForm({ appointmentId, doctorName, scheduledAt, patientId, onSuccess }: FeedbackFormProps) {
  const [loading, setLoading]           = useState(false)
  const [showComplaint, setShowComplaint] = useState(false)
  const [submitted, setSubmitted]       = useState(false)

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 0 },
  })

  const rating = watch('rating')

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_id: appointmentId,
          patient_id:     patientId,
          rating:         data.rating,
          comment:        data.comment || null,
          complaint:      data.complaint || null,
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Submission failed')
      toast.success('Thank you for your feedback!')
      setSubmitted(true)
      onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit feedback')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="text-center py-12 space-y-3">
        <div className="text-5xl">🎉</div>
        <h2 className="text-xl font-bold">Thank you for your feedback!</h2>
        <p className="text-muted-foreground text-sm">Your response helps us improve our services.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Appointment info */}
      <div className="rounded-xl border border-border bg-muted/20 p-5 space-y-1">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">Your Appointment</p>
        <p className="font-semibold text-base">Dr. {doctorName}</p>
        <p className="text-sm text-muted-foreground">{format(new Date(scheduledAt), 'EEEE, dd MMMM yyyy — h:mm a')}</p>
      </div>

      {/* Star rating */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">How would you rate your experience? <span className="text-destructive">*</span></Label>
        <StarRating
          value={rating}
          onChange={(v) => setValue('rating', v, { shouldValidate: true })}
          size="lg"
        />
        {errors.rating && <p className="text-xs text-destructive">{errors.rating.message}</p>}
      </div>

      {/* Comment */}
      <div className="space-y-1.5">
        <Label htmlFor="fb_comment">Comments <span className="text-muted-foreground text-xs">(optional)</span></Label>
        <Textarea id="fb_comment" rows={4} placeholder="Share your experience…" {...register('comment')} />
      </div>

      {/* Complaint toggle */}
      {!showComplaint ? (
        <button type="button" onClick={() => setShowComplaint(true)}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground underline underline-offset-2">
          <MessageSquareWarning className="h-3.5 w-3.5" />
          Report a complaint
        </button>
      ) : (
        <div className="space-y-1.5 border-l-4 border-l-destructive/40 pl-4">
          <Label htmlFor="fb_complaint" className="text-destructive text-sm">Complaint</Label>
          <Textarea id="fb_complaint" rows={3} placeholder="Describe the issue in detail…" {...register('complaint')} />
          <p className="text-xs text-muted-foreground">Complaints are reviewed by our admin team within 48 hours.</p>
        </div>
      )}

      <Button type="submit" disabled={loading || rating === 0} className="w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
        Submit Feedback
      </Button>
    </form>
  )
}
