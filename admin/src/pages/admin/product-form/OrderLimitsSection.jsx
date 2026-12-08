import React from 'react'
import { Card, Field } from '../../../components/ui'

export function OrderLimitsSection({ f, set, er }) {
  return (
          <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
            <div className="mb-1 text-base font-semibold text-gray-900">
              3. Order limits
            </div>
            <p className="mb-4 text-xs text-gray-500">
              Set purchase quantity limits separately for customers and merchants.
            </p>

            <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field
                label="Customer min qty"
                type="number"
                value={f.customerMinLimit}
                onChange={set('customerMinLimit')}
                placeholder="e.g. 1"
              />
              <Field
                label="Customer max qty"
                type="number"
                value={f.customerMaxLimit}
                onChange={set('customerMaxLimit')}
                placeholder="e.g. 5"
              />
              <Field
                label="Merchant min qty"
                type="number"
                value={f.merchantMinLimit}
                onChange={set('merchantMinLimit')}
                placeholder="e.g. 10"
              />
              <Field
                label="Merchant max qty"
                type="number"
                value={f.merchantMaxLimit}
                onChange={set('merchantMaxLimit')}
                placeholder="e.g. 100 (optional)"
              />
            </div>
          </Card>
  )
}
