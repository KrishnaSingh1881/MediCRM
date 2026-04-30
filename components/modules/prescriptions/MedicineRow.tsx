'use client'

import React from 'react'
import { UseFormRegister, FieldErrors } from 'react-hook-form'
import { Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

export interface MedicineRowData {
  medicine_name: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

interface MedicineRowProps {
  index: number
  register: UseFormRegister<any>
  errors?: any
  onRemove: (index: number) => void
  isRemovable?: boolean
}

export default function MedicineRow({ index, register, errors, onRemove, isRemovable = true }: MedicineRowProps) {
  const fieldErrors = errors?.medicines?.[index]

  return (
    <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          Medicine {index + 1}
        </p>
        {isRemovable && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onRemove(index)}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Medicine Name — full width */}
        <div className="col-span-2 space-y-1">
          <Label className="text-xs">Medicine Name</Label>
          <Input
            placeholder="e.g. Amoxicillin"
            {...register(`medicines.${index}.medicine_name`)}
            className={fieldErrors?.medicine_name ? 'border-destructive' : ''}
          />
          {fieldErrors?.medicine_name && (
            <p className="text-xs text-destructive">{fieldErrors.medicine_name.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Dosage</Label>
          <Input
            placeholder="500mg"
            {...register(`medicines.${index}.dosage`)}
            className={fieldErrors?.dosage ? 'border-destructive' : ''}
          />
          {fieldErrors?.dosage && <p className="text-xs text-destructive">{fieldErrors.dosage.message}</p>}
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Frequency</Label>
          <Input
            placeholder="1-0-1 / TDS / OD"
            {...register(`medicines.${index}.frequency`)}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Duration</Label>
          <Input
            placeholder="5 days"
            {...register(`medicines.${index}.duration`)}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Instructions <span className="text-muted-foreground">(optional)</span></Label>
          <Input
            placeholder="After meals"
            {...register(`medicines.${index}.instructions`)}
          />
        </div>
      </div>
    </div>
  )
}
