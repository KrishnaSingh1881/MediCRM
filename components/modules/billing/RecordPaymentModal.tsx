'use client'

import React, { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const PAYMENT_METHODS = [
  { value: 'cash',          label: 'Cash' },
  { value: 'card',          label: 'Card' },
  { value: 'upi',           label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'insurance',     label: 'Insurance' },
  { value: 'other',         label: 'Other' },
]

const schema = z.object({
  amount:           z.number({ invalid_type_error: 'Amount required' }).positive('Must be positive'),
  payment_method:   z.string().min(1, 'Payment method required'),
  reference_number: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

interface RecordPaymentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  billId: string
  remainingBalance: number
  onSuccess?: () => void
}

export default function RecordPaymentModal({ open, onOpenChange, billId, remainingBalance, onSuccess }: RecordPaymentModalProps) {
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(
      schema.refine((d) => d.amount <= remainingBalance, {
        message: `Cannot exceed remaining balance of ₹${remainingBalance.toLocaleString('en-IN')}`,
        path: ['amount'],
      })
    ),
  })

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bill_id:          billId,
          amount:           data.amount,
          payment_method:   data.payment_method,
          reference_number: data.reference_number || null,
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Payment failed')
      toast.success('Payment recorded successfully')
      reset()
      onOpenChange(false)
      onSuccess?.()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-1">
          <div className="rounded-lg bg-muted/30 px-4 py-3 border border-border">
            <p className="text-xs text-muted-foreground">Remaining Balance</p>
            <p className="text-2xl font-bold mt-0.5">
              ₹{remainingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay_amount">Amount <span className="text-destructive">*</span></Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
              <Input
                id="pay_amount"
                type="number"
                min={0.01}
                step={0.01}
                max={remainingBalance}
                placeholder="0.00"
                className="pl-7"
                {...register('amount', { valueAsNumber: true })}
              />
            </div>
            {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Payment Method <span className="text-destructive">*</span></Label>
            <Controller name="payment_method" control={control} render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger><SelectValue placeholder="Select method…" /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
            {errors.payment_method && <p className="text-xs text-destructive">{errors.payment_method.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay_ref">Reference Number <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Input id="pay_ref" placeholder="Transaction / cheque / UPI ref…" {...register('reference_number')} />
          </div>

          <DialogFooter className="pt-1" showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Record Payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
