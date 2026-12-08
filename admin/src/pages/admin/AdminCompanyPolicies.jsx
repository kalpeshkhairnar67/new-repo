
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import DOMPurify from 'dompurify'
import AdminCompanyFaqs from './AdminCompanyFaqs'
import AdminChatbot from './AdminChatbot'
import AdminChatbotInteractions from './AdminChatbotInteractions'
import AdminChatbotEvaluation from './AdminChatbotEvaluation'

import { Card } from '../../components/ui'
import { PageHead, Pagination } from '../../components/admin'

import {
  getCompanyPoliciesApi,
  createCompanyPolicyApi,
  updateCompanyPolicyApi,
  deleteCompanyPolicyApi,
} from '../../services/companyPolicyService'

const POLICY_GROUPS = [
  'GENERAL',
  'ORDERS',
  'PAYMENTS',
  'SHIPPING',
  'RETURNS',
  'PRIVACY',
  'TERMS',
  'CUSTOMER_SUPPORT',
]

const POLICY_TYPES = [
  'GENERAL_POLICY',
  'TERMS_AND_CONDITIONS',
  'PRIVACY_POLICY',
  'SHIPPING_POLICY',
  'RETURNS_AND_REFUNDS',
  'CANCELLATION_POLICY',
  'PAYMENT_POLICY',
  'OTHER',
]

const EMPTY_FORM = {
  policyGroup: 'GENERAL',
  policyType: 'GENERAL_POLICY',
  title: '',
  content: '',
  displayOrder: 1,
  version: 1,
  isActive: true,
  effectiveFrom: new Date().toISOString().slice(0, 10),
}

const getErrorMessage = error =>
  error?.response?.data?.message ||
  error?.message ||
  'Something went wrong. Please try again.'

const formatDate = value => {
  if (!value) return '-'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN')
}

const getPoliciesFromResponse = response => {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.content)) return response.content
  if (Array.isArray(response?.data?.content)) return response.data.content

  return []
}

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

function EditorToolbar({ editor }) {
  if (!editor) return null

  const buttonClass = isActive =>
    `rounded-md border px-2.5 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'border-blue-300 bg-blue-50 text-blue-700'
        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
    }`

  const addLink = () => {
    const previousUrl = editor.getAttributes('link').href
    const url = window.prompt('Enter URL', previousUrl || 'https://')

    if (url === null) return

    if (!url.trim()) {
      editor.chain().focus().unsetLink().run()
      return
    }

    editor.chain().focus().setLink({ href: url.trim() }).run()
  }

  return (
    <div className="flex flex-wrap gap-2 border-b border-gray-200 bg-gray-50 p-3">
      <button
        type="button"
        title="Bold"
        className={buttonClass(editor.isActive('bold'))}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <strong>B</strong>
      </button>

      <button
        type="button"
        title="Italic"
        className={buttonClass(editor.isActive('italic'))}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <em>I</em>
      </button>

      <button
        type="button"
        title="Underline"
        className={buttonClass(editor.isActive('underline'))}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <span className="underline">U</span>
      </button>

      <span className="mx-1 border-l border-gray-300" />

      <button
        type="button"
        className={buttonClass(editor.isActive('heading', { level: 2 }))}
        onClick={() =>
          editor.chain().focus().toggleHeading({ level: 2 }).run()
        }
      >
        H2
      </button>

      <button
        type="button"
        className={buttonClass(editor.isActive('heading', { level: 3 }))}
        onClick={() =>
          editor.chain().focus().toggleHeading({ level: 3 }).run()
        }
      >
        H3
      </button>

      <span className="mx-1 border-l border-gray-300" />

      <button
        type="button"
        className={buttonClass(editor.isActive('bulletList'))}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        Bullet list
      </button>

      <button
        type="button"
        className={buttonClass(editor.isActive('orderedList'))}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        Numbered list
      </button>

      <button
        type="button"
        className={buttonClass(editor.isActive('link'))}
        onClick={addLink}
      >
        Link
      </button>

      <span className="mx-1 border-l border-gray-300" />

      <button
        type="button"
        className={buttonClass(false)}
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
      >
        Undo
      </button>

      <button
        type="button"
        className={buttonClass(false)}
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
      >
        Redo
      </button>
    </div>
  )
}

