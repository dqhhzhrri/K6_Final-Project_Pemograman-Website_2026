import { useEffect, useState } from 'react';
import { PROFILE_PHOTO_EVENT } from '../services/profileService';

export default function useProfilePhoto(userId, initialPhoto = null) {
  const [photoOverride, setPhotoOverride] = useState(null);
  const photo =
    photoOverride?.userId === String(userId)
      ? photoOverride.avatarUrl
      : initialPhoto || null;

  useEffect(() => {
    const refresh = (event) => {
      if (event.detail?.userId === String(userId)) {
        setPhotoOverride({
          userId: event.detail.userId,
          avatarUrl: event.detail.avatarUrl,
        });
      }
    };
    window.addEventListener(PROFILE_PHOTO_EVENT, refresh);
    return () => {
      window.removeEventListener(PROFILE_PHOTO_EVENT, refresh);
    };
  }, [userId]);

  return photo;
}