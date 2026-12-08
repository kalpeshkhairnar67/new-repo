import {Badge, Btn, Card, Img} from '../../components/ui'
import {Icon, PageHead, Pagination, SearchBox, ATable as Table, Tabs} from '../../components/admin'
import {Link, useSearchParams} from 'react-router-dom'
import {api} from '../../api'
import {getCatalogueProductsPagedApi} from '../../services/productService'
import {rs} from '../../utils/format'
import {stockBadge} from './components/stockBadge'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'
export function AdminProducts() {
  const {notify, user} = useAuth()
  const isAdmin = user?.role === 'admin' || user?.role === 'super'
  const productBase = user?.role === 'employee' ? '/employee/products' : '/admin/products'
  const canEdit = isAdmin || user?.permissions?.includes('products.edit')
  const canDelete = isAdmin || user?.permissions?.includes('products.delete')
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [categories, setCategories] = useState([])
  const st = sp.get('stock') || 'All'
  const [del, setDel] = useState(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)
  const [summary, setSummary] = useState({total: 0, in_stock: 0, out_of_stock: 0})
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    Promise.all([
      api('/api/admin/products/summary'),
      api('/api/admin/catalogue/categories').catch(() => []),
    ])
      .then(([totals, categoryResult]) => {
        setCategories(categoryResult || [])
        setSummary(totals || {total: 0, in_stock: 0, out_of_stock: 0})
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    getCatalogueProductsPagedApi({q, page})
      .then(result => {
        const categoryNames = new Map((categories || []).map(category => [String(category.id), category.name]))
        const rawRows = Array.isArray(result?.content) ? result.content : (Array.isArray(result) ? result : [])
        setTotalPages(result?.totalPages || 1)
        setTotalElements(result?.totalElements ?? rawRows.length)
        const rows = rawRows.map(product => {
          const variant = (product.variants || []).find(x => x.defaultVariant) || product.variants?.[0] || {}
          const image = product.imageUrl || ''
          return {...product, cat: String(product.categoryId), categoryName: product.categoryName || categoryNames.get(String(product.categoryId)) || '—', price: variant.sellingPrice ?? product.sellingPrice, old: variant.mrp ?? product.mrp, stock: variant.stockQuantity ?? product.stockQuantity ?? 0, defSize: variant.variantName || '', img: image.startsWith('/') ? `${window.location.origin}${image}` : image}
        })
        setProducts(rows)
        setBackendError(false)
      })
      .catch(() => {
        setProducts([])
        setTotalPages(1)
        setTotalElements(0)
        setBackendError(true)
      })
      .finally(() => setLoading(false))
  }, [q, page, categories])
  const isOut = p => (p.stock ?? 0) <= 0
  const isLow = p => (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 5
  const deleteBackendProduct = async p => {
    const id = p?.id || p
    try {
      setDeleting(true)
      await api(`/api/admin/catalogue/products/${id}`, {method: 'DELETE'})
      setProducts(items => items.filter(item => item.id !== id))
      const totals = await api('/api/admin/products/summary')
      setSummary(totals || {total: 0, in_stock: 0, out_of_stock: 0})
      setDel(null)
      notify(`Product "${p?.name || id}" deleted`)
    } catch (e) {
      notify(e.message || 'Could not delete product')
    } finally {
      setDeleting(false)
    }
  }
  const setSt = v => {
    setSp(v === 'All' ? {} : {stock: v})
    setPage(0)
  }
  const list = [...products]
    .filter(
      p =>
        (cat === 'All' || p.cat === cat) &&
        (st === 'All' || stockBadge(p) === st),
    )
    .sort((a, b) => b.id - a.id)
  const sel = 'rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm shadow-sm'
  return (
    <div>
      <PageHead
        icon="box"
        title="Products"
        sub={`${summary.total} products in the store`}
        right={
          <Btn to={`${productBase}/new`}>
            <Icon n="plus" className="mr-1.5 h-4 w-4" />
            Add product
          </Btn>
        }
      />
      {backendError && <Card className="mb-4 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">No products are available right now.</Card>}
      {loading && <Card className="mb-4 p-6 text-center text-sm text-gray-500">Loading products from backend...</Card>}
      <Tabs
        value={st}
        onChange={setSt}
        tabs={[
          ['All', 'All', summary.total],
          ['In stock', 'In stock', summary.in_stock],
          ['Out of stock', 'Out of stock', summary.out_of_stock],
        ]}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchBox
          className="flex-1"
          value={q}
          onChange={v => {
            setQ(v)
            setPage(0)
          }}
          placeholder="Search by product name or ID..."
        />
        <select
          value={cat}
          onChange={e => {
            setCat(e.target.value)
            setPage(0)
          }}
          className={sel}
          aria-label="Category"
        >
          <option>All</option>
          {categories.map(category => (
          <option key={category.id} value={String(category.id)}>{category.name}</option>
          ))}
        </select>
      </div>
      <Card className="rounded-2xl p-4 shadow-sm">
        <Table
          empty="No products match your search."
          head={['Cover', 'ID', 'Product', 'Category', 'Price', 'Stock', 'History', 'Status', 'Actions']}
          rows={list.map(p => [
            <Img src={p.img} alt="" className="h-11 w-11" />,
            <span className="text-gray-500">#{p.id}</span>,
            <div>
              <div className="font-medium">{p.name}</div>
              <div className="text-xs text-gray-500">
                {p.sub}{' '}
                {p.active === false && (
                  <span className="ml-1 rounded bg-gray-100 px-1.5 text-gray-600">Disabled</span>
                )}
                {p.custom && (
                  <span className="ml-1 rounded bg-pink-100 px-1.5 text-primary">New</span>
                )}
              </div>
            </div>,
            p.categoryName,
            rs(p.price),
            <span className="text-sm font-medium">{p.stock}</span>,
            <Link
              className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 hover:border-primary hover:text-primary transition"
              to={`/admin/inventory-logs?productId=${p.id}`}
              title="View stock history for this product"
            >
              Logs ↗
            </Link>,
            <Badge s={stockBadge(p)} />,
            <span className="flex gap-3 text-sm">
              {canEdit && (
                <Link
                  className="font-medium text-primary hover:underline"
                  to={`${productBase}/${p.id}`}
                >
                  Edit
                </Link>
              )}
              {canDelete && (
                <button
                  disabled={deleting}
                  className="text-red-600 hover:underline disabled:opacity-50"
                  onClick={() => setDel(p)}
                >
                  Delete
                </button>
              )}
            </span>,
          ])}
        />
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          onPageChange={setPage}
          disabled={loading}
        />
      </Card>

      {/* Delete Confirmation Modal */}
      {del && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 mb-4">
              <span className="text-xl">⚠️</span>
            </div>
            <h3 className="text-lg font-bold text-gray-900">Delete product?</h3>
            <p className="mt-2 text-sm text-gray-500">
              Are you sure you want to delete <span className="font-semibold text-gray-800">"{del.name || `Product #${del.id || del}`}"</span>? This will permanently remove the product and its variants.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDel(null)}
                disabled={deleting}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteBackendProduct(del)}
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
