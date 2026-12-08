import {Link} from 'react-router-dom'
import {A} from '../../assets'
import {useEffect, useState} from 'react'
import {resolveUploadUrl} from '../../api'
import {getCompetitionsApi} from '../../services/competitionService'
import {getPublicEventsApi} from '../../services/eventRegistrationService'

const formatEventDate = date => {
  if (!date) return 'Date TBA'
  const parsed = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/* hover panel for "Competitions" */
export function CompetitionsPanel({onClose}) {
  const [comps, setComps] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getCompetitionsApi()
      .then(data => {
        if (active) setComps(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (active) setComps([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="absolute inset-x-0 top-full z-40 hidden border-t bg-white shadow-2xl lg:block" role="menu">
      <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-4 py-6 sm:px-6 lg:px-10">
        {loading ? (
          <div className="py-6 text-sm text-gray-500">Loading competitions...</div>
        ) : comps.length === 0 ? (
          <div className="py-6 text-sm text-gray-500">No upcoming competitions available right now.</div>
        ) : (
          comps.slice(0, 3).map(c => {
            const image = c.imageUrl?.startsWith('/')
              ? `${window.location.origin}${c.imageUrl}`
              : (c.imageUrl || c.img || A.c1)
            const dateStr = c.formattedDate || c.date || c.eventDate || '-'
            return (
              <Link key={c.id} to="/competitions" onClick={onClose} className="group w-64">
                <div className="h-36 overflow-hidden rounded-xl bg-pink-50">
                  <img
                    src={image}
                    alt={c.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="mt-2 text-sm font-semibold tracking-wide text-ink group-hover:text-primary">
                  {c.name.toUpperCase()}
                </div>
                <div className="text-xs text-gray-500">
                  {c.type || 'Competition'} &middot; {dateStr}
                </div>
                <div className="text-xs text-gray-500">{c.venue || 'Online / Stage'}</div>
              </Link>
            )
          })
        )}
        <div className="ml-auto flex shrink-0 flex-col justify-center gap-2 text-sm">
          <Link to="/competitions" onClick={onClose} className="rounded-lg border border-primary px-4 py-2 text-center font-medium text-primary hover:bg-primary/5">
            All competitions &rarr;
          </Link>
          <Link to="/competitions/register" onClick={onClose} className="rounded-lg bg-primary px-4 py-2 text-center font-medium text-white">
            Register now
          </Link>
          <Link to="/schedule" onClick={onClose} className="text-center text-xs font-semibold text-primary hover:underline">
            View schedule
          </Link>
        </div>
      </div>
    </div>
  )
}

/* hover panel for "Awareness & Social Work" */
export function AwarenessPanel({onClose}) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getPublicEventsApi()
      .then(data => {
        if (!active) return
        const visible = Array.isArray(data)
          ? data.filter(event => ['UPCOMING', 'OPEN'].includes(event.status))
          : []
        setItems(visible)
      })
      .catch(() => {
        if (active) setItems([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="absolute inset-x-0 top-full z-40 hidden border-t bg-white shadow-2xl lg:block" role="menu">
      <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-4 py-6 sm:px-6 lg:px-10">
        {loading ? (
          <div className="py-6 text-sm text-gray-500">Loading events...</div>
        ) : items.length === 0 ? (
          <div className="py-6 text-sm text-gray-500">No upcoming events available right now.</div>
        ) : (
          items.slice(0, 4).map(e => {
            const title = e.title || e.name || 'Event'
            return (
              <Link key={e.id} to={`/awareness/${e.id}`} onClick={onClose} className="group w-60">
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-pink-50">
                  {e.imageUrl ? (
                    <img
                      src={resolveUploadUrl(e.imageUrl)}
                      alt={title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-xs text-gray-400">No event image</span>
                  )}
                </div>
                <div className="mt-2 line-clamp-1 text-sm font-semibold tracking-wide text-ink group-hover:text-primary">
                  {title.toUpperCase()}
                </div>
                <div className="line-clamp-1 text-xs text-gray-500">
                  {e.tag || 'Awareness'} &middot; {formatEventDate(e.startDate)}
                </div>
                <div className="line-clamp-1 text-xs text-gray-500">
                  {e.venue || 'Venue TBA'}
                </div>
              </Link>
            )
          })
        )}
        <div className="ml-auto flex shrink-0 flex-col justify-center gap-2 text-sm">
          <Link to="/awareness" onClick={onClose} className="rounded-lg border border-primary px-4 py-2 text-center font-medium text-primary hover:bg-primary/5">
            All campaigns &rarr;
          </Link>
          <Link to="/awareness/register" onClick={onClose} className="rounded-lg bg-primary px-4 py-2 text-center font-medium text-white">
            Join an event
          </Link>
        </div>
      </div>
    </div>
  )
}