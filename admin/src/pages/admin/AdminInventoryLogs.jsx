import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, Btn } from '../../components/ui'
import { PageHead, Pagination } from '../../components/admin'
import { api } from '../../api'

export default function AdminInventoryLogs() {
  const [sp, setSp] = useSearchParams()
  const productId = sp.get('productId') || ''
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState(productId ? `#${productId}` : '')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [pageSize, setPageSize] = useState(15)

  const loadLogs = async () => {
    try {
      setLoading(true)
      setError('')
      const params = new URLSearchParams()
      params.set('page', String(page))
      if (productId) params.set('productId', productId)
      const cleanedFilter = filter.trim().replace(/^#/, '')
      if (cleanedFilter && cleanedFilter !== productId) {
        params.set('q', cleanedFilter)
      }
      const data = await api(`/api/admin/inventory/logs/paged?${params.toString()}`)
      const content = Array.isArray(data?.content) ? data.content : []
      setLogs(content)
      setTotalPages(Math.max(1, Number(data?.totalPages ?? 1)))
      setTotalElements(Number(data?.totalElements ?? content.length))
      if (data?.size) setPageSize(Number(data.size))
    } catch (err) {
      setError(err.message || 'Failed to load inventory logs.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLogs()
  }, [productId, filter, page])

  const paginatedLogs = logs

  return (
    <div className="space-y-6">
      <PageHead
        icon="history"
        title="Inventory Audit History"
        sub="Track every stock deduction, reservation, restock, and before/after quantity changes"
        right={
          <Btn onClick={loadLogs} variant="s">
            Refresh
          </Btn>
        }
      />

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">
          {error}
        </div>
      )}

      <Card className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            placeholder="Search by product, SKU, action, or Order #..."
            value={filter}
            onChange={e => {
              setFilter(e.target.value)
              setPage(0)
            }}
            className="w-full max-w-sm rounded-lg border border-gray-300 px-3 py-1.5 text-xs outline-none focus:border-primary"
          />
          <span className="text-xs text-gray-500">
            Showing {totalElements ? page * pageSize + 1 : 0} -{' '}
            {Math.min((page + 1) * pageSize, totalElements)} of {totalElements}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-gray-200 bg-gray-50/80 font-semibold uppercase text-gray-500 text-[11px]">
              <tr>
                <th className="px-4 py-3">Date / Time</th>
                <th className="px-4 py-3">Product / Variant</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3 text-center">Change</th>
                <th className="px-4 py-3 text-center">Stock Before</th>
                <th className="px-4 py-3 text-center">Stock After</th>
                <th className="px-4 py-3">Order / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    Loading inventory history...
                  </td>
                </tr>
              ) : paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    No inventory changes recorded yet.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map(log => {
                  const isNegative = log.change_quantity < 0
                  return (
                    <tr key={log.id} className="hover:bg-gray-50/50 transition">
                      <td className="px-4 py-2.5 whitespace-nowrap text-gray-500 font-mono text-[11px]">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-gray-900">{log.product_name}</div>
                        {log.variant_sku && (
                          <div className="font-mono text-[10px] text-gray-500">SKU: {log.variant_sku}</div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${log.action_type.includes('RESERVED')
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-green-50 text-green-700'
                          }`}>
                          {log.action_type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-bold font-mono">
                        <span className={isNegative ? 'text-red-600' : 'text-green-600'}>
                          {isNegative ? log.change_quantity : `+${log.change_quantity}`}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-gray-600">
                        {log.stock_before}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold text-gray-900">
                        {log.stock_after}
                      </td>
                      <td className="px-4 py-2.5 text-gray-600">
                        {log.order_id && (
                          <span className="font-semibold text-gray-800 mr-1.5">
                            Order #{log.order_id}
                          </span>
                        )}
                        <span className="text-xs text-gray-500">{log.reason}</span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          onPageChange={setPage}
          disabled={loading}
        />
      </Card>
    </div>
  )
}
