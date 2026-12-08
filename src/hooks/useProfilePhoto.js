import { useEffect, useState } from 'react';
import { PROFILE_PHOTO_EVENT, getProfilePhoto } from '../services/profileService';

export default function useProfilePhoto(userId) {
  const [photo, setPhoto] = useState(() => getProfilePhoto(userId));

  useEffect(() => {
    const refresh = () => setPhoto(getProfilePhoto(userId));
    window.addEventListener(PROFILE_PHOTO_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(PROFILE_PHOTO_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [userId]);

  return photo;
}