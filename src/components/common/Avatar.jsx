export default function Avatar({ name = '', photo = null, size = 40 }) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {photo ? <img src={photo} alt={`Foto profil ${name}`} /> : initial}
    </span>
  );
}