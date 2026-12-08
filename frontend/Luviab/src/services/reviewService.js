import { api, apiForm } from '../api'

export const getStoreProductReviewsApi = (productId, page = 0, size = 5) =>
  api(`/api/store/products/${productId}/reviews?page=${page}&size=${size}`)

export const submitProductReviewApi = ({ productId, variantId, rating, title, reviewText, files = [] }) => {
  const formData = new FormData()
  formData.append('productId', String(productId))
  if (variantId) formData.append('variantId', String(variantId))
  formData.append('rating', String(rating))
  formData.append('title', title)
  formData.append('reviewText', reviewText)
  for (const file of files) {
    formData.append('files', file)
  }
  return apiForm('/api/customer/reviews', formData)
}

export const voteProductReviewApi = (reviewId, voteType) =>
  api(`/api/customer/reviews/${reviewId}/vote`, {
    method: 'POST',
    body: { voteType },
  })
