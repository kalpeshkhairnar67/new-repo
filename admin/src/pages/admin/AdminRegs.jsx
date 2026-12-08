import { Card } from '../../components/ui'
import { PageHead, Pagination, SearchBox, Tabs, match } from '../../components/admin'
import { RegTable } from './components/RegistrationsPanel'
import { useAuth } from '../../auth'
import { useState } from 'react'

export function AdminRegs() {
  const { regs, setRegStatus, buyers } = useAuth()
  const [view, setView] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 15
  const rl = regs.filter(r => match(q, [r.applicant, r.name], [r.no, r.phone]))
  const bl = buyers.filter(b => match(q, [b.name, b.biz], [b.email, b.phone]))
  const activeCount = view === 'comp' ? rl.length : view === 'buyer' ? bl.length : rl.length + bl.length
  const totalPages = Math.max(1, Math.ceil(activeCount / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const start = safePage * PAGE_SIZE
  const end = start + PAGE_SIZE
  const pagedRl = view === 'all' ? rl.slice(start, end) : rl.slice(start, end)
  const pagedBl = view === 'all'
    ? bl.slice(Math.max(0, start - rl.length), Math.max(0, end - rl.length))
    : bl.slice(start, end)
  return (
    <div>
      <PageHead
        icon="clipboard"
        title="Registrations"
        sub="Competition registrations and buyer registrations, with the type shown on each row"
      />
      <Tabs
        value={view}
        onChange={v => {
          setView(v)
          setPage(0)
        }}
        tabs={[
          ['all', 'All', regs.length + buyers.length],
          ['comp', 'Competition', regs.length],
          ['buyer', 'Buyer', buyers.length],
        ]}
      />
      {(
        <>
          <SearchBox
            className="mb-4 max-w-xl"
            value={q}
            onChange={val => {
              setQ(val)
              setPage(0)
            }}
            placeholder="Search by name, mobile, email or registration no..."
          />
          <Card className="rounded-2xl p-4 shadow-sm">
            <RegTable
              regs={pagedRl}
              buyers={pagedBl}
              view={view}
              onStatus={(r, s) => setRegStatus(r.no, s)}
              empty={regs.length + buyers.length ? 'No registrations match.' : 'No registrations yet.'}
            />
            <Pagination
              page={safePage}
              totalPages={totalPages}
              totalElements={activeCount}
              onPageChange={setPage}
            />
          </Card>
        </>
      )}
    </div>
  )
}