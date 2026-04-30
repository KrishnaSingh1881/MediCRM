'use client'

import React, { useState, useRef, KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface TagInputProps {
  /** Controlled list of tags */
  value: string[]
  /** Called whenever the tag list changes */
  onChange: (tags: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  /** Max number of tags allowed (unlimited if not set) */
  maxTags?: number
}

/**
 * Tag input component.
 * Press Enter or comma to add a tag. Click × or press Backspace on empty input to remove.
 */
export default function TagInput({
  value,
  onChange,
  placeholder = 'Type and press Enter…',
  disabled = false,
  className,
  maxTags,
}: TagInputProps) {
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/,+$/, '').trim()
    if (!tag) return
    if (value.includes(tag)) { setInputValue(''); return }
    if (maxTags && value.length >= maxTags) return
    onChange([...value, tag])
    setInputValue('')
  }

  const removeTag = (tag: string) => {
    onChange(value.filter((t) => t !== tag))
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(inputValue)
    } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div
      className={cn(
        'flex flex-wrap gap-1.5 p-2 min-h-[40px] rounded-lg border border-input bg-transparent transition-colors',
        'focus-within:border-ring focus-within:ring-1 focus-within:ring-ring/50',
        disabled && 'opacity-50 pointer-events-none',
        className
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((tag) => (
        <Badge
          key={tag}
          variant="secondary"
          className="flex items-center gap-1 text-xs py-0.5 pl-2 pr-1 font-medium"
        >
          {tag}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); removeTag(tag) }}
            className="rounded-full hover:bg-muted ml-0.5 p-0.5 transition-colors"
            aria-label={`Remove ${tag}`}
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </Badge>
      ))}
      <input
        ref={inputRef}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => addTag(inputValue)}
        placeholder={value.length === 0 ? placeholder : ''}
        disabled={disabled}
        className="flex-1 min-w-[120px] bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  )
}
