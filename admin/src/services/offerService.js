import {api} from '../api'
export const getOffersApi=()=>api('/api/admin/catalogue/offers')
export const createOfferApi=b=>api('/api/admin/catalogue/offers',{method:'POST',body:b})
export const createBulkOfferApi=b=>api('/api/admin/catalogue/offers/bulk',{method:'POST',body:b})
export const updateOfferApi=(id,b)=>api(`/api/admin/catalogue/offers/${id}`,{method:'PUT',body:b})
export const deleteOfferApi=id=>api(`/api/admin/catalogue/offers/${id}`,{method:'DELETE'})
export const toggleOfferApi=(id,active)=>api(`/api/admin/catalogue/offers/${id}/active`,{method:'PATCH',body:{active}})
