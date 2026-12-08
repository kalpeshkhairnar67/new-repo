
import React from 'react'
import { Card, Field } from '../../../components/ui'

export function DeliveryAndReturnsSection({ f, set, setF, er, inp }) {
  return (
    <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-1 text-base font-semibold text-gray-900">
        4. Delivery and returns
      </div>

      <p className="mb-4 text-xs text-gray-500">
        Configure delivery charges, COD, return and replacement eligibility.
      </p>

      <div className="grid gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-3 sm:grid-cols-2">

        {/* Free Delivery */}
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-gray-800">
              Free delivery
            </span>
            <span className="mt-0.5 block text-xs text-gray-500">
              No delivery charge for this product
            </span>
          </span>

          <span className="relative inline-flex shrink-0 items-center">
            <input
              type="checkbox"
              checked={Boolean(f.freeDelivery)}
              onChange={e =>
                setF({ ...f, freeDelivery: e.target.checked })
              }
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
            <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
          </span>
        </label>

        {/* Returns */}
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-gray-800">
                Returns accepted
              </span>
              <span className="mt-0.5 block text-xs text-gray-500">
                Allow customers to return this item
              </span>
            </span>

            <span className="relative inline-flex shrink-0 items-center">
              <input
                type="checkbox"
                checked={Boolean(f.returnable)}
                onChange={e =>
                  setF({ ...f, returnable: e.target.checked })
                }
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
              <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
          </label>

          {f.returnable && (
            <div className="mt-3 flex items-center gap-2 border-t pt-3">
              <input
                type="number"
                min="1"
                max="90"
                value={f.returnWindowDays ?? 7}
                onChange={set('returnWindowDays')}
                className="w-20 rounded-lg border border-gray-300 px-2.5 py-2 text-sm"
                placeholder="7"
              />
              <span className="text-xs text-gray-500">
                days return window
              </span>
            </div>
          )}
        </div>

        {/* Replacement */}
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-gray-800">
                Replacement available
              </span>
              <span className="mt-0.5 block text-xs text-gray-500">
                Allow customers to request a replacement
              </span>
            </span>

            <span className="relative inline-flex shrink-0 items-center">
              <input
                type="checkbox"
                checked={Boolean(f.replaceable)}
                onChange={e =>
                  setF({ ...f, replaceable: e.target.checked })
                }
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
              <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
          </label>

          {f.replaceable && (
            <div className="mt-3 flex items-center gap-2 border-t pt-3">
              <input
                type="number"
                min="1"
                max="90"
                value={f.replacementWindowDays ?? 7}
                onChange={set('replacementWindowDays')}
                className="w-20 rounded-lg border border-gray-300 px-2.5 py-2 text-sm"
                placeholder="7"
              />
              <span className="text-xs text-gray-500">
                days replacement window
              </span>
            </div>
          )}
        </div>

        {/* Cash on Delivery */}
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <label className="flex w-full cursor-pointer items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-gray-800">
                Cash on Delivery
              </span>
              <span className="mt-0.5 block text-xs text-gray-500">
                Allow customers to pay when their order is delivered.
              </span>
            </span>

            <span className="relative inline-flex shrink-0 items-center">
              <input
                type="checkbox"
                checked={Boolean(f.codAvailable)}
                onChange={e =>
                  setF(x => ({
                    ...x,
                    codAvailable: e.target.checked,
                  }))
                }
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
              <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
          </label>
        </div>

      </div>
    </Card>
  )
}
  