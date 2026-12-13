import { apiGet, apiPost } from './apiClient';

export async function getTenantNotifications() {
  return (await apiGet('/api/notifikasi/penghuni')) || [];
}

export async function markTenantNotificationRead(notificationId) {
  return apiPost('/api/notifikasi/penghuni/read', { notificationId });
}
