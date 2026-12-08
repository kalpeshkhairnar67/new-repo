
import {Badge, Btn, Card, Img} from '../../components/ui'
import {Icon, SearchBox, ATable as Table, Pagination, match} from '../../components/admin'
import {Link} from 'react-router-dom'
import {getAdminServicesApi, deleteServiceApi} from '../../services/serviceService'
import {rs} from '../../utils/format'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'

export function AdminServices() {
  const {notify} = useAuth()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('All')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [del, setDel] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 15

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await getAdminServicesApi()
      setItems(Array.isArray(data) ? data : [])
    } catch (err) {
      setItems([])
      notify?.(err.message || 'Unable to load services', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleDelete = async id => {
    try {
      setDeleting(true)
      await deleteServiceApi(id)
      setItems(prev => prev.filter(s => s.id !== id))
      notify?.('Service deleted successfully', 'success')
    } catch (err) {
      notify?.(err.message || 'Unable to delete service', 'error')
    } finally {
      setDel(null)
      setDeleting(false)
    }
  }

  const activeCount = items.filter(
    s => (s.status || '').toUpperCase() === 'ACTIVE',
  ).length

  const inactiveCount = items.length - activeCount

  const statusOptions = [
    {label: 'All', value: 'All', count: items.length},
    {label: 'Available', value: 'Available', count: activeCount},
    {label: 'Unavailable', value: 'Unavailable', count: inactiveCount},
  ]

  const list = items.filter(s => {
    const currentStatus = (s.status || '').toUpperCase()

    const matchesSearch = match(
      q,
      [s.name, s.category, s.shortDescription],
      [s.id],
    )

    const matchesStatus =
      status === 'All' ||
      (status === 'Available' && currentStatus === 'ACTIVE') ||
      (status === 'Unavailable' && currentStatus !== 'ACTIVE')

    return matchesSearch && matchesStatus
  })

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const pagedList = list.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  return (
    <div>
      {/* Page heading */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="7" width="18" height="14" rx="2" />
              <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <path d="M3 12h18" />
              <path d="M10 12v2h4v-2" />
            </svg>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Services
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {items.length} services in your catalogue
            </p>
          </div>
        </div>

        <Btn to="/admin/services/new">
          <Icon n="plus" className="mr-1.5 h-4 w-4" />
          Add Service
        </Btn>
      </div>

      {/* Rounded pill filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {statusOptions.map(option => {
          const selected = status === option.value

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatus(option.value)}
              aria-pressed={selected}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-all ${
                selected
                  ? 'bg-primary text-white shadow-sm'
                  : 'border border-gray-200 bg-white text-gray-600 hover:border-primary/40 hover:bg-primary/5 hover:text-primary'
              }`}
            >
              {option.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  selected
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {option.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchBox
          className="flex-1"
          value={q}
          onChange={setQ}
          placeholder="Search by service name or category..."
        />
      </div>

      {/* Services table */}
      <Card className="rounded-2xl p-4 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-500">
            <div className="mb-2 inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <div>Loading services...</div>
          </div>
        ) : (
          <Table
            empty="No services match your search."
            head={[
              'Image',
              'ID',
              'Service',
              'Category',
              'Price',
              'Status',
              'Actions',
            ]}
            rows={pagedList.map(s => {
              const active = (s.status || '').toUpperCase() === 'ACTIVE'

              return [
                <Img
                  src={
                    (s.imageUrl || '').startsWith('/')
                      ? `${window.location.origin}${s.imageUrl}`
                      : s.imageUrl
                  }
                  alt={s.name}
                  className="h-12 w-12 rounded-lg object-cover"
                />,

                <span className="font-mono text-xs text-gray-500">
                  #{s.id}
                </span>,

                <div>
                  <div className="font-semibold text-gray-900">
                    {s.name}
                  </div>
                  <div className="text-xs text-gray-500">
                    {s.shortDescription || 'No short description added'}
                  </div>
                </div>,

                <span className="inline-block rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">
                  {s.category || 'Uncategorized'}
                </span>,

                <span className="font-semibold text-primary">
                  {rs(s.price)}
                </span>,

                <Badge s={active ? 'Delivered' : 'Failed'} />,

                del === s.id ? (
                  <span className="flex items-center gap-2 text-xs">
                    Delete?
                    <button
                      disabled={deleting}
                      className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                      onClick={() => handleDelete(s.id)}
                    >
                      Yes
                    </button>
                    <button
                      disabled={deleting}
                      onClick={() => setDel(null)}
                    >
                      No
                    </button>
                  </span>
                ) : (
                  <span className="flex items-center gap-3 text-sm">
                    <Link
                      className="font-medium text-primary hover:underline"
                      to={`/admin/services/${s.id}`}
                    >
                      Edit
                    </Link>
                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => setDel(s.id)}
                    >
                      Delete
                    </button>
                  </span>
                ),
              ]
            })}
          />
        )}
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalElements={list.length}
          onPageChange={setPage}
          disabled={loading}
        />
      </Card>
    </div>
  )
}
