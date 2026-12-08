import {SvgIcon} from '../../components/SvgIcon'
import {PageWrap} from '../../components/PageWrap'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'
import {getActivePromotionsApi} from '../../services/promotionService'
import {copyTextToClipboard} from '../../utils/clipboard'

export function OfferStrip() {
  const {notify} = useAuth()
  const [i, setI] = useState(0)
  const [offers, setOffers] = useState([])
  useEffect(() => {
    let active = true
    getActivePromotionsApi()
      .then(items => {
        if (!active) return
        setOffers(
          (Array.isArray(items) ? items : [])
            .map(promotion => ({
              code: promotion.couponCode || '',
              text:
                promotion.message ||
                promotion.title ||
                (promotion.couponCode
                  ? `Use code ${promotion.couponCode}`
                  : ''),
            }))
            .filter(offer => offer.text || offer.code),
        )
      })
      .catch(error => {
        console.error('Unable to load active offers.', error)
      })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (!offers.length) return undefined
    const timer = setInterval(() => setI(x => (x + 1) % offers.length), 4000)
    return () => clearInterval(timer)
  }, [offers.length])
  if (!offers.length) return null
  const {code, text} = offers[i % offers.length]
  const move = d => setI((i + d + offers.length) % offers.length)
  const copy = async () => {
    try {
      await copyTextToClipboard(code)
      notify(`Code ${code} copied`)
    } catch (error) {
      console.error('Unable to copy coupon code.', error)
      notify('Could not copy the coupon code. Please copy it manually.')
    }
  }
  return (
    <PageWrap>
      <div className="relative flex items-center rounded-2xl border-2 border-pink-300 bg-white px-12 py-4 shadow-sm">
        <button aria-label="Previous offer" onClick={() => move(-1)} className="absolute left-2 flex h-8 w-8 items-center justify-center rounded-full border text-primary">&#8249;</button>
        <div key={i} className="fade-up flex flex-1 flex-col items-center justify-center gap-3 text-center sm:flex-row sm:text-left">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pink-100 text-primary"><SvgIcon d="M20 12l-8 8-9-9V4h7zM8 8h.01" className="h-5 w-5" /></span>
          <div className="flex-1 text-sm font-bold text-[#2a1245] sm:text-lg">{text}</div>
          {code && <button type="button" aria-label={`Copy coupon ${code}`} onClick={copy} className="shrink-0 cursor-pointer rounded-lg border-2 border-dashed border-primary px-4 py-1.5 text-sm font-bold tracking-wider text-primary">{code} <span className="ml-1 text-xs font-medium text-gray-500">Copy</span></button>}
        </div>
        <button aria-label="Next offer" onClick={() => move(1)} className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-full border text-primary">&#8250;</button>
      </div>
    </PageWrap>
  )
}
