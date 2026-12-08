import {Icon} from './Icon'
import {useEffect, useState} from 'react'
export function LiveClock() {
  const [n, setN] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setN(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="rounded-xl border bg-white px-4 py-2.5 text-sm font-medium shadow-sm">
      <div className="flex items-center gap-2">
        <Icon n="calendar" className="h-4 w-4 text-primary" />
        {n.toLocaleDateString('en-GB')}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <Icon n="clock" className="h-4 w-4 text-primary" />
        {n.toLocaleTimeString('en-IN')}
      </div>
    </div>
  )
}
