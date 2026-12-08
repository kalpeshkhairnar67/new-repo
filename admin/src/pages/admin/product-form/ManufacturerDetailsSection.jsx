import React from 'react'
import { Card, Field } from '../../../components/ui'

export function ManufacturerDetailsSection({ f, set, er }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-1 text-base font-semibold text-gray-900">
        6. Ingredients, manufacturer and package details
      </div>
      <p className="mb-4 text-xs text-gray-500">
        Add the product label information customers commonly look for.
      </p>

      <Field
        label="Ingredients"
        as="textarea"
        rows={4}
        value={f.ingredients}
        onChange={set('ingredients')}
        placeholder="List ingredients as printed on the product packaging"
      />

      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field
          label="Manufactured by"
          value={f.manufacturedBy}
          onChange={set('manufacturedBy')}
          placeholder="Manufacturer / company name"
        />
        <Field
          label="Marketed by"
          value={f.marketedBy}
          onChange={set('marketedBy')}
          placeholder="Brand owner / marketer"
        />
        <Field
          label="Manufacturing place"
          value={f.manufacturingPlace}
          onChange={set('manufacturingPlace')}
          placeholder="City, state, country"
        />
        <Field
          label="HSN code"
          value={f.hsnCode}
          onChange={set('hsnCode')}
          placeholder="Optional HSN code"
        />
      </div>

      <div className="mt-2 border-t pt-4">
        <div className="mb-3 text-sm font-medium text-gray-800">
          Package dimensions & weight
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field
            label="Length"
            type="number"
            value={f.productLength}
            onChange={set('productLength')}
            placeholder="0"
          />
          <Field
            label="Width"
            type="number"
            value={f.productWidth}
            onChange={set('productWidth')}
            placeholder="0"
          />
          <Field
            label="Height"
            type="number"
            value={f.productHeight}
            onChange={set('productHeight')}
            placeholder="0"
          />
          <Field
            label="Dimension unit"
            as="select"
            value={f.dimensionUnit}
            onChange={set('dimensionUnit')}
          >
            <option value="cm">cm</option>
            <option value="mm">mm</option>
            <option value="in">in</option>
          </Field>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-xs">
          <Field
            label="Package weight"
            type="number"
            value={f.productWeight}
            onChange={set('productWeight')}
            placeholder="0"
          />
          <Field
            label="Weight unit"
            as="select"
            value={f.weightUnit}
            onChange={set('weightUnit')}
          >
            <option value="g">Grams (g)</option>
            <option value="kg">Kilograms (kg)</option>
          </Field>
        </div>
      </div>
    </Card>
  )
}
