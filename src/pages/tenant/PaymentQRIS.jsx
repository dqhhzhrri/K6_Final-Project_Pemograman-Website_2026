import { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '../../components/common/Button';
import { createQrisPayment } from '../../services/qrisService';
import { formatRupiah } from '../../utils/format';

function QrView({ qris }) {
  if (qris.qrImageUrl) {
    return <img className="qr-img" src={qris.qrImageUrl} alt="QRIS KostKu" />;
  }
  if (qris.qrString) {
    return (
      <QRCodeSVG
        value={qris.qrString}
        size={210}
        level="M"
        includeMargin
        aria-label="QRIS KostKu"
      />
    );
  }
  return null;
}

export default function PaymentQRIS({ bill }) {
  const billId = bill.id;
  const [phase, setPhase] = useState('loading');
  const [qris, setQris] = useState(null);
  const [error, setError] = useState('');

  const start = useCallback(async () => {
    setPhase('loading');
    setError('');
    try {
      const data = await createQrisPayment(billId);
      if (!data?.qrImageUrl && !data?.qrString) {
        throw new Error('Server tidak mengembalikan kode QR yang valid.');
      }
      setQris(data);
      setPhase('waiting');
    } catch (e) {
      setError(e.message || 'Gagal membuat QRIS. Coba lagi.');
      setPhase('error');
    }
  }, [billId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      start();
    }, 0);
    return () => clearTimeout(timer);
  }, [start]);

  if (phase === 'loading') {
    return (
      <div className="pay-panel pay-panel--center">
        <p className="pay-hint">Menyiapkan QRIS…</p>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="pay-panel pay-panel--center">
        <p className="pay-panel-title">QRIS belum bisa dibuat</p>
        <p className="form-error" role="alert">{error}</p>
        <Button onClick={start}>Coba Lagi</Button>
      </div>
    );
  }

  return (
    <div className="pay-panel pay-panel--center">
      <p className="pay-panel-title">Scan QRIS KostKu di bawah ini</p>
      {qris.merchantName && (
        <p className="pay-hint">
          Merchant: <strong>{qris.merchantName}</strong>
        </p>
      )}
      <div className="qr-box">
        <QrView qris={qris} />
      </div>
      <p className="pay-hint">
        Nominal otomatis: <strong>{formatRupiah(qris.amount ?? bill.amount)}</strong>. Setelah membayar,
        pilih “Saya Sudah Bayar” untuk mengunggah bukti pembayaran.
      </p>
      <p className="pay-hint">
        Pembayaran QRIS akan diperiksa oleh pemilik kos setelah bukti dikirim.
      </p>
    </div>
  );
}