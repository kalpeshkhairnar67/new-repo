import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, resolveUploadUrl } from '../../api'
import { Badge, Btn, Card } from '../../components/ui'

const formatDate = value => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

export function MyReviews() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api('/api/customer/reviews/my')
      .then(data => {
        if (active) setReviews(Array.isArray(data) ? data : [])
      })
      .catch(err => {
        if (active) setError(err?.message || 'Unable to load your reviews.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">
        My Reviews &amp; Ratings
      </h1>
      <p className="mb-5 text-sm text-gray-500">
        Product reviews, ratings, and photos you have submitted.
      </p>

      {error && (
        <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <Card className="p-10 text-center text-sm text-gray-500">
          Loading your reviews...
        </Card>
      ) : reviews.length === 0 ? (
        <Card className="p-10 text-center">
          <h2 className="text-lg font-semibold text-gray-900">
            No reviews submitted yet
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Share your experience on products you have purchased.
          </p>
          <div className="mt-5">
            <Btn to="/products">Explore products</Btn>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.map(review => (
            <Card key={review.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link
                    to={review.productId ? `/products/${review.productId}` : '/products'}
                    className="font-semibold text-gray-900 hover:text-primary hover:underline"
                  >
                    {review.productName || 'Product'}
                    {review.variantName ? ` (${review.variantName})` : ''}
                  </Link>
                  <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                    <span className="font-semibold text-amber-500">
                      {'★'.repeat(review.rating || 0)}
                      <span className="text-gray-300">
                        {'★'.repeat(Math.max(0, 5 - (review.rating || 0)))}
                      </span>
                    </span>
                    <span>·</span>
                    <span>{formatDate(review.createdAt)}</span>
                    {review.verifiedPurchase && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-emerald-700">
                          Verified Purchase
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <Badge s={review.status || 'PENDING'} />
              </div>

              {review.title && (
                <p className="mt-3 text-sm font-semibold text-gray-900">
                  {review.title}
                </p>
              )}
              <p className="mt-1 whitespace-pre-line text-sm text-gray-600">
                {review.reviewText}
              </p>

              {review.status === 'REJECTED' && review.rejectionReason && (
                <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  Rejection note: {review.rejectionReason}
                </p>
              )}

              {Array.isArray(review.attachments) && review.attachments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {review.attachments.map(att =>
                    String(att.mediaType || '').toUpperCase() === 'VIDEO' ? (
                      <video
                        key={att.id}
                        src={resolveUploadUrl(att.fileUrl)}
                        controls
                        className="h-20 w-28 rounded-lg border object-cover"
                      />
                    ) : (
                      <a
                        key={att.id}
                        href={resolveUploadUrl(att.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <img
                          src={resolveUploadUrl(att.fileUrl)}
                          alt={att.originalFilename || 'Review photo'}
                          className="h-20 w-20 rounded-lg border object-cover transition hover:opacity-90"
                        />
                      </a>
                    ),
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
