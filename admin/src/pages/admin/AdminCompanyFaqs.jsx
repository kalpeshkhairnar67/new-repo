
import { useCallback, useEffect, useMemo, useState } from 'react'

import { Card } from '../../components/ui'
import { Pagination } from '../../components/admin'

import {
  getAllCompanyFaqs,
  createCompanyFaq,
  updateCompanyFaq,
  updateCompanyFaqStatus,
  deleteCompanyFaq,
} from '../../services/companyFaqService'

const EMPTY_FORM = {
  question: '',
  answer: '',
  category: 'GENERAL',
  displayOrder: 1,
  isActive: true,
}

const getErrorMessage = error =>
  error?.response?.data?.message ||
  error?.message ||
  'Something went wrong. Please try again.'

const normalizeFaq = faq => ({
  ...faq,
  displayOrder: faq.displayOrder ?? faq.display_order ?? 0,
  isActive: faq.isActive ?? faq.is_active ?? true,
})

const getFaqsFromResponse = response => {
  if (Array.isArray(response)) {
    return response.map(normalizeFaq)
  }

  const data = response?.data ?? response?.content ?? []

  if (Array.isArray(data)) {
    return data.map(normalizeFaq)
  }

  if (Array.isArray(data?.content)) {
    return data.content.map(normalizeFaq)
  }

  return []
}

const getCategory = faq =>
  faq.category?.trim() || 'Uncategorized'

