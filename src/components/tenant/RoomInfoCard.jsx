import { formatDate } from '../../utils/format';

export default function RoomInfoCard({ user, rent }) {
  return (
    <section className="t-card">
      <div className="room-title">
        <span className="t-card-label">Kamar</span>
        <span className="room-letter">{user.room}</span>
      </div>

      <div className="info-row">
        <span>Durasi sewa</span>
        <span>{rent.months} bulan</span>
      </div>
      <div className="info-row">
        <span>Periode</span>
        <span>
          {formatDate(rent.start)} – {formatDate(rent.end)}
        </span>
      </div>
      <div className="info-row">
        <span>Sisa masa sewa</span>
        <span>{rent.daysLeft > 0 ? `${rent.daysLeft} hari lagi` : 'Masa sewa selesai'}</span>
      </div>
    </section>
  );
}