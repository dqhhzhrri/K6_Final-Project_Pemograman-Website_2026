import { apiRequest } from './apiClient.js';
import { emitDataChange } from './dataChangeService.js';

export const PROFILE_PHOTO_EVENT = 'kostku:profile-photo';

const photoCache = new Map();

function notify() {
  window.dispatchEvent(new Event(PROFILE_PHOTO_EVENT));
  emitDataChange();
}

export function setProfilePhotoCache(userId, url) {
  if (!userId) return;
  if (url) photoCache.set(String(userId), url);
  else photoCache.delete(String(userId));
  notify();
}

export function clearProfilePhotoCache() {
  photoCache.clear();
  notify();
}

export function getProfilePhoto(userId) {
  if (!userId) return null;
  return photoCache.get(String(userId)) || null;
}

export async function uploadProfilePhotoFile(userId, file) {
  const formData = new FormData();
  formData.append('photo', file);
  const res = await apiRequest('/api/profile/photo', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
  const nextUrl = res.data?.avatarUrl || null;
  setProfilePhotoCache(userId, nextUrl);
  return nextUrl;
}

export function setProfilePhoto(userId, dataUrl) {
  setProfilePhotoCache(userId, dataUrl);
}

export async function removeProfilePhoto(userId) {
  await apiRequest('/api/profile/photo', { method: 'DELETE' });
  setProfilePhotoCache(userId, null);
}
