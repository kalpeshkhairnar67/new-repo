import { useState } from 'react'

export function ProductPicker({ products = [], categories = [], selected = [], onChange }) {
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('All')
  const [stock, setStock] = useState('All')

  const categoryMap = new Map((categories || []).map(c => [String(c.id), c.name]))

  const getProductPrice = p => {
    const vPrice = p.variants?.find(v => v.defaultVariant)?.sellingPrice ?? p.variants?.[0]?.sellingPrice
    return Number(vPrice ?? p.sellingPrice ?? p.price ?? 0)
  }

  const getProductStock = p => {
    const vStock = p.variants?.find(v => v.defaultVariant)?.stockQuantity ?? p.variants?.[0]?.stockQuantity
    return Number(vStock ?? p.stockQuantity ?? p.stock ?? 0)
  }

  const filtered = products.filter(p => {
    const matchSearch = !search.trim() || p.name?.toLowerCase().includes(search.toLowerCase())
    const matchCat = cat === 'All' || String(p.categoryId) === String(cat)
    const stVal = getProductStock(p)
    const matchStock =
      stock === 'All'
        ? true
        : stock === 'In Stock'
          ? stVal > 0
          : stock === 'Out of Stock'
            ? stVal <= 0
            : stock === 'Low Stock'
              ? stVal > 0 && stVal <= 5
              : true
    return matchSearch && matchCat && matchStock
  })

  const moveItem = (idx, step) => {
    const target = idx + step
    if (target < 0 || target >= selected.length) return
    const arr = [...selected]
    const temp = arr[idx]
    arr[idx] = arr[target]
    arr[target] = temp
    onChange(arr)
  }

  return (
    <div className="flex flex-col space-y-3">
      {/* Filter Bar */}
      <div className="grid gap-2 sm:grid-cols-3 border-b pb-3">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
        />
        <select
          value={cat}
          onChange={e => setCat(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
        >
          <option value="All">All Categories</option>
          {categories.map(c => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={stock}
          onChange={e => setStock(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
        >
          <option value="All">All Stock</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock (≤5)</option>
          <option value="Out of Stock">Out of Stock</option>
        </select>
      </div>

      {/* Selected Products Reordering Queue */}
      {selected.length > 0 && (
        <div className="rounded-xl border border-pink-200 bg-pink-50/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Order Queue ({selected.length} selected)
            </span>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[11px] font-medium text-red-500 hover:text-red-700"
            >
              Clear all
            </button>
          </div>
          <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
            {selected.map((pid, idx) => {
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
                      onClick={() => moveItem(idx, -1)}
                      className="rounded px-1.5 py-0.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={idx === selected.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      className="rounded px-1.5 py-0.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(selected.filter(id => id !== String(pid)))}
                      className="ml-1 font-bold text-red-500 hover:text-red-700"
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

      {/* Product List */}
      <div className="max-h-80 space-y-1 overflow-y-auto pr-1">
        {filtered.map(p => {
          const id = String(p.id)
          const checked = selected.includes(id)
          const image = p.imageUrl || p.img || ''
          const price = getProductPrice(p)
          const catName = p.categoryName || categoryMap.get(String(p.categoryId)) || 'Category'

          return (
            <label
              key={p.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-2 transition ${checked ? 'border-primary bg-pink-50' : 'border-transparent bg-white hover:border-pink-200'
                }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={e => onChange(e.target.checked ? [...selected, id] : selected.filter(x => x !== id))}
                className="h-4 w-4 accent-primary"
              />
              {image ? (
                <img
                  src={image.startsWith('/') ? `${window.location.origin}${image}` : image}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-md object-cover"
                />
              ) : (
                <span className="h-10 w-10 shrink-0 rounded-md bg-pink-100" />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{p.name}</div>
                <div className="text-[11px] text-gray-500">{catName}</div>
              </div>
              <span className="shrink-0 text-xs font-semibold text-gray-700">
                ₹{price.toLocaleString('en-IN')}
              </span>
            </label>
          )
        })}
        {!filtered.length && (
          <div className="py-8 text-center text-xs text-gray-500">No products match your filters.</div>
        )}
      </div>
    </div>
  )
}
