'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js'

interface UseRealtimeTableOptions<T> {
  table: string
  /** e.g. 'patient_id=eq.abc123' — Supabase Realtime filter string */
  filter?: string
  /** Initial data load function — called once on mount and after reconnect */
  onLoad?: () => Promise<T[]>
  /** Called on any INSERT / UPDATE / DELETE */
  onChange?: (payload: RealtimePostgresChangesPayload<T>) => void
  /** Re-subscribe on visibility change — default true */
  reconnectOnFocus?: boolean
}

interface UseRealtimeTableReturn<T> {
  data: T[]
  setData: React.Dispatch<React.SetStateAction<T[]>>
  loading: boolean
  reload: () => Promise<void>
}

/**
 * Generic Supabase Realtime subscription hook.
 * Subscribes to postgres_changes on the given table with an optional filter.
 * Auto-reconnects when the browser tab regains focus.
 */
export function useRealtimeTable<T extends Record<string, any>>({
  table,
  filter,
  onLoad,
  onChange,
  reconnectOnFocus = true,
}: UseRealtimeTableOptions<T>): UseRealtimeTableReturn<T> {
  const [data, setData]       = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const channelRef            = useRef<RealtimeChannel | null>(null)

  const reload = useCallback(async () => {
    if (!onLoad) return
    setLoading(true)
    try {
      const rows = await onLoad()
      setData(rows)
    } finally {
      setLoading(false)
    }
  }, [onLoad])

  const subscribe = useCallback(() => {
    // Unsubscribe from any existing channel first
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }

    const channelName = `realtime-${table}-${filter ?? 'all'}-${Date.now()}`
    const config: any = { event: '*', schema: 'public', table }
    if (filter) config.filter = filter

    const channel = supabase
      .channel(channelName)
      .on<T>('postgres_changes', config, (payload) => {
        onChange?.(payload)
        // Default: reload on any change if no custom handler
        if (!onChange) reload()
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          // Back-off and retry after 3 s
          setTimeout(subscribe, 3000)
        }
      })

    channelRef.current = channel
  }, [table, filter, onChange, reload])

  // Initial load + subscription
  useEffect(() => {
    reload()
    subscribe()
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Re-subscribe when table / filter changes
  useEffect(() => {
    subscribe()
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current)
    }
  }, [subscribe])

  // Auto-reconnect on tab focus
  useEffect(() => {
    if (!reconnectOnFocus) return
    const handleFocus = () => {
      subscribe()
      reload()
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [reconnectOnFocus, subscribe, reload])

  return { data, setData, loading, reload }
}
