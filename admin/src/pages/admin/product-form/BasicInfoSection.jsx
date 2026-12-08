import React from 'react'
import { Card, Field } from '../../../components/ui'

export function BasicInfoSection({
  f,
  set,
  setF,
  er,
  categoryLoaded,
  categories,
  categoryLoadError,
  subcategories,
  subcategoriesLoading,
  subcategoryLoadError,
  setUseVariantAttributes,
  setSelectedAttributeIds,
  setAttributeOptions,
}) {
  return (
    <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-1 text-base font-semibold text-gray-900">
        1. Basic product information
      </div>
      <p className="mb-4 text-xs text-gray-500">
        Enter the product name and select its category.
      </p>

      <Field
        label="Product name *"
        value={f.name}
        onChange={set('name')}
        error={er.name}
        placeholder="Enter product name"
      />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          label="Category *"
          as="select"
          value={f.cat}
          disabled={!categoryLoaded}
          onChange={e => {
            setF(current => ({
              ...current,
              cat: e.target.value,
              sub: '',
              rows: current.rows.map(row => ({ ...row, optionValues: [] })),
            }))
            setUseVariantAttributes(false)
            setSelectedAttributeIds([])
            setAttributeOptions({})
          }}
          error={er.cat}
        >
          <option value="">Select category</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Field>
        {categoryLoadError && <p role="alert" className="text-sm text-red-600">{categoryLoadError}</p>}

        <Field
          label="Subcategory"
          as="select"
          value={f.sub}
          error={er.sub}
          disabled={!f.cat || subcategoriesLoading || Boolean(subcategoryLoadError)}
          onChange={e => {
            const nextSub = e.target.value
            const subObj = subcategories.find(s => String(s.id) === String(nextSub))
            const isVariantType = /makeup|lipstick|foundation|blush|eyeshadow|concealer/i.test(subObj?.name || '')
            setF(current => ({
              ...current,
              sub: nextSub,
              rows: current.rows.map(row => ({ ...row, optionValues: [] })),
            }))
            setUseVariantAttributes(isVariantType)
            setSelectedAttributeIds([])
            setAttributeOptions({})
          }}
        >
          <option value="">Select subcategory</option>
          {subcategories.map(subcategory => (
            <option key={subcategory.id} value={subcategory.id}>
              {subcategory.name}
            </option>
          ))}
        </Field>
        {subcategoryLoadError && <p role="alert" className="text-sm text-red-600">{subcategoryLoadError}</p>}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          label="Suitable for"
          value={f.suitableFor}
          onChange={set('suitableFor')}
          placeholder="e.g. All skin types"
        />
        <Field
          label="Shelf life (months)"
          type="number"
          value={f.shelfLifeMonths}
          onChange={set('shelfLifeMonths')}
          placeholder="e.g. 24"
        />
        <Field
          label="Country of origin"
          value={f.countryOfOrigin}
          onChange={set('countryOfOrigin')}
          placeholder="e.g. India"
        />
      </div>
    </Card>
  )
}
