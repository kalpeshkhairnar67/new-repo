import {Icon} from './Icon'
export const T = {
  pink: ['border-pink-200 hover:border-primary', 'bg-pink-100 text-primary', 'text-primary'],
  amber: [
    'border-amber-200 hover:border-amber-400',
    'bg-amber-100 text-amber-600',
    'text-amber-600',
  ],
  blue: ['border-blue-200 hover:border-blue-400', 'bg-blue-100 text-blue-600', 'text-blue-600'],
  red: ['border-red-200 hover:border-red-400', 'bg-red-100 text-red-500', 'text-red-500'],
  green: [
    'border-emerald-200 hover:border-emerald-400',
    'bg-emerald-100 text-emerald-600',
    'text-emerald-600',
  ],
  purple: [
    'border-purple-200 hover:border-purple-400',
    'bg-purple-100 text-purple-600',
    'text-purple-600',
  ],
}

export const KPI = ({icon, tone = 'pink', value, label, active, onClick}) => {
  const [b, i, v] = T[tone]
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={!!active}
      className={`group flex flex-col items-center rounded-2xl border-2 bg-white px-3 py-5 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active ? '-translate-y-1 border-primary shadow-lg ring-2 ring-primary/25' : b}`}
    >
      <span className={`flex h-12 w-12 items-center justify-center rounded-full ${i}`}>
        <Icon n={icon} />
      </span>
      <span className={`mt-3 text-3xl font-bold ${v}`}>{value}</span>
      <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
        {label}
      </span>
      <span
        className={`mt-2 text-xs font-medium text-primary transition ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}
      >
        {active ? 'Showing below \u2193' : 'Show details \u2193'}
      </span>
    </button>
  )
}
