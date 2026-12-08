
import {Btn, Card, Field, Img} from '../../components/ui'
import {Icon, PageHead} from '../../components/admin'
import {Link, useNavigate, useParams} from 'react-router-dom'
import {
  createEventApi,
  getEventByIdApi,
  updateEventApi,
  uploadEventImageApi,
  uploadEventDocumentApi,
} from '../../services/eventService'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'

const INITIAL_FORM = {
  contentType: 'EVENT',
  title: '',
  category: '',
  tag: '',
  shortDescription: '',
  description: '',
  objectives: '',
  highlights: '',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  venue: '',
  address: '',
  city: '',
  mode: 'OFFLINE',
  fee: '0',
  maxParticipants: '',
  eligibility: '',
  benefits: '',
  organizerName: '',
  organizerEmail: '',
  organizerPhone: '',
  volunteerRequirements: '',
  targetAudience: '',
  imageUrl: '',
  brochureUrl: '',
  status: 'DRAFT',
}

const STATUS_OPTIONS = [
  ['DRAFT', 'Draft'],
  ['UPCOMING', 'Upcoming'],
  ['OPEN', 'Registration Open'],
  ['CLOSED', 'Registration Closed'],
  ['COMPLETED', 'Completed'],
  ['CANCELLED', 'Cancelled'],
]

const inputClass =
  'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-primary focus:outline-none'

const sectionClass =
  'rounded-2xl p-6 shadow-sm space-y-5'

