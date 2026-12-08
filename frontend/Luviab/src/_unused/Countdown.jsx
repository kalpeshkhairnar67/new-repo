import {useEffect, useState} from 'react'
export function Countdown({endAt}) {
  const end = endAt ? new Date(endAt).getTime() : NaN
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!Number.isFinite(end)) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [end])
  if (!Number.isFinite(end)) return null
  const s = Math.max(0, Math.floor((end - now) / 1000))
  const parts = [
    ['Days', Math.floor(s / 86400)],
    ['Hours', Math.floor((s % 86400) / 3600)],
    ['Mins', Math.floor((s % 3600) / 60)],
    ['Secs', s % 60],
  ]
  return (
    <div className="mt-2 flex justify-center gap-2 sm:gap-3">
      {parts.map(([l, v]) => (
        <div key={l} className="w-16 rounded-xl bg-white py-2 text-center shadow">
          <div className="text-2xl font-bold tabular-nums text-primary">
            {String(v).padStart(2, '0')}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-gray-500">{l}</div>
        </div>
      ))}
    </div>
  )
}
