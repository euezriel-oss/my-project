'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import Link from 'next/link'
import { Users, Search, Filter, Mail, Phone, Calendar, Loader, ChevronLeft, ChevronRight } from 'lucide-react'

interface Client {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string
  isActive: boolean
  createdAt: string
  _count: {
    bookings: number
  }
  bookings?: Array<{
    id: string
    eventDate: string
    status: string
    package: { name: string } | null
  }>
}

export default function OwnerClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loadError, setLoadError] = useState('')
  const clientsPerPage = 10

  const fetchClients = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(clientsPerPage),
        search: searchQuery,
        status: statusFilter,
      })
      const res = await fetch(`/api/owner/clients?${params}`)
      const data = await res.json()
      if (res.ok) {
        setClients(data.clients || [])
        setTotalPages(data.totalPages || 1)
      } else {
        setLoadError(data?.error || 'Could not load clients. Please try again.')
      }
    } catch (err) {
      console.error(err)
      setLoadError('Could not load clients. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [currentPage, searchQuery, statusFilter])

  useEffect(() => {
    fetchClients()
  }, [fetchClients])

  const filteredClients = clients

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const getLatestBooking = (client: Client) => {
    if (!client.bookings || client.bookings.length === 0) return null
    return client.bookings.sort((a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime())[0]
  }

  if (loading && clients.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-teal/20" />
          <p className="mt-4 text-charcoal/60">Loading client directory...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1 w-full space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-teal mb-1">
              <Users className="w-4 h-4" />
              <span>CLIENT DIRECTORY</span>
            </div>
            <h1 className="font-serif text-3xl font-bold text-charcoal">
              All Clients
            </h1>
            <p className="text-text-secondary text-sm mt-1">
              Manage and view all registered clients and their bookings.
            </p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-soft border border-teal/10">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-secondary" />
              <input
                type="text"
                placeholder="Search clients by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal transition-all"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-5 h-5 text-ink-secondary" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
                  setCurrentPage(1)
                }}
                className="px-4 py-3 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal bg-white"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Clients Table */}
        <div className="bg-white rounded-2xl shadow-soft border border-teal/10 overflow-hidden">
          {loadError && !loading ? (
            <div className="p-12 text-center space-y-4">
              <h3 className="font-serif text-xl font-semibold text-charcoal">Could not load clients</h3>
              <p className="text-sm text-text-secondary">{loadError}</p>
              <button onClick={fetchClients} className="rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white">
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="p-12 text-center">
              <Loader className="w-8 h-8 text-teal animate-spin mx-auto mb-3" />
              <p className="text-charcoal/60 text-sm">Loading clients...</p>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <Users className="w-12 h-12 text-teal/40 mx-auto" />
              <h3 className="font-serif text-xl font-semibold text-charcoal">No clients found</h3>
              <p className="text-sm text-text-secondary">
                {searchQuery || statusFilter !== 'all' ? 'Try adjusting your search or filters.' : 'No clients have registered yet.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-background/50 border-b border-teal/10 text-xs text-ink-secondary uppercase tracking-wider">
                      <th className="p-4 font-semibold">Client</th>
                      <th className="p-4 font-semibold hidden md:table-cell">Contact</th>
                      <th className="p-4 font-semibold hidden lg:table-cell">Bookings</th>
                      <th className="p-4 font-semibold hidden lg:table-cell">Latest Event</th>
                      <th className="p-4 font-semibold">Status</th>
                      <th className="p-4 font-semibold">Joined</th>
                      <th className="p-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredClients.map((client) => {
                      const latestBooking = getLatestBooking(client)
                      return (
                        <tr key={client.id} className="hover:bg-background/60 transition-colors">
                          <td className="p-4">
                            <div>
                              <p className="font-semibold text-charcoal">
                                {client.firstName} {client.lastName}
                              </p>
                              <p className="text-xs text-ink-secondary truncate max-w-xs">{client.email}</p>
                            </div>
                          </td>
                          <td className="p-4 hidden md:table-cell text-ink-secondary">
                            <div className="space-y-1">
                              {client.phone && (
                                <div className="flex items-center space-x-1.5 text-xs">
                                  <Phone className="w-3.5 h-3.5" />
                                  <span>{client.phone}</span>
                                </div>
                              )}
                              <div className="flex items-center space-x-1.5 text-xs">
                                <Mail className="w-3.5 h-3.5" />
                                <span className="truncate max-w-xs">{client.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 hidden lg:table-cell">
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-teal/10 text-teal">
                              {client._count.bookings} booking{client._count.bookings !== 1 ? 's' : ''}
                            </span>
                          </td>
                          <td className="p-4 hidden lg:table-cell text-ink-secondary">
                            {latestBooking ? (
                              <>
                                <p className="font-medium text-charcoal truncate max-w-xs">
                                  {latestBooking.package?.name || 'Custom Event'}
                                </p>
                                <p className="text-xs">
                                  {formatDate(latestBooking.eventDate)} · {latestBooking.status}
                                </p>
                              </>
                            ) : (
                              <span className="text-xs">No events scheduled</span>
                            )}
                          </td>
                          <td className="p-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                                client.isActive
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {client.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="p-4 text-ink-secondary text-xs hidden sm:table-cell">
                            {formatDate(client.createdAt)}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end space-x-2">
                              {latestBooking ? (
                                <Link
                                  href={`/owner/bookings/${latestBooking.id}`}
                                  className="p-2 rounded-lg text-ink-secondary hover:text-teal hover:bg-teal/10 transition-colors"
                                  title="View latest booking"
                                >
                                  <Calendar className="w-5 h-5" />
                                </Link>
                              ) : (
                                <span className="p-2 text-ink-secondary/40" title="No bookings yet">
                                  <Calendar className="w-5 h-5" />
                                </span>
                              )}
                              <a
                                href={`mailto:${client.email}`}
                                className="p-2 rounded-lg text-ink-secondary hover:text-teal hover:bg-teal/10 transition-colors"
                                title={`Email ${client.firstName}`}
                              >
                                <Mail className="w-5 h-5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-4 py-4 border-t border-gray-100 flex items-center justify-between">
                  <p className="text-xs text-ink-secondary">
                    Page {currentPage} of {totalPages}
                  </p>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg border border-teal/20 text-teal hover:bg-teal/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg border border-teal/20 text-teal hover:bg-teal/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}