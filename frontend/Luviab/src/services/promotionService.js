import {api} from '../api'

export const getActivePromotionsApi = () =>
  api('/api/customer/promotions/active')
