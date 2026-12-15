'use client'

import { useEffect, useState } from 'react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { useFeedback } from '@/components/FeedbackProvider'
import { Dialog } from '@/components/Dialog'
import { Shield, Plus, Edit, Trash2, Eye, EyeOff, ArrowUp, ArrowDown } from 'lucide-react'
import Image from 'next/image'
import { galleryImageSrc } from '@/lib/gallery'

interface GalleryItem {
  id: string
  file: string
  title: string
  category: string
  description: string | null
  alt: string
  orientation: string
  sortOrder: number
  isVisible: boolean
}

export default function OwnerGalleryPage() {
  const { toast, confirm: askConfirmation } = useFeedback()
  const [images, setImages] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [alt, setAlt] = useState('')
  const [orientation, setOrientation] = useState('landscape')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const fetchImages = async () => {
    try {
      const res = await fetch('/api/gallery?includeHidden=true')
      const data = await res.json()
      setImages(data.images || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchImages()
  }, [])

  const openEdit = (img: GalleryItem) => {
    setEditingId(img.id)
    setTitle(img.title)
    setCategory(img.category)
    setDescription(img.description || '')
    setAlt(img.alt)
    setOrientation(img.orientation)
    setFile(null)
    setUploadModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingId) {
        // Edit mode: metadata only, the file itself is unchanged.
        const res = await fetch(`/api/gallery/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            category,
            description: description.trim() || null,
            alt,
            orientation,
          }),
        })
        if (res.ok) {
          toast('Image updated')
          setUploadModalOpen(false)
          resetForm()
          await fetchImages()
        } else {
          const data = await res.json()
          toast(data.error || 'Update failed', 'error')
        }
      } else {
        if (!file) {
          toast('Please select an image', 'error')
          return
        }
        const form = new FormData()
        form.set('image', file)
        form.set('title', title)
        form.set('category', category)
        form.set('description', description)
        form.set('alt', alt)
        form.set('orientation', orientation)
        const res = await fetch('/api/gallery', { method: 'POST', body: form })
        if (res.ok) {
          toast('Image uploaded successfully')
          setUploadModalOpen(false)
          resetForm()
          await fetchImages()
        } else {
          const data = await res.json()
          toast(data.error || 'Upload failed', 'error')
        }
      }
    } catch {
      toast(editingId ? 'Error updating image' : 'Error uploading image', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (id: string, updates: Partial<GalleryItem>) => {
    try {
      const res = await fetch(`/api/gallery/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (res.ok) {
        toast('Image updated')
        await fetchImages()
      } else {
        toast('Update failed', 'error')
      }
    } catch {
      toast('Error updating image', 'error')
    }
  }

  const handleDelete = async (id: string) => {
    if (!(await askConfirmation({
      title: 'Delete this image?',
      description: 'This will permanently remove the image from the gallery.',
      confirmLabel: 'Delete',
      destructive: true,
    }))) return
    try {
      const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast('Image deleted')
        await fetchImages()
      } else {
        toast('Delete failed', 'error')
      }
    } catch {
      toast('Error deleting image', 'error')
    }
  }

  const handleReorder = async (id: string, direction: 'up' | 'down') => {
    const index = images.findIndex(img => img.id === id)
    if (index === -1) return
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= images.length) return

    const currentOrder = images[index].sortOrder
    const swapOrder = images[newIndex].sortOrder

    await handleUpdate(id, { sortOrder: swapOrder })
    await handleUpdate(images[newIndex].id, { sortOrder: currentOrder })
  }

  const resetForm = () => {
    setTitle('')
    setCategory('')
    setDescription('')
    setAlt('')
    setOrientation('landscape')
    setFile(null)
    setEditingId(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-teal/20" />
          <p className="mt-4 text-charcoal/60">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1 w-full space-y-6">
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-soft border border-teal/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-teal mb-1">
              <Shield className="w-4 h-4" />
              <span>GALLERY MANAGEMENT</span>
            </div>
            <h1 className="font-serif text-3xl font-bold text-charcoal">Gallery Images</h1>
            <p className="text-text-secondary text-sm mt-1">
              Upload, organize, and manage photos shown in the public gallery.
            </p>
          </div>
          <button
            onClick={() => { resetForm(); setUploadModalOpen(true) }}
            className="px-5 py-2.5 rounded-xl bg-teal text-white hover:bg-teal/90 font-semibold text-sm transition-all shadow-soft flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Image</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {images.map((img, index) => (
            <div key={img.id} className={`bg-white rounded-2xl p-4 shadow-soft border ${img.isVisible ? 'border-teal/20' : 'border-gray-200 opacity-60'}`}>
              <div className="relative aspect-video rounded-xl overflow-hidden bg-gray-100 mb-3">
                <Image src={galleryImageSrc(img.file)} alt={img.alt} fill className="object-cover" unoptimized />
              </div>
              <h3 className="font-serif text-lg font-bold text-charcoal mb-1">{img.title}</h3>
              <p className="text-xs text-text-secondary mb-2">{img.category}</p>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100">
                <div className="flex gap-1">
                  <button
                    onClick={() => handleReorder(img.id, 'up')}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg hover:bg-teal/10 text-teal disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleReorder(img.id, 'down')}
                    disabled={index === images.length - 1}
                    className="p-1.5 rounded-lg hover:bg-teal/10 text-teal disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(img)}
                    className="p-1.5 rounded-lg hover:bg-teal/10 text-teal"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleUpdate(img.id, { isVisible: !img.isVisible })}
                    className="p-1.5 rounded-lg hover:bg-teal/10 text-teal"
                    title={img.isVisible ? 'Hide' : 'Show'}
                  >
                    {img.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(img.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <Dialog open={uploadModalOpen} onClose={() => { setUploadModalOpen(false); resetForm() }} title={editingId ? 'Edit Gallery Image' : 'Upload Gallery Image'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingId && (
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Image File *</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Category *</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              placeholder="e.g. Weddings, Reception & Tables"
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Alt Text *</label>
            <input
              type="text"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              required
              placeholder="Describe the image for accessibility"
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Orientation *</label>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-teal/20 text-sm focus:outline-none focus:ring-2 focus:ring-teal bg-white"
            >
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => { setUploadModalOpen(false); resetForm() }}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-charcoal hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-teal text-white text-xs font-semibold hover:bg-teal/90 shadow-soft disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Upload'}
            </button>
          </div>
        </form>
      </Dialog>
      <Footer />
    </div>
  )
}
