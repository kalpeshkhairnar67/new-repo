import { useEffect, useState } from 'react'
import { Promo } from './Promo'
import { Reveal } from '../../components/Reveal'
import { api } from '../../api'
const asset = v => v?.startsWith('/') ? `${window.location.origin}${v}` : v
export function Festive() { const [campaign, setCampaign] = useState(null); useEffect(() => { api('/api/store/homepage-campaign').then(setCampaign).catch(() => setCampaign(null)) }, []); if (!campaign?.active || !campaign.cards?.length) return null; return <section className="bg-[#f6e7c9]"><div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10"><Reveal><div className="mb-6 flex items-center justify-center gap-3 text-center"><span className="animate-twinkle text-xl text-secondary">✦</span><h2 className="font-serif text-2xl font-bold tracking-wide text-[#8c1d4f] sm:text-3xl">{campaign.title}</h2><span className="animate-twinkle text-xl text-secondary">✦</span></div></Reveal><div className="grid gap-5 md:grid-cols-3">{campaign.cards.map((c, i) => <Reveal key={c.id || i} delay={i * 120}><Promo img={asset(c.image_url)} t={c.title} s={c.subtitle} to={`/products?campaignCard=${c.id}`} tag={c.badge_text} /></Reveal>)}</div></div></section> }
