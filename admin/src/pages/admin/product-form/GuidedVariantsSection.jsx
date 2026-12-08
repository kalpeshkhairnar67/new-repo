import React, { useEffect, useState } from 'react'
import { Card, Btn } from '../../../components/ui'
import { Icon } from '../../../components/admin'
import { getShadePresetsApi } from '../../../services/categoryService'

const PRESET_TAGS = ['ALL', 'LIP', 'FACE', 'EYE', 'NAIL']

const FINISH_PRESETS = [
  'Matte',
  'Velvet Matte',
  'Dewy / Luminous',
  'Satin',
  'Glossy',
  'Creamy',
  'Shimmer',
  'Natural',
  'Sheer',
  'Waterproof',
]

const inferPresetTag = subName => {
  const s = String(subName || '').toLowerCase()
  if (/lip/.test(s)) return 'LIP'
  if (/foundation|concealer|compact|blush/.test(s)) return 'FACE'
  if (/eye|kajal|mascara/.test(s)) return 'EYE'
  if (/nail/.test(s)) return 'NAIL'
  return 'ALL'
}

const SIZE_UNITS = ['ml', 'g', 'kg', 'l', 'pcs', 'unit']

const parseSizeParts = (raw, fallbackUnit = 'ml') => {
  const str = String(raw || '').trim()
  if (!str) return { num: '', unit: fallbackUnit }
  const match = str.match(/^(\d*(?:\.\d+)?)\s*([a-zA-Z]+)?$/)
  if (!match) return { num: str, unit: fallbackUnit }
  const num = match[1] || ''
  const unitRaw = (match[2] || '').toLowerCase()
  const normalized = unitRaw === 'gm' ? 'g' : unitRaw
  const unit = SIZE_UNITS.includes(normalized) ? normalized : fallbackUnit
  return { num, unit }
}

