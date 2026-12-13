import { apiRequest } from './apiClient.js';
import { ROLES, getSession } from './authService.js';
import { clearComplaintsCache, setComplaintsCache } from './complaintService.js';
import { emitDataChange } from './dataChangeService.js';
import { clearTransactionsCache, setTransactionsCache } from './financeService.js';
import {
  clearOwnerNotificationsCache,
  setOwnerNotificationsCache,
} from './notificationService.js';
import {
  clearBillsCache,
  setBillsCache,
  setOwnerPaymentInfoCache,
  setPaymentMethodsCache,
} from './paymentService.js';
import { clearProfilePhotoCache, setProfilePhotoCache } from './profileService.js';
import {
  clearTenantNotificationsCache,
  setTenantNotificationsCache,
} from './tenantNotificationService.js';
import {
  clearTenantCaches,
  setFacilitiesCache,
  setRoomsCache,
  setTenantsCache,
} from './tenantService.js';

export function clearAllDataCaches() {
  clearTenantCaches();
  clearBillsCache();
  clearComplaintsCache();
  clearTransactionsCache();
  clearOwnerNotificationsCache();
  clearTenantNotificationsCache();
  clearProfilePhotoCache();
  emitDataChange();
}

export async function syncDataForRole(role, signal) {
  const session = getSession();
  const effectiveRole = role || session?.role;
  if (!effectiveRole) return;

  if (effectiveRole === ROLES.OWNER) {
    const [roomsRes, tenantsRes, facilitiesRes, billsRes, complaintsRes, txRes, notifRes] =
      await Promise.all([
        apiRequest('/api/kamar', { signal }),
        apiRequest('/api/penghuni', { signal }),
        apiRequest('/api/fasilitas', { signal }),
        apiRequest('/api/tagihan?limit=100', { signal }),
        apiRequest('/api/komplain', { signal }),
        apiRequest('/api/transaksi', { signal }),
        apiRequest('/api/notifikasi', { signal }),
      ]);

    setRoomsCache(roomsRes.data);
    setTenantsCache(tenantsRes.data);
    setFacilitiesCache(facilitiesRes.data);
    setBillsCache(billsRes.data);
    setComplaintsCache(complaintsRes.data);
    setTransactionsCache(txRes.data);
    setOwnerNotificationsCache(notifRes.data);
    emitDataChange();
    return;
  }

  const [billsRes, complaintsRes, notifRes, methodsRes, profileRes] = await Promise.all([
    apiRequest('/api/tagihan?limit=100', { signal }),
    apiRequest('/api/komplain', { signal }),
    apiRequest('/api/notifikasi', { signal }),
    apiRequest('/api/payment-methods', { signal }),
    apiRequest('/api/profile', { signal }),
  ]);

  setBillsCache(billsRes.data);
  setComplaintsCache(complaintsRes.data);
  setTenantNotificationsCache(notifRes.data);
  if (methodsRes.data?.methods) {
    setPaymentMethodsCache(methodsRes.data.methods);
  }
  if (methodsRes.data?.ownerPaymentInfo) {
    setOwnerPaymentInfoCache(methodsRes.data.ownerPaymentInfo);
  }
  if (profileRes.data?.id) {
    setProfilePhotoCache(profileRes.data.id, profileRes.data.avatarUrl || null);
  }
  emitDataChange();
}
