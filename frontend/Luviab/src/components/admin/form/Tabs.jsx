export const Tabs = ({tabs, value, onChange}) => (
  <div className="mb-4 flex flex-wrap gap-2">
    {tabs.map(([k, l, c]) => (
      <button
        key={k}
        type="button"
        onClick={() => onChange(k)}
        className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${value === k ? 'border-primary bg-primary text-white shadow' : 'border-gray-200 bg-white text-gray-600 hover:border-primary hover:text-primary'}`}
      >
        {l}
        {c != null && (
          <span
            className={`ml-1.5 rounded-full px-1.5 text-xs ${value === k ? 'bg-white/25' : 'bg-gray-100 text-gray-500'}`}
          >
            {c}
          </span>
        )}
      </button>
    ))}
  </div>
)
