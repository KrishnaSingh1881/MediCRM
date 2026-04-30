'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { Plus, CheckCircle, XCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import DataTable from '@/components/shared/DataTable'
import CreateReferralModal from '@/components/modules/referrals/CreateReferralModal'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils'
import type { TableColumn } from '@/types'

const STATUS_STYLE: Record<string, string> = {
  pending:   'bg-amber-400/10 text-amber-400 border-amber-400/20',
  accepted:  'bg-blue-400/10 text-blue-400 border-blue-400/20',
  completed: 'bg-green-400/10 text-green-400 border-green-400/20',
  rejected:  'bg-destructive/10 text-destructive border-destructive/20',
}

export default function DoctorReferralsPage() {
  const { profile } = useUser()
  const [doctorId, setDoctorId]         = useState<string>('')
  const [sent, setSent]                 = useState<any[]>([])
  const [received, setReceived]         = useState<any[]>([])
  const [loading, setLoading]           = useState(true)
  const [createOpen, setCreateOpen]     = useState(false)

  useEffect(() => {
    if (!profile?.id) return
    supabase.from('doctors').select('id').eq('profile_id', profile.id).single()
      .then(({ data }) => { if (data) setDoctorId(data.id) })
  }, [profile?.id])

  const load = useCallback(async () => {
    if (!doctorId) return
    setLoading(true)
    const [sentRes, receivedRes] = await Promise.all([
      supabase.from('referrals').select('*, patient:patients(*, profile:profiles(*)), to:doctors!referred_to_doctor_id(*, profile:profiles(*))').eq('referring_doctor_id', doctorId).order('referred_at', { ascending: false }),
      supabase.from('referrals').select('*, patient:patients(*, profile:profiles(*)), from:doctors!referring_doctor_id(*, profile:profiles(*))').eq('referred_to_doctor_id', doctorId).order('referred_at', { ascending: false }),
    ])
    setSent(sentRes.data ?? [])
    setReceived(receivedRes.data ?? [])
    setLoading(false)
  }, [doctorId])

  useEffect(() => { load() }, [load])

  const updateStatus = async (id: string, status: 'accepted' | 'rejected') => {
    const { error } = await supabase.from('referrals').update({ status }).eq('id', id)
    if (error) { toast.error('Failed to update referral'); return }
    toast.success(`Referral ${status}`)
    load()
  }

  const sentColumns: TableColumn<any>[] = [
    {
      key: 'referred_at',
      label: 'Date',
      sortable: true,
      render: (v) => format(new Date(v as string), 'dd MMM yyyy'),
    },
    {
      key: 'patient',
      label: 'Patient',
      render: (_, row) => <span className="font-medium">{row.patient?.profile?.full_name ?? '—'}</span>,
    },
    {
      key: 'to',
      label: 'Referred To',
      render: (_, row) => `Dr. ${row.to?.profile?.full_name ?? '—'} (${row.to?.specialization ?? ''})`,
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'status',
      label: 'Status',
      render: (v) => (
        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border capitalize', STATUS_STYLE[v as string])}>
          {String(v)}
        </span>
      ),
    },
  ]

  const receivedColumns: TableColumn<any>[] = [
    {
      key: 'referred_at',
      label: 'Date',
      sortable: true,
      render: (v) => format(new Date(v as string), 'dd MMM yyyy'),
    },
    {
      key: 'patient',
      label: 'Patient',
      render: (_, row) => <span className="font-medium">{row.patient?.profile?.full_name ?? '—'}</span>,
    },
    {
      key: 'from',
      label: 'From Doctor',
      render: (_, row) => `Dr. ${row.from?.profile?.full_name ?? '—'}`,
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'status',
      label: 'Status',
      render: (v) => (
        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border capitalize', STATUS_STYLE[v as string])}>
          {String(v)}
        </span>
      ),
    },
    {
      key: 'id',
      label: 'Actions',
      render: (v, row) => row.status === 'pending' ? (
        <div className="flex items-center gap-1.5">
          <button onClick={() => updateStatus(v as string, 'accepted')}
            className="inline-flex items-center gap-1 text-xs text-green-500 hover:text-green-400">
            <CheckCircle className="h-3.5 w-3.5" />Accept
          </button>
          <span className="text-border">|</span>
          <button onClick={() => updateStatus(v as string, 'rejected')}
            className="inline-flex items-center gap-1 text-xs text-destructive hover:text-destructive/80">
            <XCircle className="h-3.5 w-3.5" />Reject
          </button>
        </div>
      ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Referrals</h1>
          <p className="text-sm text-muted-foreground mt-1">Sent and received patient referrals</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />Create Referral
        </Button>
      </div>

      <Tabs defaultValue="received">
        <TabsList className="mb-4">
          <TabsTrigger value="received">
            Received <span className="ml-1.5 text-xs rounded-full bg-primary/20 text-primary px-1.5">{received.length}</span>
          </TabsTrigger>
          <TabsTrigger value="sent">
            Sent <span className="ml-1.5 text-xs rounded-full bg-muted text-muted-foreground px-1.5">{sent.length}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="received">
          <DataTable columns={receivedColumns} data={received} isLoading={loading}
            searchPlaceholder="Search patient or doctor…" emptyMessage="No referrals received." />
        </TabsContent>
        <TabsContent value="sent">
          <DataTable columns={sentColumns} data={sent} isLoading={loading}
            searchPlaceholder="Search patient or specialist…" emptyMessage="No referrals sent." />
        </TabsContent>
      </Tabs>

      <CreateReferralModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        referringDoctorId={doctorId}
        onSuccess={load}
      />
    </div>
  )
}
