import {useEffect, useRef, useState} from 'react'
export function Count({to, suffix = ''}) {
  const [n, setN] = useState(0)
  const r = useRef()
  useEffect(() => {
    let raf, s
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      o.disconnect()
      const step = t => {
        s = s ?? t
        const p = Math.min((t - s) / 1400, 1)
        setN(Math.round(to * p))
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    })
    o.observe(r.current)
    return () => {
      o.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to])
  return (
    <span ref={r}>
      {n.toLocaleString()}
      {suffix}
    </span>
  )
}
