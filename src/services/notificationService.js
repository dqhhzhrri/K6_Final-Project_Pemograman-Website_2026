import { DEFAULT_AVATAR } from './tenantService.js';

export const NOTIFICATION_TYPE = {
  PAYMENT: 'payment',
  COMPLAINT: 'complaint',
};

let ownerNotificationsCache = [];

export function setOwnerNotificationsCache(apiPayload) {
  const rawItems = Array.isArray(apiPayload)
    ? apiPayload
    : Array.isArray(apiPayload?.items)
      ? apiPayload.items
      : [];
  ownerNotificationsCache = rawItems.map((item) => ({
    ...item,
    avatar: item.avatar || DEFAULT_AVATAR,
  }));
}

export function clearOwnerNotificationsCache() {
  ownerNotificationsCache = [];
}

export function formatNotificationTime(isoString, now = new Date()) {
  if (!isoString) return 'Baru saja';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Baru saja';

  const diffMs = now.getTime() - date.getTime();
  if (diffMs >= 0) {
    const diffMinutes = Math.floor(diffMs / 60000);
    if (diffMinutes < 1) return 'Baru saja';
    if (diffMinutes < 60) return `${diffMinutes} menit yang lalu`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} jam yang lalu`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays <= 7) return `${diffDays} hari yang lalu`;
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date);
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} • ${hours}:${minutes}`;
}

export function getOwnerNotifications() {
  return ownerNotificationsCache;
}
