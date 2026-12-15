'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader } from 'lucide-react'
import { PhoneInput } from '@/components/PhoneInput'

type RegisterField = 'firstName' | 'lastName' | 'email' | 'phone' | 'password' | 'confirmPassword'
type RegisterErrors = Partial<Record<RegisterField, string>>

const initialForm = { firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' }
const fieldOrder: RegisterField[] = ['firstName', 'lastName', 'email', 'phone', 'password', 'confirmPassword']

export default function RegisterPage() {
  const router = useRouter()
  const [formData, setFormData] = useState(initialForm)
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({})
  const [loading, setLoading] = useState(false)

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const name = event.target.name as RegisterField
    const value = event.target.value
    setFormData((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError('')
    const nextErrors: RegisterErrors = {}
    for (const field of ['firstName', 'lastName', 'phone'] as const) {
      if (!formData[field].trim()) nextErrors[field] = `${field === 'firstName' ? 'First name' : field === 'lastName' ? 'Last name' : 'Phone number'} is required.`
    }
    if (!formData.email.trim()) nextErrors.email = 'Email address is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (formData.password.length < 8) nextErrors.password = 'Use at least 8 characters.'
    if (!formData.confirmPassword) nextErrors.confirmPassword = 'Enter your password again.'
    else if (formData.password !== formData.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    setFieldErrors(nextErrors)
    const firstInvalid = fieldOrder.find((field) => nextErrors[field])
    if (firstInvalid) {
      document.getElementById(`register-${firstInvalid}`)?.focus()
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          password: formData.password,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        setFormError(data.error || 'We could not create your account. Please try again.')
        return
      }
      router.push('/client/dashboard')
      router.refresh()
    } catch {
      setFormError('We could not reach the server. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = (field: RegisterField) => `min-h-12 w-full rounded-lg border bg-white px-4 py-3 text-charcoal outline-none transition-colors focus:border-teal focus:ring-2 focus:ring-teal/20 ${fieldErrors[field] ? 'border-coral' : 'border-teal/20'}`
  const errorProps = (field: RegisterField) => ({
    'aria-invalid': Boolean(fieldErrors[field]),
    'aria-describedby': fieldErrors[field] ? `register-${field}-error` : undefined,
  })
  const fieldError = (field: RegisterField) => fieldErrors[field] ? <p id={`register-${field}-error`} role="alert" className="mt-1.5 text-sm text-coral">{fieldErrors[field]}</p> : null

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar user={null} />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-lg rounded-2xl border border-teal/10 bg-white p-6 shadow-soft sm:p-8">
          <div className="space-y-2 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal">Begin your plans</p>
            <h1 className="font-serif text-3xl font-bold text-charcoal">Create your account</h1>
            <p className="text-text-secondary">Request a date and keep your conversations with Mr. E in one place.</p>
          </div>

          {formError && <div className="mt-6 flex items-start gap-3 rounded-lg border border-coral/30 bg-coral/5 p-4" role="alert"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-coral" aria-hidden="true" /><p className="text-sm font-medium text-coral">{formError}</p></div>}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="register-firstName" className="mb-2 block text-sm font-semibold">First name</label>
                <input id="register-firstName" name="firstName" type="text" value={formData.firstName} onChange={handleChange} className={inputClass('firstName')} autoComplete="given-name" maxLength={80} disabled={loading} {...errorProps('firstName')} />
                {fieldError('firstName')}
              </div>
              <div>
                <label htmlFor="register-lastName" className="mb-2 block text-sm font-semibold">Last name</label>
                <input id="register-lastName" name="lastName" type="text" value={formData.lastName} onChange={handleChange} className={inputClass('lastName')} autoComplete="family-name" maxLength={80} disabled={loading} {...errorProps('lastName')} />
                {fieldError('lastName')}
              </div>
            </div>
            <div>
              <label htmlFor="register-email" className="mb-2 block text-sm font-semibold">Email address</label>
              <input id="register-email" name="email" type="email" value={formData.email} onChange={handleChange} className={inputClass('email')} autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={254} disabled={loading} {...errorProps('email')} />
              {fieldError('email')}
            </div>
            <div>
              <PhoneInput
                id="register-phone"
                label="Phone number"
                onChange={(value) => setFormData((current) => ({ ...current, phone: value }))}
                required
                error={fieldErrors.phone}
                errorId="register-phone-error"
              />
            </div>
            <div>
              <label htmlFor="register-password" className="mb-2 block text-sm font-semibold">Password</label>
              <div className="relative">
                <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} value={formData.password} onChange={handleChange} className={`${inputClass('password')} pr-14`} autoComplete="new-password" maxLength={200} disabled={loading} {...errorProps('password')} aria-describedby={`register-password-help${fieldErrors.password ? ' register-password-error' : ''}`} />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:bg-background hover:text-charcoal" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} aria-controls="register-password">
                  {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
                </button>
              </div>
              <p id="register-password-help" className="mt-1.5 flex items-center gap-1.5 text-xs text-text-secondary"><CheckCircle2 className="h-4 w-4 text-sage" aria-hidden="true" />At least 8 characters</p>
              {fieldError('password')}
            </div>
            <div>
              <label htmlFor="register-confirmPassword" className="mb-2 block text-sm font-semibold">Confirm password</label>
              <input id="register-confirmPassword" name="confirmPassword" type={showPassword ? 'text' : 'password'} value={formData.confirmPassword} onChange={handleChange} className={inputClass('confirmPassword')} autoComplete="new-password" maxLength={200} disabled={loading} {...errorProps('confirmPassword')} />
              {fieldError('confirmPassword')}
            </div>
            <button type="submit" disabled={loading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-teal px-4 py-3 font-semibold text-white transition-colors hover:bg-teal/90 disabled:cursor-not-allowed disabled:opacity-50">
              {loading && <Loader className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
              <span>{loading ? 'Creating account…' : 'Create account'}</span>
            </button>
          </form>

          <p className="mt-6 border-t border-gray-200 pt-6 text-center text-sm text-text-secondary">Already have an account?{' '}<Link href="/login" className="inline-flex min-h-11 items-center font-semibold text-teal hover:underline">Log in here</Link></p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
