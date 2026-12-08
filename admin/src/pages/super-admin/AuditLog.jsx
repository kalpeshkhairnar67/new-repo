import {Card} from '../../components/ui'
import {PageHead, SearchBox, ATable as Table, match} from '../../components/admin'
import {useAuth} from '../../auth'
import {useState} from 'react'
export function AuditLog() {
  const {audit} = useAuth()
  const [q, setQ] = useState('')
  const list = audit.filter(a => match(q, [a.who], [a.text]))
  return (
    <div>
      <PageHead
        icon="history"
        title="Activity log"
        sub="Everything admins have done, newest first."
      />
      <SearchBox
        className="mb-4 max-w-xl"
        value={q}
        onChange={setQ}
        placeholder="Search by name or order / registration number..."
      />
      <Card className="rounded-2xl p-4 shadow-sm">
        <Table
          empty={audit.length ? 'No activity matches your search.' : 'No activity recorded yet.'}
          head={['Time', 'By', 'Action']}
          rows={list.map(a => [
            new Date(a.t).toLocaleString('en-IN'),
            <span className="font-medium">{a.who}</span>,
            a.text,
          ])}
        />
      </Card>
    </div>
  )
}
