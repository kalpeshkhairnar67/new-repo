import {Icon} from './Icon'
import {useEffect, useRef} from 'react'
export function CardDetail({title, sub, onClose, children}) {
  const ref = useRef()
  useEffect(() => {
    ref.current && ref.current.scrollIntoView({behavior: 'smooth', block: 'nearest'})
  }, [title])
  return (
    <section
      ref={ref}
      aria-label={title}
      className="mb-6 scroll-mt-24 rounded-2xl border border-primary/25 bg-white p-5 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#2a1245]">{title}</h2>
          {sub && <p className="text-sm text-gray-500">{sub}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close table"
          className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <Icon n="x" className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[26rem] overflow-y-auto">{children}</div>
    </section>
  )
}