export function GuidedVariantsSection({
  er,
  variantAttributesLoadError,
  variantAttributesLoading,
  sizeValues,
  updateSizeValue,
  removeSizeValue,
  addSizeValue,
  subvariantValues,
  updateSubvariantValue,
  removeSubvariantValue,
  pickSubvariantImage,
  addSubvariantValue,
  generateSubvariantCombinations,
  variantsGenerated,
  f,
  inp,
  setGuidedVariantMode,
  supportsFinish = false,
  selectedSubcategoryName = '',
  addPresetShades,
  finishValues = [''],
  updateFinishValue,
  removeFinishValue,
  addFinishValue,
  assetUrl = x => x
}) {
  const [sizeUnits, setSizeUnits] = useState({})
  const [pickerOpen, setPickerOpen] = useState(false)
  const [presets, setPresets] = useState([])
  const [loadingPresets, setLoadingPresets] = useState(false)
  const [presetTag, setPresetTag] = useState('ALL')
  const [selectedIds, setSelectedIds] = useState([])

  useEffect(() => {
    setPresetTag(inferPresetTag(selectedSubcategoryName))
  }, [selectedSubcategoryName])

  const openShadePicker = async () => {
    setPickerOpen(true)
    setSelectedIds([])
    if (presets.length) return
    try {
      setLoadingPresets(true)
      const data = await getShadePresetsApi()
      setPresets(Array.isArray(data) ? data : [])
    } catch {
      setPresets([])
    } finally {
      setLoadingPresets(false)
    }
  }

  const togglePreset = id => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  const filteredPresets = presetTag === 'ALL'
    ? presets
    : presets.filter(p => String(p.categoryTag || '').toUpperCase() === presetTag)

  const existingShadeNames = new Set(
    subvariantValues.map(v => String(v.optionValue || '').trim().toLowerCase()).filter(Boolean)
  )

  const handleApplyPresets = () => {
    const chosen = presets.filter(p => selectedIds.includes(p.id))
    addPresetShades?.(chosen)
    setPickerOpen(false)
    setSelectedIds([])
  }

  return (
    <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-base font-semibold text-gray-900">
        <span>8. Enter sizes and shades</span>
        {setGuidedVariantMode && (
          <Btn
            type="button"
            onClick={() => setGuidedVariantMode(false)}
            className="!px-3 !py-1.5 !text-xs"
          >
            + Custom option groups
          </Btn>
        )}
      </div>
      <p className="mb-4 text-xs text-gray-500">
        Enter sizes such as 4g and 8g, then subvariants such as Red and Pink. Color and image are shared by that subvariant across sizes.
      </p>

      {er.attributes && <p role="alert" className="mb-3 text-sm text-red-600">{er.attributes}</p>}
      {variantAttributesLoadError && (
        <p role="alert" className="mb-3 text-sm text-red-600">{variantAttributesLoadError}</p>
      )}
      {variantAttributesLoading && (
        <p className="mb-3 text-sm text-gray-500">Loading this subcategory’s options…</p>
      )}

      {/* Sizes section as full-width clean tag/pill builder */}
      <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50/60 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Sizes</h3>
            <p className="text-xs text-gray-500">Define all net weights or volume units (e.g. 4g, 8g, 50ml).</p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gray-600 border border-gray-200 shadow-2xs">
            {sizeValues.length} size(s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sizeValues.map((value, index) => {
            const { num, unit } = parseSizeParts(value, sizeUnits[index] || 'ml')
            return (
              <div
                key={index}
                className="group flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 shadow-2xs hover:border-primary/50 transition"
              >
                <span className="text-[11px] font-bold text-gray-400">#{index + 1}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="w-16 text-sm font-medium text-gray-800 placeholder-gray-400 focus:outline-none"
                  aria-label={`Size ${index + 1} quantity`}
                  placeholder="e.g. 15"
                  value={num}
                  onChange={e => {
                    const nextNum = e.target.value
                    updateSizeValue(index, nextNum ? `${nextNum}${unit}` : '')
                  }}
                />
                <select
                  aria-label={`Size ${index + 1} unit`}
                  className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-xs font-semibold text-gray-700 focus:border-primary focus:outline-none"
                  value={unit}
                  onChange={e => {
                    const nextUnit = e.target.value
                    setSizeUnits(prev => ({ ...prev, [index]: nextUnit }))
                    if (num) {
                      updateSizeValue(index, `${num}${nextUnit}`)
                    }
                  }}
                >
                  {SIZE_UNITS.map(u => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="ml-1 flex h-4 w-4 items-center justify-center rounded-full text-xs font-bold text-gray-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Remove size ${index + 1}`}
                  onClick={() => removeSizeValue(index)}
                  title="Remove size"
                >
                  ✕
                </button>
              </div>
            )
          })}
          <button
            type="button"
            onClick={addSizeValue}
            className="flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-primary hover:border-primary hover:bg-pink-50/50 transition"
          >
            + Add size
          </button>
        </div>
      </div>

      {/* Shades Table View */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">Shades</h3>
            <p className="text-xs text-gray-500">
              Configure each shade name, swatch color, and optional shade photo.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <span className="whitespace-nowrap rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-600 shadow-2xs">
              {subvariantValues.length} shade(s)
            </span>
            {addPresetShades && (
              <Btn type="button" className="!px-3 !py-1.5 !text-xs whitespace-nowrap" onClick={openShadePicker}>
                Choose shades
              </Btn>
            )}
            <Btn type="button" className="!px-3 !py-1.5 !text-xs whitespace-nowrap" onClick={addSubvariantValue}>
              + Add shade
            </Btn>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-gray-50/40 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                <th className="py-2.5 px-4 w-12 text-center">#</th>
                <th className="py-2.5 px-4 min-w-[180px]">Shade Name *</th>
                <th className="py-2.5 px-4 min-w-[160px]">Swatch Color</th>
                <th className="py-2.5 px-4 min-w-[240px]">Optional Shade Image</th>
                <th className="py-2.5 px-4 w-16 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {subvariantValues.map((shade, index) => (
                <tr key={index} className="hover:bg-pink-50/30 transition">
                  <td className="py-3 px-4 text-center text-xs font-mono text-gray-400">
                    {index + 1}
                  </td>
                  <td className="py-3 px-4">
                    <input
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                      aria-label={`Shade ${index + 1}`}
                      placeholder="e.g. Red, Rose Pink"
                      value={shade.optionValue}
                      onChange={e => updateSubvariantValue(index, 'optionValue', e.target.value)}
                    />
                  </td>
                  <td className="py-3 px-4">
                    {(() => {
                      const hasPhoto = Boolean(shade.imagePreview || shade.imageUrl)
                      return (
                        <div className={`flex items-center gap-2 ${hasPhoto ? 'opacity-40 pointer-events-none' : ''}`}>
                          <input
                            type="color"
                            disabled={hasPhoto}
                            aria-label={`Color for ${shade.optionValue || `subvariant ${index + 1}`}`}
                            className="h-8 w-9 shrink-0 cursor-pointer rounded border border-gray-300 bg-white p-0.5 shadow-2xs disabled:cursor-not-allowed"
                            value={/^#[0-9a-f]{6}$/i.test(shade.colorCode) ? shade.colorCode : '#ffffff'}
                            onChange={e => updateSubvariantValue(index, 'colorCode', e.target.value)}
                          />
                          <input
                            type="text"
                            disabled={hasPhoto}
                            maxLength={7}
                            placeholder={hasPhoto ? 'Photo used' : '#ffffff'}
                            className="w-24 rounded border border-gray-300 bg-white px-2 py-1 text-xs font-mono uppercase text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary disabled:bg-gray-100 disabled:cursor-not-allowed"
                            value={shade.colorCode || ''}
                            onChange={e => {
                              let val = e.target.value.trim()
                              if (val && !val.startsWith('#')) val = `#${val}`
                              updateSubvariantValue(index, 'colorCode', val)
                            }}
                          />
                        </div>
                      )
                    })()}
                  </td>
                  <td className="py-3 px-4">
                    {(() => {
                      const hasImg = Boolean(shade.imagePreview || shade.imageUrl)
                      const displayName =
                        shade.imageFileName ||
                        (shade.imageUrl ? shade.imageUrl.split('/').pop() : '')
                      return (
                        <div className="flex items-center gap-2">
                          {hasImg ? (
                            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 shadow-2xs max-w-[260px]">
                              <img
                                src={shade.imagePreview || assetUrl(shade.imageUrl)}
                                alt={`${shade.optionValue || 'Shade'} swatch`}
                                className="h-8 w-8 rounded-full border border-white object-cover shadow-2xs shrink-0"
                              />
                              <span
                                className="text-xs font-medium text-gray-700 truncate max-w-[150px]"
                                title={displayName}
                              >
                                {displayName || 'Shade photo'}
                              </span>
                              <button
                                type="button"
                                className="ml-auto text-xs font-bold text-red-500 hover:text-red-700 p-0.5"
                                title="Remove image"
                                onClick={() => {
                                  updateSubvariantValue(index, 'imageUrl', '')
                                  updateSubvariantValue(index, 'imageFile', null)
                                  updateSubvariantValue(index, 'imageFileName', '')
                                  updateSubvariantValue(index, 'imagePreview', '')
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <span className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-2xs hover:bg-gray-50 hover:border-gray-400">
                                Choose photo
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={e => {
                                  pickSubvariantImage(index, e.target.files?.[0])
                                  e.target.value = ''
                                }}
                              />
                              <span className="text-xs text-gray-400">No photo chosen</span>
                            </label>
                          )}
                        </div>
                      )
                    })()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      className="text-xs font-semibold text-red-600 hover:text-red-800 hover:underline"
                      aria-label={`Remove subvariant ${index + 1}`}
                      onClick={() => removeSubvariantValue(index)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {!subvariantValues.length && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-gray-500">
                    No shades added yet. Click "+ Add shade" to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* <div className="border-t border-gray-100 p-3 bg-gray-50/30 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={addSubvariantValue}
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                  >
                    + Add another shade
                  </button>
                </div> */}
      </div>

      {supportsFinish && (
        <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50/60 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Finishes</h3>
              <p className="text-xs text-gray-500">Click a preset or add custom finishes (e.g. Matte, Dewy, Satin).</p>
            </div>
            <Btn type="button" className="!px-3 !py-1.5 !text-xs whitespace-nowrap" onClick={addFinishValue}>
              + Add finish
            </Btn>
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {FINISH_PRESETS.map(preset => {
              const idx = finishValues.findIndex(v => String(v || '').trim().toLowerCase() === preset.toLowerCase())
              const active = idx !== -1
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    if (active) {
                      removeFinishValue(idx)
                      return
                    }
                    const emptyIdx = finishValues.findIndex(v => !String(v || '').trim())
                    if (emptyIdx !== -1) {
                      updateFinishValue(emptyIdx, preset)
                    } else {
                      addFinishValue()
                      updateFinishValue(finishValues.length, preset)
                    }
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${active
                      ? 'border-primary bg-primary text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary'
                    }`}
                >
                  {active ? `✓ ${preset}` : `+ ${preset}`}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {finishValues.map((value, index) => (
              <div key={index} className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 shadow-sm">
                <input
                  aria-label={`Finish ${index + 1}`}
                  value={value}
                  onChange={e => updateFinishValue(index, e.target.value)}
                  placeholder="e.g. Matte"
                  className="w-24 text-sm font-medium text-gray-900 outline-none placeholder:font-normal placeholder:text-gray-400"
                />
                <button
                  type="button"
                  aria-label={`Remove finish ${index + 1}`}
                  disabled={finishValues.length === 1 && !value}
                  onClick={() => removeFinishValue(index)}
                  className="rounded p-0.5 text-gray-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                >
                  <span className="text-xs font-bold leading-none">✕</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Btn
        type="button"
        className="mt-4"
        onClick={generateSubvariantCombinations}
        disabled={variantAttributesLoading || !f.sub}
      >
        Generate combinations
      </Btn>
      {variantsGenerated && (
        <p className="mt-2 text-xs text-gray-500">
          Combinations appear below. Remove any size/shade combination you do not sell.
        </p>
      )}

      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">Choose Preset Shades</h3>
                <p className="text-xs text-gray-500">Select shades to add with their hex swatch colors.</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg p-1.5 text-sm font-bold text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-gray-100 bg-gray-50/60 px-5 py-3">
              {PRESET_TAGS.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setPresetTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${presetTag === tag
                      ? 'bg-primary text-white'
                      : 'border border-gray-200 bg-white text-gray-600 hover:border-primary hover:text-primary'
                    }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="max-h-80 overflow-y-auto p-5">
              {loadingPresets ? (
                <p className="py-8 text-center text-sm text-gray-500">Loading shade presets...</p>
              ) : filteredPresets.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  No shade presets found.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {filteredPresets.map(preset => {
                    const alreadyAdded = existingShadeNames.has(String(preset.shadeName || '').trim().toLowerCase())
                    const selected = selectedIds.includes(preset.id)
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => togglePreset(preset.id)}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${alreadyAdded
                            ? 'cursor-not-allowed border-gray-100 bg-gray-50 opacity-50'
                            : selected
                              ? 'border-primary bg-pink-50/60 ring-1 ring-primary'
                              : 'border-gray-200 bg-white hover:border-primary/50'
                          }`}
                      >
                        <span
                          className="h-6 w-6 shrink-0 rounded-full border border-gray-200 shadow-2xs"
                          style={{ backgroundColor: preset.hexCode }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-gray-900">{preset.shadeName}</div>
                          <div className="text-[10px] font-mono text-gray-400">
                            {alreadyAdded ? 'Already added' : preset.hexCode}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/60 px-5 py-3.5">
              <span className="text-xs text-gray-500">
                {selectedIds.length} shade(s) selected
              </span>
              <div className="flex gap-2">
                <Btn type="button" variant="s" onClick={() => setPickerOpen(false)}>
                  Cancel
                </Btn>
                <Btn type="button" disabled={selectedIds.length === 0} onClick={handleApplyPresets}>
                  Add Selected ({selectedIds.length})
                </Btn>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
