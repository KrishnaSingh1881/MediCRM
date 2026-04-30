'use client'

import React, { useState, useMemo } from 'react'
import { X, ChevronRight } from 'lucide-react'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

interface DiffModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  oldData: Record<string, unknown> | null
  newData: Record<string, unknown> | null
  tableName?: string
}

type ChangeType = 'added' | 'removed' | 'changed' | 'unchanged'

interface FieldDiff {
  key: string
  old: unknown
  new: unknown
  change: ChangeType
}

function computeDiff(old: Record<string, unknown> | null, next: Record<string, unknown> | null): FieldDiff[] {
  const allKeys = new Set([...Object.keys(old ?? {}), ...Object.keys(next ?? {})])
  return Array.from(allKeys).map((key) => {
    const oldVal = old?.[key]
    const newVal = next?.[key]
    let change: ChangeType = 'unchanged'
    if (old && !(key in old))  change = 'added'
    else if (next && !(key in next)) change = 'removed'
    else if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) change = 'changed'
    return { key, old: oldVal, new: newVal, change }
  }).sort((a, b) => {
    const order = { changed: 0, added: 1, removed: 2, unchanged: 3 }
    return order[a.change] - order[b.change]
  })
}

function formatValue(v: unknown): string {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'object') return JSON.stringify(v, null, 2)
  return String(v)
}

const CHANGE_STYLES: Record<ChangeType, { row: string; old: string; new: string; badge: string; label: string }> = {
  changed:   { row: 'bg-amber-400/5', old: 'bg-red-400/10 text-red-400', new: 'bg-green-400/10 text-green-400', badge: 'bg-amber-400/10 text-amber-600', label: 'Changed' },
  added:     { row: 'bg-green-400/5', old: 'bg-muted/50 text-muted-foreground', new: 'bg-green-400/10 text-green-400', badge: 'bg-green-400/10 text-green-600', label: 'Added' },
  removed:   { row: 'bg-red-400/5', old: 'bg-red-400/10 text-red-400', new: 'bg-muted/50 text-muted-foreground', badge: 'bg-red-400/10 text-red-600', label: 'Removed' },
  unchanged: { row: '', old: 'text-muted-foreground', new: 'text-muted-foreground', badge: 'bg-muted text-muted-foreground', label: 'Same' },
}

export default function DiffModal({ open, onOpenChange, oldData, newData, tableName }: DiffModalProps) {
  const [showUnchanged, setShowUnchanged] = useState(false)
  const diffs = useMemo(() => computeDiff(oldData, newData), [oldData, newData])
  const visible = showUnchanged ? diffs : diffs.filter((d) => d.change !== 'unchanged')
  const changedCount = diffs.filter((d) => d.change !== 'unchanged').length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            View Changes
            {tableName && <span className="text-xs font-mono text-muted-foreground px-1.5 py-0.5 rounded bg-muted">{tableName}</span>}
            <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-600">{changedCount} field{changedCount !== 1 ? 's' : ''} changed</span>
          </DialogTitle>
        </DialogHeader>

        {/* Column headers */}
        <div className="grid grid-cols-[1fr_1fr_1fr] gap-2 px-1 py-1.5 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Field</p>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Before</p>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">After</p>
        </div>

        <ScrollArea className="flex-1 min-h-0">
          <div className="space-y-1 pr-1">
            {visible.map((diff) => {
              const styles = CHANGE_STYLES[diff.change]
              return (
                <div key={diff.key} className={cn('grid grid-cols-[1fr_1fr_1fr] gap-2 rounded-lg px-2 py-2 items-start', styles.row)}>
                  {/* Field name + badge */}
                  <div className="space-y-1">
                    <p className="text-xs font-mono font-medium text-foreground">{diff.key}</p>
                    <span className={cn('inline-flex text-[10px] px-1.5 rounded font-medium capitalize', styles.badge)}>
                      {styles.label}
                    </span>
                  </div>
                  {/* Old value */}
                  <div className={cn('text-xs font-mono rounded px-2 py-1.5 break-all whitespace-pre-wrap', styles.old)}>
                    {formatValue(diff.old)}
                  </div>
                  {/* New value */}
                  <div className={cn('text-xs font-mono rounded px-2 py-1.5 break-all whitespace-pre-wrap', styles.new)}>
                    {formatValue(diff.new)}
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollArea>

        <div className="border-t border-border pt-3 flex items-center justify-between">
          <button
            onClick={() => setShowUnchanged((v) => !v)}
            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
          >
            {showUnchanged ? 'Hide' : 'Show'} unchanged fields ({diffs.length - changedCount})
          </button>
          <p className="text-xs text-muted-foreground">{diffs.length} total fields</p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
