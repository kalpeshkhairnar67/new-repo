export const Chip = ({on, l, v, sub, onClick}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    tabIndex={onClick ? 0 : -1}
    className={`rounded-xl border-2 p-3 text-left transition ${!onClick ? 'cursor-default border-gray-200' : on ? 'border-primary bg-pink-50' : 'border-gray-200 hover:border-primary/50'}`}
  >
    <div className="text-xs font-semibold text-gray-500">{l}</div>
    <div className="text-xl font-bold text-primary">{v}</div>
    {sub && <div className="text-xs text-gray-500">{sub}</div>}
  </button>
)
