'use client'

import React, { useState, useCallback } from 'react'
import { format } from 'date-fns'
import { Bell, CheckCheck } from 'lucide-react'

import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useUser } from '@/hooks/useUser'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

interface Notification {
  id: string
  patient_id: string | null
  type: string
  channel: string
  subject: string
  status: string
  sent_at: string | null
  read_at: string | null
  created_at: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Type icon map
// ─────────────────────────────────────────────────────────────────────────────

const TYPE_DOT: Record<string, string> = {
  appointment_confirmation: 'bg-blue-400',
  appointment_reminder:     'bg-amber-400',
  prescription_issued:      'bg-primary',
  follow_up_reminder:       'bg-cyan-400',
  billing_alert:            'bg-rose-400',
  general:                  'bg-muted-foreground',
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function NotificationBell() {
  const { profile } = useUser()
  const [open, setOpen] = useState(false)

  // ── Query strategy per role ───────────────────────────────────────────────
  // patient: filter by patient_id (resolved from patients table)
  // staff:   filter by profile_id stored in notifications.profile_id
  // We query in_app channel only for the bell dropdown.
  const [patientId, setPatientId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!profile?.id) return
    if (profile.role === 'patient') {
      supabase.from('patients').select('id').eq('profile_id', profile.id).single()
        .then(({ data }) => { if (data) setPatientId(data.id) })
    }
  }, [profile?.id, profile?.role])

  // Build filter for realtime + query
  const isPatient = profile?.role === 'patient'
  const filter    = isPatient
    ? (patientId ? `patient_id=eq.${patientId}` : undefined)
    : `profile_id=eq.${profile?.id ?? '__none__'}`

  const loadNotifications = useCallback(async (): Promise<Notification[]> => {
    if (!profile?.id) return []

    let q = supabase
      .from('notifications')
      .select('*')
      .eq('channel', 'in_app')
      .eq('status', 'sent')
      .order('created_at', { ascending: false })
      .limit(10)

    if (isPatient && patientId) {
      q = q.eq('patient_id', patientId)
    } else if (!isPatient) {
      q = q.eq('profile_id', profile.id)
    }

    const { data } = await q
    return (data as Notification[]) ?? []
  }, [profile?.id, isPatient, patientId])

  const { data: notifications, reload } = useRealtimeTable<Notification>({
    table:    'notifications',
    filter,
    onLoad:   loadNotifications,
    onChange: () => reload(),
  })

  const unreadCount = notifications.filter((n) => !n.read_at).length

  const markAllRead = async () => {
    if (notifications.length === 0) return
    const ids = notifications.filter((n) => !n.read_at).map((n) => n.id)
    if (ids.length === 0) return
    await supabase.from('notifications').update({ read_at: new Date().toISOString() })
      .in('id', ids)
    reload()
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button className="relative p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" aria-label="Notifications">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 bg-rose-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center px-0.5 border-2 border-background">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-0 overflow-hidden" sideOffset={8}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <DropdownMenuLabel className="p-0 font-semibold text-sm">Notifications</DropdownMenuLabel>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="h-6 text-xs gap-1 text-muted-foreground hover:text-foreground px-2"
              onClick={markAllRead}>
              <CheckCheck className="h-3.5 w-3.5" />Mark all read
            </Button>
          )}
        </div>

        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              <Bell className="h-6 w-6 mx-auto mb-2 opacity-30" />
              No notifications
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'px-4 py-3 flex items-start gap-3 hover:bg-muted/40 transition-colors',
                    !n.read_at && 'bg-primary/5'
                  )}
                >
                  {/* Type dot */}
                  <div className={cn('w-2 h-2 rounded-full mt-1.5 flex-shrink-0', TYPE_DOT[n.type] ?? 'bg-muted')} />
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm leading-snug truncate', !n.read_at && 'font-medium')}>{n.subject}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 capitalize">
                      {n.type.replace(/_/g, ' ')}
                      {n.sent_at && ` · ${format(new Date(n.sent_at), 'dd MMM, h:mm a')}`}
                    </p>
                  </div>
                  {!n.read_at && <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
