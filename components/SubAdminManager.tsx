'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'
import { KeyRound, Loader2, Mail, Plus, Send, Shield, UserRoundCheck, UserRoundX } from 'lucide-react'
import { useFeedback } from '@/components/FeedbackProvider'
import { PhoneInput } from '@/components/PhoneInput'

interface SubAdmin { id: string; firstName: string; lastName: string; email: string; phone: string; isActive: boolean; mustChangePassword: boolean; createdAt: string }
interface SentMessage { id: string; title: string; message: string; type: string; emailSent: boolean; isRead: boolean; openedAt: string | null; createdAt: string; receiver: { id: string; firstName: string; lastName: string; email: string } }
interface EventOption { id: string; eventDate: string; eventType: string; package?: { name: string } | null; client: { firstName: string; lastName: string } }

const TYPES = ['UPCOMING_EVENT', 'REMINDER', 'UPDATE'] as const

export function SubAdminManager() {
  const { confirm: askConfirmation } = useFeedback()
  const [tab, setTab] = useState<'team' | 'messages'>('team')
  const [subAdmins, setSubAdmins] = useState<SubAdmin[]>([])
  const [messages, setMessages] = useState<SentMessage[]>([])
  const [events, setEvents] = useState<EventOption[]>([])
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [newAdmin, setNewAdmin] = useState({ firstName: '', lastName: '', email: '', phone: '', temporaryPassword: '' })
  const [formVersion, setFormVersion] = useState(0)
  const [resetFor, setResetFor] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [draft, setDraft] = useState({ receiverId: 'ALL', title: '', message: '', type: 'UPDATE' as (typeof TYPES)[number], eventId: '' })

  const load = useCallback(async () => {
    const [adminsResponse, messagesResponse, bookingsResponse] = await Promise.all([
      fetch('/api/sub-admins', { cache: 'no-store' }), fetch('/api/sub-admin-notifications', { cache: 'no-store' }), fetch('/api/bookings', { cache: 'no-store' }),
    ])
    if (adminsResponse.ok) setSubAdmins((await adminsResponse.json()).subAdmins || [])
    else setFeedback('Could not load the sub-admin list. Refresh to try again.')
    if (messagesResponse.ok) setMessages((await messagesResponse.json()).messages || [])
    if (bookingsResponse.ok) setEvents(((await bookingsResponse.json()).bookings || []).filter((event: EventOption & { status: string }) => ['APPROVED', 'COMPLETED'].includes(event.status)))
  }, [])
  useEffect(() => { load() }, [load])

  const createAdmin = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setFeedback('')
    try { const response = await fetch('/api/sub-admins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newAdmin) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setFeedback(`Sub-admin created. Share the temporary password in person: ${newAdmin.temporaryPassword}`); setNewAdmin({ firstName: '', lastName: '', email: '', phone: '', temporaryPassword: '' }); setFormVersion((v) => v + 1); await load() } catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not create sub-admin') } finally { setBusy(false) }
  }
  const patchAdmin = async (id: string, body: Record<string, unknown>) => {
    setBusy(true); setFeedback('')
    try { const response = await fetch(`/api/sub-admins/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setFeedback(body.temporaryPassword ? 'Password reset. Share it in person.' : 'Saved.'); setResetFor(''); setResetPassword(''); await load() } catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not update sub-admin') } finally { setBusy(false) }
  }
  const removeAdmin = async (admin: SubAdmin) => {
    if (!(await askConfirmation({
      title: `Remove ${admin.firstName} ${admin.lastName}?`,
      description: 'Their notifications are deleted and access ends immediately. This action cannot be undone.',
      confirmLabel: 'Remove',
      destructive: true,
    }))) return
    setBusy(true); setFeedback('')
    try { const response = await fetch(`/api/sub-admins/${admin.id}`, { method: 'DELETE' }); if (!response.ok) throw new Error((await response.json()).error); setFeedback('Sub-admin removed.'); await load() } catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not remove sub-admin') } finally { setBusy(false) }
  }
  const sendMessage = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setFeedback('')
    try { const response = await fetch('/api/sub-admin-notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setFeedback(`Sent to ${data.messages.length} sub-admin${data.messages.length > 1 ? 's' : ''} with email.`); setDraft({ receiverId: 'ALL', title: '', message: '', type: 'UPDATE', eventId: '' }); await load() } catch (error) { setFeedback(error instanceof Error ? error.message : 'Could not send message') } finally { setBusy(false) }
  }

  const field = 'w-full rounded-xl border border-teal/20 px-3 py-2.5 text-sm'
  return <div className="space-y-6">
    <div className="flex gap-2"><button onClick={() => setTab('team')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === 'team' ? 'bg-teal text-white' : 'border border-teal/20 bg-white'}`}>Team</button><button onClick={() => setTab('messages')} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === 'messages' ? 'bg-teal text-white' : 'border border-teal/20 bg-white'}`}>Messages &amp; log</button></div>
    {feedback && <p className="rounded-xl bg-teal/10 p-3 text-sm text-teal" role="status">{feedback}</p>}
    {tab === 'team' ? <>
      <form onSubmit={createAdmin} className="rounded-2xl border border-teal/10 bg-white p-5 shadow-soft"><h2 className="flex items-center gap-2 font-serif text-xl font-bold"><Plus className="h-5 w-5 text-teal" />Add a sub-admin</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input required placeholder="First name" value={newAdmin.firstName} onChange={(event) => setNewAdmin({ ...newAdmin, firstName: event.target.value })} className={field} />
          <input required placeholder="Last name" value={newAdmin.lastName} onChange={(event) => setNewAdmin({ ...newAdmin, lastName: event.target.value })} className={field} />
          <input required type="email" placeholder="Email" value={newAdmin.email} onChange={(event) => setNewAdmin({ ...newAdmin, email: event.target.value })} className={field} />
          <PhoneInput
            key={`new-sub-admin-phone-${formVersion}`}
            id="new-sub-admin-phone"
            label="Phone (optional)"
            onChange={(value) => setNewAdmin((current) => ({ ...current, phone: value }))}
            errorId="new-sub-admin-phone-error"
          />
          <input required type="text" minLength={8} placeholder="Temporary password (8+ chars)" value={newAdmin.temporaryPassword} onChange={(event) => setNewAdmin({ ...newAdmin, temporaryPassword: event.target.value })} className={field} />
          <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Create sub-admin</button>
        </div>
      </form>
      <div className="space-y-3">{subAdmins.length === 0 ? <p className="rounded-2xl bg-white p-8 text-center text-sm text-text-secondary">No sub-admins yet.</p> : subAdmins.map((admin) => <article key={admin.id} className="rounded-2xl border border-teal/10 bg-white p-5 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="flex items-center gap-2 font-semibold"><Shield className="h-4 w-4 text-sage" />{admin.firstName} {admin.lastName}{!admin.isActive && <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-600">INACTIVE</span>}{admin.mustChangePassword && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">PASSWORD RESET PENDING</span>}</p><p className="mt-1 text-xs text-text-secondary">{admin.email}{admin.phone && !admin.phone.startsWith('subadmin:') ? ` · ${admin.phone}` : ''}</p></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => patchAdmin(admin.id, { isActive: !admin.isActive })} disabled={busy} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${admin.isActive ? 'border border-coral/40 text-coral' : 'bg-emerald-100 text-emerald-800'}`}>{admin.isActive ? <><UserRoundX className="h-3.5 w-3.5" />Deactivate</> : <><UserRoundCheck className="h-3.5 w-3.5" />Activate</>}</button>
            <button onClick={() => setResetFor(resetFor === admin.id ? '' : admin.id)} className="flex items-center gap-1.5 rounded-lg border border-teal/25 px-3 py-2 text-xs font-semibold text-teal"><KeyRound className="h-3.5 w-3.5" />Reset password</button>
            <button onClick={() => removeAdmin(admin)} className="rounded-lg bg-coral/10 px-3 py-2 text-xs font-semibold text-coral">Remove</button>
          </div>
        </div>
        {resetFor === admin.id && <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input minLength={8} placeholder="New temporary password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} className={field} /><button onClick={() => patchAdmin(admin.id, { temporaryPassword: resetPassword })} disabled={resetPassword.length < 8 || busy} className="rounded-xl bg-teal px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Set &amp; force change</button></div>}
      </article>)}</div>
    </> : <>
      <form onSubmit={sendMessage} className="rounded-2xl border border-teal/10 bg-white p-5 shadow-soft"><h2 className="flex items-center gap-2 font-serif text-xl font-bold"><Send className="h-5 w-5 text-teal" />Send to sub-admins</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <select value={draft.receiverId} onChange={(event) => setDraft({ ...draft, receiverId: event.target.value })} className={field}><option value="ALL">All active sub-admins</option>{subAdmins.filter((admin) => admin.isActive).map((admin) => <option key={admin.id} value={admin.id}>{admin.firstName} {admin.lastName}</option>)}</select>
          <select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as (typeof TYPES)[number] })} className={field}>{TYPES.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select>
          <input required placeholder="Title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={field} />
          <select value={draft.eventId} onChange={(event) => setDraft({ ...draft, eventId: event.target.value })} className={field}><option value="">No linked event (optional)</option>{events.map((event) => <option key={event.id} value={event.id}>{event.package?.name || 'Custom'} · {event.eventDate} · {event.client.lastName}</option>)}</select>
          <textarea required rows={3} placeholder="Message" value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} className={`${field} sm:col-span-2`} />
          <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}Send site + email notification</button>
        </div>
      </form>
      <div className="overflow-hidden rounded-2xl border border-teal/10 bg-white shadow-soft"><div className="border-b border-teal/10 px-5 py-4 text-sm font-semibold">Sent log ({messages.length})</div><div className="divide-y divide-teal/5">{messages.length === 0 ? <p className="p-6 text-center text-sm text-text-secondary">No messages sent yet.</p> : messages.map((message) => <div key={message.id} className="px-5 py-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{message.title}</p><div className="flex gap-2 text-[10px] font-bold">{<span className={`rounded-full px-2 py-0.5 ${message.emailSent ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{message.emailSent ? 'EMAILED' : 'OUTBOX'}</span>}{<span className={`rounded-full px-2 py-0.5 ${message.isRead ? 'bg-teal/10 text-teal' : 'bg-gray-100 text-gray-500'}`}>{message.isRead ? 'READ' : 'UNREAD'}</span>}</div></div><p className="mt-1 text-xs text-text-secondary">{message.receiver.firstName} {message.receiver.lastName} · {message.type.replaceAll('_', ' ')} · {new Date(message.createdAt).toLocaleString()}{message.openedAt ? ` · opened ${new Date(message.openedAt).toLocaleString()}` : ''}</p><p className="mt-1.5 text-sm text-text-secondary">{message.message}</p></div>)}</div></div>
    </>}
  </div>
}
