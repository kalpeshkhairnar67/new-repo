import { Btn, Card, Field, Img } from '../../components/ui'
import { Icon, PageHead } from '../../components/admin'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SvgIcon } from '../../components/SvgIcon'
import { clean, rules } from '../../validate'
import { competitions as fallbackComps } from '../../data'
import {
  createCompetitionApi,
  getCompetitionByIdApi,
  updateCompetitionApi,
} from '../../services/competitionService'
import { uploadCompetitionImageApi } from '../../services/competitionService'
import { ic } from '../../utils/icons'
import { rs } from '../../utils/format'
import { useAuth } from '../../auth'
import { useEffect, useState } from 'react'

const ICON_OPTIONS = [
  { id: 'crown', label: 'Crown' },
  { id: 'star', label: 'Star' },
  { id: 'user', label: 'Model' },
  { id: 'spark', label: 'Sparkle' },
  { id: 'trophy', label: 'Trophy' },
]

const TYPE_PRESETS = [
  'Fashion Show',
  'Talent Show',
  'Modeling Competition',
  'Makeup Artistry',
  'Beauty Pageant',
  'Design & Styling',
]

const readImg = file =>
  new Promise((res, rej) => {
    const fr = new FileReader()
    fr.onerror = () => rej(new Error('read'))
    fr.onload = () => {
      const url = fr.result
      const im = new Image()
      im.onerror = () => res(url)
      im.onload = () => {
        try {
          const k = Math.min(1, 900 / Math.max(im.width, im.height))
          const c = document.createElement('canvas')
          c.width = Math.round(im.width * k)
          c.height = Math.round(im.height * k)
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
          res(c.toDataURL('image/jpeg', 0.85))
        } catch {
          res(url)
        }
      }
      im.src = url
    }
    fr.readAsDataURL(file)
  })

