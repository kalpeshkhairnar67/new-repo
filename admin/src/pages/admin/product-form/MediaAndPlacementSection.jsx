import React from 'react'
import { Card } from '../../../components/ui'
import { Icon } from '../../../components/admin'

export function MediaAndPlacementSection({
  f,
  setF,
  pick,
  galleryPreviews = [],
  existingImages = [],
  setExistingImages,
  setImageFiles,
  setPreviewImage,
  isNew,
  er,
  assetUrl = x => x
}) {
  return (
          <Card className="rounded-2xl border border-gray-200 p-5 shadow-sm">
            <div className="mb-1 font-semibold text-gray-900">
              Product media
            </div>
            <p className="mb-4 text-xs text-gray-500">
              Use clear product photography. JPG, PNG or WEBP · up to 5 MB per image.
            </p>

            <label className="block rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-4 text-center transition hover:border-primary/60 hover:bg-pink-50/30">
              <span className="block text-sm font-semibold text-gray-800">
                Main product image {isNew ? '*' : '(optional)'}
              </span>
              <span className="mt-1 block text-xs text-gray-500">
                Choose the cover image shown in product listings
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={pick('img')}
                className="mt-3 block w-full text-xs"
              />
            </label>

            {er.img && (
              <div className="mt-1 text-xs text-red-600">{er.img}</div>
            )}

            {f.img && (
              <button
                type="button"
                onClick={() => setPreviewImage({ src: assetUrl(f.img), label: 'Main product image' })}
                className="mt-3 block w-full overflow-hidden rounded-xl border bg-white p-2 text-left"
              >
                <img
                  src={assetUrl(f.img)}
                  alt="Main product preview"
                  className="h-52 w-full rounded-lg object-contain"
                />
                <span className="mt-2 block text-xs font-medium text-gray-600">
                  Click to preview
                </span>
              </button>
            )}

            <label className="mt-5 block text-sm font-semibold text-gray-800">
              Gallery images <span className="font-normal text-gray-400">(multiple)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={pick('back')}
                multiple
                className="mt-2 block w-full rounded-lg border border-gray-200 bg-white p-2 text-xs"
              />
            </label>

            {er.back && (
              <div className="mt-1 text-xs text-red-600">{er.back}</div>
            )}

            {(galleryPreviews.length > 0 || existingImages.length > 0) && (
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Image gallery
                  </span>
                  <span className="text-xs text-gray-400">
                    {galleryPreviews.length + existingImages.length} images
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {existingImages.map((image, index) => (
                    <div key={image.id || image.imageUrl} className="relative">
                      <button
                        type="button"
                        onClick={() => setPreviewImage({
                          src: assetUrl(image.imageUrl),
                          label: image.imageLabel || `Saved image ${index + 1}`,
                          index,
                          source: 'saved',
                        })}
                        className="block w-full overflow-hidden rounded-lg border-2 border-transparent bg-gray-50 hover:border-primary focus:border-primary"
                      >
                        <img
                          src={assetUrl(image.imageUrl)}
                          alt={image.imageLabel || 'Saved product'}
                          className="h-24 w-full object-cover"
                        />
                      </button>

                      <button
                        type="button"
                        aria-label="Remove saved image"
                        onClick={() => {
                          setExistingImages(x => x.filter(item => item.id !== image.id && item.imageUrl !== image.imageUrl))

                          if (image.imageType === 'MAIN') {
                            setF(x => ({ ...x, img: '' }))
                            setImageFiles(x => ({ ...x, img: null }))
                          }
                        }}
                        className="absolute right-1 top-1 rounded-full bg-white/95 px-2 py-1 text-xs font-bold text-red-600 shadow"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  {galleryPreviews.map((src, index) => (
                    <button
                      type="button"
                      key={`${src}-${index}`}
                      onClick={() => setPreviewImage({
                        src,
                        label: `New gallery image ${index + 1}`,
                        index,
                        source: 'new',
                      })}
                      className="overflow-hidden rounded-lg border-2 border-transparent bg-gray-50 hover:border-primary focus:border-primary"
                    >
                      <img
                        src={assetUrl(src)}
                        alt={`New gallery image ${index + 1}`}
                        className="h-24 w-full object-cover"
                      />
                    </button>
                  ))}
                </div>

                <p className="mt-2 text-xs text-gray-400">
                  Select any thumbnail to open the full gallery preview.
                </p>
              </div>
            )}
          </Card>
  )
}
