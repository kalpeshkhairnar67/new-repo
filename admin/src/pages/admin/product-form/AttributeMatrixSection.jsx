import React from 'react'
import { Card, Btn } from '../../../components/ui'
import { Icon } from '../../../components/admin'

export function AttributeMatrixSection({
  er,
  variantAttributesLoadError,
  variantAttributeConfigError,
  f,
  canManageVariantAttributes,
  variantAttributesLoading,
  variantAttributes,
  variantAttributeKey,
  deleteVariantAttribute,
  newVariantAttribute,
  setNewVariantAttribute,
  addVariantAttribute,
  selectedAttributeIds,
  setSelectedAttributeIds,
  attributeOptions,
  updateAttributeOption,
  setAttributeOptionsFor,
  pickAttributeOptionImage,
  addAttributeOption,
  generateVariantCombinations,
  inp,
  assetUrl = x => x
}) {
  const [showAddGroup, setShowAddGroup] = React.useState(false)

  React.useEffect(() => {
    const allKeys = variantAttributes.map(variantAttributeKey)
    if (allKeys.length && allKeys.some(k => !selectedAttributeIds.includes(k))) {
      setSelectedAttributeIds(allKeys)
    }
  }, [variantAttributes])

  return (
    <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="mb-1 text-base font-semibold text-gray-900">
            8. Custom variant option groups
          </div>
          <p className="text-xs text-gray-500">
            Add option groups (like Size, Shade, or Finish) and their values, then click Generate combinations.
          </p>
        </div>
        {f.sub && canManageVariantAttributes && (
          <Btn type="button" onClick={() => setShowAddGroup(s => !s)}>
            {showAddGroup ? 'Close' : '+ Add group'}
          </Btn>
        )}
      </div>

      {er.attributes && <p className="mb-2 text-sm text-red-600">{er.attributes}</p>}
      {variantAttributesLoadError && <p role="alert" className="mb-2 text-sm text-red-600">{variantAttributesLoadError}</p>}
      {variantAttributeConfigError && <p role="alert" className="mb-2 text-sm text-red-600">{variantAttributeConfigError}</p>}

      {f.sub && canManageVariantAttributes && showAddGroup && (
        <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-gray-50/60 p-3.5">
          <label className="flex-1 min-w-[180px] text-xs font-medium text-gray-700">
            New option group
            <input
              className={`${inp} mt-1 bg-white`}
              placeholder="e.g. Size, Shade, Finish"
              value={newVariantAttribute.attributeName}
              onChange={e => setNewVariantAttribute(current => ({ ...current, attributeName: e.target.value }))}
            />
          </label>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-gray-700">Type</span>
            <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setNewVariantAttribute(current => ({ ...current, inputType: 'SELECT' }))}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${newVariantAttribute.inputType !== 'COLOR' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Text / Options
              </button>
              <button
                type="button"
                onClick={() => setNewVariantAttribute(current => ({ ...current, inputType: 'COLOR' }))}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${newVariantAttribute.inputType === 'COLOR' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Color / Swatch
              </button>
            </div>
          </div>
          <Btn
            type="button"
            onClick={() => {
              addVariantAttribute()
              setShowAddGroup(false)
            }}
          >
            Save group
          </Btn>
        </div>
      )}

      {variantAttributesLoading ? (
        <p className="text-sm text-gray-500">Loading option groups…</p>
      ) : (
        <div className="space-y-5">
          {variantAttributes.map(attribute => {
            const key = variantAttributeKey(attribute)
            const options = attributeOptions[key] || [{
              optionValue: '',
              optionLabel: '',
              colorCode: '',
              imageUrl: '',
              imageFile: null,
              imagePreview: '',
              active: true,
            }]

            return (
              <div key={key} className="rounded-xl border border-gray-200 bg-gray-50/60 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-gray-900">{attribute.attributeName}</h3>
                    <span className="rounded-full bg-gray-200/80 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                      {options.length} {attribute.attributeName.toLowerCase()}(s)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {attribute.inputType === 'COLOR' && (
                      <Btn type="button" variant="s" onClick={() => addAttributeOption(key)}>
                        + Add {attribute.attributeName.toLowerCase()}
                      </Btn>
                    )}
                    {canManageVariantAttributes && (
                      <button
                        type="button"
                        onClick={() => deleteVariantAttribute(attribute)}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Remove group
                      </button>
                    )}
                  </div>
                </div>

                {attribute.inputType !== 'COLOR' ? (
                  <div className="flex flex-wrap gap-2.5">
                    {options.map((option, index) => (
                      <div key={index} className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 shadow-sm">
                        <span className="text-xs font-semibold text-gray-400">#{index + 1}</span>
                        <input
                          aria-label={`${attribute.attributeName} ${index + 1}`}
                          value={option.optionValue}
                          onChange={e => updateAttributeOption(key, index, 'optionValue', e.target.value)}
                          placeholder="e.g. 4g"
                          className="w-24 text-sm font-medium text-gray-900 outline-none placeholder:font-normal placeholder:text-gray-400"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${attribute.attributeName} ${index + 1}`}
                          disabled={options.length === 1 && !option.optionValue}
                          onClick={() => setAttributeOptionsFor(key, options.filter((_, i) => i !== index))}
                          className="rounded p-0.5 text-gray-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                        >
                          <span className="text-xs font-bold leading-none">✕</span>
                        </button>
                      </div>
                    ))}
                    <Btn type="button" variant="s" onClick={() => addAttributeOption(key)}>
                      + Add {attribute.attributeName.toLowerCase()}
                    </Btn>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
                        <tr>
                          <th className="px-3 py-2 w-10">#</th>
                          <th className="px-3 py-2">{attribute.attributeName} Name *</th>
                          <th className="px-3 py-2">Swatch Color</th>
                          <th className="px-3 py-2">Optional Image</th>
                          <th className="px-3 py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {options.map((option, index) => (
                          <tr key={index}>
                            <td className="px-3 py-2.5 font-semibold text-gray-400">{index + 1}</td>
                            <td className="px-3 py-2.5">
                              <input
                                aria-label={`${attribute.attributeName} name ${index + 1}`}
                                className={`${inp} min-w-[140px]`}
                                placeholder="e.g. Red, Rose Pink"
                                value={option.optionValue}
                                onChange={e => updateAttributeOption(key, index, 'optionValue', e.target.value)}
                              />
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <input
                                  aria-label={`Color palette for ${option.optionValue || 'option'}`}
                                  type="color"
                                  className="h-8 w-10 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
                                  value={/^#[0-9a-f]{6}$/i.test(option.colorCode) ? option.colorCode : '#ffffff'}
                                  onChange={e => updateAttributeOption(key, index, 'colorCode', e.target.value)}
                                />
                                <input
                                  className={`${inp} w-24 font-mono text-xs`}
                                  placeholder="#ffffff"
                                  value={option.colorCode}
                                  onChange={e => updateAttributeOption(key, index, 'colorCode', e.target.value)}
                                />
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="max-w-[170px] text-xs"
                                  onChange={e => {
                                    pickAttributeOptionImage(key, index, e.target.files?.[0])
                                    e.target.value = ''
                                  }}
                                />
                                {(option.imagePreview || option.imageUrl) && (
                                  <img
                                    src={option.imagePreview || assetUrl(option.imageUrl)}
                                    alt={`${option.optionValue} swatch`}
                                    className="h-8 w-8 rounded border border-gray-200 object-cover"
                                  />
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                disabled={options.length === 1 && !option.optionValue}
                                onClick={() => setAttributeOptionsFor(key, options.filter((_, i) => i !== index))}
                                className="font-medium text-red-600 hover:underline disabled:opacity-30"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )
          })}

          <Btn type="button" onClick={generateVariantCombinations}>
            Generate combinations
          </Btn>
        </div>
      )}
    </Card>
  )
}