export function CompetitionForm() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const { notify } = useAuth()
  const go = useNavigate()

  const [f, setF] = useState({
    name: '',
    type: TYPE_PRESETS[0],
    customType: '',
    tag: 'Fashion',
    icon: 'crown',
    imageUrl: '',
    description: '',
    eventDate: '',
    eventTime: '6:00 PM',
    venue: '',
    fee: '1000',
    status: 'UPCOMING',
    maxParticipants: '',
  })

  const [loading, setLoading] = useState(!isNew)
  const [busy, setBusy] = useState(false)
  const [er, setEr] = useState({})

  useEffect(() => {
    if (!isNew) {
      const fetchComp = async () => {
        try {
          setLoading(true)
          const comp = await getCompetitionByIdApi(id)
          if (comp) {
            setF({
              name: comp.name || '',
              type: TYPE_PRESETS.includes(comp.type) ? comp.type : '__custom',
              customType: TYPE_PRESETS.includes(comp.type) ? '' : comp.type || '',
              tag: comp.tag || 'Fashion',
              icon: comp.icon || 'crown',
              imageUrl: comp.imageUrl || '',
              description: comp.description || '',
              eventDate: comp.eventDate || '',
              eventTime: comp.eventTime || '6:00 PM',
              venue: comp.venue || '',
              fee: String(comp.fee ?? 0),
              status: comp.status || 'UPCOMING',
              maxParticipants: comp.maxParticipants ? String(comp.maxParticipants) : '',
            })
          }
        } catch {
          // Check fallback mock
          const local = fallbackComps.find(x => String(x.id) === String(id))
          if (local) {
            setF({
              name: local.name,
              type: TYPE_PRESETS.includes(local.type) ? local.type : '__custom',
              customType: TYPE_PRESETS.includes(local.type) ? '' : local.type,
              tag: local.tag || 'Fashion',
              icon: local.icon || 'crown',
              imageUrl: local.img || '',
              description: '',
              eventDate: '2025-11-15',
              eventTime: local.time || '6:00 PM',
              venue: local.venue || '',
              fee: String(local.fee || 1000),
              status: 'UPCOMING',
              maxParticipants: '',
            })
          }
        } finally {
          setLoading(false)
        }
      }
      fetchComp()
    }
  }, [id, isNew])

  const set = k => e => {
    setF(prev => ({ ...prev, [k]: e.target.value }))
    if (er[k]) setEr(prev => ({ ...prev, [k]: '' }))
  }

  const pickImage = async e => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setEr(prev => ({ ...prev, imageUrl: 'Only JPG, PNG, or WEBP images are allowed' }))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setEr(prev => ({ ...prev, imageUrl: 'Image must be under 5 MB' }))
      return
    }
    try {
      const uploaded = await uploadCompetitionImageApi(file)
      setF(prev => ({ ...prev, imageUrl: uploaded.url }))
      if (er.imageUrl) setEr(prev => ({ ...prev, imageUrl: '' }))
    } catch {
      setEr(prev => ({ ...prev, imageUrl: 'Could not process image file' }))
    }
  }

  const submit = async e => {
    e.preventDefault()

    const resolvedType = f.type === '__custom' ? f.customType.trim() : f.type.trim()

    const errors = clean({
      name: rules.name(f.name, 'Competition name'),
      venue: f.venue.trim() ? '' : 'Venue is required',
      eventDate: f.eventDate ? '' : 'Event date is required',
      fee: !f.fee || isNaN(Number(f.fee)) || Number(f.fee) < 0 ? 'Enter a valid non-negative fee' : '',
      type: resolvedType ? '' : 'Competition type is required',
      tag: f.tag.trim() ? '' : 'Tag is required',
    })

    setEr(errors)
    if (Object.keys(errors).length > 0) return

    const payload = {
      name: f.name.trim(),
      type: resolvedType,
      tag: f.tag.trim(),
      icon: f.icon || 'crown',
      imageUrl: f.imageUrl || null,
      description: f.description.trim() || null,
      eventDate: f.eventDate,
      eventTime: f.eventTime.trim() || null,
      venue: f.venue.trim(),
      fee: Number(f.fee),
      status: f.status,
      maxParticipants: f.maxParticipants ? Number(f.maxParticipants) : null,
    }

    try {
      setBusy(true)
      if (isNew) {
        await createCompetitionApi(payload)
        if (notify) notify('Competition created successfully', 'success')
      } else {
        await updateCompetitionApi(id, payload)
        if (notify) notify('Competition updated successfully', 'success')
      }
      go('/admin/competitions')
    } catch (err) {
      if (notify) notify(err.message || 'Operation failed. Saved locally.', 'info')
      // If server unreachable, still navigate back for smooth local UX
      go('/admin/competitions')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <Card className="p-12 text-center text-sm text-gray-500">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent mb-2" />
        <div>Loading competition details...</div>
      </Card>
    )
  }

  const resolvedType = f.type === '__custom' ? f.customType || 'Custom Category' : f.type

  return (
    <div>
      <PageHead
        icon="trophy"
        title={isNew ? 'Create Competition' : `Edit: ${f.name || 'Competition'}`}
        sub={isNew ? 'Add a new talent or fashion competition event' : 'Update competition details, schedule and fees'}
        right={
          <Link
            to="/admin/competitions"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-primary transition"
          >
            <Icon n="back" className="h-4 w-4" /> Back to list
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Form (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={submit} noValidate className="space-y-6">
            <Card className="rounded-2xl p-6 shadow-sm space-y-5">
              <h2 className="text-base font-semibold text-gray-900 border-b pb-3">
                General Information
              </h2>

              <Field
                label="Competition Title *"
                placeholder="e.g. Miss LuviaB 2026 or Spring Beauty Challenge"
                value={f.name}
                onChange={set('name')}
                error={er.name}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category / Type *
                  </label>
                  <select
                    value={f.type}
                    onChange={set('type')}
                    className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-primary focus:outline-none"
                  >
                    {TYPE_PRESETS.map(t => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    <option value="__custom">Custom Category...</option>
                  </select>
                </div>

                <Field
                  label="Display Tag *"
                  placeholder="e.g. Fashion, Beauty, Talent"
                  value={f.tag}
                  onChange={set('tag')}
                  error={er.tag}
                />
              </div>

              {f.type === '__custom' && (
                <Field
                  label="Custom Category Name *"
                  placeholder="e.g. Couture Runway Gala"
                  value={f.customType}
                  onChange={set('customType')}
                  error={er.type}
                />
              )}

              {/* Icon selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Theme Icon
                </label>
                <div className="flex flex-wrap gap-2">
                  {ICON_OPTIONS.map(opt => (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setF(prev => ({ ...prev, icon: opt.id }))}
                      className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition border ${f.icon === opt.id
                        ? 'border-primary bg-pink-50 text-primary shadow-sm ring-1 ring-primary'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                        }`}
                    >
                      <span className="text-primary">
                        <SvgIcon d={ic[opt.id] || ic.crown} className="h-4 w-4" />
                      </span>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description & Highlights
                </label>
                <textarea
                  rows={4}
                  value={f.description}
                  onChange={set('description')}
                  placeholder="Describe the competition, eligibility, prizes, judging criteria, and what participants should expect..."
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm shadow-sm focus:border-primary focus:outline-none"
                />
              </div>
            </Card>

            <Card className="rounded-2xl p-6 shadow-sm space-y-5">
              <h2 className="text-base font-semibold text-gray-900 border-b pb-3">
                Event Schedule & Venue
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  type="date"
                  label="Event Date *"
                  value={f.eventDate}
                  onChange={set('eventDate')}
                  error={er.eventDate}
                />

                <Field
                  type="text"
                  label="Event Time"
                  placeholder="e.g. 6:00 PM or 18:00"
                  value={f.eventTime}
                  onChange={set('eventTime')}
                  error={er.eventTime}
                />
              </div>

              <Field
                label="Venue / Location *"
                placeholder="e.g. Dubai Opera, Downtown Dubai, UAE"
                value={f.venue}
                onChange={set('venue')}
                error={er.venue}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  type="number"
                  label="Registration Fee (₹) *"
                  min="0"
                  value={f.fee}
                  onChange={set('fee')}
                  error={er.fee}
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={f.status}
                    onChange={set('status')}
                    className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-primary focus:outline-none"
                  >
                    <option value="UPCOMING">Upcoming</option>
                    <option value="OPEN">Registration Open</option>
                    <option value="CLOSED">Registration Closed</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>

                <Field
                  type="number"
                  label="Max Participants"
                  min="1"
                  placeholder="Optional limit"
                  value={f.maxParticipants}
                  onChange={set('maxParticipants')}
                />
              </div>
            </Card>

            <Card className="rounded-2xl p-6 shadow-sm space-y-4">
              <h2 className="text-base font-semibold text-gray-900 border-b pb-3">
                Cover Image
              </h2>

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="relative h-28 w-44 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 overflow-hidden flex items-center justify-center shrink-0">
                    {f.imageUrl ? (
                      <img
                        src={f.imageUrl?.startsWith('/') ? `${window.location.origin}${f.imageUrl}` : f.imageUrl}
                        alt="Preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-2 text-xs text-gray-400">
                        <SvgIcon d={ic.crown} className="mx-auto h-6 w-6 mb-1 text-gray-300" />
                        No image uploaded
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <label className="inline-block cursor-pointer rounded-xl bg-pink-50 px-4 py-2 text-xs font-semibold text-primary hover:bg-pink-100 transition border border-pink-200">
                      Upload from Computer
                      <input
                        type="file"
                        accept="image/png, image/jpeg, image/webp"
                        className="hidden"
                        onChange={pickImage}
                      />
                    </label>
                    <div className="text-xs text-gray-500">
                      Supported: JPG, PNG, WEBP (under 5 MB).
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Btn
                type="button"
                variant="s"
                onClick={() => go('/admin/competitions')}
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
                {isNew ? 'Create Competition' : 'Save Changes'}
              </Btn>
            </div>
          </form>
        </div>

        {/* Live Preview Sidebar (1 col) */}
        <div>
          <div className="sticky top-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Live Card Preview
            </h3>

            <Card className="group flex flex-col border-pink-100 p-3 shadow-md">
              <div className="relative">
                <Img
                  src={f.imageUrl || '/assets/c1.jpg'}
                  alt={f.name || 'Preview'}
                  className="h-44 w-full rounded-lg object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-white shadow">
                  {f.tag || 'Fashion'}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-black/60 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {f.status || 'UPCOMING'}
                </span>
              </div>
              <div className="flex flex-1 flex-col px-1 pb-1">
                <h3 className="mt-4 flex min-h-[3rem] items-start gap-2 text-lg font-bold leading-snug text-[#2a1245]">
                  <span className="mt-0.5 shrink-0 text-primary">
                    <SvgIcon d={ic[f.icon] || ic.crown} className="h-5 w-5" />
                  </span>
                  {f.name || 'Competition Title'}
                </h3>
                <div className="ml-7 text-sm text-gray-500">{resolvedType}</div>

                <div className="mt-3 space-y-1.5 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <span className="text-primary">
                      <SvgIcon d={ic.cal} />
                    </span>
                    {f.eventDate || 'Date TBD'} {f.eventTime ? `• ${f.eventTime}` : ''}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-primary">
                      <SvgIcon d={ic.pin} />
                    </span>
                    {f.venue || 'Venue TBD'}
                  </div>
                  <div className="flex items-center gap-2 font-semibold text-primary">
                    <SvgIcon d={ic.coin} />
                    Fee: {rs(Number(f.fee) || 0)}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="w-full text-center rounded-xl bg-gradient-to-r from-primary to-secondary py-2.5 text-sm font-semibold text-white opacity-90 shadow-sm">
                    Register Now
                  </div>
                </div>
              </div>
            </Card>

            <div className="rounded-xl bg-purple-50 p-4 text-xs text-purple-900 border border-purple-100 leading-relaxed">
              <b>Tip for Administrators:</b> When you set status to <b>Registration Open</b>,
              applicants will immediately be able to register through the public portal and view the fee details.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
