import { apiGet } from './apiClient';

export async function getTenantNotifications() {
  return (await apiGet('/api/notifikasi/penghuni')) || [];
}
