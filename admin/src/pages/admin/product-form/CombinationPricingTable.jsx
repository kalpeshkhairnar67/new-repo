import React from 'react'
import { Card, Btn, Field } from '../../../components/ui'
import { Icon } from '../../../components/admin'

export function CombinationPricingTable({
  useVariantAttributes,
  hasGeneratedCombinations,
  variantsGenerated,
  f,
  setF,
  subvariantValues,
  setRow,
  er,
  inp,
  assetUrl
}) {
  const rowErr = (i, key) => er?.rows?.[i]?.[key]
  const [showBulk, setShowBulk] = React.useState(false)
  const [bulk, setBulk] = React.useState({ old: '', price: '', stock: '' })

  const applyBulk = () => {
    setF(current => ({
      ...current,
      rows: current.rows.map(row => ({
        ...row,
        ...(bulk.old !== '' ? { old: bulk.old } : {}),
        ...(bulk.price !== '' ? { price: bulk.price } : {}),
        ...(bulk.stock !== '' ? { stock: bulk.stock } : {}),
      })),
    }))
    setShowBulk(false)
  }

  return (
    <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="text-base font-semibold text-gray-900">
          {useVariantAttributes ? '9. Combination pricing and inventory *' : '8. Variant pricing and inventory *'}
        </div>
        {f.rows.length > 1 && (
          <Btn
            type="button"
            variant="s"
            onClick={() => setShowBulk(s => !s)}
            className="!px-3 !py-1.5 !text-xs"
          >
            {showBulk ? 'Close bulk fill' : '+ Fill values'}
          </Btn>
        )}
      </div>
      <p className="mb-3 text-xs text-gray-500">
        Each combination has its own SKU, selling price, MRP and stock. Choose one as the default.
      </p>
      {useVariantAttributes && hasGeneratedCombinations && !variantsGenerated && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Showing the last generated combinations. Generate again to include your latest size or subvariant changes.
        </p>
      )}

      {f.rows.length > 1 && showBulk && (
        <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-pink-200 bg-pink-50/40 p-3.5">
          <div className="text-xs font-semibold text-gray-800 w-full sm:w-auto sm:self-center">
            Fill all {f.rows.length} rows:
          </div>
          <div className="flex flex-wrap items-end gap-2.5">
            <div>
              <span className="block text-[11px] font-medium text-gray-600 mb-1">MRP</span>
              <input
                inputMode="numeric"
                placeholder="e.g. 999"
                value={bulk.old}
                onChange={e => setBulk(b => ({ ...b, old: e.target.value }))}
                className={`${inp} w-24 bg-white`}
              />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-gray-600 mb-1">Selling price</span>
              <input
                inputMode="numeric"
                placeholder="e.g. 799"
                value={bulk.price}
                onChange={e => setBulk(b => ({ ...b, price: e.target.value }))}
                className={`${inp} w-24 bg-white`}
              />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-gray-600 mb-1">Stock</span>
              <input
                inputMode="numeric"
                placeholder="e.g. 50"
                value={bulk.stock}
                onChange={e => setBulk(b => ({ ...b, stock: e.target.value }))}
                className={`${inp} w-24 bg-white`}
              />
            </div>
            <Btn type="button" onClick={applyBulk} className="!px-3.5 !py-2 !text-xs">
              Apply to all
            </Btn>
          </div>
        </div>
      )}

      {/* Clean Structured Matrix Table Header */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-semibold uppercase text-gray-500">
            <tr>
              <th className="px-3.5 py-3 min-w-[200px]">Variant / Combination</th>
              <th className="px-3 py-3 min-w-[140px]">SKU</th>
              <th className="px-3 py-3 w-28">MRP *</th>
              <th className="px-3 py-3 w-28">Selling Price *</th>
              <th className="px-3 py-3 w-24">Stock *</th>
              <th className="px-2 py-3 w-16 text-center">Default</th>
              <th className="px-3 py-3 w-16 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {f.rows.map((r, i) => (
              <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    {useVariantAttributes && (() => {
                      const shadeName = (r.optionValues || [])[1]?.optionValue
                      const shade = (subvariantValues || []).find(value =>
                        value.optionValue.trim().toLowerCase() === String(shadeName || '').toLowerCase())
                      if (!shade) return null
                      return shade.imagePreview || shade.imageUrl ? (
                        <img
                          src={shade.imagePreview || assetUrl(shade.imageUrl)}
                          alt={`${shade.optionValue} swatch`}
                          className="h-7 w-7 shrink-0 rounded border border-gray-200 object-cover"
                        />
                      ) : (
                        <span
                          aria-label={`${shade.optionValue} color`}
                          className="h-7 w-7 shrink-0 rounded border border-gray-200 shadow-inner"
                          style={{ backgroundColor: shade.colorCode || '#ffffff' }}
                        />
                      )
                    })()}
                    <div className="min-w-0 flex-1">
                      <input
                        aria-label={`Variant ${i + 1}`}
                        placeholder={useVariantAttributes ? 'e.g. 4g / Pink' : 'e.g. 4g'}
                        value={r.l}
                        onChange={e => setRow(i, 'l', e.target.value)}
                        className={`${inp} !py-1 text-xs font-medium ${rowErr(i, 'l') ? 'border-red-500' : ''}`}
                      />
                      {rowErr(i, 'l') && (
                        <span className="block text-[10px] text-red-600 mt-0.5">{rowErr(i, 'l')}</span>
                      )}
                    </div>
                  </div>
                </td>

                <td className="px-3 py-2.5">
                  <input
                    aria-label={`SKU ${i + 1}`}
                    placeholder="Auto if blank"
                    value={r.sku || ''}
                    onChange={e => setRow(i, 'sku', e.target.value)}
                    className={`${inp} !py-1 text-xs font-mono`}
                  />
                </td>

                <td className="px-3 py-2.5">
                  <input
                    aria-label={`MRP ${i + 1}`}
                    inputMode="numeric"
                    placeholder="MRP"
                    value={r.old}
                    onChange={e => setRow(i, 'old', e.target.value)}
                    className={`${inp} !py-1 text-xs ${rowErr(i, 'old') ? 'border-red-500' : ''}`}
                  />
                  {rowErr(i, 'old') && (
                    <span className="block text-[10px] text-red-600 mt-0.5">{rowErr(i, 'old')}</span>
                  )}
                </td>

                <td className="px-3 py-2.5">
                  <input
                    aria-label={`Price ${i + 1}`}
                    inputMode="numeric"
                    placeholder="Price"
                    value={r.price}
                    onChange={e => setRow(i, 'price', e.target.value)}
                    className={`${inp} !py-1 text-xs font-semibold text-gray-900 ${rowErr(i, 'price') ? 'border-red-500' : ''}`}
                  />
                  {rowErr(i, 'price') && (
                    <span className="block text-[10px] text-red-600 mt-0.5">{rowErr(i, 'price')}</span>
                  )}
                </td>

                <td className="px-3 py-2.5">
                  <input
                    aria-label={`Stock ${i + 1}`}
                    inputMode="numeric"
                    placeholder="0"
                    value={r.stock ?? '0'}
                    onChange={e => setRow(i, 'stock', e.target.value)}
                    className={`${inp} !py-1 text-xs ${rowErr(i, 'stock') ? 'border-red-500' : ''}`}
                  />
                  {rowErr(i, 'stock') && (
                    <span className="block text-[10px] text-red-600 mt-0.5">{rowErr(i, 'stock')}</span>
                  )}
                </td>

                <td className="px-2 py-2.5 text-center">
                  <input
                    type="radio"
                    name="def"
                    checked={f.def === i}
                    onChange={() => setF({ ...f, def: i })}
                    className="h-4 w-4 text-primary cursor-pointer"
                    title="Set as default variant"
                  />
                </td>

                <td className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    aria-label={`Remove variant ${i + 1}`}
                    disabled={f.rows.length === 1}
                    onClick={() => setF({
                      ...f,
                      rows: f.rows.filter((_, j) => j !== i),
                      def: f.def >= f.rows.length - 1 ? 0 : f.def,
                    })}
                    className="font-medium text-xs text-red-600 hover:underline disabled:opacity-30 disabled:no-underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {f.rows.length < 8 && !useVariantAttributes && (
        <Btn
          type="button"
          variant="s"
          onClick={() => setF({
            ...f,
            rows: [...f.rows, { l: '', price: '', old: '', stock: '0', optionValues: [] }],
          })}
          className="mt-3"
        >
          + Add variant
        </Btn>
      )}
    </Card>
  )
}
