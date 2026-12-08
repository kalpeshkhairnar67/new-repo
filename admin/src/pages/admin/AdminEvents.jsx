
import {Badge, Btn, Card, Img} from '../../components/ui'
import {
  Icon,
  PageHead,
  Pagination,
  SearchBox,
  ATable as Table,
  match,
} from '../../components/admin'
import {Link, useSearchParams} from 'react-router-dom'
import {
  getAdminEventsPagedApi,
  deleteEventApi,
} from '../../services/eventService'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'

const STATUS_FILTERS = [
  'All',
  'Draft',
  'Upcoming',
  'Open',
  'Closed',
  'Completed',
]

export function AdminEvents() {
  const {notify} = useAuth()
  const [sp, setSp] = useSearchParams()

  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [del, setDel] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const type = sp.get('type') || 'EVENT'
  const status = sp.get('status') || 'All'

  // Load paginated events or awareness records from backend
  const loadData = async () => {
    try {
      setLoading(true)

      const data = await getAdminEventsPagedApi({
        type,
        status,
        q,
        page,
      })

      const rows = Array.isArray(data?.content) ? data.content : (Array.isArray(data) ? data : [])
      setEvents(rows)
      setTotalPages(data?.totalPages || 1)
      setTotalElements(data?.totalElements ?? rows.length)
    } catch (err) {
      setEvents([])
      setTotalPages(1)
      setTotalElements(0)

      notify?.(
        err.message || 'Could not load records',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [type, status, q, page])

  // Change main tab
  const changeType = value => {
    setSp({
      type: value,
    })

    setQ('')
    setPage(0)
    setDel(null)
  }

  // Change status filter
  const changeStatus = value => {
    const params = {
      type,
    }

    if (value !== 'All') {
      params.status = value
    }

    setPage(0)
    setSp(params)
  }

  // Delete record
  const handleDelete = async id => {
    try {
      setDeleting(true)

      await deleteEventApi(id)

      setEvents(prev =>
        prev.filter(e => e.id !== id)
      )

      notify?.(
        'Record deleted successfully',
        'success'
      )
    } catch (err) {
      notify?.(
        err.message || 'Could not delete record',
        'error'
      )
    } finally {
      setDel(null)
      setDeleting(false)
    }
  }

  // Filter records
  const list = events.filter(e => {
    const currentType = (
      e.contentType || e.type || 'EVENT'
    ).toUpperCase()

    const currentStatus = (
      e.status || 'DRAFT'
    ).toUpperCase()

    const matchesType = currentType === type

    const matchesStatus =
      status === 'All' ||
      (status === 'Draft' &&
        currentStatus === 'DRAFT') ||
      (status === 'Upcoming' &&
        currentStatus === 'UPCOMING') ||
      (status === 'Open' &&
        currentStatus === 'OPEN') ||
      (status === 'Closed' &&
        currentStatus === 'CLOSED') ||
      (status === 'Completed' &&
        currentStatus === 'COMPLETED')

    const matchesQuery = match(
      q,
      [
        e.title,
        e.name,
        e.category,
        e.tag,
        e.venue,
        e.city,
      ],
      [e.id]
    )

    return (
      matchesType &&
      matchesStatus &&
      matchesQuery
    )
  })

  // Current tab information
  const isEvent = type === 'EVENT'

  const pageTitle = isEvent
    ? 'Events'
    : 'Awareness'

  const totalCount = events.filter(e =>
    (e.contentType || e.type || 'EVENT').toUpperCase() === type
  ).length

  // Image URL
  const imageUrl = url => {
    if (!url) return '/assets/event-placeholder.jpg'

    return url.startsWith('/')
      ? `${window.location.origin}${url}`
      : url
  }

  // Status badge
  const statusBadge = value => {
    const styles = {
      OPEN: 'bg-green-50 text-green-700',
      UPCOMING: 'bg-blue-50 text-blue-700',
      DRAFT: 'bg-gray-100 text-gray-600',
      CLOSED: 'bg-orange-50 text-orange-700',
      COMPLETED: 'bg-purple-50 text-purple-700',
      CANCELLED: 'bg-red-50 text-red-700',
    }

    return (
      <span
        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
          styles[value] || styles.DRAFT
        }`}
      >
        {value}
      </span>
    )
  }

  return (
    <div>
      {/* Page heading */}
      <PageHead
        icon="calendar"
        title="Events & Awareness"
        sub={`${totalCount} ${pageTitle.toLowerCase()} records`}
        right={
          <Btn to="/admin/events/new">
            <Icon
              n="plus"
              className="mr-1.5 h-4 w-4"
            />
            Create New
          </Btn>
        }
      />

      {/* Main tabs */}
      <div className="mb-6 flex items-center gap-8 border-b border-gray-200">
        {[
          ['EVENT', 'Events'],
          ['AWARENESS', 'Awareness'],
        ].map(([value, label]) => {
          const active = type === value

          const count = events.filter(e =>
            (e.contentType || e.type || 'EVENT').toUpperCase() === value
          ).length

          return (
            <button
              key={value}
              type="button"
              onClick={() => changeType(value)}
              className={`relative flex items-center gap-2 pb-3 text-sm font-semibold transition-colors ${
                active
                  ? 'text-primary'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {label}

              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  active
                    ? 'bg-pink-50 text-primary'
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                {count}
              </span>

              {active && (
                <span className="absolute bottom-0 left-0 h-[2px] w-full rounded-full bg-primary" />
              )}
            </button>
          )
        })}
      </div>

      {/* Status filters */}
      <div className="mb-5 flex flex-wrap items-center gap-5">
        {STATUS_FILTERS.map(value => {
          const active = status === value

          return (
            <button
              key={value}
              type="button"
              onClick={() => changeStatus(value)}
              className={`text-xs transition-colors ${
                active
                  ? 'font-bold text-primary'
                  : 'font-medium text-gray-500 hover:text-gray-900'
              }`}
            >
              {value}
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
          placeholder={`Search ${pageTitle.toLowerCase()} by title, category, venue...`}
        />
      </div>

      {/* Records table */}
      <Card className="rounded-2xl p-4 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-500">
            <div className="mb-2 inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <div>Loading {pageTitle.toLowerCase()}...</div>
          </div>
        ) : (
          <Table
            empty={`No ${pageTitle.toLowerCase()} match your search.`}
            head={[
              'Cover',
              'ID',
              'Title',
              'Category',
              'Date & Time',
              'Location',
              'Fee',
              'Status',
              'Actions',
            ]}
            rows={list.map(e => {
              const currentStatus = (
                e.status || 'DRAFT'
              ).toUpperCase()

              return [
                <Img
                  src={imageUrl(e.imageUrl)}
                  alt=""
                  className="h-11 w-11 rounded-lg object-cover"
                />,

                <span className="font-mono text-xs text-gray-500">
                  #{e.id}
                </span>,

                <div>
                  <div className="font-semibold text-gray-900">
                    {e.title || e.name}
                  </div>

                  <div className="text-xs text-gray-500">
                    {e.shortDescription || ''}
                  </div>
                </div>,

                <span className="inline-block rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">
                  {e.category || e.tag || 'General'}
                </span>,

                <div className="text-xs">
                  <div className="font-medium text-gray-800">
                    {e.startDate || e.eventDate || 'TBD'}
                  </div>

                  <div className="text-gray-500">
                    {e.startTime || e.eventTime || 'TBD'}
                  </div>
                </div>,

                <span className="text-xs text-gray-700">
                  {e.venue || e.city || 'Online'}
                </span>,

                <span className="font-semibold text-primary">
                  {Number(e.fee || 0) === 0
                    ? 'Free'
                    : `₹${e.fee}`}
                </span>,

                statusBadge(currentStatus),

                del === e.id ? (
                  <span className="flex items-center gap-2 text-xs">
                    Delete?

                    <button
                      disabled={deleting}
                      className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                      onClick={() => handleDelete(e.id)}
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
                      to={`/admin/events/${e.id}`}
                    >
                      Edit
                    </Link>

                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => setDel(e.id)}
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
