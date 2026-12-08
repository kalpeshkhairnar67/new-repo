import { useEffect, useState } from 'react'
import { Btn, Card, Field } from '../../components/ui'
import { api, apiForm } from '../../api'
import { ProductPicker } from './components/ProductPicker'
import { AdminShowcaseSection } from './components/AdminShowcaseSection'

const empty = { title: '', subtitle: '', badgeText: '', imageUrl: '', displayOrder: 1 }
const asset = value => value?.startsWith('/') ? `${window.location.origin}${value}` : value

export default function AdminHomepageCampaigns({ embedded = false }) {
  const [campaign, setCampaign] = useState(null)
  const [cards, setCards] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [title, setTitle] = useState('')
  const [card, setCard] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [productCard, setProductCard] = useState(null)
  const [selected, setSelected] = useState([])
  const [campaignMsg, setCampaignMsg] = useState('')
  const [campaignErr, setCampaignErr] = useState('')
  const [cardsMsg, setCardsMsg] = useState('')
  const [cardsErr, setCardsErr] = useState('')
  const [deleteCardTarget, setDeleteCardTarget] = useState(null)
  const [deletingCard, setDeletingCard] = useState(false)
  const [deleteCampaignOpen, setDeleteCampaignOpen] = useState(false)
  const [deletingCampaign, setDeletingCampaign] = useState(false)

  const load = async () => {
    try {
      const [list, prods, cats] = await Promise.all([
        api('/api/admin/homepage-campaigns'),
        api('/api/admin/catalogue/products'),
        api('/api/admin/catalogue/categories').catch(() => []),
      ])
      const current = list?.[0] || null
      setCampaign(current)
      setTitle(current?.title || '')
      if (current) {
        const loadedCards = await api(`/api/admin/homepage-campaigns/${current.id}/cards`)
        setCards((loadedCards || []).sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)))
      }
      setProducts(prods || [])
      setCategories(cats || [])
    } catch (e) {
      setCardsErr(e.message || 'Could not load homepage content')
    }
  }

  useEffect(() => {
    load()
  }, [])

  const saveTitle = async e => {
    e.preventDefault()
    setCampaignErr('')
    setCampaignMsg('')
    try {
      if (!title.trim()) return setCampaignErr('Enter a campaign title')
      const body = { title: title.trim(), active: true }
      if (campaign) {
        await api(`/api/admin/homepage-campaigns/${campaign.id}`, { method: 'PUT', body })
      } else {
        await api('/api/admin/homepage-campaigns', { method: 'POST', body })
      }
      setCampaignMsg('Campaign title saved.')
      await load()
    } catch (e) {
      setCampaignErr(e.message)
    }
  }

  const upload = async e => {
    const file = e.target.files?.[0]
    if (!file) return
    setCard(v => ({ ...v, imageUrl: URL.createObjectURL(file) }))
    try {
      const form = new FormData()
      form.append('file', file)
      const result = await apiForm('/api/admin/catalogue/products/images', form)
      setCard(v => ({ ...v, imageUrl: result.url || result.imageUrl || v.imageUrl }))
    } catch (e) {
      setCardsErr(e.message)
    }
  }

  const saveCard = async e => {
    e.preventDefault()
    setCardsErr('')
    setCardsMsg('')
    try {
      if (!campaign) return setCardsErr('Save a campaign title first')
      if (!card.title.trim() || !card.imageUrl) return setCardsErr('Card title and image are required')
      const body = { ...card, title: card.title.trim(), displayOrder: Number(card.displayOrder) }
      if (editing) {
        await api(`/api/admin/homepage-campaigns/cards/${editing.id}`, { method: 'PUT', body })
      } else {
        await api(`/api/admin/homepage-campaigns/${campaign.id}/cards`, { method: 'POST', body })
      }
      setCard(empty)
      setEditing(null)
      setDrawer(false)
      setCardsMsg('Custom card saved.')
      await load()
    } catch (e) {
      setCardsErr(e.message)
    }
  }

  const editCard = item => {
    setEditing(item)
    setCard({
      title: item.title || '',
      subtitle: item.subtitle || '',
      badgeText: item.badge_text || '',
      imageUrl: item.image_url || '',
      displayOrder: item.display_order ?? 1,
    })
    setDrawer(true)
  }

  const moveCard = async (index, direction) => {
    const newCards = [...cards]
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= newCards.length) return

    const temp = newCards[index]
    newCards[index] = newCards[targetIndex]
    newCards[targetIndex] = temp

    setCards(newCards)
    setCardsMsg('')
    setCardsErr('')
    try {
      for (let i = 0; i < newCards.length; i++) {
        await api(`/api/admin/homepage-campaigns/cards/${newCards[i].id}`, {
          method: 'PUT',
          body: {
            title: newCards[i].title,
            subtitle: newCards[i].subtitle || '',
            badgeText: newCards[i].badge_text || '',
            imageUrl: newCards[i].image_url,
            displayOrder: i + 1,
          },
        })
      }
      setCardsMsg('Card display order updated.')
      await load()
    } catch (e) {
      setCardsErr('Could not update card order.')
    }
  }

  const openProducts = async item => {
    setProductCard(item)
    const result = await api(`/api/admin/homepage-campaigns/cards/${item.id}/products`)
    setSelected((result || []).map(v => String(v.product_id)))
  }

  const saveProducts = async () => {
    await api(`/api/admin/homepage-campaigns/cards/${productCard.id}/products`, {
      method: 'POST',
      body: { productIds: selected.map(Number) },
    })
    setCardsMsg(`Products updated for "${productCard.title}".`)
    setProductCard(null)
  }

  const preview = (
    <div>
      <p className="mb-2 text-sm font-semibold text-gray-700">Live preview</p>
      <div className="relative h-80 w-full overflow-hidden rounded-xl border border-pink-100 bg-pink-50/70 shadow-sm">
        {card.imageUrl ? (
          <img src={asset(card.imageUrl)} alt="Preview" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
            <span className="text-3xl">🖼️</span>
            <span className="text-xs font-medium">Upload an image to see live preview</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        {card.badgeText && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold tracking-wider text-primary shadow-xs">
            {card.badgeText}
          </span>
        )}
        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
          <div className="min-w-0 pr-2">
            <div className="text-lg font-bold leading-tight truncate">{card.title || 'Card title'}</div>
            <div className="text-xs text-white/85 mt-0.5 truncate">{card.subtitle || 'Card subtitle'}</div>
          </div>
          <span className="flex shrink-0 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-primary shadow-sm">
            Shop Now
          </span>
        </div>
      </div>
    </div>
  )

  return (
    <div>
      {!embedded && <h1 className="mb-4 text-xl font-semibold">Homepage campaigns</h1>}

      {/* Unified Campaign Section */}
      <Card className="mb-5 p-5">
        <h2 className="text-base font-semibold text-[#2a1245]">Campaign Section</h2>
        <form onSubmit={saveTitle} className="mt-3 flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-80">
            <label className="mb-1 block text-xs font-semibold text-gray-700">Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Festive Sale"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex items-center gap-2">
            <Btn type="submit" className="h-[38px] px-5 flex items-center justify-center whitespace-nowrap">
              {campaign ? 'Update title' : 'Add Title'}
            </Btn>
            {campaign && (
              <button
                type="button"
                onClick={() => setDeleteCampaignOpen(true)}
                className="h-[38px] rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 whitespace-nowrap"
              >
                Remove
              </button>
            )}
          </div>
        </form>

        {/* Localized feedback for Campaign Title with Close 'x' */}
        {campaignErr && (
          <div className="mt-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            <span>{campaignErr}</span>
            <button type="button" onClick={() => setCampaignErr('')} className="text-sm font-bold text-red-500 hover:text-red-700">
              ✕
            </button>
          </div>
        )}
        {campaignMsg && (
          <div className="mt-3 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-700">
            <span>{campaignMsg}</span>
            <button type="button" onClick={() => setCampaignMsg('')} className="text-sm font-bold text-green-500 hover:text-green-700">
              ✕
            </button>
          </div>
        )}

        <div className="mt-5 border-t border-gray-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                {campaign ? `Cards for "${campaign.title}"` : 'Campaign cards'}
              </h3>
              <p className="mt-0.5 text-xs text-gray-500">
                {campaign
                  ? 'Manage custom homepage cards and order them.'
                  : 'Add a campaign title above first before adding cards.'}
              </p>
            </div>
            <Btn
              type="button"
              disabled={!campaign}
              onClick={() => {
                setEditing(null)
                setCard({ ...empty, displayOrder: cards.length + 1 })
                setDrawer(true)
              }}
            >
              Add custom card
            </Btn>
          </div>

          {/* Localized feedback for Custom Cards with Close 'x' */}
          {cardsErr && (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              <span>{cardsErr}</span>
              <button type="button" onClick={() => setCardsErr('')} className="text-sm font-bold text-red-500 hover:text-red-700">
                ✕
              </button>
            </div>
          )}
          {cardsMsg && (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-700">
              <span>{cardsMsg}</span>
              <button type="button" onClick={() => setCardsMsg('')} className="text-sm font-bold text-green-500 hover:text-green-700">
                ✕
              </button>
            </div>
          )}

          {campaign && (
            <div className="space-y-3">
              {cards.map((item, index) => (
                <div key={item.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-2xs hover:border-gray-300 transition">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Reorder Up / Down Controls */}
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveCard(index, -1)}
                          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-25"
                          title="Move Up"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={index === cards.length - 1}
                          onClick={() => moveCard(index, 1)}
                          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-25"
                          title="Move Down"
                        >
                          ▼
                        </button>
                      </div>

                      {item.image_url ? (
                        <img src={asset(item.image_url)} alt="" className="h-12 w-12 rounded-lg object-cover border" />
                      ) : (
                        <div className="h-12 w-12 rounded-lg bg-pink-100 flex items-center justify-center text-xs text-primary font-bold">
                          #{index + 1}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">{item.title}</span>
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-mono text-gray-600">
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
                      <button type="button" onClick={() => editCard(item)} className="font-semibold text-primary hover:underline">
                        Edit
                      </button>
                      <button type="button" onClick={() => openProducts(item)} className="font-semibold text-primary hover:underline">
                        Add Products
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCardTarget(item)}
                        className="font-semibold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {!cards.length && <p className="py-6 text-center text-sm text-gray-500">No custom cards created yet.</p>}
            </div>
          )}
        </div>
      </Card>

      {drawer && (
        <div className="fixed inset-0 z-50 bg-black/40">
          <aside className="ml-auto h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="text-lg font-semibold">{editing ? 'Edit custom card' : 'Add custom card'}</h2>
                <p className="mt-1 text-xs text-gray-500">Create a homepage card with image and display text.</p>
              </div>
              <button type="button" onClick={() => setDrawer(false)} className="text-2xl text-gray-400">
                ×
              </button>
            </div>
            <form onSubmit={saveCard} className="mt-5 space-y-4">
              <Field label="Card title *" value={card.title} onChange={e => setCard({ ...card, title: e.target.value })} />
              <Field label="Card subtitle" value={card.subtitle} onChange={e => setCard({ ...card, subtitle: e.target.value })} />
              <Field label="Badge label" value={card.badgeText} onChange={e => setCard({ ...card, badgeText: e.target.value })} />
              <label className="block text-sm font-medium">
                Card image *
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} className="mt-2 block w-full text-sm" />
              </label>
              {preview}
              <Field label="Display order" inputMode="numeric" value={card.displayOrder} onChange={e => setCard({ ...card, displayOrder: e.target.value })} />
              <div className="flex gap-2 pt-2">
                <Btn type="submit">{editing ? 'Update card' : 'Save card'}</Btn>
                <Btn type="button" variant="outline" onClick={() => setDrawer(false)}>
                  Cancel
                </Btn>
              </div>
            </form>
          </aside>
        </div>
      )}

      {productCard && (
        <div className="fixed inset-0 z-50 bg-black/40">
          <aside className="ml-auto flex h-full w-full max-w-2xl flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="font-semibold text-lg">Products for {productCard.title}</h2>
                <p className="text-xs text-gray-500">Pick products to feature under this custom card and arrange their order.</p>
              </div>
              <button type="button" onClick={() => setProductCard(null)} className="text-2xl text-gray-400">
                ×
              </button>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto">
              <ProductPicker products={products} categories={categories} selected={selected} onChange={setSelected} />
            </div>
            <div className="border-t pt-4">
              <Btn onClick={saveProducts}>
                Save products ({selected.length})
              </Btn>
            </div>
          </aside>
        </div>
      )}
      <AdminShowcaseSection products={products} categories={categories} />

      {deleteCardTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-gray-900">Delete campaign card?</h3>
            <p className="mt-2 text-sm text-gray-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-gray-900">"{deleteCardTarget.title}"</span>? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Btn
                type="button"
                variant="s"
                disabled={deletingCard}
                onClick={() => setDeleteCardTarget(null)}
              >
                Cancel
              </Btn>
              <button
                type="button"
                disabled={deletingCard}
                onClick={async () => {
                  try {
                    setDeletingCard(true)
                    await api(`/api/admin/homepage-campaigns/cards/${deleteCardTarget.id}`, { method: 'DELETE' })
                    setCardsMsg(`Card "${deleteCardTarget.title}" deleted.`)
                    setDeleteCardTarget(null)
                    await load()
                  } catch (err) {
                    setCardsErr(err.message || 'Could not delete card')
                  } finally {
                    setDeletingCard(false)
                  }
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deletingCard ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteCampaignOpen && campaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-gray-900">Remove campaign?</h3>
            <p className="mt-2 text-sm text-gray-600">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-gray-900">"{campaign.title}"</span>? This will also delete all cards under this campaign.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Btn
                type="button"
                variant="s"
                disabled={deletingCampaign}
                onClick={() => setDeleteCampaignOpen(false)}
              >
                Cancel
              </Btn>
              <button
                type="button"
                disabled={deletingCampaign}
                onClick={async () => {
                  try {
                    setDeletingCampaign(true)
                    await api(`/api/admin/homepage-campaigns/${campaign.id}`, { method: 'DELETE' })
                    setCampaign(null)
                    setTitle('')
                    setCards([])
                    setDeleteCampaignOpen(false)
                    setCampaignMsg('Campaign removed.')
                    await load()
                  } catch (err) {
                    setCampaignErr(err.message || 'Could not remove campaign')
                  } finally {
                    setDeletingCampaign(false)
                  }
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deletingCampaign ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
