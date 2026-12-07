import SummaryCard from '../../components/owner/SummaryCard';
import VerificationCard from '../../components/owner/VerificationCard';

const INITIAL_VERIFICATIONS = [
  {
    id: 'ver-1',
    name: 'Einstein',
    room: 'Kamar A',
    submittedAt: '01 Desember 2026. 09:30',
    amount: 1500000,
    method: 'Transfer by BRI',
    status: 'menunggu',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Einstein_1921_by_F_Schmutzer_-_restoration.jpg/220px-Einstein_1921_by_F_Schmutzer_-_restoration.jpg',
    receipt: {
      date: '01 Des 2026 | 09:28:14 WIB',
      reference: '487192274579',
      source: 'EINSTEIN (5594 **** **** 532)',
      txType: 'Transfer bank lain',
      targetBank: 'BANK BCA',
    },
  },
  {
    id: 'ver-2',
    name: 'Steven',
    room: 'Kamar B',
    submittedAt: '01 Desember 2026. 11:30',
    amount: 1500000,
    method: 'Transfer by BRI',
    status: 'menunggu',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ed/Steven_Weinberg_2010.jpg/220px-Steven_Weinberg_2010.jpg',
    receipt: {
      date: '01 Des 2026 | 11:27:42 WIB',
      reference: '487192274580',
      source: 'STEVEN W (5594 **** **** 532)',
      txType: 'Transfer bank lain',
      targetBank: 'BANK BCA',
    },
  },
  {
    id: 'ver-3',
    name: 'Nikola',
    room: 'Kamar E',
    submittedAt: '21 November 2026. 08:30',
    amount: 1500000,
    method: 'Transfer by BRI',
    status: 'menunggu',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Tesla_circa_1890.jpeg/220px-Tesla_circa_1890.jpeg',
    receipt: {
      date: '21 Nov 2026 | 08:26:05 WIB',
      reference: '487192274581',
      source: 'NIKOLA T (5594 **** **** 532)',
      txType: 'Transfer bank lain',
      targetBank: 'BANK BCA',
    },
  },
];

export default function PaymentVerification() {
  return (
    <div>
      <div className="verification-header-row">
        <h1 className="page-title">Verifikasi Pembayaran</h1>
      </div>

      <div className="verification-layout">
        <aside className="verification-sidebar" aria-label="Ringkasan Verifikasi">
          <SummaryCard
            title="Menunggu Verifikasi"
            value="3 Transaksi"
            subtitle="Total (Rp 4.500.000)"
          />
          <SummaryCard
            title="Terverifikasi bulan ini"
            value="14 Transaksi"
            subtitle="Total (Rp 16.000.000)"
          />
          <SummaryCard
            title="Ditolak bulan ini"
            value="1 Transaksi"
            subtitle="Total (Rp 1.500.000)"
          />
        </aside>

        <section className="verification-grid" aria-label="Daftar Verifikasi Pembayaran">
          {INITIAL_VERIFICATIONS.map((item) => (
            <VerificationCard key={item.id} item={item} />
          ))}
        </section>
      </div>
    </div>
  );
}
