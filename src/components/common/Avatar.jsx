import { useState } from 'react';

export default function Avatar({ name = '', photo = null, size = 40 }) {
  const [brokenUrl, setBrokenUrl] = useState(null);
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  const showPhoto = Boolean(photo && photo !== brokenUrl);

  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {showPhoto ? (
        <img
          src={photo}
          alt={`Foto profil ${name}`}
          onError={() => setBrokenUrl(photo)}
        />
      ) : (
        initial
      )}
    </span>
  );
}
