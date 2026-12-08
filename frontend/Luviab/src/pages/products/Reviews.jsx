import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ReviewForm } from './ReviewForm'
import { Stars } from '../../components/ui'
import { useAuth } from '../../auth'
import { resolveUploadUrl } from '../../api'
import { getStoreProductReviewsApi, voteProductReviewApi } from '../../services/reviewService'

const formatDate = value => {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function Reviews({ p, onStatsChange }) {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [dismissedNoticeKey, setDismissedNoticeKey] = useState('')
  const [lightboxIdx, setLightboxIdx] = useState(-1)
  const [data, setData] = useState({
    items: [],
    galleryAttachments: [],
    page: 0,
    size: 5,
    totalElements: 0,
    totalPages: 0,
    totalApproved: 0,
    averageRating: 0,
    ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    canReview: false,
    hasReviewed: false,
    myReview: null,
  })

  const loadReviews = async (targetPage = page) => {
    try {
      setLoading(true)
      const res = await getStoreProductReviewsApi(p.id, targetPage, 5)
      if (res) {
        setData(res)
        onStatsChange?.({
          averageRating: Number(res.averageRating || 0),
          totalApproved: Number(res.totalApproved || 0),
        })
      }
    } catch {
      // keep existing state on error
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setPage(0)
    loadReviews(0)
  }, [p.id, user?.email])

  const changePage = nextPage => {
    setPage(nextPage)
    loadReviews(nextPage)
  }

  const handleVote = async (reviewId, voteType, isOwnReview) => {
    if (!user || isOwnReview) return
    try {
      const updated = await voteProductReviewApi(reviewId, voteType)
      setData(prev => ({
        ...prev,
        items: (prev.items || []).map(item =>
          item.id === reviewId
            ? {
                ...item,
                upvotes: updated.upvotes,
                downvotes: updated.downvotes,
                myVote: updated.myVote,
              }
            : item,
        ),
      }))
    } catch {
      // ignore vote error
    }
  }

  const totalApproved = Number(data.totalApproved || 0)
  const avg = Number(data.averageRating || 0)
  const counts = data.ratingCounts || {}

  let gate
  if (!user) {
    gate = (
      <p className="rounded-xl border p-4 text-sm text-gray-600">
        Bought this product?{' '}
        <Link to="/login" className="font-semibold text-primary underline">
          Login
        </Link>{' '}
        to write a review.
      </p>
    )
  } else if (data.hasReviewed && data.myReview) {
    const st = String(data.myReview.status || 'PENDING').toUpperCase()
    const noticeKey = `review_notice_dismissed_${p.id}_${data.myReview.id}_${st}`
    const alreadyDismissed =
      dismissedNoticeKey === noticeKey ||
      (typeof window !== 'undefined' && window.localStorage.getItem(noticeKey) === '1')

    if (!alreadyDismissed) {
      gate = (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
            st === 'APPROVED'
              ? 'bg-green-50 text-green-700 border-green-200'
              : st === 'REJECTED'
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          <span>
            {st === 'APPROVED'
              ? 'Thanks! Your review has been published.'
              : st === 'REJECTED'
                ? `Your submitted review was not approved${data.myReview.rejectionReason ? `: ${data.myReview.rejectionReason}` : '.'}`
                : 'Thanks! Your review is pending admin approval.'}
          </span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => {
              window.localStorage.setItem(noticeKey, '1')
              setDismissedNoticeKey(noticeKey)
            }}
            className="shrink-0 rounded p-1 text-xs font-bold opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )
    }
  } else if (data.canReview) {
    gate = (
      <ReviewForm
        p={p}
        purchasedVariants={data.purchasedVariants || []}
        onSubmitted={() => loadReviews(0)}
      />
    )
  } else {
    gate = (
      <p className="rounded-xl border p-4 text-sm text-gray-600">
        Only customers who have purchased this product can write a review.
      </p>
    )
  }

  const renderAttachments = attachments => {
    if (!Array.isArray(attachments) || !attachments.length) return null
    return (
      <div className="mt-3 flex flex-wrap gap-2.5">
        {attachments.map(att => {
          const url = resolveUploadUrl(att.fileUrl)
          return att.mediaType === 'VIDEO' ? (
            <video
              key={att.id}
              src={url}
              controls
              className="h-28 w-44 rounded-lg border bg-black object-cover"
            />
          ) : (
            <a key={att.id} href={url} target="_blank" rel="noreferrer">
              <img
                src={url}
                alt={att.originalFilename || 'Review attachment'}
                className="h-24 w-24 rounded-lg border object-cover transition hover:opacity-90"
              />
            </a>
          )
        })}
      </div>
    )
  }

  const list = data.items || []
  const gallery = data.galleryAttachments || []
  const totalPages = Math.max(1, Number(data.totalPages || 0))
  const currentPage = Number(data.page || 0)

  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i)
    }
    const pages = new Set([0, totalPages - 1, currentPage, currentPage - 1, currentPage + 1])
    const sorted = [...pages].filter(n => n >= 0 && n < totalPages).sort((a, b) => a - b)
    const out = []
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push('...')
      out.push(sorted[i])
    }
    return out
  }

  return (
    <section id="reviews" className="mt-12">
      <h2 className="mb-5 text-2xl font-bold">Customer reviews</h2>
      <div className="grid gap-8 md:grid-cols-[260px_1fr]">
        <div>
          <div className="flex items-end gap-2">
            <span className="text-5xl font-bold">{avg.toFixed(1)}</span>
            <span className="pb-1 text-sm text-gray-500">out of 5</span>
          </div>
          <Stars n={Number(avg.toFixed(1))} />
          <div className="mt-1 text-sm text-gray-500">{totalApproved} ratings</div>
          <div className="mt-4 space-y-2">
            {[5, 4, 3, 2, 1].map(star => {
              const count = Number(counts[star] || counts[String(star)] || 0)
              const pct = totalApproved ? Math.round((count / totalApproved) * 100) : 0
              return (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-8 text-primary">{star} star</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-200">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-right text-gray-500">{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>

        <div>
          {gate}

          {gallery.length > 0 && (
            <div className={gate ? 'mt-6' : ''}>
              <h3 className="mb-2.5 text-sm font-semibold text-gray-900">
                Customer photos &amp; videos ({gallery.length})
              </h3>
              <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
                {gallery.map((att, idx) => {
                  const url = resolveUploadUrl(att.fileUrl)
                  return (
                    <button
                      key={`${att.id}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-100 transition hover:border-primary"
                    >
                      {att.mediaType === 'VIDEO' ? (
                        <>
                          <video src={url} className="h-full w-full object-cover" />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-xs font-bold text-white">
                            ▶
                          </span>
                        </>
                      ) : (
                        <img
                          src={url}
                          alt={att.originalFilename || 'Customer photo'}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className={gate || gallery.length > 0 ? 'mt-6 space-y-5' : 'space-y-5'}>
            {loading ? (
              <p className="text-sm text-gray-500">Loading reviews...</p>
            ) : list.length === 0 ? (
              <p className="text-sm text-gray-500">No approved reviews yet.</p>
            ) : (
              list.map(r => (
                <div key={r.id} className="border-b pb-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-semibold uppercase text-primary">
                      {(r.customerName || 'C')[0]}
                    </span>
                    <div>
                      <div className="text-sm font-semibold">{r.customerName || 'Customer'}</div>
                      {r.verifiedPurchase && (
                        <div className="text-xs text-accent">Verified purchase</div>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm text-amber-500">
                      {'\u2605'.repeat(r.rating)}
                      {'\u2606'.repeat(5 - r.rating)}
                    </span>
                    <b className="text-sm">{r.title}</b>
                  </div>
                  <div className="text-xs text-gray-500">
                    Reviewed on {formatDate(r.createdAt)}
                    {r.variantName && <span className="ml-2 font-medium text-gray-600">· Variant: {r.variantName}</span>}
                  </div>
                  <p className="mt-2 text-sm text-gray-700">{r.reviewText}</p>
                  {renderAttachments(r.attachments)}
                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      disabled={!user || r.isOwnReview}
                      onClick={() => handleVote(r.id, 'UPVOTE', r.isOwnReview)}
                      title={
                        !user
                          ? 'Login to vote'
                          : r.isOwnReview
                            ? 'You cannot vote on your own review'
                            : 'Helpful (Upvote)'
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium transition ${
                        r.myVote === 'UPVOTE'
                          ? 'border-primary bg-pink-50 text-primary'
                          : 'border-gray-200 bg-white text-gray-600 hover:border-primary/50'
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <span>👍</span>
                      <span>{Number(r.upvotes || 0)}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!user || r.isOwnReview}
                      onClick={() => handleVote(r.id, 'DOWNVOTE', r.isOwnReview)}
                      title={
                        !user
                          ? 'Login to vote'
                          : r.isOwnReview
                            ? 'You cannot vote on your own review'
                            : 'Not helpful (Downvote)'
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium transition ${
                        r.myVote === 'DOWNVOTE'
                          ? 'border-red-400 bg-red-50 text-red-600'
                          : 'border-gray-200 bg-white text-gray-600 hover:border-red-300'
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <span>👎</span>
                      <span>{Number(r.downvotes || 0)}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {totalApproved > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs">
              <span className="text-gray-500">
                Showing {currentPage * 5 + 1}–{Math.min((currentPage + 1) * 5, Number(data.totalElements || totalApproved))} of{' '}
                {Number(data.totalElements || totalApproved)} reviews ({currentPage + 1}/{totalPages})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={currentPage <= 0}
                  onClick={() => changePage(currentPage - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white font-semibold text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  &lt;
                </button>
                {getPageNumbers().map((item, idx) =>
                  item === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-1.5 text-gray-400">
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => changePage(item)}
                      className={`flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-semibold transition ${
                        item === currentPage
                          ? 'border-primary bg-primary text-white'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary'
                      }`}
                    >
                      {item + 1}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={currentPage + 1 >= totalPages}
                  onClick={() => changePage(currentPage + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white font-semibold text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  &gt;
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {lightboxIdx >= 0 && gallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxIdx(-1)}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-black shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close gallery"
              onClick={() => setLightboxIdx(-1)}
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-sm font-bold text-white hover:bg-black"
            >
              ✕
            </button>
            {gallery[lightboxIdx].mediaType === 'VIDEO' ? (
              <video
                src={resolveUploadUrl(gallery[lightboxIdx].fileUrl)}
                controls
                autoPlay
                className="max-h-[75vh] w-full object-contain"
              />
            ) : (
              <img
                src={resolveUploadUrl(gallery[lightboxIdx].fileUrl)}
                alt={gallery[lightboxIdx].originalFilename || 'Customer photo'}
                className="max-h-[75vh] w-full object-contain"
              />
            )}
            <div className="flex items-center justify-between bg-gray-950 px-4 py-3 text-xs text-gray-300">
              <span>
                {gallery[lightboxIdx].customerName || 'Customer'} ·{' '}
                {'★'.repeat(gallery[lightboxIdx].rating || 0)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={lightboxIdx <= 0}
                  onClick={() => setLightboxIdx(i => i - 1)}
                  className="rounded border border-gray-700 px-2.5 py-1 hover:bg-gray-800 disabled:opacity-40"
                >
                  &larr; Prev
                </button>
                <span>
                  {lightboxIdx + 1} / {gallery.length}
                </span>
                <button
                  type="button"
                  disabled={lightboxIdx + 1 >= gallery.length}
                  onClick={() => setLightboxIdx(i => i + 1)}
                  className="rounded border border-gray-700 px-2.5 py-1 hover:bg-gray-800 disabled:opacity-40"
                >
                  Next &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
