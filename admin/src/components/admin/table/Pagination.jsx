export function Pagination({
  page = 0,
  totalPages = 1,
  totalElements,
  onPageChange,
  disabled = false,
}) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1)
  const current = Math.max(0, Math.min(page, safeTotalPages - 1))

  const getPages = () => {
    if (safeTotalPages <= 7) {
      return Array.from({ length: safeTotalPages }, (_, i) => i)
    }
    const pages = new Set([0, safeTotalPages - 1, current - 1, current, current + 1])
    const sorted = [...pages].filter(p => p >= 0 && p < safeTotalPages).sort((a, b) => a - b)
    const result = []
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
        result.push('ellipsis-' + i)
      }
      result.push(sorted[i])
    }
    return result
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm">
      <div className="text-xs text-gray-500">
        Page <span className="font-semibold text-gray-800">{current + 1}</span> of{' '}
        <span className="font-semibold text-gray-800">{safeTotalPages}</span>
        {typeof totalElements === 'number' ? ` · ${totalElements} total` : ''}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled || current <= 0}
          onClick={() => onPageChange?.(current - 1)}
          aria-label="Previous page"
          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          &lt;
        </button>

        {getPages().map(p =>
          typeof p === 'string' ? (
            <span key={p} className="px-2 text-xs text-gray-400">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              disabled={disabled}
              onClick={() => onPageChange?.(p)}
              className={`min-w-[32px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                p === current
                  ? 'border-primary bg-primary text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {p + 1}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={disabled || current >= safeTotalPages - 1}
          onClick={() => onPageChange?.(current + 1)}
          aria-label="Next page"
          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          &gt;
        </button>
      </div>
    </div>
  )
}
