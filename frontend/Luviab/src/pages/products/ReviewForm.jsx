import { useState } from 'react'
import { Btn, Field } from '../../components/ui'
import { clean, rules } from '../../validate'
import { submitProductReviewApi } from '../../services/reviewService'
import { useAuth } from '../../auth'

const MAX_FILES = 5

export function ReviewForm({ p, purchasedVariants = [], onSubmitted }) {
  const { notify } = useAuth()
  const [variantId, setVariantId] = useState(
    purchasedVariants.length === 1 ? String(purchasedVariants[0].variantId) : '',
  )
  const [r, setR] = useState(0)
  const [hv, setHv] = useState(0)
  const [t, setT] = useState('')
  const [x, setX] = useState('')
  const [er, setEr] = useState({})
  const [attachments, setAttachments] = useState([])
  const [submitting, setSubmitting] = useState(false)

  const pick = e => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    if (!picked.length) return

    const valid = picked.filter(f => /^(image|video)\//.test(f.type))
    if (valid.length !== picked.length) {
      setEr(prev => ({ ...prev, files: 'Only image and video files are allowed.' }))
      return
    }

    setAttachments(prev => {
      const next = [...prev]
      for (const file of valid) {
        if (next.length >= MAX_FILES) break
        next.push({
          file,
          previewUrl: URL.createObjectURL(file),
          isVideo: file.type.startsWith('video/'),
        })
      }
      if (prev.length + valid.length > MAX_FILES) {
        setEr(pErr => ({ ...pErr, files: `Maximum ${MAX_FILES} attachments allowed.` }))
      } else {
        setEr(pErr => ({ ...pErr, files: '' }))
      }
      return next
    })
  }

  const removeAttachment = idx => {
    setAttachments(prev => {
      const target = prev[idx]
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((_, i) => i !== idx)
    })
  }

  const submit = async e => {
    e.preventDefault()
    const z = clean({
      rating: r ? '' : 'Please select a star rating',
      title: rules.text(t, 3, 'Title'),
      text:
        rules.text(x, 10, 'Review') ||
        (x.trim().length > 500 ? 'Review must be at most 500 characters' : ''),
    })
    setEr(z)
    if (Object.keys(z).length) return

    try {
      setSubmitting(true)
      await submitProductReviewApi({
        productId: p.id,
        variantId: variantId || null,
        rating: r,
        title: t.trim(),
        reviewText: x.trim(),
        files: attachments.map(a => a.file),
      })
      attachments.forEach(a => URL.revokeObjectURL(a.previewUrl))
      setAttachments([])
      setR(0)
      setT('')
      setX('')
      notify?.('Review submitted and sent for admin approval.')
      onSubmitted?.()
    } catch (err) {
      setEr(prev => ({ ...prev, submit: err.message || 'Could not submit review' }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="rounded-xl border bg-pink-50/50 p-4">
      <div className="mb-2 font-semibold">Write a review</div>
      <div className="mb-1 flex items-center gap-1" onMouseLeave={() => setHv(0)}>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            type="button"
            key={n}
            aria-label={`${n} star`}
            onMouseEnter={() => setHv(n)}
            onClick={() => {
              setR(n)
              setEr({ ...er, rating: '' })
            }}
            className={`text-3xl leading-none ${n <= (hv || r) ? 'text-amber-500' : 'text-gray-300'}`}
          >
            &#9733;
          </button>
        ))}
      </div>
      {er.rating && <div className="mb-2 text-xs text-red-600">{er.rating}</div>}
      {purchasedVariants.length > 0 && (
        <Field
          label="Variant purchased"
          as="select"
          value={variantId}
          onChange={e => setVariantId(e.target.value)}
        >
          {purchasedVariants.length > 1 && <option value="">Select variant (optional)</option>}
          {purchasedVariants.map(v => (
            <option key={v.variantId} value={v.variantId}>
              {v.variantName}
            </option>
          ))}
        </Field>
      )}
      <Field
        label="Title *"
        value={t}
        onChange={e => setT(e.target.value)}
        error={er.title}
        maxLength={150}
      />
      <Field
        label="Your review *"
        as="textarea"
        rows={3}
        value={x}
        onChange={e => setX(e.target.value)}
        error={er.text}
        maxLength={500}
      />
      <div className="mb-3">
        <label className="mb-1 block text-sm font-medium">
          Add photos or videos (optional, up to {MAX_FILES})
        </label>
        <input
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={pick}
          className="text-sm"
        />
        {er.files && <div className="mt-1 text-xs text-red-600">{er.files}</div>}
        {attachments.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {attachments.map((att, idx) => (
              <div key={idx} className="relative overflow-hidden rounded-lg border bg-white p-1">
                {att.isVideo ? (
                  <video src={att.previewUrl} className="h-20 w-24 rounded object-cover" controls />
                ) : (
                  <img src={att.previewUrl} alt="Preview" className="h-20 w-20 rounded object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => removeAttachment(idx)}
                  className="mt-1 block w-full text-center text-[11px] font-semibold text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {er.submit && <div className="mb-3 text-xs text-red-600">{er.submit}</div>}
      <Btn type="submit" disabled={submitting}>
        {submitting ? 'Submitting...' : 'Submit review'}
      </Btn>
    </form>
  )
}
