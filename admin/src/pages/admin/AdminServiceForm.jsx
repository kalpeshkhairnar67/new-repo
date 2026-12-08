
import {Btn, Card, Img, Field} from '../../components/ui'
import {Icon, PageHead} from '../../components/admin'
import {Link, useNavigate, useParams} from 'react-router-dom'
import {
  createServiceApi,
  getServiceByIdApi,
  updateServiceApi,
  uploadServiceImageApi,
} from '../../services/serviceService'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'

const INITIAL_FORM = {
  name: '',
  category: '',
  shortDescription: '',
  description: '',
  price: '',
  pricingType: 'FIXED',
  duration: '',
  inclusions: '',
  preparationInstructions: '',
  bookingInstructions: '',
  imageUrl: '',
  gallery: [],
  status: 'ACTIVE',
}

export function AdminServiceForm() {
  const {id} = useParams()
  const isNew = !id || id === 'new'
  const {notify} = useAuth()
  const go = useNavigate()

  const [f, setF] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(!isNew)
  const [busy, setBusy] = useState(false)
  const [er, setEr] = useState({})

  const [mainImageFile, setMainImageFile] = useState(null)
  const [mainImagePreview, setMainImagePreview] = useState('')
  const [mainImageName, setMainImageName] = useState('')

  const [galleryFiles, setGalleryFiles] = useState([])
  const [galleryPreviews, setGalleryPreviews] = useState([])
  const [galleryNames, setGalleryNames] = useState([])

  useEffect(() => {
    if (!isNew) {
      const loadService = async () => {
        try {
          setLoading(true)
          const service = await getServiceByIdApi(id)

          if (service) {
            setF({
              name: service.name || '',
              category: service.category || '',
              shortDescription: service.shortDescription || '',
              description: service.description || '',
              price: String(service.price ?? ''),
              pricingType: service.pricingType || 'FIXED',
              duration: service.duration
                ? String(service.duration)
                : '',
              inclusions: Array.isArray(service.inclusions)
                ? service.inclusions.join('\n')
                : service.inclusions || '',
              preparationInstructions:
                service.preparationInstructions || '',
              bookingInstructions: service.bookingInstructions || '',
              imageUrl: service.imageUrl || '',
              gallery: Array.isArray(service.gallery)
                ? service.gallery
                : service.gallery
                  ? [service.gallery]
                  : [],
              status: service.status || 'ACTIVE',
            })
          }
        } catch (err) {
          notify?.(
            err.message || 'Could not load service details',
            'error'
          )
        } finally {
          setLoading(false)
        }
      }

      loadService()
    }
  }, [id, isNew])

  useEffect(() => {
    return () => {
      if (mainImagePreview) {
        URL.revokeObjectURL(mainImagePreview)
      }

      galleryPreviews.forEach(url => URL.revokeObjectURL(url))
    }
  }, [mainImagePreview, galleryPreviews])

  const set = key => e => {
    setF(prev => ({
      ...prev,
      [key]: e.target.value,
    }))

    if (er[key]) {
      setEr(prev => ({
        ...prev,
        [key]: '',
      }))
    }
  }

  const validateImage = file => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      throw new Error('Only JPG, PNG or WEBP images are allowed')
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be under 5 MB')
    }
  }

  // Select main image and show local preview.
  // No backend upload happens here.
  const pickMainImage = e => {
    const file = e.target.files?.[0]
    e.target.value = ''

    if (!file) return

    try {
      validateImage(file)

      setMainImageFile(file)
      setMainImagePreview(URL.createObjectURL(file))
      setMainImageName(file.name)

      setEr(prev => ({
        ...prev,
        imageUrl: '',
      }))
    } catch (err) {
      setEr(prev => ({
        ...prev,
        imageUrl: err.message,
      }))
    }
  }

  // Select gallery images and show local previews.
  // No backend upload happens here.
  const pickGalleryImages = e => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''

    if (!files.length) return

    try {
      files.forEach(validateImage)

      setGalleryFiles(prev => [...prev, ...files])

      setGalleryPreviews(prev => [
        ...prev,
        ...files.map(file => URL.createObjectURL(file)),
      ])

      setGalleryNames(prev => [
        ...prev,
        ...files.map(file => file.name),
      ])
    } catch (err) {
      notify?.(err.message, 'error')
    }
  }

  const removeGalleryImage = index => {
    setGalleryFiles(prev =>
      prev.filter((_, i) => i !== index)
    )

    setGalleryPreviews(prev => {
      const url = prev[index]

      if (url) URL.revokeObjectURL(url)

      return prev.filter((_, i) => i !== index)
    })

    setGalleryNames(prev =>
      prev.filter((_, i) => i !== index)
    )
  }

  const removeExistingGalleryImage = index => {
    setF(prev => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index),
    }))
  }

  const submit = async e => {
    e.preventDefault()

    const errors = {}

    if (!f.name.trim()) {
      errors.name = 'Service name is required'
    }

    if (!f.category.trim()) {
      errors.category = 'Service category is required'
    }

    if (!f.shortDescription.trim()) {
      errors.shortDescription = 'Short description is required'
    }

    if (!f.description.trim()) {
      errors.description = 'Service description is required'
    }

    if (
      f.price === '' ||
      isNaN(Number(f.price)) ||
      Number(f.price) < 0
    ) {
      errors.price = 'Enter a valid non-negative price'
    }

    if (
      f.duration &&
      (!Number.isInteger(Number(f.duration)) ||
        Number(f.duration) <= 0)
    ) {
      errors.duration = 'Enter duration in minutes'
    }

    setEr(errors)

    if (Object.keys(errors).length) return

    try {
      setBusy(true)

      // Upload the main image only when the form is submitted.
      let uploadedMainImage = f.imageUrl || null

      if (mainImageFile) {
        const result = await uploadServiceImageApi(mainImageFile)

        if (!result?.url) {
          throw new Error('Main image upload failed')
        }

        uploadedMainImage = result.url
      }

      // Start with existing gallery images.
      const uploadedGallery = [...f.gallery]

      // Upload newly selected gallery images only on submit.
      for (const file of galleryFiles) {
        const result = await uploadServiceImageApi(file)

        if (!result?.url) {
          throw new Error(
            `Gallery image upload failed: ${file.name}`
          )
        }

        uploadedGallery.push(result.url)
      }

      const payload = {
        name: f.name.trim(),
        category: f.category.trim(),
        shortDescription: f.shortDescription.trim(),
        description: f.description.trim(),
        price: Number(f.price),
        pricingType: f.pricingType,
        duration: f.duration
          ? Number(f.duration)
          : null,
        inclusions: f.inclusions
          .split('\n')
          .map(x => x.trim())
          .filter(Boolean),
        preparationInstructions:
          f.preparationInstructions.trim() || null,
        bookingInstructions:
          f.bookingInstructions.trim() || null,
        imageUrl: uploadedMainImage,
        gallery: uploadedGallery,
        status: f.status,
      }

      if (isNew) {
        await createServiceApi(payload)
        notify?.('Service created successfully', 'success')
      } else {
        await updateServiceApi(id, payload)
        notify?.('Service updated successfully', 'success')
      }

      go('/admin/services')
    } catch (err) {
      notify?.(
        err.message || 'Could not save service',
        'error'
      )
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <Card className="p-12 text-center text-sm text-gray-500">
        <div className="mb-2 inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <div>Loading service details...</div>
      </Card>
    )
  }

  const category = f.category || 'Category'

  return (
    <div>
        
      <PageHead
        icon="briefcase"
        title={isNew ? 'Add Service' : `Edit: ${f.name || 'Service'}`}
        sub={
          isNew
            ? 'Create a new service for your public catalogue'
            : 'Update service information, pricing and availability'
        }
        right={
          <Link
            to="/admin/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 transition hover:text-primary"
          >
            <Icon n="back" className="h-4 w-4" />
            Back to Services
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <form
            onSubmit={submit}
            noValidate
            className="space-y-6"
          >
            {/* BASIC INFORMATION */}
            <Card className="space-y-5 rounded-2xl p-6 shadow-sm">
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Basic Information
              </h2>

              <Field
                label="Service Name *"
                placeholder="Enter service name"
                value={f.name}
                onChange={set('name')}
                error={er.name}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Service Category *"
                  placeholder="Enter service category"
                  value={f.category}
                  onChange={set('category')}
                  error={er.category}
                />

                <Field
                  label="Short Description *"
                  placeholder="A short introduction to this service"
                  value={f.shortDescription}
                  onChange={set('shortDescription')}
                  error={er.shortDescription}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Full Service Description *
                </label>

                <textarea
                  rows={5}
                  value={f.description}
                  onChange={set('description')}
                  placeholder="Explain the service, its benefits and what customers can expect..."
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm shadow-sm focus:border-primary focus:outline-none"
                />

                {er.description && (
                  <p className="mt-1 text-xs text-red-600">
                    {er.description}
                  </p>
                )}
              </div>
            </Card>

            {/* PRICING AND DURATION */}
            <Card className="space-y-5 rounded-2xl p-6 shadow-sm">
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Pricing & Duration
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  type="number"
                  label="Price (₹) *"
                  placeholder="8500"
                  min="0"
                  value={f.price}
                  onChange={set('price')}
                  error={er.price}
                />

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Pricing Type
                  </label>

                  <select
                    value={f.pricingType}
                    onChange={set('pricingType')}
                    className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-primary focus:outline-none"
                  >
                    <option value="FIXED">Fixed Price</option>
                    <option value="STARTING_FROM">
                      Starting From
                    </option>
                    <option value="QUOTE">Custom Quote</option>
                  </select>
                </div>

                <Field
                  type="number"
                  label="Duration (Minutes)"
                  placeholder="e.g. 120"
                  min="1"
                  value={f.duration}
                  onChange={set('duration')}
                  error={er.duration}
                />
              </div>

              <p className="text-xs text-gray-500">
                Choose Fixed Price for a set amount, Starting From
                for variable pricing, or Custom Quote when the price
                depends on customer requirements.
              </p>
            </Card>

            {/* SERVICE DETAILS */}
            <Card className="space-y-5 rounded-2xl p-6 shadow-sm">
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Service Details
              </h2>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  What's Included?
                </label>

                <textarea
                  rows={4}
                  value={f.inclusions}
                  onChange={set('inclusions')}
                  placeholder={'Enter one inclusion per line\nExample:\nProfessional makeup application\nPremium products\nFalse eyelashes'}
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm shadow-sm focus:border-primary focus:outline-none"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Enter each inclusion on a separate line.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Preparation Instructions
                </label>

                <textarea
                  rows={3}
                  value={f.preparationInstructions}
                  onChange={set('preparationInstructions')}
                  placeholder="Tell customers how to prepare before their appointment..."
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm shadow-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Booking Instructions
                </label>

                <textarea
                  rows={3}
                  value={f.bookingInstructions}
                  onChange={set('bookingInstructions')}
                  placeholder="Add booking requirements, advance notice or other important information..."
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm shadow-sm focus:border-primary focus:outline-none"
                />
              </div>
            </Card>

            {/* IMAGE UPLOADS */}
            <Card className="space-y-5 rounded-2xl p-6 shadow-sm">
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Upload Images
              </h2>

              {/* MAIN IMAGE */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Main Service Image
                </label>

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={pickMainImage}
                  disabled={busy}
                  className="block w-full rounded-xl border border-gray-300 bg-white p-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-pink-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-primary"
                />

                {mainImageName && (
                  <p className="text-xs text-gray-600">
                    Selected file: {mainImageName}
                  </p>
                )}

                {(mainImagePreview || f.imageUrl) && (
                  <div className="h-36 w-52 overflow-hidden rounded-xl border border-gray-200">
                    <Img
                      src={mainImagePreview || f.imageUrl}
                      alt="Selected main image"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                {er.imageUrl && (
                  <p className="text-xs text-red-600">
                    {er.imageUrl}
                  </p>
                )}
              </div>

              <div className="border-t border-gray-100" />

              {/* GALLERY IMAGES */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Gallery Images
                </label>

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={pickGalleryImages}
                  disabled={busy}
                  className="block w-full rounded-xl border border-gray-300 bg-white p-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-pink-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-primary"
                />

                {f.gallery.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-gray-600">
                      Existing gallery images
                    </p>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {f.gallery.map((url, index) => (
                        <div
                          key={`${url}-${index}`}
                          className="space-y-1"
                        >
                          <div className="h-24 overflow-hidden rounded-lg border border-gray-200">
                            <Img
                              src={url}
                              alt={`Gallery image ${index + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              removeExistingGalleryImage(index)
                            }
                            className="text-xs font-medium text-red-600 hover:text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {galleryPreviews.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-gray-600">
                      Newly selected images
                    </p>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {galleryPreviews.map((url, index) => (
                        <div
                          key={`${galleryNames[index]}-${index}`}
                          className="space-y-1"
                        >
                          <div className="h-24 overflow-hidden rounded-lg border border-gray-200">
                            <Img
                              src={url}
                              alt={galleryNames[index]}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <p className="truncate text-xs text-gray-600">
                            {galleryNames[index]}
                          </p>

                          <button
                            type="button"
                            onClick={() => removeGalleryImage(index)}
                            className="text-xs font-medium text-red-600 hover:text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <p className="text-xs text-gray-500">
                JPG, PNG or WEBP images. Maximum 5 MB per image.
                Images will be uploaded when you save the service.
              </p>
            </Card>

            {/* AVAILABILITY - SEPARATE CARD */}
            <Card className="space-y-4 rounded-2xl p-6 shadow-sm">
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Service Availability
              </h2>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {f.status === 'ACTIVE'
                      ? 'Available'
                      : 'Unavailable'}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Turn this on when customers can book this service.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={f.status === 'ACTIVE'}
                  onClick={() =>
                    setF(prev => ({
                      ...prev,
                      status:
                        prev.status === 'ACTIVE'
                          ? 'INACTIVE'
                          : 'ACTIVE',
                    }))
                  }
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                    f.status === 'ACTIVE'
                      ? 'bg-pink-500'
                      : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                      f.status === 'ACTIVE'
                        ? 'left-6'
                        : 'left-1'
                    }`}
                  />
                </button>
              </div>
            </Card>

            {/* FORM ACTIONS */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Btn
                type="button"
                variant="s"
                onClick={() => go('/admin/services')}
              >
                Cancel
              </Btn>

              <Btn
                type="submit"
                disabled={busy}
                className="gap-2 px-6"
              >
                {busy && (
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}

                {busy
                  ? 'Saving...'
                  : isNew
                    ? 'Create Service'
                    : 'Save Changes'}
              </Btn>
            </div>
          </form>
        </div>

        {/* LIVE PREVIEW - ORIGINAL CARD DESIGN */}
        <div>
          <div className="sticky top-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Live Service Preview
            </h3>

            <Card className="flex flex-col rounded-2xl border-pink-100 p-3 shadow-md">
              <div className="relative">
                <Img
                  src={
                    mainImagePreview ||
                    f.imageUrl ||
                    '/assets/service-placeholder.jpg'
                  }
                  alt={f.name || 'Service preview'}
                  className="h-44 w-full rounded-lg object-cover"
                />

                <span className="absolute left-3 top-3 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-white shadow">
                  {category}
                </span>

                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow ${
                    f.status === 'ACTIVE'
                      ? 'bg-green-600'
                      : 'bg-gray-600'
                  }`}
                >
                  {f.status === 'ACTIVE'
                    ? 'Available'
                    : 'Unavailable'}
                </span>
              </div>

              <div className="flex flex-1 flex-col px-1 pb-1">
                <h3 className="mt-3 text-lg font-bold leading-snug text-[#2a1245]">
                  {f.name || 'Service Name'}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {f.shortDescription ||
                    'Your short service description will appear here.'}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="text-lg font-bold text-primary">
                    {f.pricingType === 'QUOTE'
                      ? 'Custom Quote'
                      : `₹${Number(
                          f.price || 0
                        ).toLocaleString('en-IN')}`}
                  </div>

                  {f.pricingType === 'STARTING_FROM' && (
                    <span className="text-xs text-gray-500">
                      Starting from
                    </span>
                  )}
                </div>

                {f.duration && (
                  <div className="mt-2 text-xs text-gray-500">
                    Duration: {f.duration} minutes
                  </div>
                )}

                <div className="mt-4 rounded-xl bg-gradient-to-r from-primary to-secondary py-2.5 text-center text-sm font-semibold text-white opacity-90 shadow-sm">
                  Book Now
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
