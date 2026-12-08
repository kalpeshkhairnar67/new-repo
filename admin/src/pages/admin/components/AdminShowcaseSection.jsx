import { useEffect, useState } from 'react'
import { Btn, Card, Field } from '../../../components/ui'
import { api, apiForm } from '../../../api'
import { ProductPicker } from './ProductPicker'

const emptyShowcase = {
  badgeText: 'Trending now',
  eyebrow: '',
  title: '',
  subtitle: '',
  videoUrl: '',
  posterUrl: '',
  displayOrder: 1,
  active: true,
}

const asset = value => value?.startsWith('/') ? `${window.location.origin}${value}` : value

export function AdminShowcaseSection({ products = [], categories = [] }) {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(emptyShowcase)
  const [editingId, setEditingId] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [pickerItem, setPickerItem] = useState(null)
  const [selected, setSelected] = useState([])
  const [showForm, setShowForm] = useState(false)

  const load = async () => {
    try {
      const data = await api('/api/admin/homepage-showcase')
      setItems(Array.isArray(data) ? data : [])
    } catch (e) {
      setErr(e.message || 'Could not load showcase items')
    }
  }

  useEffect(() => {
    load()
  }, [])

  const uploadVideo = async e => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setErr('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await apiForm('/api/admin/homepage-showcase/video', fd)
      setForm(f => ({ ...f, videoUrl: res.url || '' }))
    } catch (e) {
      setErr(e.message || 'Video upload failed')
    } finally {
      setUploading(false)
    }
  }

  const uploadPoster = async e => {
    const file = e.target.files?.[0]
    if (!file) return
    setErr('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await apiForm('/api/admin/catalogue/products/images', fd)
      setForm(f => ({ ...f, posterUrl: res.url || res.imageUrl || '' }))
    } catch (e) {
      setErr(e.message || 'Poster upload failed')
    }
  }

  const save = async e => {
    e.preventDefault()
    setErr('')
    setMsg('')
    if (!form.title.trim()) return setErr('Enter a showcase title')
    try {
      if (editingId) {
        await api(`/api/admin/homepage-showcase/${editingId}`, { method: 'PUT', body: form })
        setMsg('Showcase item updated.')
      } else {
        await api('/api/admin/homepage-showcase', { method: 'POST', body: form })
        setMsg('Showcase item added.')
      }
      setForm(emptyShowcase)
      setEditingId(null)
      setShowForm(false)
      await load()
    } catch (e) {
      setErr(e.message || 'Could not save showcase item')
    }
  }

  const edit = item => {
    setEditingId(item.id)
    setShowForm(true)
    setForm({
      badgeText: item.badge_text || 'Trending now',
      eyebrow: item.eyebrow || '',
      title: item.title || '',
      subtitle: item.subtitle || '',
      videoUrl: item.video_url || '',
      posterUrl: item.poster_url || '',
      displayOrder: item.display_order ?? 1,
      active: item.is_active !== false,
    })
  }

  const remove = async id => {
    try {
      await api(`/api/admin/homepage-showcase/${id}`, { method: 'DELETE' })
      await load()
    } catch (e) {
      setErr(e.message || 'Could not delete item')
    }
  }

  const move = async (index, dir) => {
    const targetIdx = index + dir
    if (targetIdx < 0 || targetIdx >= items.length) return
    const a = items[index]
    const b = items[targetIdx]
    try {
      await Promise.all([
        api(`/api/admin/homepage-showcase/${a.id}`, {
          method: 'PUT',
          body: {
            badgeText: a.badge_text,
            eyebrow: a.eyebrow,
            title: a.title,
            subtitle: a.subtitle,
            videoUrl: a.video_url,
            posterUrl: a.poster_url,
            displayOrder: targetIdx + 1,
            active: a.is_active !== false,
          },
        }),
        api(`/api/admin/homepage-showcase/${b.id}`, {
          method: 'PUT',
          body: {
            badgeText: b.badge_text,
            eyebrow: b.eyebrow,
            title: b.title,
            subtitle: b.subtitle,
            videoUrl: b.video_url,
            posterUrl: b.poster_url,
            displayOrder: index + 1,
            active: b.is_active !== false,
          },
        }),
      ])
      await load()
    } catch (e) {
      setErr(e.message || 'Could not reorder items')
    }
  }

  const openProducts = async item => {
    setPickerItem(item)
    try {
      const ids = await api(`/api/admin/homepage-showcase/${item.id}/products`)
      setSelected(Array.isArray(ids) ? ids : [])
    } catch {
      setSelected([])
    }
  }

  const saveProducts = async () => {
    if (!pickerItem) return
    try {
      await api(`/api/admin/homepage-showcase/${pickerItem.id}/products`, {
        method: 'PUT',
        body: { productIds: selected },
      })
      setPickerItem(null)
      setMsg('Showcase products saved.')
    } catch (e) {
      setErr(e.message || 'Could not save products')
    }
  }

  return (
    <Card className="mt-6 rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-base font-semibold text-gray-900">
        <span>Showcase Section (Trending Video Banner)</span>
        <Btn
          type="button"
          onClick={() => {
            setEditingId(null)
            setForm(emptyShowcase)
            setShowForm(s => !s)
          }}
        >
          {showForm ? 'Close' : '+ Add showcase'}
        </Btn>
      </div>
      <p className="mb-4 text-xs text-gray-500">
        Manage the homepage trending video showcase independently from campaign cards.
      </p>

      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      {msg && <p className="mb-3 text-sm text-green-700">{msg}</p>}

      {showForm && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Badge text"
              value={form.badgeText}
              onChange={e => setForm(f => ({ ...f, badgeText: e.target.value }))}
              placeholder="Trending now"
            />
            <Field
              label="Eyebrow"
              value={form.eyebrow}
              onChange={e => setForm(f => ({ ...f, eyebrow: e.target.value }))}
              placeholder="SIGNATURE FRAGRANCES"
            />
            <Field
              label="Heading *"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="Beauty that moves you"
            />
            <Field
              label="Subtitle"
              value={form.subtitle}
              onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))}
              placeholder="Scents that tell your story..."
            />
            <label className="text-xs font-medium text-gray-700 sm:col-span-2">
              Upload video (MP4/WebM)
              <input
                type="file"
                accept="video/*"
                onChange={uploadVideo}
                className="mt-1 block w-full text-xs"
              />
              {uploading && <span className="text-xs text-gray-500">Uploading video...</span>}
              {form.videoUrl && <span className="mt-1 block truncate text-xs text-green-700">{form.videoUrl}</span>}
            </label>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Btn type="submit" disabled={uploading}>
                {editingId ? 'Update showcase' : 'Add showcase'}
              </Btn>
              {editingId && (
                <Btn
                  type="button"
                  variant="s"
                  onClick={() => {
                    setEditingId(null)
                    setForm(emptyShowcase)
                  }}
                >
                  Cancel
                </Btn>
              )}
            </div>
          </form>

          <div className="relative overflow-hidden rounded-2xl bg-gray-900 shadow-lg ring-1 ring-pink-100 aspect-[16/9]">
            {form.videoUrl ? (
              <video
                src={asset(form.videoUrl)}
                poster={form.posterUrl ? asset(form.posterUrl) : undefined}
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : form.posterUrl ? (
              <img src={asset(form.posterUrl)} alt="Showcase preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                Upload a video or poster to preview
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15" />
            <span className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-primary">
              ✦ {form.badgeText || 'Trending now'}
            </span>
            <div className="absolute bottom-4 left-4 right-28 text-white">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pink-200">
                {form.eyebrow || 'SIGNATURE FRAGRANCES'}
              </div>
              <div className="mt-0.5 font-serif text-xl font-bold leading-tight">
                {form.title || 'Beauty that moves you'}
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-white/85">
                {form.subtitle || 'Scents that tell your story, from everyday florals to special-occasion classics.'}
              </p>
            </div>
            <span className="absolute bottom-4 right-4 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-primary shadow">
              Shop Now →
            </span>
          </div>
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-5 space-y-2 border-t pt-4">
          {items.map((item, index) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3 text-sm">
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    className="rounded border px-1.5 py-0.5 text-[10px] leading-none text-gray-600 hover:bg-gray-50 disabled:opacity-30"
                    title="Move up"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    disabled={index === items.length - 1}
                    onClick={() => move(index, 1)}
                    className="rounded border px-1.5 py-0.5 text-[10px] leading-none text-gray-600 hover:bg-gray-50 disabled:opacity-30"
                    title="Move down"
                  >
                    ▼
                  </button>
                </div>
                {item.video_url && (
                  <video
                    src={asset(item.video_url)}
                    muted
                    playsInline
                    className="h-12 w-20 shrink-0 rounded border bg-gray-900 object-cover"
                  />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">{item.title}</span>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-600">
                      Order: {item.display_order ? item.display_order : index + 1}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">{item.subtitle || 'No subtitle'}</p>
                  {item.badge_text && (
                    <span className="mt-1 inline-block rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      {item.badge_text}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-sm">
                <button type="button" onClick={() => edit(item)} className="font-semibold text-primary hover:underline">
                  Edit
                </button>
                <button type="button" onClick={() => openProducts(item)} className="font-semibold text-primary hover:underline">
                  Add Products
                </button>
                <button type="button" onClick={() => remove(item.id)} className="font-semibold text-red-600 hover:underline">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {pickerItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <aside className="flex h-full w-full max-w-md flex-col bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <div className="font-semibold text-gray-900">Link products</div>
                <div className="text-xs text-gray-500">{pickerItem.title}</div>
              </div>
              <button type="button" onClick={() => setPickerItem(null)} className="text-sm text-gray-500 hover:text-gray-800">
                Close ✕
              </button>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto">
              <ProductPicker products={products} categories={categories} selected={selected} onChange={setSelected} />
            </div>
            <div className="border-t pt-4">
              <Btn type="button" onClick={saveProducts}>
                Save products ({selected.length})
              </Btn>
            </div>
          </aside>
        </div>
      )}
    </Card>
  )
}
