'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowLeft, CheckCheck, ImagePlus, Loader2, MessageCircle, Reply, Send, ShieldCheck, X } from 'lucide-react'
import { StatusBadge } from './PortalShell'

interface ThreadSummary {
  id: string
  type?: 'BOOKING' | 'INQUIRY'
  booking?: { id: string; eventDate: string; eventType: string; status: string; package?: { name: string } | null } | null
  client: { id: string; firstName: string; lastName: string }
  messages: Array<{ id: string; content: string | null; imageUrl: string | null; createdAt: string; sender: { id: string; firstName: string; role: string } }>
  _count: { messages: number }
}

interface ChatMessage {
  id: string
  senderId: string
  content: string | null
  imageUrl: string | null
  createdAt: string
  readAt?: string | null
  sender: { id: string; firstName: string; lastName: string; role: string }
  replyTo?: { id: string; content: string | null; imageUrl: string | null; sender: { id: string; firstName: string; lastName: string; role: string } } | null
}

interface FullThread {
  id: string
  type?: 'BOOKING' | 'INQUIRY'
  booking?: { id: string; eventDate: string; eventType: string; status: string; detailsConfirmedAt: string | null; package?: { name: string } | null } | null
  client: { id: string; firstName: string; lastName: string }
  messages: ChatMessage[]
}

