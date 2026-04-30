'use client'

import React from 'react'
import { Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface BillItem {
  id: string
  description: string
  quantity: number
  unit_price: number
}

interface BillItemRowProps {
  item: BillItem
  index: number
  onChange: (id: string, field: keyof BillItem, value: string | number) => void
  onDelete: (id: string) => void
  readonly?: boolean
}

export default function BillItemRow({ item, index, onChange, onDelete, readonly = false }: BillItemRowProps) {
  const lineTotal = (item.quantity || 0) * (item.unit_price || 0)

  return (
    <div className={cn(
      'grid grid-cols-[1fr_80px_100px_100px_36px] gap-2 items-center',
      index === 0 && 'mt-1'
    )}>
      {/* Description */}
      <Input
        placeholder="Description (e.g. Consultation)"
        value={item.description}
        onChange={(e) => onChange(item.id, 'description', e.target.value)}
        disabled={readonly}
        className="h-8 text-sm"
      />

      {/* Quantity */}
      <Input
        type="number"
        min={1}
        placeholder="Qty"
        value={item.quantity || ''}
        onChange={(e) => onChange(item.id, 'quantity', parseFloat(e.target.value) || 0)}
        disabled={readonly}
        className="h-8 text-sm text-center"
      />

      {/* Unit price */}
      <div className="relative">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₹</span>
        <Input
          type="number"
          min={0}
          step={0.01}
          placeholder="0.00"
          value={item.unit_price || ''}
          onChange={(e) => onChange(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
          disabled={readonly}
          className="h-8 text-sm pl-6"
        />
      </div>

      {/* Line total (auto) */}
      <div className="h-8 flex items-center justify-end">
        <span className="text-sm font-semibold text-foreground">
          ₹{lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      </div>

      {/* Delete */}
      {!readonly ? (
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          className="h-8 w-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          aria-label="Remove item"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : <div />}
    </div>
  )
}
