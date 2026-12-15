'use client'

import React, { useEffect, useState } from 'react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { User, Mail, Phone, Calendar, Shield, Loader, Save, Eye, EyeOff } from 'lucide-react'
import { PhoneInput } from '@/components/PhoneInput'
import { normalizePhone } from '@/lib/phone'

interface UserData {
  id: string
  email: string
  role: 'MASTER_ADMIN' | 'CLIENT'
  firstName: string
  lastName: string
  phone: string
  mustChangePassword?: boolean
  isActive?: boolean
  createdAt: string
}

export default function ClientProfilePage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [phoneError, setPhoneError] = useState('')

  // Editable fields
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        // The client layout already verified the session; this fetch only adds
        // profile fields (phone, createdAt) that the session token does not carry.
        if (!data.user) return
        setUser(data.user)
        setFirstName(data.user.firstName || '')
        setLastName(data.user.lastName || '')
        setPhone(data.user.phone || '')
      })
      .catch(() => setError('We could not load your profile. Please refresh.'))
      .finally(() => setLoading(false))
  }, [])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    if (!normalizePhone(phone)) {
      setPhoneError('Enter a valid international phone number')
      document.getElementById('profile-phone')?.focus()
      return
    }
    setSaving(true)

    try {
      const res = await fetch('/api/client/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, phone }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to update profile')
        return
      }

      setUser(prev => prev ? { ...prev, firstName, lastName, phone } : null)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch {
      setError('An error occurred. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all password fields')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setSaving(true)

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to change password')
        return
      }

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch {
      setError('An error occurred. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-teal/20" />
          <p className="mt-4 text-charcoal/60">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1 w-full space-y-8">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-charcoal">
              Profile Settings
            </h1>
            <p className="text-text-secondary text-sm mt-1">
              Manage your personal information and security settings.
            </p>
          </div>
          <div className="flex items-center space-x-2 text-xs text-ink-secondary">
            <Shield className="w-4 h-4" />
            <span>Client Portal</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Info Card */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10 space-y-6">
              <div className="text-center space-y-4">
                <div className="w-24 h-24 rounded-full bg-teal/10 flex items-center justify-center mx-auto">
                  <User className="w-12 h-12 text-teal" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-charcoal">
                    {firstName || user.firstName} {lastName || user.lastName}
                  </h2>
                  <p className="text-sm text-ink-secondary">{user.email}</p>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-teal/10 text-teal">
                    <Shield className="w-3 h-3 mr-1" />
                    Client
                  </span>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6 space-y-4">
                <div>
                  <p className="text-xs text-ink-secondary uppercase tracking-wider mb-1">Member Since</p>
                  <p className="text-sm font-medium text-charcoal">{formatDate(user.createdAt)}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary uppercase tracking-wider mb-1">Status</p>
                  <p className="text-sm font-medium text-emerald-700 flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Active</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary uppercase tracking-wider mb-1">Role</p>
                  <p className="text-sm font-medium text-charcoal">Event Client</p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-teal/10 space-y-4">
              <h3 className="font-semibold text-charcoal">Account Overview</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Account Type</span>
                  <span className="font-medium text-charcoal">Standard Client</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Email Verified</span>
                  <span className="font-medium text-emerald-700 flex items-center space-x-1">
                    <span className="w-4 h-4">✓</span>
                    <span>Yes</span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">2FA Enabled</span>
                  <span className="font-medium text-amber-800">No</span>
                </div>
              </div>
            </div>
          </div>

          {/* Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold text-charcoal">Personal Information</h2>
              </div>

              {success && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-3 animate-fade-in">
                  <span className="w-5 h-5 text-emerald-700">✓</span>
                  <p className="text-sm text-emerald-800">Profile updated successfully!</p>
                </div>
              )}

              {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center space-x-3 animate-fade-in">
                  <span className="w-5 h-5 text-coral">✕</span>
                  <p className="text-sm text-coral font-medium">{error}</p>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="firstName" className="block text-xs font-semibold text-charcoal mb-1.5">
                      First Name *
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-lg border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-xs font-semibold text-charcoal mb-1.5">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-lg border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-charcoal mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={user.email}
                    disabled
                    className="w-full px-4 py-3 rounded-lg border border-gray-200 text-sm bg-gray-50 cursor-not-allowed"
                  />
                  <p className="text-xs text-ink-secondary mt-1">Email cannot be changed. Contact support if needed.</p>
                </div>

                <div>
                  <PhoneInput
                    id="profile-phone"
                    label="Phone Number"
                    defaultValue={user.phone}
                    onChange={(value) => {
                      setPhone(value)
                      setPhoneError('')
                    }}
                    required
                    error={phoneError}
                    errorId="profile-phone-error"
                  />
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-100">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 rounded-xl bg-teal text-white font-semibold text-sm hover:bg-teal/90 transition-all shadow-soft flex items-center space-x-2 disabled:opacity-50"
                  >
                    {saving && <Loader className="w-4 h-4 animate-spin" />}
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Security Settings */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 space-y-6">
              <h2 className="font-serif text-2xl font-bold text-charcoal">Security Settings</h2>

              <div className="space-y-4 p-4 bg-background/50 rounded-xl border border-teal/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-teal/10 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-teal" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-charcoal">Change Password</h3>
                      <p className="text-xs text-ink-secondary">Update your account password</p>
                    </div>
                  </div>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-6 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="sm:col-span-2">
                    <label htmlFor="currentPassword" className="block text-xs font-semibold text-charcoal mb-1.5">
                      Current Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="currentPassword"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-lg border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal transition-all pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-teal"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="newPassword" className="block text-xs font-semibold text-charcoal mb-1.5">
                      New Password *
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="newPassword"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      className="w-full px-4 py-3 rounded-lg border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal transition-all"
                    />
                    <p className="text-xs text-ink-secondary mt-1">Minimum 8 characters</p>
                  </div>
                  <div>
                    <label htmlFor="confirmPassword" className="block text-xs font-semibold text-charcoal mb-1.5">
                      Confirm New Password *
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-lg border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal transition-all"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-100">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 rounded-xl bg-white text-teal font-semibold text-sm border border-teal hover:bg-teal/5 transition-all flex items-center space-x-2 disabled:opacity-50"
                  >
                    {saving && <Loader className="w-4 h-4 animate-spin" />}
                    <Shield className="w-4 h-4" />
                    <span>Update Password</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Danger Zone */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-red-100 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-charcoal flex items-center space-x-2">
                <span className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </span>
                <span>Danger Zone</span>
              </h2>
              <p className="text-sm text-ink-secondary">
                Once you delete your account, there is no going back. Please be certain.
              </p>
              <button
                className="px-6 py-3 rounded-xl bg-red-50 text-red-600 font-semibold text-sm border border-red-200 hover:bg-red-100 transition-all flex items-center space-x-2"
              >
                <span className="w-4 h-4">🗑</span>
                <span>Delete Account</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}