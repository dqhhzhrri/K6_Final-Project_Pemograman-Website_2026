let tenantNotificationsCache = [];

export function setTenantNotificationsCache(apiPayload) {
  const rawItems = Array.isArray(apiPayload)
    ? apiPayload
    : Array.isArray(apiPayload?.items)
      ? apiPayload.items
      : [];
  tenantNotificationsCache = rawItems;
}

export function clearTenantNotificationsCache() {
  tenantNotificationsCache = [];
}

export function getTenantNotifications() {
  return tenantNotificationsCache;
}
