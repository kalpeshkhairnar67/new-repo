import {A} from '../../assets'
import {Btn, Card, Img} from '../../components/ui'
import {Link} from 'react-router-dom'
import {Reveal} from '../../components/Reveal'
import {SvgIcon} from '../../components/SvgIcon'
import {getCompetitionsApi} from '../../services/competitionService'
import {ic} from '../../utils/icons'
import {useEffect, useState} from 'react'
import {useAuth} from '../../auth'
import {hasRegisteredForCompetition} from '../../competitionRegistrations'

export function Competitions() {
  const {user, regs} = useAuth()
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
    <div className="bg-gradient-to-b from-pink-50 via-white to-pink-50 pb-12">
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-5">
        <div className="relative min-h-[320px] overflow-hidden rounded-2xl bg-gradient-to-r from-pink-200 via-pink-100 to-pink-100 shadow-lg">
          <img
            src={A.comphero}
            alt="Beauty queen on a fashion stage"
            className="absolute right-0 top-0 h-full w-full object-cover object-right-top opacity-40 md:w-[68%] md:opacity-100 [mask-image:linear-gradient(to_right,transparent,black_35%)]"
          />
          <div className="font-script absolute right-10 top-1/2 hidden -translate-y-1/2 -rotate-6 text-right text-4xl leading-tight text-white drop-shadow-lg lg:block">
            Your Talent
            <br />
            Our Stage <span>&#9825;</span>
          </div>
          <div className="fade-up relative z-10 max-w-xl p-8 md:p-12">
            <div className="text-xs font-semibold tracking-[0.3em] text-primary">
              DREAM &nbsp;&bull;&nbsp; SHOWCASE &nbsp;&bull;&nbsp; WIN
            </div>
            <h1 className="mt-3 text-4xl font-bold leading-tight text-[#2a1245] md:text-5xl">
              Fashion <span className="text-secondary">&amp;</span> Talent
              <br />
              <em className="text-secondary">Competitions</em>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-gray-600">
              Unleash your talent, express your style and be a part of something amazing. Join our
              upcoming competitions and take your passion to the next level.
            </p>
            <Btn
              to="/competitions/register"
              className="btn-sheen mt-6 gap-2 rounded-full px-6 py-3"
            >
              Register Now <SvgIcon d={ic.arr} />
            </Btn>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-8">
        <Reveal>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white">
              <SvgIcon d={ic.crown} className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-[#2a1245]">Upcoming Competitions</h2>
              <p className="text-sm text-gray-500">
                Be a part of exciting events and showcase your talent.
              </p>
            </div>
            <Link
              to="/schedule"
              className="flex items-center gap-1 text-sm font-semibold text-primary"
            >
              View schedule <SvgIcon d={ic.arr} />
            </Link>
          </div>
        </Reveal>

        {loading ? (
          <div className="py-16 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
            <div className="text-sm text-gray-500">Loading competitions...</div>
          </div>
        ) : (
          <>{comps.length === 0 ? <div className="rounded-xl border bg-white p-10 text-center text-gray-500">No competitions are available yet.</div> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {comps.map((c, i) => {
              const alreadyRegistered = hasRegisteredForCompetition(regs, user, c)
              const image = c.imageUrl?.startsWith('/') ? `${window.location.origin}${c.imageUrl}` : (c.imageUrl || c.img || A.c1)
              const dateStr = c.formattedDate || c.date || c.eventDate
              const iconKey = c.icon && ic[c.icon] ? c.icon : 'crown'
              return (
                <Reveal key={c.id} delay={i * 120} className="h-full">
                  <Card className="group flex h-full flex-col border-pink-100 p-3 shadow-md transition hover:-translate-y-1 hover:shadow-xl">
                    <div className="relative">
                      <Img src={image} alt={c.name} className="h-44 rounded-lg object-cover w-full" />
                      <span className="absolute left-3 top-3 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-white shadow">
                        {c.tag}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col px-1 pb-1">
                      <h3 className="mt-4 flex min-h-[3.5rem] items-start gap-2 text-lg font-bold leading-snug text-[#2a1245]">
                        <span className="mt-0.5 shrink-0 text-primary">
                          <SvgIcon d={ic[iconKey] || ic.crown} className="h-5 w-5" />
                        </span>
                        {c.name}
                      </h3>
                      <div className="ml-7 text-sm text-gray-500">{c.type}</div>
                      <div className="mt-3 space-y-1.5 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <span className="text-primary">
                            <SvgIcon d={ic.cal} />
                          </span>
                          {dateStr}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-primary">
                            <SvgIcon d={ic.pin} />
                          </span>
                          {c.venue}
                        </div>
                        <div className="flex items-center gap-2 font-semibold text-primary">
                          <SvgIcon d={ic.coin} />
                          Fee: &#8377;{Number(c.fee || 0).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div className="mt-auto pt-4">
                        <Btn
                          to={`/competitions/register?c=${c.id}`}
                          className={`w-full gap-2 rounded-xl py-3 hover:opacity-90 ${alreadyRegistered ? 'bg-gray-500' : 'bg-gradient-to-r from-primary to-secondary'}`}
                        >
                          {alreadyRegistered ? 'Registered' : 'Register Now'} <SvgIcon d={ic.arr} />
                        </Btn>
                      </div>
                    </div>
                  </Card>
                </Reveal>
              )
            })}
          </div>}</>
        )}
      </section>
    </div>
  )
}