const StatusBadge = ({ active }) => (
  <span
    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
      active
        ? 'bg-green-100 text-green-700'
        : 'bg-gray-100 text-gray-600'
    }`}
  >
    {active ? 'Active' : 'Inactive'}
  </span>
)

function FaqFormModal({
  open,
  faq,
  saving,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!open) return

    setForm(
      faq
        ? {
            question: faq.question || '',
            answer: faq.answer || '',
            category: faq.category || 'GENERAL',
            displayOrder: faq.displayOrder ?? 1,
            isActive: faq.isActive ?? true,
          }
        : { ...EMPTY_FORM }
    )

    setFormError('')
  }, [open, faq])

  const updateField = (key, value) => {
    setForm(previous => ({
      ...previous,
      [key]: value,
    }))
  }

  const submit = async event => {
    event.preventDefault()
    setFormError('')

    if (!form.question.trim()) {
      setFormError('Please enter a question.')
      return
    }

    if (!form.answer.trim()) {
      setFormError('Please enter an answer.')
      return
    }

    if (!form.category.trim()) {
      setFormError('Please enter a category.')
      return
    }

    try {
      await onSave({
        ...form,
        question: form.question.trim(),
        answer: form.answer.trim(),
        category: form.category.trim(),
        displayOrder: Number(form.displayOrder),
      })
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-5">
      <form
        onSubmit={submit}
        className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-2xl"
      >
        {/* Modal header */}
        <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {faq ? 'Edit Company FAQ' : 'Create Company FAQ'}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Add frequently asked questions and answers for your customers.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg px-3 py-1 text-2xl text-gray-400 hover:bg-gray-100"
          >
            ×
          </button>
        </div>

        {/* Form fields */}
        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Question *
            </label>

            <input
              required
              maxLength={500}
              value={form.question}
              onChange={e => updateField('question', e.target.value)}
              placeholder="e.g. How can I contact customer support?"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Category *
            </label>

            <input
              required
              maxLength={100}
              value={form.category}
              onChange={e => updateField('category', e.target.value)}
              placeholder="e.g. Shipping, Payments, Orders"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Answer *
            </label>

            <textarea
              required
              rows={7}
              value={form.answer}
              onChange={e => updateField('answer', e.target.value)}
              placeholder="Write a clear answer to this question..."
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm leading-6 text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <p className="mt-1 text-xs text-gray-500">
              Enter the answer in plain text. Line breaks will be preserved.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Display order
              </label>

              <input
                type="number"
                min="0"
                value={form.displayOrder}
                onChange={e => updateField('displayOrder', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={e => updateField('isActive', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600"
                />

                <span>
                  <span className="block text-sm font-medium text-gray-800">
                    Active FAQ
                  </span>
                  <span className="block text-xs text-gray-500">
                    Available for chatbot retrieval.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {formError}
            </p>
          )}
        </div>

        {/* Modal footer */}
        <div className="flex flex-col-reverse gap-2 border-t px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : faq
                ? 'Update FAQ'
                : 'Create FAQ'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function AdminCompanyFaqs() {
  const [faqs, setFaqs] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 15

  const [formOpen, setFormOpen] = useState(false)
  const [editingFaq, setEditingFaq] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Load FAQs
  const loadFaqs = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getAllCompanyFaqs()
      setFaqs(getFaqsFromResponse(response))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadFaqs()
  }, [loadFaqs])

  // Summary statistics
  const stats = useMemo(() => ({
    total: faqs.length,
    active: faqs.filter(faq => faq.isActive).length,
    inactive: faqs.filter(faq => !faq.isActive).length,
  }), [faqs])

  // Get unique categories dynamically
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(faqs.map(getCategory)),
    ]

    return uniqueCategories.sort((a, b) =>
      a.localeCompare(b)
    )
  }, [faqs])

  // Category counts
  const categoryCounts = useMemo(() => {
    return faqs.reduce((counts, faq) => {
      const category = getCategory(faq)
      counts[category] = (counts[category] || 0) + 1
      return counts
    }, {})
  }, [faqs])

  // Search, status and category filters
  const shownFaqs = useMemo(() => {
    const query = search.trim().toLowerCase()

    return faqs
      .filter(faq => {
        const matchesSearch =
          !query ||
          `${faq.question || ''} ${faq.category || ''}`
            .toLowerCase()
            .includes(query)

        const matchesStatus =
          statusFilter === 'ALL' ||
          (statusFilter === 'ACTIVE' && faq.isActive) ||
          (statusFilter === 'INACTIVE' && !faq.isActive)

        const matchesCategory =
          selectedCategory === 'ALL' ||
          getCategory(faq) === selectedCategory

        return (
          matchesSearch &&
          matchesStatus &&
          matchesCategory
        )
      })
      .sort((a, b) => a.displayOrder - b.displayOrder)
  }, [faqs, search, statusFilter, selectedCategory])

  // Open create modal
  const openCreate = () => {
    setEditingFaq(null)
    setFormOpen(true)
    setError('')
    setSuccess('')
  }

  // Open edit modal
  const openEdit = faq => {
    setEditingFaq(faq)
    setFormOpen(true)
    setError('')
    setSuccess('')
  }

  // Save FAQ
  const saveFaq = async payload => {
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (editingFaq?.id) {
        await updateCompanyFaq(editingFaq.id, payload)
        setSuccess('FAQ updated successfully.')
      } else {
        await createCompanyFaq(payload)
        setSuccess('FAQ created successfully.')
      }

      setFormOpen(false)
      setEditingFaq(null)

      await loadFaqs()
    } finally {
      setSaving(false)
    }
  }

  // Activate / Deactivate FAQ
  const toggleFaqStatus = async faq => {
    setError('')
    setSuccess('')

    try {
      await updateCompanyFaqStatus(faq.id, !faq.isActive)
      setSuccess('FAQ status updated successfully.')
      await loadFaqs()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  // Delete FAQ
  const removeFaq = async faq => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${faq.question}"?`
    )

    if (!confirmed) return

    setDeletingId(faq.id)
    setError('')
    setSuccess('')

    try {
      await deleteCompanyFaq(faq.id)

      setFaqs(previous =>
        previous.filter(item => item.id !== faq.id)
      )

      setSuccess('FAQ deleted successfully.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="font-semibold"
          >
            ×
          </button>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="font-semibold"
          >
            ×
          </button>
        </div>
      )}

      {/* Create button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:opacity-90"
        >
          + Create FAQ
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Total FAQs', value: stats.total },
          { label: 'Active FAQs', value: stats.active },
          { label: 'Inactive FAQs', value: stats.inactive },
        ].map(item => (
          <Card key={item.label} className="rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900">
              {item.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Search and status filter */}
      <Card className="rounded-xl p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search questions or categories..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          />

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </Card>

      {/* Category pills */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-700">
            Filter by category
          </h3>

          <span className="text-xs text-gray-500">
            {shownFaqs.length} FAQs found
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
              selectedCategory === 'ALL'
                ? 'border-primary bg-primary text-white shadow-sm'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            All
            <span
              className={`ml-2 text-xs ${
                selectedCategory === 'ALL'
                  ? 'text-white/80'
                  : 'text-gray-400'
              }`}
            >
              {faqs.length}
            </span>
          </button>

          {categories.map(category => {
            const isSelected = selectedCategory === category

            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  isSelected
                    ? 'border-primary bg-primary text-white shadow-sm'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                {category}

                <span
                  className={`ml-2 text-xs ${
                    isSelected
                      ? 'text-white/80'
                      : 'text-gray-400'
                  }`}
                >
                  {categoryCounts[category]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* FAQs table */}
      <Card className="overflow-hidden rounded-xl shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading company FAQs...
          </div>
        ) : shownFaqs.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-semibold text-gray-800">
              {faqs.length === 0
                ? 'No company FAQs yet'
                : 'No matching FAQs found'}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {faqs.length === 0
                ? 'Create your first FAQ to add it to your knowledge base.'
                : 'Try changing your search, category or status filter.'}
            </p>

            {faqs.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
              >
                Create your first FAQ
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Question</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {shownFaqs
                  .slice(
                    Math.min(page, Math.max(1, Math.ceil(shownFaqs.length / PAGE_SIZE)) - 1) * PAGE_SIZE,
                    (Math.min(page, Math.max(1, Math.ceil(shownFaqs.length / PAGE_SIZE)) - 1) + 1) * PAGE_SIZE
                  )
                  .map(faq => (
                  <tr key={faq.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <p className="max-w-md font-medium text-gray-900">
                        {faq.question}
                      </p>

                      <p className="mt-1 max-w-md truncate text-xs text-gray-500">
                        {faq.answer}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {getCategory(faq)}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {faq.displayOrder}
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge active={faq.isActive} />
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => toggleFaqStatus(faq)}
                          className="font-medium text-gray-600 hover:text-gray-900"
                        >
                          {faq.isActive ? 'Deactivate' : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEdit(faq)}
                          className="font-medium text-blue-600 hover:text-blue-800"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={deletingId === faq.id}
                          onClick={() => removeFaq(faq)}
                          className="font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                        >
                          {deletingId === faq.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 pb-4">
          <Pagination
            page={Math.min(page, Math.max(1, Math.ceil(shownFaqs.length / PAGE_SIZE)) - 1)}
            totalPages={Math.max(1, Math.ceil(shownFaqs.length / PAGE_SIZE))}
            totalElements={shownFaqs.length}
            onPageChange={setPage}
            disabled={loading}
          />
        </div>
      </Card>

      {/* Create / Edit modal */}
      <FaqFormModal
        open={formOpen}
        faq={editingFaq}
        saving={saving}
        onClose={() => {
          if (!saving) {
            setFormOpen(false)
            setEditingFaq(null)
          }
        }}
        onSave={saveFaq}
      />
    </div>
  )
}
