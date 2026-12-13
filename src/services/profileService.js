import { apiDelete, apiPost } from './apiClient.js';
import { emitDataChange } from './dataChangeService.js';
export const PROFILE_PHOTO_EVENT = 'kostku:profile-photo';

export async function uploadProfilePhoto(dataUrl) {
  const blob = await fetch(dataUrl).then((response) => response.blob());
  const formData = new FormData();
  formData.append('photo', blob, 'profile.jpg');

  const user = await apiPost('/api/profile/photo', formData);
  notify(user.id, user.avatarUrl);
  return user.avatarUrl;
}

export async function removeProfilePhoto(userId) {
  const user = await apiDelete('/api/profile/photo');
  notify(user.id ?? userId, user.avatarUrl);
  return user.avatarUrl;
}

function notify(userId, avatarUrl) {
  window.dispatchEvent(
    new CustomEvent(PROFILE_PHOTO_EVENT, {
      detail: { userId: String(userId), avatarUrl: avatarUrl || null },
    })
  );
  emitDataChange();
}
