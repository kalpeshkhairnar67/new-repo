import {Btn, Card} from '../../components/ui'
import {PageTitle, PageWrap} from '../../components/PageWrap'
import {getCompetitionsApi} from '../../services/competitionService'
import {useEffect, useState} from 'react'

const parseDate = c => {
  const str = c.formattedDate || c.date
  if (str && str.includes(' ')) {
    const parts = str.split(' ')
    return {d: parts[0], m: parts[1], y: parts[2] || ''}
  }
  if (c.eventDate) {
    const dt = new Date(c.eventDate)
    if (!isNaN(dt.getTime())) {
      return {
        d: dt.getDate(),
        m: dt.toLocaleString('en-US', {month: 'short'}),
        y: dt.getFullYear(),
      }
    }
  }
  return {d: '15', m: 'Nov', y: '2025'}
}

export function Schedule() {
  const [comps, setComps] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getCompetitionsApi()
      .then(data => {
        if (active) setComps(Array.isArray(data) ? data : [])
      })
      .catch(() => { if (active) setComps([]) })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <PageWrap>
      <PageTitle>Competition Schedule</PageTitle>
      {loading ? (
        <div className="py-12 text-center text-sm text-gray-500">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
          <div>Loading schedule...</div>
        </div>
      ) : (
        <div className="space-y-3">
          {comps.length === 0 && <div className="rounded-xl border bg-white p-8 text-center text-gray-500">No competitions are available yet.</div>}
          {comps.map(c => {
            const {d, m, y} = parseDate(c)
            return (
              <Card key={c.id} className="flex items-center gap-5 p-4 transition hover:shadow-md">
                <div className="w-16 text-center">
                  <div className="text-2xl font-bold text-primary">{d}</div>
                  <div className="text-xs text-gray-500">
                    {m} {y}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">{c.name}</div>
                  <div className="text-sm text-gray-500">
                    {c.type} &bull; {c.venue} &bull; {c.eventTime || c.time || 'TBD'}
                  </div>
                </div>
                <Btn variant="s" to={`/competitions/register?c=${c.id}`}>
                  Register
                </Btn>
              </Card>
            )
          })}
        </div>
      )}
    </PageWrap>
  )
}
