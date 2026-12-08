import { useEffect, useState } from 'react'
import { Btn, Card, Field } from '../../components/ui'
import { PageHead, Icon, Pagination } from '../../components/admin'
import {
  getAdminPromotionsPaged,
  createPromotion,
  updatePromotion,
  deletePromotion,
} from '../../api/promotions'

const PAGE_SIZE = 10

const emptyForm = {
  title: '',
  message: '',
  promotionType: 'ANNOUNCEMENT',
  couponCode: '',
  discountType: '',
  discountValue: '',
  minOrderAmount: '',
  startAt: '',
  endAt: '',
  active: true,
  displayOrder: 1,
}

export default function AdminPromotions() {
  const [promotions, setPromotions] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [activeTab, setActiveTab] = useState('active') // 'active' | 'archived' | 'all'

  const loadPromotions = async () => {
    try {
      setLoading(true)
      setError('')
      const activeParam = activeTab === 'active' ? true : activeTab === 'archived' ? false : null
      const data = await getAdminPromotionsPaged({ active: activeParam, page })
      const rows = Array.isArray(data?.content) ? data.content : (Array.isArray(data) ? data : [])
      setPromotions(rows)
      setTotalPages(data?.totalPages || 1)
      setTotalElements(data?.totalElements ?? rows.length)
    } catch (err) {
      setError(err.message || 'Failed to load promotions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPromotions()
  }, [activeTab, page])

  const handleChange = e => {
    const { name, value, type, checked } = e.target
    setForm(previous => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const resetForm = () => {
    setForm({ ...emptyForm, displayOrder: promotions.length + 1 })
    setEditingId(null)
    setDrawerOpen(false)
  }

  const handleOpenAdd = () => {
    setEditingId(null)
    setForm({ ...emptyForm, displayOrder: promotions.length + 1 })
    setError('')
    setDrawerOpen(true)
  }

  const handleEdit = promotion => {
    setEditingId(promotion.id)
    setForm({
      title: promotion.title || '',
      message: promotion.message || '',
      promotionType: promotion.promotionType || 'ANNOUNCEMENT',
      couponCode: promotion.couponCode || '',
      discountType: promotion.discountType || '',
      discountValue: promotion.discountValue ?? '',
      minOrderAmount: promotion.minOrderAmount ?? '',
      startAt: promotion.startAt?.slice(0, 16) || '',
      endAt: promotion.endAt?.slice(0, 16) || '',
      active: promotion.active ?? true,
      displayOrder: promotion.displayOrder ?? (promotions.length + 1),
    })
    setError('')
    setDrawerOpen(true)
  }

  const handleSubmit = async e => {
    e.preventDefault()
    try {
      setSaving(true)
      setError('')
      setSuccessMsg('')

      const payload = {
        ...form,
        couponCode: form.couponCode.trim() || null,
        discountType: form.discountType || null,
        discountValue: form.discountValue === '' ? null : Number(form.discountValue),
        minOrderAmount: form.minOrderAmount === '' ? null : Number(form.minOrderAmount),
        startAt: form.startAt || null,
        endAt: form.endAt || null,
        displayOrder: Number(form.displayOrder) || 1,
      }

      if (editingId) {
        await updatePromotion(editingId, payload)
        setSuccessMsg('Promotion updated successfully.')
      } else {
        await createPromotion(payload)
        setSuccessMsg('Promotion created successfully.')
      }

      resetForm()
      await loadPromotions()
    } catch (err) {
      setError(err.message || 'Failed to save promotion.')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setDeleting(true)
      await deletePromotion(deleteTarget.id)
      setSuccessMsg(`Promotion "${deleteTarget.title}" deleted.`)
      setDeleteTarget(null)
      await loadPromotions()
    } catch (err) {
      setError(err.message || 'Failed to delete promotion.')
    } finally {
      setDeleting(false)
    }
  }

  const toggleActive = async promotion => {
    try {
      const payload = {
        ...promotion,
        active: !promotion.active,
      }

      await updatePromotion(promotion.id, payload)
      await loadPromotions()
    } catch (err) {
      setError(err.message || 'Failed to update promotion.')
    }
  }

  const isDiscount = form.promotionType === 'DISCOUNT'
  const isFreeShipping = form.promotionType === 'FREE_SHIPPING'

  // Filter tab logic
  const filteredPromotions = promotions.filter(p => {
    if (activeTab === 'active') return p.active
    if (activeTab === 'archived') return !p.active
    return true
  })

  // Server-side filtered & paginated promotions
  const paginatedPromotions = promotions

  return (
    <div className="space-y-6">
      <PageHead
        icon="sparkles"
        title="Promotions"
        sub={`${promotions.length} promotions in the store`}
        right={
          <Btn onClick={handleOpenAdd}>
            <Icon n="plus" className="mr-1.5 h-4 w-4" />
            Add promotion
          </Btn>
        }
      />

      {error && (
        <div className="flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="font-bold text-red-500 hover:text-red-700">
            ✕
          </button>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center justify-between rounded-lg bg-green-50 p-3 text-sm text-green-700 border border-green-200">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')} className="font-bold text-green-500 hover:text-green-700">
            ✕
          </button>
        </div>
      )}

      {/* Promotions List Card */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 bg-gray-50/70">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-semibold text-gray-900">Promotions</h2>
              <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => { setActiveTab('active'); setPage(0) }}
                  className={`rounded-md px-3 py-1 font-medium transition ${activeTab === 'active' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveTab('archived'); setPage(0) }}
                  className={`rounded-md px-3 py-1 font-medium transition ${activeTab === 'archived' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  Archived / Used
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveTab('all'); setPage(0) }}
                  className={`rounded-md px-3 py-1 font-medium transition ${activeTab === 'all' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  All
                </button>
              </div>
            </div>
            <p className="mt-1 text-xs text-gray-500">Manage announcements, coupons, and free shipping banners.</p>
          </div>
          <span className="text-xs font-medium text-gray-500">
            {totalElements} total
          </span>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">Loading promotions...</p>
        ) : paginatedPromotions.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-500">
            <p>{activeTab === 'archived' ? 'No archived promotions.' : 'No active promotions created yet.'}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {paginatedPromotions.map(promotion => (
              <div
                key={promotion.id}
                className="flex flex-col justify-between gap-4 p-4 hover:bg-pink-50/30 transition md:flex-row md:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{promotion.title}</h3>
                    <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      {promotion.promotionType}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        promotion.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {promotion.active ? 'Active' : 'Inactive'}
                    </span>
                    {promotion.displayOrder != null && (
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-mono text-gray-600">
                        Order: {promotion.displayOrder}
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 break-words text-sm text-gray-600">{promotion.message}</p>

                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-500">
                    {promotion.couponCode && (
                      <span className="font-mono font-medium text-primary bg-pink-50 px-2 py-0.5 rounded border border-pink-100">
                        Coupon: {promotion.couponCode}
                      </span>
                    )}
                    {promotion.discountType && promotion.discountValue != null && (
                      <span>
                        Discount:{' '}
                        {promotion.discountType === 'PERCENTAGE'
                          ? `${promotion.discountValue}%`
                          : `₹${promotion.discountValue}`}
                      </span>
                    )}
                    {promotion.minOrderAmount != null && <span>Min order: ₹{promotion.minOrderAmount}</span>}
                    {promotion.startAt && <span>Starts: {promotion.startAt.replace('T', ' ').slice(0, 16)}</span>}
                    {promotion.endAt && <span>Ends: {promotion.endAt.replace('T', ' ').slice(0, 16)}</span>}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleActive(promotion)}
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    {promotion.active ? 'Deactivate' : 'Activate'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEdit(promotion)}
                    className="rounded-lg border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-pink-50"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(promotion)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 pb-4">
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={setPage}
            disabled={loading}
          />
        </div>
      </section>

      {/* Add / Edit Drawer Modal */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/40">
          <aside className="ml-auto flex h-full w-full max-w-2xl flex-col bg-white p-6 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="text-lg font-semibold">{editingId ? 'Edit Promotion' : 'Add Promotion'}</h2>
                <p className="mt-1 text-xs text-gray-500">
                  Configure promotion details, banner text, discounts, and schedules.
                </p>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} className="text-2xl text-gray-400 hover:text-gray-600">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4 flex-1">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-gray-700">Title *</span>
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    required
                    maxLength={150}
                    placeholder="e.g. Festive Sale"
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-gray-700">Promotion Type</span>
                  <select
                    name="promotionType"
                    value={form.promotionType}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="ANNOUNCEMENT">Announcement</option>
                    <option value="DISCOUNT">Discount</option>
                    <option value="FREE_SHIPPING">Free Shipping</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-gray-700">Announcement Message *</span>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  required
                  maxLength={500}
                  rows={3}
                  placeholder="Enter the message displayed on the homepage"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              {isDiscount && (
                <div className="space-y-4 rounded-xl border border-pink-100 bg-pink-50/40 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-primary">Discount Details</h3>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="space-y-1 block">
                      <span className="text-xs font-semibold text-gray-700">Coupon Code</span>
                      <input
                        name="couponCode"
                        value={form.couponCode}
                        onChange={handleChange}
                        maxLength={50}
                        placeholder="e.g. LAVIAB10"
                        className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-xs font-semibold text-gray-700">Discount Type *</span>
                      <select
                        name="discountType"
                        value={form.discountType}
                        onChange={handleChange}
                        required
                        className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">Select discount type</option>
                        <option value="PERCENTAGE">Percentage (%)</option>
                        <option value="FIXED">Fixed Amount (₹)</option>
                      </select>
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-xs font-semibold text-gray-700">Discount Value *</span>
                      <input
                        type="number"
                        name="discountValue"
                        value={form.discountValue}
                        onChange={handleChange}
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="e.g. 10"
                        className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-xs font-semibold text-gray-700">Minimum Order Amount (₹)</span>
                      <input
                        type="number"
                        name="minOrderAmount"
                        value={form.minOrderAmount}
                        onChange={handleChange}
                        min="0"
                        step="0.01"
                        placeholder="e.g. 3000"
                        className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </label>
                  </div>
                </div>
              )}

              {isFreeShipping && (
                <div className="rounded-xl border border-pink-100 bg-pink-50/40 p-4">
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-primary">Free Shipping Details</h3>
                  <label className="block max-w-md space-y-1">
                    <span className="text-xs font-semibold text-gray-700">Minimum Order Amount (₹)</span>
                    <input
                      type="number"
                      name="minOrderAmount"
                      value={form.minOrderAmount}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      placeholder="e.g. 999"
                      className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-gray-700">Start Date</span>
                  <input
                    type="datetime-local"
                    name="startAt"
                    value={form.startAt}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-gray-700">End Date</span>
                  <input
                    type="datetime-local"
                    name="endAt"
                    value={form.endAt}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-gray-700">Display Order</span>
                  <input
                    type="number"
                    name="displayOrder"
                    value={form.displayOrder}
                    onChange={handleChange}
                    min="1"
                    className="w-full rounded-lg border border-gray-300 bg-white p-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 pt-1 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  name="active"
                  checked={form.active}
                  onChange={handleChange}
                  className="h-4 w-4 accent-primary"
                />
                Active
              </label>

              <div className="flex items-center gap-2 pt-4 border-t">
                <Btn type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Promotion' : 'Create Promotion'}
                </Btn>
                <Btn type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Btn>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 mb-4">
              <span className="text-xl">⚠️</span>
            </div>
            <h3 className="text-lg font-bold text-gray-900">Delete promotion?</h3>
            <p className="mt-2 text-sm text-gray-500">
              Are you sure you want to delete <span className="font-semibold text-gray-800">"{deleteTarget.title}"</span>? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
