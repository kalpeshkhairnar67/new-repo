import { useEffect, useState } from 'react'
import { Btn, Card, Field } from '../../components/ui'
import { PageHead } from '../../components/admin'
import { api } from '../../api'
import AdminHomepageCampaigns from './AdminHomepageCampaigns'

const sections = [
  ['FEATURED', 'Featured Products'],
  ['DEALS', 'Big Deals'],
  ['NEW_ARRIVALS', 'New Arrivals'],
  ['TRENDING', 'Trending'],
]
const initial = { productId: '', productIds: [], sectionType: 'FEATURED', startAt: '', endAt: '' }

export default function AdminHomepagePlacements() {
  const [rows, setRows] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({ ...initial, displayTitle: '', displaySubtitle: '', badgeText: '' })
  const [error, setError] = useState('')
  const [savedMessage, setSavedMessage] = useState('')
  const [activeSection, setActiveSection] = useState('FEATURED')
  const [productPickerOpen, setProductPickerOpen] = useState(false)
  const [sectionConfig, setSectionConfig] = useState(null)
  const [editingSchedule, setEditingSchedule] = useState(false)
  const [dynamicSections, setDynamicSections] = useState([])

  // Product Picker Filters
  const [pickerSearch, setPickerSearch] = useState('')
  const [pickerCat, setPickerCat] = useState('All')
  const [pickerStock, setPickerStock] = useState('All')

  const scheduled = form.sectionType === 'DEALS' || form.sectionType === 'FESTIVE_DEALS'

  const load = async () => {
    try {
      const [a, p, campaigns, cats] = await Promise.all([
        api('/api/admin/catalogue/homepage-placements'),
        api('/api/admin/catalogue/products'),
        api('/api/admin/homepage-campaigns'),
        api('/api/admin/catalogue/categories').catch(() => []),
      ])
      let combined = a || []
      const dynamic = []
      for (const campaign of (campaigns || []).slice(0, 1)) {
        const cards = await api(`/api/admin/homepage-campaigns/${campaign.id}/cards`)
        for (const card of cards || []) {
          const prods = await api(`/api/admin/homepage-campaigns/cards/${card.id}/products`)
          const key = `CARD_${card.id}`
          dynamic.push([key, card.title])
          combined = [
            ...combined,
            ...(prods || []).map(product => ({
              id: `${key}_${product.product_id}`,
              product_id: product.product_id,
              product_name: product.name,
              image_url: product.image_url,
              display_order: product.display_order,
              section_type: key,
            })),
          ]
        }
      }
      setRows(combined)
      setProducts(p || [])
      setCategories(cats || [])
      setDynamicSections(dynamic)
    } catch (e) {
      setError(e.message || 'Could not load homepage settings')
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    api(`/api/admin/catalogue/homepage-placements/config/${form.sectionType}`)
      .then(c => {
        setSectionConfig(c)
        setForm(x => ({
          ...x,
          displayTitle: c.display_title || '',
          displaySubtitle: c.display_subtitle || '',
          badgeText: c.badge_text || '',
          startAt: (c.start_at || '').slice(0, 16),
          endAt: (c.end_at || '').slice(0, 16),
        }))
      })
      .catch(() => setSectionConfig(null))
    setEditingSchedule(false)
  }, [form.sectionType])

  const set = key => e => setForm(x => ({ ...x, [key]: e.target.value }))

  const add = async e => {
    e.preventDefault()
    setError('')
    setSavedMessage('')
    const existing = new Set(rows.filter(r => r.section_type === form.sectionType).map(r => String(r.product_id)))
    const ids = form.productIds.filter(id => id && !existing.has(String(id)))

    if (editingSchedule && scheduled && !ids.length) {
      try {
        await api(`/api/admin/catalogue/homepage-placements/config/${form.sectionType}`, {
          method: 'PUT',
          body: {
            displayTitle: form.displayTitle || sectionConfig?.display_title || '',
            displaySubtitle: form.displaySubtitle || sectionConfig?.display_subtitle || '',
            badgeText: form.badgeText || sectionConfig?.badge_text || '',
            startAt: form.startAt,
            endAt: form.endAt,
            active: true,
          },
        })
        setSectionConfig(prev => ({ ...(prev || {}), start_at: form.startAt, end_at: form.endAt, is_active: true }))
        setEditingSchedule(false)
        setSavedMessage('Schedule updated.')
        await load()
      } catch (e) {
        setError(e.message || 'Could not update schedule')
      }
      return
    }

    if (!ids.length) return setError('Select at least one product not already in this section')

    try {
      const hasSavedConfig =
        sectionConfig &&
        (sectionConfig.display_title ||
          sectionConfig.display_subtitle ||
          sectionConfig.badge_text ||
          sectionConfig.start_at ||
          sectionConfig.end_at)

      if ((scheduled || form.displayTitle || form.displaySubtitle || form.badgeText) && (!hasSavedConfig || editingSchedule)) {
        await api(`/api/admin/catalogue/homepage-placements/config/${form.sectionType}`, {
          method: 'PUT',
          body: {
            displayTitle: form.displayTitle,
            displaySubtitle: form.displaySubtitle,
            badgeText: form.badgeText,
            startAt: form.startAt,
            endAt: form.endAt,
            active: true,
          },
        })
      }

      const currentSectionRows = rows.filter(r => r.section_type === form.sectionType)
      const baseOrder = currentSectionRows.length

      for (let i = 0; i < ids.length; i++) {
        await api('/api/admin/catalogue/homepage-placements', {
          method: 'POST',
          body: {
            ...form,
            productId: Number(ids[i]),
            displayOrder: baseOrder + i,
            startAt: scheduled ? form.startAt : '',
            endAt: scheduled ? form.endAt : '',
          },
        })
      }

      if (scheduled) setSectionConfig({ start_at: form.startAt, end_at: form.endAt, is_active: true })
      setForm({ ...initial, sectionType: form.sectionType, productIds: [] })
      setSavedMessage(`Added ${ids.length} product(s) in selected order.`)
      await load()
    } catch (e) {
      setError(e.message || 'Could not add placement')
    }
  }

  const remove = async id => {
    try {
      const row = rows.find(x => x.id === id)
      if (row?.section_type?.startsWith('CARD_')) {
        await api(`/api/admin/homepage-campaigns/cards/${row.section_type.slice(5)}/products/${row.product_id}`, {
          method: 'DELETE',
        })
      } else {
        await api(`/api/admin/catalogue/homepage-placements/${id}`, { method: 'DELETE' })
      }
      setSavedMessage('Placement removed.')
      await load()
    } catch (e) {
      setError(e.message || 'Could not remove placement')
    }
  }

  const moveRow = async (index, direction, sectionRows) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= sectionRows.length) return

    const reordered = [...sectionRows]
    const temp = reordered[index]
    reordered[index] = reordered[targetIndex]
    reordered[targetIndex] = temp

    // Optimistic UI update
    setRows(prev => {
      const others = prev.filter(r => r.section_type !== activeSection)
      return [...others, ...reordered]
    })

    try {
      // Reorder payload for backend
      const payload = reordered
        .filter(item => !String(item.id).startsWith('CARD_'))
        .map((item, idx) => ({
          id: Number(item.id),
          displayOrder: idx,
        }))

      await api('/api/admin/catalogue/homepage-placements/reorder', {
        method: 'PUT',
        body: payload,
      })

      setSavedMessage('Display order updated successfully.')
      await load()
    } catch (e) {
      setError('Could not update display order: ' + (e.message || 'Server error'))
      await load()
    }
  }

  const movePickedProduct = (idx, dir) => {
    const arr = [...form.productIds]
    const target = idx + dir
    if (target < 0 || target >= arr.length) return
    const temp = arr[idx]
    arr[idx] = arr[target]
    arr[target] = temp
    setForm(x => ({ ...x, productIds: arr }))
  }

  // Filter products for the picker modal
  const filteredProducts = products.filter(p => {
    const matchQ = !pickerSearch.trim() || p.name?.toLowerCase().includes(pickerSearch.toLowerCase())
    const matchCat = pickerCat === 'All' || String(p.categoryId) === String(pickerCat)
    const stock = Number(p.variants?.find(v => v.defaultVariant)?.stockQuantity ?? p.stockQuantity ?? 0)
    const matchStock =
      pickerStock === 'All'
        ? true
        : pickerStock === 'In Stock'
          ? stock > 0
          : pickerStock === 'Out of Stock'
            ? stock <= 0
            : pickerStock === 'Low Stock'
              ? stock > 0 && stock <= 5
              : true
    return matchQ && matchCat && matchStock
  })

  const sectionRows = rows
    .filter(r => r.section_type === activeSection)
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))

  return (
    <div>
      <PageHead
        icon="home"
        title="Homepage sections"
        sub="Manage the Campaign Block and product placements"
      />
      <div className="mb-6">
        <AdminHomepageCampaigns embedded />
      </div>

      {/* Placement Section Form */}
      <Card className="mb-5 p-5">
        <div className="mb-4">
          <h2 className="font-semibold text-[#2a1245]">Add products to a section</h2>
          <p className="mt-1 text-xs text-gray-500">
            Select products and arrange their exact display order before adding.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="text-sm font-bold text-red-500 hover:text-red-700">
              ✕
            </button>
          </div>
        )}
        {savedMessage && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-700">
            <span>{savedMessage}</span>
            <button type="button" onClick={() => setSavedMessage('')} className="text-sm font-bold text-green-500 hover:text-green-700">
              ✕
            </button>
          </div>
        )}

        <form onSubmit={add} className="grid max-w-3xl items-end gap-4 sm:grid-cols-2">
          <Field label="Homepage section" as="select" value={form.sectionType} onChange={set('sectionType')}>
            {sections.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Field>

          <div className="mb-3">
            <label className="mb-1 block text-sm font-medium">
              Selected Products & Order
            </label>
            <button
              type="button"
              onClick={() => setProductPickerOpen(x => !x)}
              className="flex w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-2 text-left text-sm transition hover:border-primary/60"
            >
              <span className="text-gray-600">
                {form.productIds.length} product(s) selected
              </span>
              <span className="text-xs font-semibold text-primary">
                {productPickerOpen ? 'Collapse ▲' : 'Add Products'}
              </span>
            </button>

            {/* Product selection & ordering drawer */}
            {productPickerOpen && (
              <div className="fixed inset-0 z-50 bg-black/40">
                <aside className="ml-auto flex h-full w-full max-w-2xl flex-col bg-white p-6 shadow-2xl">
                  <div className="mb-4 flex items-center justify-between border-b pb-4">
                    <div>
                      <h2 className="text-lg font-semibold">Select and Order Products</h2>
                      <p className="text-xs text-gray-500">
                        Use filters to find products, then arrange their order in the queue below.
                      </p>
                    </div>
                    <button type="button" onClick={() => setProductPickerOpen(false)} className="text-2xl text-gray-400">
                      ×
                    </button>
                  </div>

                  {/* Filter Bar (Search, Category, Stock status) */}
                  <div className="mb-4 grid gap-2 sm:grid-cols-3 border-b pb-3">
                    <input
                      type="text"
                      placeholder="Search product..."
                      value={pickerSearch}
                      onChange={e => setPickerSearch(e.target.value)}
                      className="rounded-lg border px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                    <select
                      value={pickerCat}
                      onChange={e => setPickerCat(e.target.value)}
                      className="rounded-lg border px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="All">All Categories</option>
                      {categories.map(c => (
                        <option key={c.id} value={String(c.id)}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={pickerStock}
                      onChange={e => setPickerStock(e.target.value)}
                      className="rounded-lg border px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="All">All Stock</option>
                      <option value="In Stock">In Stock</option>
                      <option value="Low Stock">Low Stock (≤5)</option>
                      <option value="Out of Stock">Out of Stock</option>
                    </select>
                  </div>

                  {/* Selected products order queue */}
                  {form.productIds.length > 0 && (
                    <div className="mb-4 rounded-xl border border-pink-200 bg-pink-50/60 p-3">
                      <div className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
                        Placement Order (1 to {form.productIds.length})
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                        {form.productIds.map((pid, idx) => {
                          const pObj = products.find(p => String(p.id) === String(pid))
                          return (
                            <div
                              key={pid}
                              className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs border shadow-2xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                                  {idx + 1}
                                </span>
                                <span className="truncate font-medium text-gray-800">{pObj?.name || `Product #${pid}`}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => movePickedProduct(idx, -1)}
                                  className="rounded px-1.5 py-0.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                                >
                                  ▲
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === form.productIds.length - 1}
                                  onClick={() => movePickedProduct(idx, 1)}
                                  className="rounded px-1.5 py-0.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                                >
                                  ▼
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm(x => ({ ...x, productIds: x.productIds.filter(id => id !== String(pid)) }))
                                  }
                                  className="ml-1 text-red-500 hover:text-red-700 font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex-1 space-y-1 overflow-y-auto pr-1">
                    {filteredProducts.map(p => {
                      const selected = form.productIds.includes(String(p.id))
                      const image = p.imageUrl || p.img || ''
                      return (
                        <label
                          key={p.id}
                          className={`flex cursor-pointer items-center gap-3 rounded-lg border p-2 transition ${selected ? 'border-primary bg-pink-50' : 'border-transparent bg-white hover:border-pink-200'
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={e =>
                              setForm(x => ({
                                ...x,
                                productIds: e.target.checked
                                  ? [...x.productIds, String(p.id)]
                                  : x.productIds.filter(id => id !== String(p.id)),
                              }))
                            }
                            className="h-4 w-4 accent-primary"
                          />
                          {image ? (
                            <img
                              src={image.startsWith('/') ? `${window.location.origin}${image}` : image}
                              alt=""
                              className="h-10 w-10 rounded-md object-cover"
                            />
                          ) : (
                            <span className="h-10 w-10 rounded-md bg-pink-100" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">{p.name}</div>
                            <div className="text-[11px] text-gray-500">
                              {categories.find(c => String(c.id) === String(p.categoryId))?.name || 'Category'}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-gray-700">
                            ₹
                            {Number(
                              p.variants?.find(v => v.defaultVariant)?.sellingPrice ??
                              p.variants?.[0]?.sellingPrice ??
                              p.sellingPrice ??
                              p.price ??
                              0,
                            ).toLocaleString('en-IN')}
                          </span>
                        </label>
                      )
                    })}
                    {!filteredProducts.length && (
                      <div className="py-12 text-center text-xs text-gray-500">No products match your filters.</div>
                    )}
                  </div>

                  <div className="mt-4 border-t pt-4">
                    <Btn type="button" onClick={() => setProductPickerOpen(false)}>
                      Done ({form.productIds.length} selected in order)
                    </Btn>
                  </div>
                </aside>
              </div>
            )}
          </div>

          {scheduled && (
            <div className="grid items-end gap-4 sm:col-span-2 sm:grid-cols-[1fr_1fr_auto]">
              <Field
                label="Campaign starts"
                type="datetime-local"
                value={sectionConfig && !editingSchedule ? sectionConfig.start_at || '' : form.startAt}
                onChange={set('startAt')}
                disabled={Boolean(sectionConfig && !editingSchedule)}
              />
              <Field
                label="Campaign ends / timer"
                type="datetime-local"
                value={sectionConfig && !editingSchedule ? sectionConfig.end_at || '' : form.endAt}
                onChange={set('endAt')}
                disabled={Boolean(sectionConfig && !editingSchedule)}
              />
              <div className="mb-3 flex items-end">
                {sectionConfig && !editingSchedule ? (
                  <Btn
                    type="button"
                    variant="s"
                    className="h-[38px] whitespace-nowrap"
                    onClick={() => {
                      setForm(x => ({
                        ...x,
                        startAt: (sectionConfig.start_at || '').slice(0, 16),
                        endAt: (sectionConfig.end_at || '').slice(0, 16),
                      }))
                      setEditingSchedule(true)
                    }}
                  >
                    Edit schedule
                  </Btn>
                ) : (
                  <span className="flex h-[38px] items-center text-xs text-gray-500 whitespace-nowrap">
                    Applies to whole section
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
            <Btn type="submit">
              {editingSchedule && !form.productIds.length
                ? 'Save schedule'
                : `Add ${form.productIds.length > 1 ? `${form.productIds.length} placements in order` : 'placement'}`}
            </Btn>
          </div>
        </form>
      </Card>

      {/* Current Placements with Up/Down Ordering */}
      <Card className="overflow-hidden p-0">
        <div className="border-b bg-gray-50 px-5 py-3">
          <h2 className="font-semibold text-[#2a1245]">Current placements</h2>
          <p className="text-xs text-gray-500">
            Arrange the order of products in each section using the ▲ / ▼ controls.
          </p>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b px-4 pt-3">
          {[...sections, ...dynamicSections].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-medium ${activeSection === id
                ? 'border-b-2 border-primary text-primary'
                : 'text-gray-500 hover:bg-pink-50 hover:text-primary'
                }`}
            >
              {label} <span className="ml-1 text-xs">({rows.filter(r => r.section_type === id).length})</span>
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide text-gray-500">
                <th className="px-5 py-3 w-16">Reorder</th>
                <th className="py-3">Product</th>
                <th className="py-3">Display Order</th>
                <th className="py-3">Schedule</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {sectionRows.map((r, index) => (
                <tr key={r.id} className="border-b last:border-0 hover:bg-pink-50/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveRow(index, -1, sectionRows)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-25"
                        title="Move Up"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={index === sectionRows.length - 1}
                        onClick={() => moveRow(index, 1, sectionRows)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-25"
                        title="Move Down"
                      >
                        ▼
                      </button>
                    </div>
                  </td>
                  <td className="py-3 font-medium text-gray-900">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const pObj = products.find(p => String(p.id) === String(r.product_id))
                        const img = r.image_url || pObj?.imageUrl || pObj?.img || ''
                        return img ? (
                          <img
                            src={img.startsWith('/') ? `${window.location.origin}${img}` : img}
                            alt=""
                            className="h-9 w-9 shrink-0 rounded-md object-cover border border-gray-100 shadow-2xs"
                          />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-pink-100 text-xs font-bold text-pink-400">
                            📦
                          </span>
                        )
                      })()}
                      <span className="truncate">{r.product_name || `Product #${r.product_id}`}</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-mono">{index + 1}</span>
                  </td>
                  <td className="py-3 text-xs text-gray-500">{r.end_at ? `Ends ${r.end_at}` : 'Always active'}</td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" className="text-sm text-red-600 hover:underline" onClick={() => remove(r.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {!sectionRows.length && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-gray-500">
                    No products placed in this section yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