function PolicyEditor({ value, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          target: '_blank',
          rel: 'noopener noreferrer',
        },
      }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class: [
          'min-h-[280px] outline-none px-4 py-3 text-sm text-gray-800',
          '[&_h2]:mb-3 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-semibold',
          '[&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold',
          '[&_p]:mb-3 [&_p]:leading-7',
          '[&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6',
          '[&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6',
          '[&_li]:mb-1',
          '[&_a]:text-blue-600 [&_a]:underline',
        ].join(' '),
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return

    const currentContent = editor.getHTML()

    if (value !== currentContent) {
      editor.commands.setContent(value || '', false)
    }
  }, [editor, value])

  useEffect(() => {
    return () => editor?.destroy()
  }, [editor])

  return (
    <div className="overflow-hidden rounded-lg border border-gray-300">
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}

function PolicyFormModal({
  open,
  policy,
  saving,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!open) return

    if (policy) {
      setForm({
        policyGroup: policy.policyGroup || 'GENERAL',
        policyType: policy.policyType || 'GENERAL_POLICY',
        title: policy.title || '',
        content: policy.content || '',
        displayOrder: policy.displayOrder ?? 1,
        version: policy.version ?? 1,
        isActive: policy.isActive ?? true,
        effectiveFrom: policy.effectiveFrom
          ? String(policy.effectiveFrom).slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      })
    } else {
      setForm(EMPTY_FORM)
    }

    setFormError('')
  }, [open, policy])

  const updateField = (key, value) => {
    setForm(previous => ({
      ...previous,
      [key]: value,
    }))
  }

  const submit = async event => {
    event.preventDefault()
    setFormError('')

    if (!form.title.trim()) {
      setFormError('Please enter a policy title.')
      return
    }

    const plainText = form.content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .trim()

    if (!plainText) {
      setFormError('Please enter the policy content.')
      return
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      content: DOMPurify.sanitize(form.content),
      displayOrder: Number(form.displayOrder),
      version: Number(form.version),
    }

    try {
      await onSave(payload)
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-5">
      <form
        onSubmit={submit}
        className="my-auto w-full max-w-4xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {policy ? 'Edit Company Policy' : 'Create Company Policy'}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Write and manage the policy content used by your website and chatbot.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-2xl text-gray-400 hover:bg-gray-100"
          >
            ×
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Policy group *
              </label>

              <select
                value={form.policyGroup}
                onChange={e => updateField('policyGroup', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {POLICY_GROUPS.map(group => (
                  <option key={group} value={group}>
                    {group.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Policy type *
              </label>

              <select
                value={form.policyType}
                onChange={e => updateField('policyType', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {POLICY_TYPES.map(type => (
                  <option key={type} value={type}>
                    {type.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Policy title *
            </label>

            <input
              required
              value={form.title}
              onChange={e => updateField('title', e.target.value)}
              placeholder="e.g. Returns and Refunds Policy"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700">
                Policy content *
              </label>

              <span className="text-xs text-gray-400">
                Rich text editor
              </span>
            </div>

            <PolicyEditor
              value={form.content}
              onChange={value => updateField('content', value)}
            />

            <p className="mt-2 text-xs text-gray-500">
              Use headings, paragraphs and lists to organize your policy.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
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

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Version
              </label>

              <input
                type="number"
                min="1"
                value={form.version}
                onChange={e => updateField('version', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Effective from
              </label>

              <input
                type="date"
                value={form.effectiveFrom}
                onChange={e => updateField('effectiveFrom', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={e => updateField('isActive', e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />

            <span>
              <span className="block text-sm font-medium text-gray-800">
                Active policy
              </span>
              <span className="block text-xs text-gray-500">
                Inactive policies should not be used for chatbot retrieval.
              </span>
            </span>
          </label>

          {formError && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {formError}
            </p>
          )}
        </div>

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
              : policy
                ? 'Update Policy'
                : 'Create Policy'}
          </button>
        </div>
      </form>
    </div>
  )
}

function PolicyPreview({ policy, onClose }) {
  if (!policy) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 sm:p-5">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">
              Policy Preview
            </h2>
            <p className="text-xs text-gray-500">
              {policy.policyGroup} · Version {policy.version || 1}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-2xl text-gray-400 hover:bg-gray-100"
          >
            ×
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5 sm:p-7">
          <div className="mb-5 border-b pb-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusBadge active={policy.isActive} />

              <span className="text-xs text-gray-500">
                Effective: {formatDate(policy.effectiveFrom)}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              {policy.title}
            </h1>
          </div>

          <div
            className={[
              'text-sm leading-7 text-gray-700',
              '[&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-900',
              '[&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-gray-900',
              '[&_p]:mb-3',
              '[&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6',
              '[&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6',
              '[&_li]:mb-1',
              '[&_a]:text-blue-600 [&_a]:underline',
              '[&_strong]:font-semibold',
            ].join(' ')}
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(policy.content || ''),
            }}
          />
        </div>
      </div>
    </div>
  )
}

export function AdminCompanyPolicies({ embedded = false }) {
  const [policies, setPolicies] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [formOpen, setFormOpen] = useState(false)
  const [editingPolicy, setEditingPolicy] = useState(null)
  const [previewPolicy, setPreviewPolicy] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Added for Policies and FAQs tabs
  const [activeTab, setActiveTab] = useState('POLICIES')

  const loadPolicies = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getCompanyPoliciesApi()
      setPolicies(getPoliciesFromResponse(response))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPolicies()
  }, [loadPolicies])

  const stats = useMemo(() => ({
    total: policies.length,
    active: policies.filter(policy => policy.isActive).length,
    inactive: policies.filter(policy => !policy.isActive).length,
  }), [policies])

  const shownPolicies = useMemo(() => {
    const query = search.trim().toLowerCase()

    return policies
      .filter(policy => {
        const matchesSearch =
          !query ||
          `${policy.title || ''} ${policy.policyGroup || ''} ${policy.policyType || ''}`
            .toLowerCase()
            .includes(query)

        const matchesGroup =
          groupFilter === 'ALL' ||
          policy.policyGroup === groupFilter

        const matchesStatus =
          statusFilter === 'ALL' ||
          (statusFilter === 'ACTIVE' && policy.isActive) ||
          (statusFilter === 'INACTIVE' && !policy.isActive)

        return matchesSearch && matchesGroup && matchesStatus
      })
      .sort((a, b) =>
        (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      )
  }, [policies, search, groupFilter, statusFilter])

  const [policyPage, setPolicyPage] = useState(0)
  const POLICY_PAGE_SIZE = 15
  const policyTotalPages = Math.max(1, Math.ceil(shownPolicies.length / POLICY_PAGE_SIZE))
  const safePolicyPage = Math.min(policyPage, policyTotalPages - 1)
  const pagedPolicies = shownPolicies.slice(
    safePolicyPage * POLICY_PAGE_SIZE,
    (safePolicyPage + 1) * POLICY_PAGE_SIZE
  )

  const openCreate = () => {
    setEditingPolicy(null)
    setFormOpen(true)
    setError('')
    setSuccess('')
  }

  const openEdit = policy => {
    setEditingPolicy(policy)
    setFormOpen(true)
    setError('')
    setSuccess('')
  }

  const closeForm = () => {
    if (saving) return

    setFormOpen(false)
    setEditingPolicy(null)
  }

  const savePolicy = async payload => {
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (editingPolicy?.id) {
        await updateCompanyPolicyApi(editingPolicy.id, payload)
        setSuccess('Policy updated successfully.')
      } else {
        await createCompanyPolicyApi(payload)
        setSuccess('Policy created successfully.')
      }

      setFormOpen(false)
      setEditingPolicy(null)

      await loadPolicies()
    } catch (err) {
      throw err
    } finally {
      setSaving(false)
    }
  }

  const removePolicy = async policy => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${policy.title}"?`
    )

    if (!confirmed) return

    setDeletingId(policy.id)
    setError('')
    setSuccess('')

    try {
      await deleteCompanyPolicyApi(policy.id)
      setPolicies(previous =>
        previous.filter(item => item.id !== policy.id)
      )
      setSuccess('Policy deleted successfully.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHead
          icon="file-text"
          title="Company Policies"
          sub="Create and manage company policies for your website and RAG chatbot."
        />
      )}

      {/* Policies and FAQs tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('POLICIES')}
            className={`border-b-2 px-2 py-3 text-sm font-medium transition ${
              activeTab === 'POLICIES'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            Policies
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('FAQS')}
            className={`border-b-2 px-2 py-3 text-sm font-medium transition ${
              activeTab === 'FAQS'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            FAQs
          </button>

          <button
  type="button"
  onClick={() => setActiveTab('CHATBOT')}
  className={`border-b-2 px-2 py-3 text-sm font-medium transition ${
    activeTab === 'CHATBOT'
      ? 'border-primary text-primary'
      : 'border-transparent text-gray-500 hover:text-gray-800'
  }`}
>
  Chatbot
</button>

          <button
            type="button"
            onClick={() => setActiveTab('CHATBOT_INTERACTIONS')}
            className={`border-b-2 px-2 py-3 text-sm font-medium transition ${
              activeTab === 'CHATBOT_INTERACTIONS'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            Chatbot Interactions
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('CHATBOT_EVALUATION')}
            className={`border-b-2 px-2 py-3 text-sm font-medium transition ${
              activeTab === 'CHATBOT_EVALUATION'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            Chatbot Evaluation
          </button>
        </div>
      </div>

      {/* Existing Policies UI */}
      {activeTab === 'POLICIES' && (
        <>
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

          <div className="flex justify-end">
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:opacity-90"
            >
              + Create Policy
            </button>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                label: 'Total policies',
                value: stats.total,
              },
              {
                label: 'Active policies',
                value: stats.active,
              },
              {
                label: 'Inactive policies',
                value: stats.inactive,
              },
            ].map(item => (
              <Card key={item.label} className="rounded-xl p-4 shadow-sm">
                <p className="text-sm text-gray-500">{item.label}</p>
                <p className="mt-2 text-2xl font-semibold text-gray-900">
                  {item.value}
                </p>
              </Card>
            ))}
          </div>

          {/* Search and filters */}
          <Card className="rounded-xl p-4 shadow-sm">
            <div className="grid gap-3 md:grid-cols-3">
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search policies..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />

              <select
                value={groupFilter}
                onChange={e => setGroupFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="ALL">All policy groups</option>
                {POLICY_GROUPS.map(group => (
                  <option key={group} value={group}>
                    {group.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>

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

          {/* Policies table */}
          <Card className="overflow-hidden rounded-xl shadow-sm">
            {loading ? (
              <div className="p-10 text-center text-sm text-gray-500">
                Loading company policies...
              </div>
            ) : shownPolicies.length === 0 ? (
              <div className="p-10 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-xl text-gray-500">
                  <span>≡</span>
                </div>

                <h3 className="font-semibold text-gray-800">
                  {policies.length === 0
                    ? 'No company policies yet'
                    : 'No matching policies found'}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {policies.length === 0
                    ? 'Create your first policy to add it to the company knowledge base.'
                    : 'Try changing your search or filters.'}
                </p>

                {policies.length === 0 && (
                  <button
                    type="button"
                    onClick={openCreate}
                    className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
                  >
                    Create your first policy
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Policy</th>
                      <th className="px-4 py-3 font-semibold">Group</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Version</th>
                      <th className="px-4 py-3 font-semibold">Effective from</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {pagedPolicies.map(policy => (
                      <tr key={policy.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <p className="font-medium text-gray-900">
                            {policy.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            Order: {policy.displayOrder ?? 0}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {(policy.policyGroup || '').replaceAll('_', ' ')}
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {(policy.policyType || '').replaceAll('_', ' ')}
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {policy.version ?? 1}
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {formatDate(policy.effectiveFrom)}
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge active={policy.isActive} />
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => setPreviewPolicy(policy)}
                              className="font-medium text-gray-600 hover:text-gray-900"
                            >
                              Preview
                            </button>

                            <button
                              type="button"
                              onClick={() => openEdit(policy)}
                              className="font-medium text-blue-600 hover:text-blue-800"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={deletingId === policy.id}
                              onClick={() => removePolicy(policy)}
                              className="font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                            >
                              {deletingId === policy.id ? 'Deleting...' : 'Delete'}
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
                page={safePolicyPage}
                totalPages={policyTotalPages}
                totalElements={shownPolicies.length}
                onPageChange={setPolicyPage}
                disabled={loading}
              />
            </div>
          </Card>

          <PolicyFormModal
            open={formOpen}
            policy={editingPolicy}
            saving={saving}
            onClose={closeForm}
            onSave={savePolicy}
          />

          <PolicyPreview
            policy={previewPolicy}
            onClose={() => setPreviewPolicy(null)}
          />
        </>
      )}

      {/* FAQs tab */}
      {activeTab === 'FAQS' && <AdminCompanyFaqs />}
      {activeTab === 'CHATBOT' && <AdminChatbot />}
      {activeTab === 'CHATBOT_INTERACTIONS' && <AdminChatbotInteractions />}
      {activeTab === 'CHATBOT_EVALUATION' && <AdminChatbotEvaluation />}
    </div>
  )
}

export default AdminCompanyPolicies
