import React from 'react'
import { Card, Field } from '../../../components/ui'

export function InventoryAndStatusSection({
  variantMode,
  useVariantAttributes,
  f,
  set,
  setF,
  er,
  editing
}) {
  const variantStockTotal = (f?.rows || []).reduce((sum, r) => sum + (Number(r.stock) || 0), 0)
  return (
          <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
            <div className="mb-1 text-base font-semibold text-gray-900">
              {variantMode
                ? (useVariantAttributes ? '10. Inventory and product status' : '9. Inventory and product status')
                : '8. Inventory and product status'}
            </div>
            <p className="mb-4 text-xs text-gray-500">
              Manage available quantity and whether customers can see and purchase this product.
            </p>

            {!variantMode ? (
              <>
                <Field
                  label="Units in stock *"
                  inputMode="numeric"
                  value={f.stock}
                  onChange={set('stock')}
                  error={er.stock}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Buyers see “Only N left” when 5 or fewer units remain.
                </p>
              </>
            ) : (
              <div className="text-xs text-gray-500">
                <p>Stock is entered for each variant above.</p>
                <p className="mt-1">
                  Total stock across variants:{' '}
                  <strong className="text-gray-800">{variantStockTotal}</strong>
                </p>
              </div>
            )}

            {editing && (
              <div className="mt-4 rounded-xl border border-gray-200 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">
                      Inventory availability
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Temporarily mark this product out of stock without deleting its saved inventory quantity.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(f.outOfStock)}
                    onClick={() => setF(x => ({ ...x, outOfStock: !x.outOfStock }))}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${f.outOfStock ? 'bg-red-600' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${f.outOfStock ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                </div>

                <div className={`mt-2 text-xs font-medium ${f.outOfStock ? 'text-red-600' : 'text-emerald-700'}`}>
                  {f.outOfStock
                    ? 'Marked out of stock — buyers cannot purchase it.'
                    : 'In stock status — actual inventory quantity will be used.'}
                </div>

                {f.outOfStock && (
                  <p className="mt-1 text-xs text-gray-500">
                    The saved inventory count is retained. Switch this off to allow purchases again.
                  </p>
                )}
              </div>
            )}

            {editing && (
              <div className="mt-3 rounded-xl border border-gray-200 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">
                      Product visibility
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Enable or disable this product on the storefront.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(f.active)}
                    onClick={() => setF(x => ({ ...x, active: !x.active }))}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${f.active ? 'bg-emerald-600' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${f.active ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                </div>

                <div className={`mt-2 text-xs font-medium ${f.active ? 'text-emerald-700' : 'text-gray-600'}`}>
                  {f.active
                    ? 'Enabled — visible on the storefront, subject to stock.'
                    : 'Disabled — hidden/unavailable on the storefront.'}
                </div>
              </div>
            )}
          </Card>
  )
}
