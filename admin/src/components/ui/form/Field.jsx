export const Field = ({label, as: T = 'input', children, error, ...p}) => (
  <label className="mb-3 block">
    <span className="text-sm font-medium">{label}</span>
    <T
      aria-invalid={!!error}
      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${error ? 'border-red-400 focus:ring-red-200' : 'border-gray-300 focus:ring-primary/40'}`}
      {...p}
    >
      {children}
    </T>
    {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
  </label>
)
