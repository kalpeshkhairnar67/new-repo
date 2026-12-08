import {Btn} from '../../components/ui'
import {Countdown} from '../../_unused/Countdown'
import {ProdCard} from '../products/ProdCard'
import {Reveal} from '../../components/Reveal'
import {useBackendProducts} from '../../hooks/useBackendProducts'
export function Deals() {
  const {products, placement} = useBackendProducts('DEALS')
  const list = products.slice(0, 4)
  if (!list.length) return null

  const now = Date.now()
  const startMs = placement?.start_at ? new Date(placement.start_at).getTime() : NaN
  const endMs = placement?.end_at ? new Date(placement.end_at).getTime() : NaN
  const isUpcoming = Number.isFinite(startMs) && startMs > now
  const isOngoingWithEnd = !isUpcoming && Number.isFinite(endMs) && endMs > now
  const countdownLabel = isUpcoming ? 'Sale starts in' : isOngoingWithEnd ? 'Sale ends in' : ''
  const countdownTarget = isUpcoming ? placement.start_at : isOngoingWithEnd ? placement.end_at : null

  return (
    <section className="bg-gradient-to-b from-pink-200 via-pink-50 to-white">
      <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-10 sm:px-6 lg:px-10">
        <Reveal>
          <div className="text-center">
            <h2 className="font-serif text-3xl font-extrabold tracking-wide text-[#2a1245] sm:text-4xl">
              BIG DEALS, INCOMING!
            </h2>
            <p className="mt-1 text-xs font-semibold tracking-[0.25em] text-gray-600">
              GET YOUR CARTS READY.
            </p>
            {countdownTarget && (
              <>
                <div className="mt-3 text-xs text-gray-500">{countdownLabel}</div>
                <Countdown endAt={countdownTarget} />
              </>
            )}
          </div>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((p, i) => (
            <Reveal key={p.id} delay={i * 100}>
              <ProdCard p={p} />
            </Reveal>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Btn to="/products?offers=1" variant="s" className="rounded-full px-6 py-3">
            View all offers
          </Btn>
        </div>
      </div>
    </section>
  )
}
