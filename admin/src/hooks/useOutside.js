import {useEffect} from 'react'
export function useOutside(ref, fn, on) {
  useEffect(() => {
    if (!on) return
    const h = e => {
      if (ref.current && !ref.current.contains(e.target)) fn()
    }
    const k = e => e.key === 'Escape' && fn()
    document.addEventListener('mousedown', h)
    document.addEventListener('keydown', k)
    return () => {
      document.removeEventListener('mousedown', h)
      document.removeEventListener('keydown', k)
    }
  }, [on])
}
