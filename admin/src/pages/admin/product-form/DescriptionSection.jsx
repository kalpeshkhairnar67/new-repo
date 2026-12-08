import React from 'react'
import { Card, Field } from '../../../components/ui'

export function DescriptionSection({ f, set, er }) {
  return (
    <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-1 text-base font-semibold text-gray-900">
        2. Product description
      </div>

      <p className="mb-4 text-xs text-gray-500">
        Add a short overview followed by the full product description.
      </p>

      <Field
        label="About this item"
        as="textarea"
        rows={2}
        value={f.about || ''}
        onChange={set('about')}
        error={er.about}
      />

      <Field
        label="Description *"
        as="textarea"
        rows={4}
        value={f.desc || ''}
        onChange={set('desc')}
        error={er.desc}
      />
    </Card>
  )
}