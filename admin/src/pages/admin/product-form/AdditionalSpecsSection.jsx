import React from 'react'
import { Card, Btn } from '../../../components/ui'

export function AdditionalSpecsSection({ f, setF, inp }) {
  return (
          <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
            <div className="mb-1 text-base font-semibold text-gray-900">
              5. Additional specifications
            </div>
            <p className="mb-4 text-xs text-gray-500">
              Add other product attributes not covered by the dedicated fields.
            </p>

            <div className="space-y-2">
              {f.specs.map((spec, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    className={inp}
                    placeholder="Specification name"
                    value={spec.name}
                    onChange={e => setF(x => ({
                      ...x,
                      specs: x.specs.map((s, j) => j === i ? { ...s, name: e.target.value } : s),
                    }))}
                  />
                  <input
                    className={inp}
                    placeholder="Value"
                    value={spec.value}
                    onChange={e => setF(x => ({
                      ...x,
                      specs: x.specs.map((s, j) => j === i ? { ...s, value: e.target.value } : s),
                    }))}
                  />
                  <button
                    type="button"
                    className="text-sm text-red-600 disabled:opacity-30"
                    disabled={f.specs.length === 1}
                    onClick={() => setF(x => ({
                      ...x,
                      specs: x.specs.filter((_, j) => j !== i),
                    }))}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <Btn
              type="button"
              variant="s"
              className="mt-3"
              onClick={() => setF(x => ({
                ...x,
                specs: [...x.specs, { name: '', value: '' }],
              }))}
            >
              + Add specification
            </Btn>
          </Card>
  )
}
