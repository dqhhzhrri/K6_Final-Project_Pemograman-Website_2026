import { emitDataChange } from './dataChangeService.js';

const PHOTO_PREFIX = 'kostku_profile_photo_';
export const PROFILE_PHOTO_EVENT = 'kostku:profile-photo';

export function getProfilePhoto(userId) {
  try {
    return localStorage.getItem(PHOTO_PREFIX + userId) || null;
  } catch {
    return null;
  }
}

export function setProfilePhoto(userId, dataUrl) {
  localStorage.setItem(PHOTO_PREFIX + userId, dataUrl);
  notify();
}

export function removeProfilePhoto(userId) {
  localStorage.removeItem(PHOTO_PREFIX + userId);
  notify();
}

function notify() {
  window.dispatchEvent(new Event(PROFILE_PHOTO_EVENT));
  emitDataChange(); 
}