export function EventForm() {
  const {id} = useParams()
  const isNew = !id || id === 'new'

  const {notify} = useAuth()
  const go = useNavigate()

  const [f, setF] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(!isNew)
  const [busy, setBusy] = useState(false)
  const [er, setEr] = useState({})

  // Cover image is kept locally until the form is submitted.
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [imageName, setImageName] = useState('')

  const awareness = f.contentType === 'AWARENESS'

  // Load existing record
  useEffect(() => {
    if (isNew) return

    const load = async () => {
      try {
        setLoading(true)

        const data = await getEventByIdApi(id)

        setF({
          ...INITIAL_FORM,
          ...data,
          fee: String(data.fee ?? 0),
          maxParticipants: data.maxParticipants
            ? String(data.maxParticipants)
            : '',
        })
      } catch (err) {
        notify?.(
          err.message || 'Could not load details',
          'error'
        )
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [id, isNew])

  // Clean up local preview URL
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  // Update form fields
  const set = key => e => {
    const value = e.target.value

    setF(prev => ({
      ...prev,
      [key]: value,
    }))

    if (er[key]) {
      setEr(prev => ({
        ...prev,
        [key]: '',
      }))
    }
  }

  // Validate form
  const validate = () => {
    const errors = {}

    if (!f.title.trim()) {
      errors.title = 'Title is required'
    }

    if (!f.category.trim()) {
      errors.category = 'Category is required'
    }

    if (!f.tag.trim()) {
      errors.tag = 'Display tag is required'
    }

    if (!f.shortDescription.trim()) {
      errors.shortDescription = 'Short description is required'
    }

    if (!f.startDate) {
      errors.startDate = 'Start date is required'
    }

    if (
      f.endDate &&
      f.startDate &&
      f.endDate < f.startDate
    ) {
      errors.endDate = 'End date cannot be before start date'
    }

    if (!f.venue.trim() && f.mode === 'OFFLINE') {
      errors.venue = 'Venue is required for offline events'
    }

    if (
      !Number.isFinite(Number(f.fee)) ||
      Number(f.fee) < 0
    ) {
      errors.fee = 'Enter a valid non-negative fee'
    }

    if (
      f.maxParticipants &&
      (
        !Number.isInteger(Number(f.maxParticipants)) ||
        Number(f.maxParticipants) < 1
      )
    ) {
      errors.maxParticipants = 'Enter a valid participant limit'
    }

    if (
      f.organizerEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.organizerEmail)
    ) {
      errors.organizerEmail = 'Enter a valid email address'
    }

    return errors
  }

  // Select cover image and show a local preview.
  // This function does not call the backend.
  const uploadImage = e => {
    const file = e.target.files?.[0]
    e.target.value = ''

    if (!file) return

    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setEr(prev => ({
        ...prev,
        imageUrl: 'Only JPG, PNG and WEBP images are allowed',
      }))
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setEr(prev => ({
        ...prev,
        imageUrl: 'Image must be under 5 MB',
      }))
      return
    }

    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
    setImageName(file.name)

    setEr(prev => ({
      ...prev,
      imageUrl: '',
    }))
  }

  // Upload brochure or guidelines
  const uploadDocument = async e => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowed = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]

    if (!allowed.includes(file.type)) {
      setEr(prev => ({
        ...prev,
        brochureUrl: 'Only PDF, DOC and DOCX files are allowed',
      }))
      e.target.value = ''
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setEr(prev => ({
        ...prev,
        brochureUrl: 'Document must be under 10 MB',
      }))
      e.target.value = ''
      return
    }

    try {
      const uploaded = await uploadEventDocumentApi(file)

      setF(prev => ({
        ...prev,
        brochureUrl: uploaded.url,
      }))

      setEr(prev => ({
        ...prev,
        brochureUrl: '',
      }))

      notify?.('Document uploaded successfully', 'success')
    } catch (err) {
      notify?.(
        err.message || 'Document upload failed',
        'error'
      )
    } finally {
      e.target.value = ''
    }
  }

  // Save record
  const submit = async e => {
    e.preventDefault()

    const errors = validate()
    setEr(errors)

    if (Object.keys(errors).length) return

    try {
      setBusy(true)

      // Keep existing image path unless a new image was selected.
      let uploadedImageUrl = f.imageUrl || null

      // Upload the new image only when the admin submits the form.
      if (imageFile) {
        const uploaded = await uploadEventImageApi(imageFile)

        if (!uploaded?.url) {
          throw new Error('Cover image upload failed')
        }

        uploadedImageUrl = uploaded.url
      }

      const payload = {
        ...f,
        title: f.title.trim(),
        category: f.category.trim(),
        tag: f.tag.trim(),
        shortDescription: f.shortDescription.trim(),
        description: f.description.trim(),
        objectives: f.objectives.trim(),
        highlights: f.highlights.trim(),
        venue: f.venue.trim(),
        address: f.address.trim(),
        city: f.city.trim(),
        fee: Number(f.fee),
        maxParticipants: f.maxParticipants
          ? Number(f.maxParticipants)
          : null,
        organizerName: f.organizerName.trim(),
        organizerEmail: f.organizerEmail.trim(),
        organizerPhone: f.organizerPhone.trim(),
        imageUrl: uploadedImageUrl,
      }

      if (isNew) {
        await createEventApi(payload)
        notify?.('Created successfully', 'success')
      } else {
        await updateEventApi(id, payload)
        notify?.('Updated successfully', 'success')
      }

      go('/admin/events')
    } catch (err) {
      notify?.(
        err.message || 'Could not save record',
        'error'
      )
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <Card className="p-12 text-center text-sm text-gray-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
        <div>Loading details...</div>
      </Card>
    )
  }

  const imageUrl = imagePreview
    ? imagePreview
    : f.imageUrl
      ? f.imageUrl.startsWith('/')
        ? `${window.location.origin}${f.imageUrl}`
        : f.imageUrl
      : '/assets/event-placeholder.jpg'

  return (
    <div>
      {/* Page heading */}
      <PageHead
        icon="calendar"
        title={
          isNew
            ? 'Create Event / Awareness'
            : `Edit: ${f.title || 'Record'}`
        }
        sub="Manage event and awareness campaign information"
        right={
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-primary"
          >
            <Icon n="back" className="h-4 w-4" />
            Back to list
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">

        {/* Main form */}
        <div className="lg:col-span-2">
          <form
            onSubmit={submit}
            noValidate
            className="space-y-6"
          >

            {/* Content Type */}
            <Card className="rounded-2xl p-5 shadow-sm">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-gray-900">
                  Content Type
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Choose what you want to publish
                </p>
              </div>

              <div className="inline-flex rounded-xl bg-gray-100 p-1">
                {[
                  ['EVENT', 'Event'],
                  ['AWARENESS', 'Awareness Campaign'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() =>
                      setF(prev => ({
                        ...prev,
                        contentType: value,
                      }))
                    }
                    className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-all ${
                      f.contentType === value
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Card>

            {/* General Information */}
            <Card className={sectionClass}>
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                General Information
              </h2>

              <Field
                label="Title *"
                placeholder="Enter title"
                value={f.title}
                onChange={set('title')}
                error={er.title}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Category *"
                  placeholder="e.g. Health, Education, Fashion"
                  value={f.category}
                  onChange={set('category')}
                  error={er.category}
                />

                <Field
                  label="Display Tag *"
                  placeholder="e.g. Workshop, Campaign"
                  value={f.tag}
                  onChange={set('tag')}
                  error={er.tag}
                />
              </div>

              <Field
                label="Short Description *"
                placeholder="Short description displayed on the public card"
                value={f.shortDescription}
                onChange={set('shortDescription')}
                error={er.shortDescription}
              />

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Full Description
                </label>
                <textarea
                  rows={5}
                  className={inputClass}
                  value={f.description}
                  onChange={set('description')}
                  placeholder="Describe the event or campaign in detail..."
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Objectives
                </label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={f.objectives}
                  onChange={set('objectives')}
                  placeholder="Explain the objectives..."
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Highlights
                </label>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={f.highlights}
                  onChange={set('highlights')}
                  placeholder="Add important highlights..."
                />
              </div>
            </Card>

            {/* Schedule and Location */}
            <Card className={sectionClass}>
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Schedule & Location
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  type="date"
                  label="Start Date *"
                  value={f.startDate}
                  onChange={set('startDate')}
                  error={er.startDate}
                />

                <Field
                  type="date"
                  label="End Date"
                  value={f.endDate}
                  onChange={set('endDate')}
                  error={er.endDate}
                />

                <Field
                  type="time"
                  label="Start Time"
                  value={f.startTime}
                  onChange={set('startTime')}
                />

                <Field
                  type="time"
                  label="End Time"
                  value={f.endTime}
                  onChange={set('endTime')}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Event Mode
                </label>
                <select
                  className={inputClass}
                  value={f.mode}
                  onChange={set('mode')}
                >
                  <option value="OFFLINE">Offline</option>
                  <option value="ONLINE">Online</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>

              <Field
                label="Venue"
                placeholder="Venue or online platform"
                value={f.venue}
                onChange={set('venue')}
                error={er.venue}
              />

              <Field
                label="Full Address"
                placeholder="Street, area, landmark..."
                value={f.address}
                onChange={set('address')}
              />

              <Field
                label="City"
                placeholder="City"
                value={f.city}
                onChange={set('city')}
              />
            </Card>

            {/* Registration & Status */}
            <Card className="rounded-2xl p-6 shadow-sm space-y-5">
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Registration & Status
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field
                  type="number"
                  label="Registration Fee (₹)"
                  min="0"
                  placeholder="0"
                  value={f.fee}
                  onChange={set('fee')}
                  error={er.fee}
                />

                <Field
                  type="number"
                  label="Maximum Participants"
                  min="1"
                  placeholder="Unlimited"
                  value={f.maxParticipants}
                  onChange={set('maxParticipants')}
                  error={er.maxParticipants}
                />

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    className={inputClass}
                    value={f.status}
                    onChange={set('status')}
                  >
                    {STATUS_OPTIONS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </Card>

            {/* Event-specific Information */}
            {!awareness && (
              <Card className={sectionClass}>
                <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                  Event Information
                </h2>

                <Field
                  label="Eligibility Criteria"
                  placeholder="Who can participate?"
                  value={f.eligibility}
                  onChange={set('eligibility')}
                />

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Benefits / Prizes
                  </label>
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={f.benefits}
                    onChange={set('benefits')}
                    placeholder="Awards, certificates, benefits..."
                  />
                </div>
              </Card>
            )}

            {/* Awareness-specific Information */}
            {awareness && (
              <Card className={sectionClass}>
                <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                  Awareness Campaign Information
                </h2>

                <Field
                  label="Target Audience"
                  placeholder="Who is this campaign for?"
                  value={f.targetAudience}
                  onChange={set('targetAudience')}
                />

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Volunteer Requirements
                  </label>
                  <textarea
                    rows={4}
                    className={inputClass}
                    value={f.volunteerRequirements}
                    onChange={set('volunteerRequirements')}
                    placeholder="Explain the skills, responsibilities and requirements for volunteers..."
                  />
                </div>
              </Card>
            )}

            {/* Organizer Information */}
            <Card className={sectionClass}>
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Organizer Information
              </h2>

              <Field
                label="Organizer Name"
                placeholder="Organization or organizer name"
                value={f.organizerName}
                onChange={set('organizerName')}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Contact Email"
                  type="email"
                  value={f.organizerEmail}
                  onChange={set('organizerEmail')}
                  error={er.organizerEmail}
                />

                <Field
                  label="Contact Phone"
                  value={f.organizerPhone}
                  onChange={set('organizerPhone')}
                />
              </div>
            </Card>

            {/* Images and Documents */}
            <Card className={sectionClass}>
              <h2 className="border-b pb-3 text-base font-semibold text-gray-900">
                Images & Documents
              </h2>

              {/* Cover Image */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Cover Image
                </label>

                <div className="flex flex-col items-start gap-4 sm:flex-row">
                  <div className="h-28 w-44 overflow-hidden rounded-xl border bg-gray-50">
                    <Img
                      src={imageUrl}
                      alt="Cover preview"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div>
                    <label className="inline-block cursor-pointer rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-xs font-semibold text-primary transition hover:bg-pink-100">
                      Choose Image

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={uploadImage}
                        disabled={busy}
                      />
                    </label>

                    <p className="mt-2 text-xs text-gray-500">
                      JPG, PNG, WEBP. Maximum 5 MB.
                    </p>

                    {imageName && (
                      <p className="mt-2 text-xs text-gray-600">
                        Selected file: {imageName}
                      </p>
                    )}

                    {er.imageUrl && (
                      <p className="mt-1 text-xs text-red-600">
                        {er.imageUrl}
                      </p>
                    )}

                    {imageFile && (
                      <p className="mt-1 text-xs text-green-700">
                        Preview ready. Image will upload when you save.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Brochure */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Brochure / Guidelines / PDF
                </label>

                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={uploadDocument}
                  disabled={busy}
                  className="block w-full text-sm text-gray-600"
                />

                <p className="mt-2 text-xs text-gray-500">
                  PDF, DOC or DOCX. Maximum 10 MB.
                </p>

                {f.brochureUrl && (
                  <a
                    href={
                      f.brochureUrl.startsWith('/')
                        ? `${window.location.origin}${f.brochureUrl}`
                        : f.brochureUrl
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
                  >
                    View uploaded document
                  </a>
                )}

                {er.brochureUrl && (
                  <p className="mt-1 text-xs text-red-600">
                    {er.brochureUrl}
                  </p>
                )}
              </div>
            </Card>

            {/* Form actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Btn
                type="button"
                variant="s"
                onClick={() => go('/admin/events')}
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
                    ? 'Create Record'
                    : 'Save Changes'}
              </Btn>
            </div>
          </form>
        </div>

        {/* Live Preview Sidebar */}
        <div>
          <div className="sticky top-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Live Card Preview
            </h3>

            <Card className="group flex flex-col overflow-hidden rounded-2xl border-pink-100 p-3 shadow-md">
              <div className="relative">
                <Img
                  src={imageUrl}
                  alt={f.title || 'Preview'}
                  className="h-44 w-full rounded-lg object-cover"
                />

                <span className="absolute left-3 top-3 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-white shadow">
                  {f.tag || 'Category'}
                </span>

                <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
                  {f.status}
                </span>
              </div>

              <div className="flex flex-1 flex-col px-1 pb-1">
                <span className="mt-3 text-xs font-semibold uppercase text-primary">
                  {awareness ? 'Awareness Campaign' : 'Event'}
                </span>

                <h3 className="mt-2 text-lg font-bold leading-snug text-[#2a1245]">
                  {f.title || 'Your Title'}
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  {f.shortDescription ||
                    'Your short description will appear here.'}
                </p>

                <div className="mt-3 space-y-2 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Date: </span>
                    {f.startDate || 'Date TBD'}
                  </div>

                  <div>
                    <span className="font-medium">Location: </span>
                    {f.venue || (
                      f.mode === 'ONLINE' ? 'Online' : 'Venue TBD'
                    )}
                  </div>

                  <div className="font-semibold text-primary">
                    {Number(f.fee || 0) === 0
                      ? 'Free to Join'
                      : `Fee: ₹${f.fee}`}
                  </div>
                </div>

                <div className="mt-4 w-full rounded-xl bg-gradient-to-r from-primary to-secondary py-2.5 text-center text-sm font-semibold text-white">
                  {awareness ? 'Participate Now' : 'Register Now'}
                </div>
              </div>
            </Card>

            <div className="rounded-xl border border-purple-100 bg-purple-50 p-4 text-xs leading-relaxed text-purple-900">
              <b>Administrator Tip:</b> Save as Draft while preparing
              content. Change the status to Registration Open when
              the record is ready for public registration.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
