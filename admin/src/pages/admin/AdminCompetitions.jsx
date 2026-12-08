import {Badge, Btn, Card, Img} from '../../components/ui'
import {Icon, PageHead, Pagination, SearchBox, ATable as Table, Tabs} from '../../components/admin'
import {Link, useSearchParams} from 'react-router-dom'
import {deleteCompetitionApi, getAdminCompetitionsPagedApi} from '../../services/competitionService'
import {rs} from '../../utils/format'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'

export function AdminCompetitions() {
  const {notify} = useAuth()
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState('')
  const st = sp.get('status') || 'All'
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [comps, setComps] = useState([])
  const [loading, setLoading] = useState(true)
  const [del, setDel] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await getAdminCompetitionsPagedApi({
        status: st === 'All' ? null : st.toUpperCase(),
        q,
        page,
      })
      const rows = Array.isArray(data?.content) ? data.content : (Array.isArray(data) ? data : [])
      setComps(rows)
      setTotalPages(data?.totalPages || 1)
      setTotalElements(data?.totalElements ?? rows.length)
    } catch {
      setComps([])
      setTotalPages(1)
      setTotalElements(0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [st, q, page])

  const setSt = v => {
    setPage(0)
    setSp(v === 'All' ? {} : {status: v})
  }

  const handleDelete = async id => {
    try {
      setDeleting(true)
      await deleteCompetitionApi(id)
      setComps(prev => prev.filter(c => c.id !== id))
      if (notify) notify('Competition deleted successfully', 'success')
    } catch (err) {
      if (notify) notify(err.message || 'Could not delete competition', 'error')
    } finally {
      setDel(null)
      setDeleting(false)
    }
  }

  const list = comps

  return (
    <div>
      <PageHead
        icon="trophy"
        title="Competitions"
        sub={`${totalElements} competitions created`}
        right={
          <Btn to="/admin/competitions/new">
            <Icon n="plus" className="mr-1.5 h-4 w-4" />
            Create Competition
          </Btn>
        }
      />

      <Tabs
        value={st}
        onChange={setSt}
        tabs={[
          ['All', 'All', comps.length],
          [
            'Upcoming',
            'Upcoming',
            comps.filter(c => (c.status || 'UPCOMING').toUpperCase() === 'UPCOMING').length,
          ],
          [
            'Open',
            'Open',
            comps.filter(c => (c.status || '').toUpperCase() === 'OPEN').length,
          ],
          [
            'Closed',
            'Closed',
            comps.filter(c => ['CLOSED', 'COMPLETED'].includes((c.status || '').toUpperCase())).length,
          ],
        ]}
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchBox
          className="flex-1"
          value={q}
          onChange={setQ}
          placeholder="Search by title, category, venue..."
        />
      </div>

      <Card className="rounded-2xl p-4 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-500">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
            <div>Loading competitions...</div>
          </div>
        ) : (
          <Table
            empty="No competitions match your search."
            head={['Cover', 'ID', 'Competition', 'Category', 'Date & Time', 'Venue', 'Fee', 'Status', 'Actions']}
            rows={list.map(c => [
              <Img
                src={c.imageUrl?.startsWith('/') ? `${window.location.origin}${c.imageUrl}` : (c.imageUrl || c.img)}
                alt=""
                className="h-11 w-11 rounded-lg object-cover"
              />,
              <span className="text-gray-500 font-mono text-xs">#{c.id}</span>,
              <div>
                <div className="font-semibold text-gray-900">{c.name}</div>
                <div className="text-xs text-gray-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="font-medium text-primary">{c.tag}</span>
                    {c.maxParticipants ? ` • Max ${c.maxParticipants}` : ''}
                  </span>
                </div>
              </div>,
              <span className="inline-block rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">
                {c.type}
              </span>,
              <div className="text-xs">
                <div className="font-medium text-gray-800">{c.formattedDate || c.eventDate || c.date}</div>
                <div className="text-gray-500">{c.eventTime || c.time || 'TBD'}</div>
              </div>,
              <span className="text-xs text-gray-700">{c.venue}</span>,
              <span className="font-semibold text-primary">{rs(c.fee)}</span>,
              <Badge s={c.status === 'UPCOMING' ? 'Pending' : c.status === 'OPEN' ? 'Delivered' : 'Failed'} />,
              del === c.id ? (
                <span className="flex items-center gap-2 text-xs">
                  Delete?
                  <button
                    disabled={deleting}
                    className="font-semibold text-red-600 hover:underline"
                    onClick={() => handleDelete(c.id)}
                  >
                    Yes
                  </button>
                  <button onClick={() => setDel(null)}>No</button>
                </span>
              ) : (
                <span className="flex items-center gap-3 text-sm">
                  <Link
                    className="font-medium text-primary hover:underline"
                    to={`/admin/competitions/${c.id}`}
                  >
                    Edit
                  </Link>
                  <button
                    className="text-red-600 hover:underline"
                    onClick={() => setDel(c.id)}
                  >
                    Delete
                  </button>
                </span>
              ),
            ])}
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
