'use client'

import { KeyboardEvent, useId, useRef, useState } from 'react'

interface FilterableComboboxProps {
  id: string
  name: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
  customNoun: string
  placeholder: string
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function FilterableCombobox({
  id, name, value, options, onChange, customNoun, placeholder, disabled = false,
  className, 'aria-invalid': ariaInvalid, 'aria-describedby': ariaDescribedBy,
}: FilterableComboboxProps) {
  const listboxId = `${id}-listbox`
  const instanceId = useId().replace(/:/g, '')
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const query = value.trim().toLocaleLowerCase()
  const filteredOptions = options.filter((option) => option.toLocaleLowerCase().includes(query))
  const customOption = value.trim() ? `Use "${value.trim()}" as a custom ${customNoun}` : ''
  const entryCount = filteredOptions.length + (customOption ? 1 : 0)
  const activeOptionId = open && entryCount > 0 ? `${id}-${instanceId}-option-${activeIndex}` : undefined

  const updateValue = (next: string) => {
    onChange(next)
    setOpen(true)
    setActiveIndex(0)
  }
  const select = (option: string) => {
    onChange(option)
    setOpen(false)
    setActiveIndex(0)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (disabled) return
      setOpen(true)
      if (entryCount > 0) {
        const delta = event.key === 'ArrowDown' ? 1 : -1
        setActiveIndex((current) => (current + delta + entryCount) % entryCount)
      }
    } else if (event.key === 'Enter' && open && entryCount > 0) {
      event.preventDefault()
      select(activeIndex < filteredOptions.length ? filteredOptions[activeIndex] : value.trim())
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(0)
    }
  }

  return (
    <div ref={wrapperRef} className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <input
        id={id}
        name={name}
        value={value}
        onChange={(event) => updateValue(event.target.value)}
        onFocus={() => { if (!disabled) setOpen(true) }}
        onKeyDown={onKeyDown}
        maxLength={80}
        autoComplete="off"
        placeholder={placeholder}
        disabled={disabled}
        className={className}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
      />
      {open && !disabled && <div id={listboxId} role="listbox" aria-label={`${customNoun} suggestions`} className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-teal/20 bg-white p-1 shadow-lg">
        {filteredOptions.map((option, index) => <div
          id={`${id}-${instanceId}-option-${index}`}
          key={option}
          role="option"
          aria-selected={value === option}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => select(option)}
          onMouseEnter={() => setActiveIndex(index)}
          className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm ${activeIndex === index ? 'bg-teal/10 text-teal' : 'text-charcoal'}`}
        >{option}</div>)}
        {customOption && <div
          id={`${id}-${instanceId}-option-${filteredOptions.length}`}
          role="option"
          aria-selected={false}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => select(value.trim())}
          onMouseEnter={() => setActiveIndex(filteredOptions.length)}
          className={`cursor-pointer rounded-lg border-t border-teal/10 px-3 py-2.5 text-sm font-medium ${activeIndex === filteredOptions.length ? 'bg-teal/10 text-teal' : 'text-charcoal'}`}
        >{customOption}</div>}
        {entryCount === 0 && <p className="px-3 py-2.5 text-sm text-text-secondary">Start typing to add a custom {customNoun}.</p>}
      </div>}
    </div>
  )
}
