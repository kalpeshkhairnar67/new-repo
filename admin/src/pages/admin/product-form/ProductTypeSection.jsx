import React from 'react'
import { Card, Field } from '../../../components/ui'

export function ProductTypeSection({
  variantMode,
  useVariantAttributes,
  selectProductType,
  simpleSku,
  setSimpleSku,
  simpleMrp,
  setSimpleMrp,
  simplePrice,
  setSimplePrice,
  er
}) {
  return (
    <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-1 text-base font-semibold text-gray-900">
        7. Product type and pricing *
      </div>
      <p className="mb-3 text-xs text-gray-500">
        Choose a simple product with one price and stock count, or a product with separately priced variants.
      </p>

      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => selectProductType('simple')}
          className={`rounded-xl border p-3 text-left text-sm ${!variantMode ? 'border-primary bg-pink-50' : 'border-gray-200'}`}
        >
          <span className="block font-semibold">Simple product</span>
          <span className="mt-1 block text-xs text-gray-500">One SKU, price and stock quantity</span>
        </button>
        <button
          type="button"
          onClick={() => selectProductType('variants')}
          className={`rounded-xl border p-3 text-left text-sm ${variantMode && !useVariantAttributes ? 'border-primary bg-pink-50' : 'border-gray-200'}`}
        >
          <span className="block font-semibold">Product with variants</span>
          <span className="mt-1 block text-xs text-gray-500">Enter each size and its price manually</span>
        </button>
        <button
          type="button"
          onClick={() => selectProductType('variantOptions')}
          className={`rounded-xl border p-3 text-left text-sm ${variantMode && useVariantAttributes ? 'border-primary bg-pink-50' : 'border-gray-200'}`}
        >
          <span className="block font-semibold">Product with variants and subvariants</span>
          <span className="block font-semibold">Product with sizes and shades</span>
          <span className="mt-1 block text-xs text-gray-500">Choose sizes and shades, generate combinations, then price each one</span>
        </button>
      </div>

      {variantMode && !useVariantAttributes && (
        <p className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
          Add a row for each size. Choose the third option above if each size also has shades or other options.
        </p>
      )}
      {variantMode && useVariantAttributes && (
        <p className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
          Enter sizes and subvariant names, then generate combinations. Price, SKU and stock fields appear afterward.
          Enter sizes and shades, then generate combinations. Price, SKU and stock fields appear afterward.
        </p>
      )}

      {!variantMode && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Field
            label="Product SKU (optional)"
            value={simpleSku}
            onChange={e => setSimpleSku(e.target.value)}
            error={er.simpleSku}
            placeholder="Leave blank to auto-generate"
          />
          <Field
            label="MRP *"
            type="number"
            value={simpleMrp}
            onChange={e => setSimpleMrp(e.target.value)}
            error={er.simpleMrp}
            placeholder="Maximum retail price"
          />
          <Field
            label="Selling price *"
            type="number"
            value={simplePrice}
            onChange={e => setSimplePrice(e.target.value)}
            error={er.simplePrice}
            placeholder="Selling price"
          />
        </div>
      )}
    </Card>
  )
}
