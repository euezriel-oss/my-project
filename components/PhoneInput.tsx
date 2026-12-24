'use client'

import React, { useState } from 'react'
import { formatDialCode, getCountry, phoneCountryOptions, sanitizePhoneInput, splitE164 } from '@/lib/phone'

interface PhoneInputProps {
  id: string
  label: string
  onChange: (phone: string) => void
  /** Stored value shown on mount, in E.164 or legacy Philippine form. */
  defaultValue?: string
  required?: boolean
  disabled?: boolean
  error?: string
  errorId?: string
  helpText?: string
  helpId?: string
  autoComplete?: string
}

const initialNational = (value: string | undefined, fallback: string): string => {
  if (!value) return fallback
  const split = splitE164(value)
  if (split) return ['GB', 'JP'].includes(split.country.code) ? `0${split.national}` : split.national
  const digits = value.replace(/\D/g, '')
  if (digits.startsWith('63')) return digits.slice(2).replace(/^0/, '')
  return digits.replace(/^0/, '')
}

const initialCountry = (value: string | undefined): string => {
  if (!value) return 'PH'
  return splitE164(value)?.country.code ?? 'PH'
}

/**
 * Shared international telephone input: a labelled country selector (flag,
 * name, and dial code) plus the national number field. `onChange` always
 * reports the full candidate in `+<dial><national>` form, with invalid
 * characters blocked before they reach stored state.
 */
export function PhoneInput({ id, label, onChange, defaultValue, required, disabled, error, errorId = `${id}-error`, helpText, helpId = `${id}-help`, autoComplete = 'tel-national' }: PhoneInputProps) {
  const [countryCode, setCountryCode] = useState(initialCountry(defaultValue))
  const [national, setNational] = useState(initialNational(defaultValue, ''))
  const country = getCountry(countryCode) ?? phoneCountryOptions[0]

  const report = (nextNational: string, nextCountryCode: string = countryCode) => {
    // Users naturally type the local trunk zero (09… for PH). Strip it before
    // joining the dial code so +63 never becomes +630…, matching normalizePhone.
    const digits = nextNational.replace(/\D/g, '').replace(/^0+/, '')
    const dial = getCountry(nextCountryCode)?.dialCode?.replace(/^>/, '') ?? ''
    onChange(digits ? `+${dial}${digits}` : '')
  }

  const handleNumberChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const digits = sanitizePhoneInput(event.target.value).replace(/\D/g, '').slice(0, 14)
    setNational(digits)
    report(digits)
  }

  const handleCountryChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setCountryCode(event.target.value)
    report(national, event.target.value)
  }

  const inlineError = error || ''
  const describedBy = [errorId, helpText ? helpId : null].filter(Boolean).join(' ')

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[#2A2622]">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="flex min-w-0 gap-2">
        <select
          aria-label="Country"
          value={countryCode}
          onChange={handleCountryChange}
          disabled={disabled}
          className="min-h-12 max-w-[48%] shrink-0 rounded-[var(--radius-control)] border border-[#D9D0C4] bg-[#F7F3EC] px-2 py-3 text-[#2A2622] outline-none transition-colors focus:border-[#7A4A2C] focus:ring-2 focus:ring-[#7A4A2C]/20"
        >
          {phoneCountryOptions.map((option) => (
            <option key={option.code} value={option.code}>
              {formatDialCode(option)}
            </option>
          ))}
        </select>
        <input
          id={id}
          name={id}
          type="tel"
          value={national}
          onChange={handleNumberChange}
          className="min-h-12 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[#D9D0C4] bg-[#F7F3EC] px-4 py-3 text-[#2A2622] outline-none transition-colors focus:border-[#7A4A2C] focus:ring-2 focus:ring-[#7A4A2C]/20"
          placeholder={country.dialCode === '63' ? '977 186 2707' : `+${country.dialCode.replace(/^>/, '')}`}
          autoComplete={autoComplete}
          inputMode="tel"
          maxLength={16}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error || inlineError)}
          aria-describedby={describedBy}
        />
      </div>
      {helpText && <p id={helpId} className="mt-1.5 text-xs text-[#4A443C]">{helpText}</p>}
      <p id={errorId} role={error || inlineError ? 'alert' : undefined} className="mt-1.5 text-sm text-[#7A4A2C]">{error || inlineError}</p>
    </div>
  )
}
