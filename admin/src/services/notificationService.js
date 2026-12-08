import {api} from '../api'
export const getNotificationsApi = () => api('/api/admin/notifications')
export const markNotificationReadApi = id => api(`/api/admin/notifications/${id}/read`, {method: 'POST'})
export const markAllNotificationsReadApi = () => api('/api/admin/notifications/read-all', {method: 'POST'})
