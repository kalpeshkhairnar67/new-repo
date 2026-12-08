import {useEffect, useState} from 'react'
import {Btn, Card, Field} from '../../components/ui'
import {PageHead, Pagination} from '../../components/admin'
import {api} from '../../api'
import {createBulkOfferApi, createOfferApi, deleteOfferApi, getOffersApi, toggleOfferApi, updateOfferApi} from '../../services/offerService'

const blank = {productId:'', variantId:'', offerName:'', discountType:'PERCENTAGE', discountValue:'', badgeText:'', startAt:'', endAt:'', active:true}

export default function AdminProductOffers() {
  const [offers,setOffers]=useState([])
  const [products,setProducts]=useState([])
  const [form,setForm]=useState(blank)
  const [editing,setEditing]=useState(null)
  const [showForm,setShowForm]=useState(false)
  const [error,setError]=useState('')
  const [saving,setSaving]=useState(false)
  const [picker,setPicker]=useState(false)
  const [selected,setSelected]=useState([])
  const [selectedVariants,setSelectedVariants]=useState({})
  const [search,setSearch]=useState('')
  const [category,setCategory]=useState('All categories')
  const [page,setPage]=useState(0)
  const PAGE_SIZE=15
  const totalPages=Math.max(1,Math.ceil(offers.length/PAGE_SIZE))
  const safePage=Math.min(page,totalPages-1)
  const pagedOffers=offers.slice(safePage*PAGE_SIZE,(safePage+1)*PAGE_SIZE)

  const load=async()=>{
    try{
      const [o,p]=await Promise.all([getOffersApi(),api('/api/admin/catalogue/products')])
      let categories=[]
      try{categories=await api('/api/admin/catalogue/categories')}catch{}
      const names=new Map((categories||[]).map(c=>[String(c.id),c.name]))
      setOffers(o||[])
      setProducts((p||[]).map(product=>({
        ...product,
        imageUrl:product.imageUrl||product.images?.[0]?.imageUrl||'',
        categoryName:product.categoryName||names.get(String(product.categoryId))||`Category ${product.categoryId||''}`
      })))
    }catch(e){
      setError(e.message||'Could not load offers')
    }
  }

  useEffect(()=>{load()},[])

  const set=k=>e=>{
    const value=e.target.value
    setForm(x=>({...x,[k]:value,...(k==='productId'?{variantId:''}:{})}))
  }

  const activeProductId = editing ? form.productId : (selected.length === 1 ? String(selected[0]) : '')
  const activeVariants = products.find(p => String(p.id) === String(activeProductId))?.variants || []

  const save=async e=>{
    e.preventDefault()
    setSaving(true)
    setError('')
    try{
      const body={
        ...form,
        variantId:(editing || selected.length === 1) && form.variantId ? Number(form.variantId) : null,
        discountValue:Number(form.discountValue),
        active:!!form.active
      }
      if(editing) {
        await updateOfferApi(editing,{...body,productId:Number(form.productId)})
      } else {
        const targets = selected.flatMap(pid => {
          const vIds = selectedVariants[String(pid)] || []
          if (!vIds.length) return [{ productId: Number(pid), variantId: null }]
          return vIds.map(vid => ({ productId: Number(pid), variantId: Number(vid) }))
        })
        await createBulkOfferApi({ ...body, targets })
      }
      setForm(blank)
      setSelected([])
      setSelectedVariants({})
      setEditing(null)
      setShowForm(false)
      await load()
    }catch(e){
      setError(e.message||'Could not save offer')
    }finally{
      setSaving(false)
    }
  }

  const edit=o=>{
    setForm({
      productId:String(o.product_id),
      variantId:o.variant_id?String(o.variant_id):'',
      offerName:o.offer_name||'',
      discountType:o.discount_type||'PERCENTAGE',
      discountValue:String(o.discount_value||''),
      badgeText:o.badge_text||'',
      startAt:o.start_at||'',
      endAt:o.end_at||'',
      active:o.is_active!==false
    })
    setEditing(o.id)
    setShowForm(true)
  }

  return (
    <div className="space-y-6">
      <PageHead
        icon="tag"
        title="Product offers"
        sub="Manage product badges, discounts and sale prices"
        right={
          <Btn onClick={() => {
            if (showForm) {
              setShowForm(false)
              setEditing(null)
              setForm(blank)
            } else {
              setEditing(null)
              setForm(blank)
              setShowForm(true)
            }
          }}>
            {showForm ? 'Close' : '+ Create product offer'}
          </Btn>
        }
      />

      {error && <Card className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</Card>}

      {showForm && (
        <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
          <div className="mb-3 text-sm font-semibold text-gray-900">
            {editing ? 'Edit product offer' : 'Create new product offer'}
          </div>
          <form onSubmit={save} className="grid gap-3 md:grid-cols-3">
            {editing ? (
              <Field label="Product *" as="select" value={form.productId} onChange={set('productId')}>
                <option value="">Select product</option>
                {products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
              </Field>
            ) : (
              <div>
                <label className="mb-1 block text-sm font-medium">Products *</label>
                <button
                  type="button"
                  onClick={()=>setPicker(true)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-left text-sm"
                >
                  {selected.length ? `${selected.length} products selected` : 'Select products'}
                </button>
              </div>
            )}
            {editing ? (
              <Field
                label="Variant (optional)"
                as="select"
                value={form.variantId}
                onChange={set('variantId')}
              >
                <option value="">All variants</option>
                {activeVariants.map(v=>(
                  <option key={v.id} value={v.id}>
                    {v.variantName}{v.sellingPrice != null ? ` — ₹${Number(v.sellingPrice).toLocaleString('en-IN')}` : ''}
                  </option>
                ))}
              </Field>
            ) : (
              <div>
                <label className="mb-1 block text-sm font-medium">Variants</label>
                <button
                  type="button"
                  onClick={() => setPicker(true)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-left text-sm text-gray-700"
                >
                  {(() => {
                    const specificCount = selected.reduce(
                      (sum, pid) => sum + (selectedVariants[String(pid)]?.length || 0),
                      0,
                    )
                    if (!selected.length) return 'All variants (default)'
                    return specificCount > 0
                      ? `${specificCount} specific variant(s) selected`
                      : 'All variants'
                  })()}
                </button>
              </div>
            )}
            <Field label="Offer name *" value={form.offerName} onChange={set('offerName')} placeholder="Summer sale" />
            <Field label="Discount type" as="select" value={form.discountType} onChange={set('discountType')}>
              <option value="PERCENTAGE">Percentage</option>
              <option value="FIXED">Fixed amount</option>
            </Field>
            <Field label="Discount value *" inputMode="decimal" value={form.discountValue} onChange={set('discountValue')} placeholder={form.discountType==='PERCENTAGE'?'30':'500'} />
            <Field label="Badge text" value={form.badgeText} onChange={set('badgeText')} placeholder="30% OFF" />
            <div className="flex items-center gap-2 md:col-span-3 pt-2">
              <Btn type="submit" disabled={saving||(!editing&&!selected.length)}>
                {saving?'Saving...':editing?'Update offer':'Apply offer to selected products'}
              </Btn>
              <Btn type="button" variant="s" onClick={()=>{setEditing(null);setForm(blank);setShowForm(false)}}>
                Cancel
              </Btn>
            </div>
          </form>
        </Card>
      )}

      {picker && (
        <div className="fixed inset-0 z-50 bg-black/40">
          <aside className="ml-auto flex h-full w-full max-w-2xl flex-col bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="text-lg font-semibold">Select products</h2>
                <p className="mt-1 text-xs text-gray-500">Products with an existing offer are hidden.</p>
              </div>
              <button type="button" onClick={()=>setPicker(false)} className="text-2xl text-gray-400">×</button>
            </div>
            <div className="grid gap-2 py-4 sm:grid-cols-[1fr_180px]">
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products by name..." className="rounded-lg border px-3 py-2 text-sm"/>
              <select value={category} onChange={e=>setCategory(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
                <option>All categories</option>
                {[...new Set(products.map(p=>p.categoryName||'Uncategorized'))].map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto">
              {products.filter(p=>!offers.some(o=>Number(o.product_id)===Number(p.id)&&o.id!==editing)&&(category==='All categories'||p.categoryName===category)&&(!search||p.name.toLowerCase().includes(search.toLowerCase()))).map(p=>{
                const image=p.imageUrl||p.img||''
                const price=p.variants?.find(v=>v.defaultVariant)?.sellingPrice||p.variants?.[0]?.sellingPrice||0
                const isChecked = selected.includes(p.id)
                const pVariants = p.variants || []
                const chosenVids = selectedVariants[String(p.id)] || []
                return (
                  <div key={p.id} className={`rounded-xl border transition ${isChecked?'border-primary bg-pink-50/70':'border-gray-100 hover:border-pink-200'}`}>
                    <label className="flex cursor-pointer items-center gap-3 p-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={e=>{
                          const next=e.target.checked?[...selected,p.id]:selected.filter(id=>id!==p.id)
                          setSelected(next)
                          if (!e.target.checked) {
                            setSelectedVariants(prev => {
                              const copy = { ...prev }
                              delete copy[String(p.id)]
                              return copy
                            })
                          }
                        }}
                        className="h-4 w-4 accent-primary"
                      />
                      {image?<img src={image.startsWith('/')?`${window.location.origin}${image}`:image} alt="" className="h-14 w-14 rounded-lg object-cover"/>:<span className="h-14 w-14 rounded-lg bg-pink-100"/>}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{p.name}</span>
                        <span className="mt-1 block text-xs text-gray-500">{p.categoryName}</span>
                      </span>
                      <span className="text-sm font-semibold text-gray-700">₹{Number(price).toLocaleString('en-IN')}</span>
                    </label>

                    {isChecked && pVariants.length > 0 && (
                      <div className="border-t border-pink-200/60 px-3 pb-3 pt-2.5">
                        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                          Apply to variants
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <label className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${chosenVids.length === 0 ? 'border-primary bg-white text-primary' : 'border-gray-200 bg-white text-gray-600'}`}>
                            <input
                              type="checkbox"
                              checked={chosenVids.length === 0}
                              onChange={() =>
                                setSelectedVariants(prev => {
                                  const copy = { ...prev }
                                  delete copy[String(p.id)]
                                  return copy
                                })
                              }
                              className="h-3.5 w-3.5 accent-primary"
                            />
                            All variants
                          </label>
                          {pVariants.map(v => {
                            const vChecked = chosenVids.includes(v.id)
                            return (
                              <label key={v.id} className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${vChecked ? 'border-primary bg-white text-primary' : 'border-gray-200 bg-white text-gray-700'}`}>
                                <input
                                  type="checkbox"
                                  checked={vChecked}
                                  onChange={e => {
                                    setSelectedVariants(prev => {
                                      const cur = prev[String(p.id)] || []
                                      const next = e.target.checked
                                        ? [...cur, v.id]
                                        : cur.filter(id => id !== v.id)
                                      if (!next.length) {
                                        const copy = { ...prev }
                                        delete copy[String(p.id)]
                                        return copy
                                      }
                                      return { ...prev, [String(p.id)]: next }
                                    })
                                  }}
                                  className="h-3.5 w-3.5 accent-primary"
                                />
                                <span>{v.variantName}</span>
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="flex items-center justify-between border-t pt-4">
              <span className="text-sm text-gray-500">{selected.length} selected</span>
              <Btn type="button" onClick={()=>setPicker(false)}>Done</Btn>
            </div>
          </aside>
        </div>
      )}

      <Card className="rounded-2xl border border-gray-200 p-0 shadow-sm overflow-hidden">
        <div className="border-b bg-gray-50/70 p-4">
          <h2 className="font-semibold text-gray-900">Active & Configured Offers ({offers.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
                <th className="p-3.5">Product</th>
                <th className="p-3.5">Offer</th>
                <th className="p-3.5">Discount</th>
                <th className="p-3.5">Badge</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {offers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-sm text-gray-500">
                    No product offers created yet.
                  </td>
                </tr>
              ) : (
                pagedOffers.map(o=>(
                  <tr key={o.id} className="hover:bg-gray-50/50 transition">
                    <td className="p-3.5 font-medium text-gray-900">
                      {o.product_name}
                      {o.variant_name&&<div className="text-xs text-gray-500 font-normal">{o.variant_name}</div>}
                    </td>
                    <td className="p-3.5 text-gray-700">{o.offer_name}</td>
                    <td className="p-3.5 font-semibold text-gray-900">
                      {o.discount_type==='PERCENTAGE'?`${o.discount_value}%`:`₹${o.discount_value}`}
                    </td>
                    <td className="p-3.5">
                      {o.badge_text ? (
                        <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                          {o.badge_text}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="p-3.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        o.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {o.is_active?'Active':'Inactive'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button className="mr-3 text-primary font-medium hover:underline text-xs" onClick={()=>edit(o)}>
                        Edit
                      </button>
                      <button className="mr-3 text-gray-600 font-medium hover:underline text-xs" onClick={async()=>{await toggleOfferApi(o.id,!o.is_active);load()}}>
                        {o.is_active?'Disable':'Enable'}
                      </button>
                      <button className="text-red-600 font-medium hover:underline text-xs" onClick={async()=>{await deleteOfferApi(o.id);load()}}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-4">
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalElements={offers.length}
            onPageChange={setPage}
          />
        </div>
      </Card>
    </div>
  )
}