export function ChatPanel({ role, initialThreadId, initialInquiry }: { role: 'MASTER_ADMIN' | 'CLIENT'; initialThreadId?: string | null; initialInquiry?: boolean }) {
  const [threads, setThreads] = useState<ThreadSummary[]>([])
  const [threadId, setThreadId] = useState<string | null>(initialThreadId || null)
  const [thread, setThread] = useState<FullThread | null>(null)
  const [content, setContent] = useState('')
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [image, setImage] = useState<File | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const focusOnLoad = useRef(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [clientQuery, setClientQuery] = useState('')
  const [clients, setClients] = useState<Array<{ id: string; firstName: string; lastName: string; email: string }>>([])
  const [loadingClients, setLoadingClients] = useState(false)
  const isClient = role === 'CLIENT'

  const loadThreads = useCallback(async () => {
    try {
      const response = await fetch('/api/chat', { cache: 'no-store' })
      if (response.ok) setThreads((await response.json()).threads || [])
    } catch { /* keep last known threads */ }
  }, [])

  const loadThread = useCallback(async (id: string, silent = false) => {
    if (!silent) setThread(null)
    try {
      const response = await fetch(`/api/chat/${id}`, { cache: 'no-store' })
      if (response.ok) setThread(await response.json().then((data) => data.thread))
      else if (!silent) setThread(null)
    } catch { /* keep last known messages */ }
  }, [])

  useEffect(() => { loadThreads() }, [loadThreads])
  useEffect(() => {
    if (!initialInquiry || threadId) return
    let cancelled = false
    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not open the inquiry chat')
        return response.json()
      })
      .then((data) => {
        if (!cancelled && data.thread?.id) setThreadId(data.thread.id)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not open the inquiry chat'))
    return () => { cancelled = true }
    // threadId intentionally omitted: only the first mount should open the inquiry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialInquiry])
  useEffect(() => {
    if (!threadId) { setThread(null); return }
    loadThread(threadId)
    const refreshMessages = () => {
      if (!document.hidden) loadThread(threadId, true)
    }
    const timer = window.setInterval(refreshMessages, 5000)
    document.addEventListener('visibilitychange', refreshMessages)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshMessages)
    }
  }, [threadId, loadThread])
  useEffect(() => { bottomRef.current?.scrollIntoView({ block: 'end' }) }, [thread?.messages.length])
  useEffect(() => {
    if (thread && focusOnLoad.current) { focusOnLoad.current = false; inputRef.current?.focus() }
  }, [thread])

  const loadClientOptions = useCallback(async (search: string) => {
    setLoadingClients(true)
    try {
      const params = new URLSearchParams({ status: 'active', limit: '50' })
      if (search.trim()) params.set('search', search.trim())
      const response = await fetch(`/api/owner/clients?${params}`, { cache: 'no-store' })
      if (response.ok) setClients((await response.json()).clients || [])
    } catch { /* keep last known options */ } finally { setLoadingClients(false) }
  }, [])

  const openInquiry = async (clientId?: string) => {
    setReplyTo(null); setError(''); focusOnLoad.current = true
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isClient ? {} : { clientId }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not open the inquiry')
      // Reopening the inquiry that is already selected must still focus the box.
      if (data.thread.id === threadId) { focusOnLoad.current = false; inputRef.current?.focus() }
      else setThreadId(data.thread.id)
    } catch (err) {
      focusOnLoad.current = false
      setError(err instanceof Error ? err.message : 'Could not open the inquiry')
    }
  }

  const send = async () => {
    if (!threadId || (!content.trim() && !image)) return
    setSending(true); setError('')
    const form = new FormData()
    form.set('content', content.trim())
    if (replyTo) form.set('replyToId', replyTo.id)
    if (image) form.set('image', image)
    try {
      const response = await fetch(`/api/chat/${threadId}`, { method: 'POST', body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Message not sent')
      setContent(''); setReplyTo(null); setImage(null)
      await loadThread(threadId, true)
      await loadThreads()
    } catch (err) { setError(err instanceof Error ? err.message : 'Message not sent') } finally { setSending(false) }
  }

  const confirmDetails = async () => {
    if (!threadId) return
    await fetch(`/api/chat/${threadId}/confirm`, { method: 'POST' })
    await loadThread(threadId, true)
  }

  const threadLabel = (item: ThreadSummary) => {
    if (item.type === 'INQUIRY' || !item.booking) return `Inquiry · ${item.client.firstName} ${item.client.lastName}`
    return `${item.booking.package?.name || 'Custom plan'} · ${item.booking.eventDate}`
  }
  const conversationTitle = (item: FullThread) => {
    if (item.type === 'INQUIRY' || !item.booking) return isClient ? 'Inquiry with Mr. E' : `Inquiry · ${item.client.firstName} ${item.client.lastName}`
    return `${item.booking.package?.name || 'Custom plan'} · ${item.booking.eventDate}`
  }
  const replySenderName = (target: NonNullable<ChatMessage['replyTo']>) => {
    const ownMessage = target.sender.id === thread?.client.id ? isClient : target.sender.role === 'MASTER_ADMIN' && !isClient
    if (ownMessage) return 'You'
    return target.sender.role === 'MASTER_ADMIN' ? 'Mr. E' : `${target.sender.firstName} ${target.sender.lastName}`
  }
  const scrollToMessage = (id: string) => {
    const original = document.getElementById(`chat-message-${id}`)
    original?.scrollIntoView({ block: 'center' })
    original?.focus({ preventScroll: true })
  }

  return <div className="grid gap-5 lg:grid-cols-3">
    {/* Thread list */}
    <aside className={`rounded-2xl border border-teal/10 bg-white shadow-soft ${threadId ? 'hidden lg:block' : ''}`}>
      <div className="flex items-center justify-between gap-2 border-b border-teal/10 px-5 py-4">
        <h2 className="font-serif text-xl font-bold">Conversations</h2>
        {isClient
          ? <button onClick={() => openInquiry()} className="flex items-center gap-1 rounded-lg bg-teal px-2.5 py-1.5 text-[11px] font-semibold text-white"><MessageCircle className="h-3.5 w-3.5" /> New message to Mr. E</button>
          : <button onClick={() => { setPickerOpen((open) => !open); if (!pickerOpen) loadClientOptions(clientQuery) }} aria-expanded={pickerOpen} className="rounded-lg bg-teal px-2.5 py-1.5 text-[11px] font-semibold text-white">New inquiry</button>}
      </div>
      {!isClient && pickerOpen && <div className="border-b border-teal/10 px-5 py-4">
        <label htmlFor="inquiry-client-search" className="text-xs font-semibold text-text-secondary">Start an inquiry with a client</label>
        <input id="inquiry-client-search" value={clientQuery} onChange={(e) => { setClientQuery(e.target.value); loadClientOptions(e.target.value) }} placeholder="Search active clients…" className="mt-2 w-full rounded-xl border border-teal/20 px-3 py-2 text-sm" />
        <div className="mt-2 max-h-48 divide-y divide-teal/5 overflow-y-auto">
          {clients.length === 0
            ? <p className="py-2 text-xs text-text-secondary">{loadingClients ? 'Loading clients…' : 'No active clients match.'}</p>
            : clients.map((client) => <button key={client.id} onClick={() => { setPickerOpen(false); openInquiry(client.id) }} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-background">
              {client.firstName} {client.lastName}
              <span className="block truncate text-xs text-text-secondary">{client.email}</span>
            </button>)}
        </div>
      </div>}
      <div className="max-h-[32rem] divide-y divide-teal/5 overflow-y-auto">
        {threads.length === 0 ? <div className="p-6 text-center text-sm text-text-secondary">
          <p>{isClient ? 'No conversations yet — ask Mr. E anything, no booking needed.' : 'Client conversations and inquiries will appear here.'}</p>
          {isClient && <button onClick={() => openInquiry()} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal px-4 py-2 text-xs font-semibold text-white"><MessageCircle className="h-4 w-4" /> New message to Mr. E</button>}
        </div>
          : threads.map((item) => <button key={item.id} onClick={() => setThreadId(item.id)} className={`w-full px-5 py-4 text-left hover:bg-background ${threadId === item.id ? 'bg-teal/5' : ''}`}>
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-charcoal">{threadLabel(item)}</p>
              {item._count.messages > 0 && <span className="rounded-full bg-coral px-1.5 py-0.5 text-[10px] font-bold text-white">{item._count.messages}</span>}
            </div>
            <p className="mt-1 truncate text-xs text-text-secondary">{item.messages[0] ? `${item.messages[0].sender.firstName}: ${item.messages[0].content || 'Photo'}` : 'No messages yet'}</p>
            {item.booking && <div className="mt-2"><StatusBadge status={item.booking.status} /></div>}
          </button>)}
      </div>
    </aside>

    {/* Conversation */}
    <section className={`rounded-2xl border border-teal/10 bg-white shadow-soft ${threadId ? '' : 'hidden lg:flex'} flex min-h-[32rem] flex-col lg:col-span-2`}>
      {!threadId ? <div className="flex flex-1 items-center justify-center p-8 text-sm text-text-secondary">Select a conversation.</div>
        : !thread ? <div className="flex flex-1 items-center justify-center p-8"><Loader2 className="animate-spin text-teal" /></div>
          : <>
            <div className="flex items-center gap-3 border-b border-teal/10 px-4 py-4 sm:px-5">
              <button onClick={() => setThreadId(null)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-background lg:hidden" aria-label="Back to conversations"><ArrowLeft className="h-4 w-4" /></button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-lg font-bold">{conversationTitle(thread)}</p>
                <div className="mt-1 flex items-center gap-2">{thread.booking && <StatusBadge status={thread.booking.status} />}{thread.booking?.detailsConfirmedAt && <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700"><ShieldCheck className="h-3 w-3" /> Details confirmed</span>}</div>
              </div>
              {isClient && thread.booking && !thread.booking.detailsConfirmedAt && <button onClick={confirmDetails} className="rounded-lg bg-teal px-3 py-2 text-[11px] font-semibold text-white">Confirm details ✓</button>}
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
              {thread.messages.map((message) => { const own = message.senderId === thread.client.id ? isClient : message.sender.role === 'MASTER_ADMIN' && !isClient
                return <div key={message.id} id={`chat-message-${message.id}`} tabIndex={-1} className={`flex rounded-xl focus:outline focus:outline-2 focus:outline-offset-4 focus:outline-teal ${own ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:max-w-[70%] ${own ? 'rounded-br-sm bg-teal text-white' : 'rounded-bl-sm bg-background'}`}>
                    {!own && <p className="mb-1 text-[11px] font-bold text-teal">{message.sender.firstName} {message.sender.lastName}</p>}
                    {message.replyTo && <button type="button" onClick={() => scrollToMessage(message.replyTo!.id)} aria-label={`Scroll to original message from ${replySenderName(message.replyTo)}`} className={`mb-2 block w-full rounded-lg border-l-2 px-2 py-1 text-left text-[11px] ${own ? 'border-white/60 bg-white/20 text-white' : 'border-teal bg-white text-charcoal'}`}><span className="block font-semibold">Replying to {replySenderName(message.replyTo)}</span><span className="mt-0.5 block truncate">{message.replyTo.content || 'Photo'}</span></button>}
                    {message.imageUrl && <Image src={message.imageUrl} alt="Shared photo" width={280} height={200} unoptimized className="mb-2 max-h-56 w-auto rounded-xl object-cover" />}
                    {message.content && <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>}
                    <p className={`mt-1 text-right text-[10px] ${own ? 'text-white/70' : 'text-text-secondary'}`}>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{own && message.readAt && <CheckCheck className="ml-1 inline h-3 w-3" />}</p>
                    {!own && <button onClick={() => setReplyTo(message)} className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-teal"><Reply className="h-3 w-3" /> Reply</button>}
                  </div>
                </div> })}
              <div ref={bottomRef} />
            </div>
            {replyTo && <div className="flex items-center justify-between gap-2 border-t border-teal/10 bg-background px-4 py-2 text-xs text-text-secondary sm:px-6"><span className="truncate">Replying to {replySenderName(replyTo)}: {replyTo.content || 'Photo'}</span><button onClick={() => setReplyTo(null)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white" aria-label="Cancel reply"><X className="h-4 w-4" /></button></div>}
            {error && <p className="px-4 pt-2 text-xs text-coral sm:px-6" role="alert">{error}</p>}
            <div className="flex items-center gap-2 border-t border-teal/10 p-3 sm:p-4">
              <label className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink-secondary hover:bg-background hover:text-teal" aria-label="Attach a photo"><ImagePlus className="h-5 w-5" /><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => setImage(e.target.files?.[0] || null)} /></label>
              {image && <span className="max-w-32 truncate rounded-lg bg-teal/10 px-2 py-1 text-[10px] font-semibold text-teal">{image.name}</span>}
              <input ref={inputRef} value={content} onChange={(e) => setContent(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} maxLength={4000} placeholder="Write a message…" className="min-w-0 flex-1 rounded-xl border border-teal/20 px-3 py-2.5 text-sm" />
              <button onClick={send} disabled={sending || (!content.trim() && !image)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal text-white disabled:opacity-40" aria-label="Send message">{sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}</button>
            </div>
          </>}
    </section>
  </div>
}
