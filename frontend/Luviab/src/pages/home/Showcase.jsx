import { A } from '../../assets'
import { Link } from 'react-router-dom'
import { Reveal } from '../../components/Reveal'
import { SvgIcon } from '../../components/SvgIcon'
import { ic } from '../../utils/icons'
import { useEffect, useRef, useState } from 'react'
import { api } from '../../api'

const asset = value => value?.startsWith('/') ? `${window.location.origin}${value}` : value

export function Showcase() {
  const v = useRef()
  const [playing, setPlaying] = useState(true)
  const [pr, setPr] = useState(0)
  const [campaign, setCampaign] = useState(null)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    api('/api/store/homepage-showcase').then(setCampaign).catch(() => setCampaign(null))
  }, [])

  const cards = Array.isArray(campaign) ? campaign : (campaign?.items || [])
  const featured = cards.length ? cards[idx % cards.length] : null
  const videoSrc = featured?.videoUrl ? asset(featured.videoUrl) : (featured?.video_url ? asset(featured.video_url) : '')
  const posterSrc = featured?.posterUrl ? asset(featured.posterUrl) : (featured?.image_url ? asset(featured.image_url) : '')
  const badge = featured?.badgeText || featured?.badge_text || 'Trending now'
  const eyebrow = featured?.eyebrow || ''
  const heading = featured?.title || ''
  const subtitle = featured?.subtitle || ''
  const linkTo = featured?.id ? `/products?showcase=${featured.id}` : '/products'
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.current && v.current.pause()
      setPlaying(false)
    }
  }, [])
  if (!featured) return null
  const toggle = () => {
    const el = v.current
    if (!el) return
    if (el.paused) {
      el.play()
      setPlaying(true)
    } else {
      el.pause()
      setPlaying(false)
    }
  }
  return (
    <section className="bg-gradient-to-b from-white to-pink-50/60">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <Reveal>
          <div className="group relative overflow-hidden rounded-2xl shadow-xl shadow-pink-200/60 ring-1 ring-pink-100">
            <video
              ref={v}
              src={videoSrc}
              poster={posterSrc}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              onTimeUpdate={e =>
                setPr(e.target.duration ? (e.target.currentTime / e.target.duration) * 100 : 0)
              }
              className="aspect-[4/5] w-full object-cover sm:aspect-[16/7] lg:aspect-[12/5]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10 sm:bg-gradient-to-r sm:from-black/40 sm:via-transparent sm:to-transparent" />
            <div className="animate-shine pointer-events-none absolute inset-y-0 -left-1/4 w-1/5 bg-white/20 blur-md" />
            <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-primary backdrop-blur sm:left-8 sm:top-6">
              <span className="animate-twinkle">&#10022;</span>{badge}
            </span>
            <button
              onClick={toggle}
              aria-label={playing ? 'Pause video' : 'Play video'}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-primary shadow transition hover:scale-105 hover:bg-white sm:right-8 sm:top-6"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                {playing ? (
                  <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
                ) : (
                  <path d="M8 5l11 7-11 7z" />
                )}
              </svg>
            </button>
            <div className="absolute bottom-5 left-4 max-w-[60%] text-white sm:bottom-9 sm:left-8 sm:max-w-sm">
              <div className="text-[11px] font-semibold tracking-[0.25em] text-pink-200">
                {eyebrow}
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold leading-tight drop-shadow sm:text-4xl">
                {heading}
              </h2>
              <p className="mt-2 hidden text-sm text-white/85 sm:block">
                {subtitle}
              </p>
            </div>
            <Link
              to={linkTo}
              className="group/b absolute bottom-5 right-4 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-primary shadow-lg transition hover:scale-105 sm:bottom-9 sm:right-8 sm:px-6 sm:py-3"
            >
              Shop Now{' '}
              <span className="transition group-hover/b:translate-x-1">
                <SvgIcon d={ic.arr} />
              </span>
            </Link>
            <div className="inset-x-0 bottom-0 h-1 bg-white/20 absolute">
              <div className="h-full bg-white/80" style={{ width: `${pr}%` }} />
            </div>
            {cards.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous trending card"
                  onClick={() => setIdx(i => (i - 1 + cards.length) % cards.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-primary shadow transition hover:scale-105 hover:bg-white"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Next trending card"
                  onClick={() => setIdx(i => (i + 1) % cards.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-primary shadow transition hover:scale-105 hover:bg-white"
                >
                  ›
                </button>
              </>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
