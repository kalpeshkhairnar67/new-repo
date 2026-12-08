
import {Btn, Card} from '../../components/ui'
import {Reveal} from '../../components/Reveal'
import {SvgIcon} from '../../components/SvgIcon'
import {getPublicEventsApi, getMyEventRegistrationsApi} from '../../services/eventRegistrationService'
import {useAuth} from '../../auth'
import {resolveUploadUrl} from '../../api'
import {ic} from '../../utils/icons'
import {useEffect, useState} from 'react'

const help = [
  [
    'Participate',
    'Join a workshop or drive and meet people who care.',
    'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  ],
  [
    'Volunteer',
    'Give your time and skills to help us run events.',
    'M12 21C5 15 3 11 3 8a4.500 4.500 0 019-1 4.500 4.500 0 019 1c0 3-2 7-9 13z',
  ],
  [
    'Spread the word',
    'Invite friends and share our campaigns.',
    'M4 12v7h4l8 3V2L8 5H4zM19 9a4 4 0 010 6',
  ],
]

const formatDate = date => {
  if (!date) return 'Date to be announced'

  const parsed = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) return date

  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const formatPrice = fee => {
  const amount = Number(fee || 0)

  return amount === 0
    ? 'Free to join'
    : `₹${amount.toLocaleString('en-IN')}`
}

export function Awareness() {
  const {user} = useAuth()
  const [events, setEvents] = useState([])
  const [registeredEventIds, setRegisteredEventIds] = useState([])
  const [tag, setTag] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadEvents = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getPublicEventsApi()

        if (active) {
          const visibleEvents = Array.isArray(data)
            ? data.filter(
                event =>
                  ['UPCOMING', 'OPEN'].includes(event.status),
              )
            : []

          setEvents(visibleEvents)
        }
      } catch (err) {
        if (active) {
          setEvents([])
          setError(err.message || 'Could not load awareness events')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadEvents()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!user) {
      setRegisteredEventIds([])
      return
    }
    getMyEventRegistrationsApi()
      .then(items => setRegisteredEventIds((items || []).map(item => String(item.eventId))))
      .catch(() => setRegisteredEventIds([]))
  }, [user?.id])

  const tags = [
    'All',
    ...new Set(events.map(event => event.tag).filter(Boolean)),
  ]

  const filteredEvents = events.filter(
    event => tag === 'All' || event.tag === tag,
  )

  const heroImages = events
    .filter(event => event.imageUrl)
    .slice(0, 3)

  return (
    <div className="bg-gradient-to-b from-pink-50 to-white pb-12">
      <section className="overflow-hidden bg-gradient-to-r from-pink-100 to-pink-50">
        <div className="mx-auto grid max-w-[1440px] items-center gap-8 px-4 py-12 md:grid-cols-2">
          <div>
            <h1 className="fade-up text-4xl font-bold text-[#2a1245] md:text-5xl">
              Make a <em className="text-secondary">Difference</em>
            </h1>

            <p
              className="fade-up mt-3 max-w-md text-gray-600"
              style={{animationDelay: '.1s'}}
            >
              Join our campaigns and social activities for women, health and
              the community. Every small step counts.
            </p>

            <div
              className="fade-up mt-6 flex flex-wrap gap-3"
              style={{animationDelay: '.2s'}}
            >
              <Btn
                to="/awareness/register"
                className="btn-sheen rounded-full px-6 py-3"
              >
                Register for an event
              </Btn>

              <Btn
                variant="s"
                to="/awareness/register"
                className="rounded-full bg-white/70 px-6 py-3"
              >
                Become a volunteer
              </Btn>
            </div>
          </div>

          {heroImages.length > 0 && (
            <div className="relative mx-auto hidden h-64 w-full max-w-md md:block">
              {heroImages.map((event, index) => (
                <img
                  key={event.id}
                  src={resolveUploadUrl(event.imageUrl)}
                  alt={event.title}
                  className="animate-float absolute h-44 w-36 rounded-2xl border-4 border-white object-cover shadow-xl"
                  style={{
                    left: `${index * 30 + 4}%`,
                    top: `${index % 2 ? 36 : 0}px`,
                    animationDelay: `${index * 0.8}s`,
                    zIndex: index,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-10">
        <Reveal>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-[#2a1245]">
              Upcoming Events
            </h2>

            {tags.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {tags.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTag(item)}
                    className={`rounded-full border px-4 py-1.5 text-sm transition ${
                      tag === item
                        ? 'border-primary bg-primary text-white'
                        : 'bg-white text-gray-600 hover:border-primary'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Reveal>

        {loading ? (
          <p className="py-12 text-center text-gray-500">
            Loading awareness events...
          </p>
        ) : error ? (
          <p className="py-12 text-center text-red-600">{error}</p>
        ) : filteredEvents.length === 0 ? (
          <p className="py-12 text-center text-gray-500">
            No upcoming events are currently published. Set the event status
            to Upcoming or Registration Open in the admin panel to show it here.
          </p>
        ) : (
          <div className="grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event, index) => (
              <Reveal
                key={event.id}
                delay={index * 120}
                className="h-full"
              >
                <Card className="group flex h-full flex-col overflow-hidden border-pink-100 shadow-md transition hover:-translate-y-1 hover:shadow-xl">
                  <div className="relative flex h-64 items-center justify-center overflow-hidden bg-pink-100">
                    {event.imageUrl ? (
                      <>
                        <img
                          src={resolveUploadUrl(event.imageUrl)}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-xl"
                        />
                        <img
                          src={resolveUploadUrl(event.imageUrl)}
                          alt={event.title}
                          loading="lazy"
                          className="relative h-full w-full object-contain transition duration-700 group-hover:scale-105"
                        />
                      </>
                    ) : (
                      <span className="text-sm text-gray-400">
                        No event image
                      </span>
                    )}

                    {event.tag && (
                      <span className="absolute left-3 top-3 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-white">
                        {event.tag}
                      </span>
                    )}

                    {event.startDate && (
                      <div className="absolute right-3 top-3 rounded-xl bg-white px-3 py-1.5 text-center shadow">
                        <div className="text-lg font-bold leading-none text-primary">
                          {new Date(`${event.startDate}T00:00:00`).getDate()}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {new Date(`${event.startDate}T00:00:00`).toLocaleDateString(
                            'en-IN',
                            {month: 'short'},
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-bold text-[#2a1245]">
                      {event.title}
                    </h3>

                    <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                      <span className="text-primary">
                        <SvgIcon d={ic.cal} />
                      </span>
                      <span>
                        {formatDate(event.startDate)}
                        {event.venue ? ` · ${event.venue}` : ''}
                        {event.city ? `, ${event.city}` : ''}
                      </span>
                    </div>

                    {event.shortDescription && (
                      <p className="mt-2 text-sm text-gray-500">
                        {event.shortDescription}
                      </p>
                    )}

                    <div className="mt-3 text-sm font-semibold text-primary">
                      {formatPrice(event.fee)}
                    </div>

                    <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
                      <Btn
                        to={`/awareness/${event.id}`}
                        variant="s"
                        className="w-full px-3"
                      >
                        View Details
                      </Btn>
                      {registeredEventIds.includes(String(event.id)) ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex items-center justify-center rounded-lg bg-green-100 px-3 py-2 text-sm font-semibold text-green-700"
                        >
                          Registered
                        </button>
                      ) : event.status === 'OPEN' ? (
                        <Btn
                          to={`/awareness/register?e=${event.id}`}
                          className="w-full px-3"
                        >
                          Register
                        </Btn>
                      ) : (
                        <button
                          type="button"
                          disabled
                          title="Registration will open soon"
                          className="inline-flex cursor-not-allowed items-center justify-center rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-500"
                        >
                          Registration Soon
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-14 sm:px-6 lg:px-10">
        <Reveal>
          <h2 className="mb-6 text-center text-2xl font-bold text-[#2a1245]">
            How you can help
          </h2>
        </Reveal>

        <div className="grid gap-5 md:grid-cols-3">
          {help.map(([title, description, icon], index) => (
            <Reveal key={title} delay={index * 120}>
              <Card className="h-full border-pink-100 p-6 text-center transition hover:-translate-y-1 hover:shadow-lg">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-pink-100 text-primary">
                  <SvgIcon d={icon} className="h-6 w-6" />
                </div>

                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {description}
                </p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  )
}
