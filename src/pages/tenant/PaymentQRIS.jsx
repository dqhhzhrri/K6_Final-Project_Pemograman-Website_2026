import { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '../../components/common/Button';
import { BILL_STATUS } from '../../services/paymentService';
import { createQrisPayment, getQrisStatus, simulateQrisPaid } from '../../services/qrisService';
import { formatRupiah } from '../../utils/format';

const SIZE = 25;
const POLL_MS = 4000;

function finderCell(lx, ly) {
  if (lx > 6 || ly > 6) return false;
  const border = lx === 0 || lx === 6 || ly === 0 || ly === 6;
  const center = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
  return border || center;
}

function hashSeed(text) {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 233280;
  return h || 7;
}

// Pola QR tiruan, hanya dipakai kalau gateway belum kasih gambar (mode mock).
function buildPattern(seedText) {
  const cells = [];
  let seed = hashSeed(seedText);
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const left = x < 8;
      const right = x >= SIZE - 8;
      const top = y < 8;
      const bottom = y >= SIZE - 8;
      let filled;
      if ((left && top) || (right && top) || (left && bottom)) {
        const lx = right ? SIZE - 1 - x : x;
        const ly = bottom ? SIZE - 1 - y : y;
        filled = finderCell(lx, ly);
      } else {
        filled = rand() > 0.52;
      }
      if (filled) cells.push({ x, y });
    }
  }
  return cells;
}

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
  const pattern = buildPattern(qris.orderId || 'KOSTKU');
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} shapeRendering="crispEdges" role="img" aria-label="QR contoh">
      {pattern.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill="var(--accent-dark)" />
      ))}
    </svg>
  );
}

function formatCountdown(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function PaymentQRIS({ bill, onPaid }) {
  const billId = bill.id;
  const [phase, setPhase] = useState('loading'); // loading | waiting | expired | paid | error
  const [qris, setQris] = useState(null);
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const onPaidRef = useRef(onPaid);

  useEffect(() => {
    onPaidRef.current = onPaid;
  }, [onPaid]);

  const start = useCallback(async () => {
    setPhase('loading');
    setError('');
    try {
      const data = await createQrisPayment(billId);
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

  // Hitung mundur + cek status ke BE secara berkala.
  useEffect(() => {
    if (phase !== 'waiting' || !qris) return undefined;
    let stopped = false;

    async function check() {
      try {
        const { status } = await getQrisStatus(billId);
        if (stopped) return;
        if (status === BILL_STATUS.PAID) {
          setPhase('paid');
          onPaidRef.current?.();
        } else if (status === BILL_STATUS.EXPIRED) {
          setPhase('expired');
        }
      } catch {
        // gagal sesaat (jaringan), coba lagi di putaran berikutnya
      }
    }

    function tick() {
      const left = Math.max(0, Math.round((new Date(qris.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) check();
    }

    tick();
    const clock = setInterval(tick, 1000);
    const poll = setInterval(check, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(clock);
      clearInterval(poll);
    };
  }, [phase, qris, billId]);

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

  if (phase === 'expired') {
    return (
      <div className="pay-panel pay-panel--center">
        <p className="pay-panel-title">QR sudah kadaluarsa</p>
        <p className="pay-hint">Waktu pembayaran habis. Buat QR baru untuk melanjutkan.</p>
        <Button onClick={start}>Buat QR Baru</Button>
      </div>
    );
  }

  if (phase === 'paid') {
    return (
      <div className="pay-panel pay-panel--center">
        <p className="pay-panel-title">Pembayaran berhasil 🎉</p>
        <p className="pay-hint">Pembayaranmu sudah terkonfirmasi otomatis. Mengalihkan ke dashboard…</p>
      </div>
    );
  }

  return (
    <div className="pay-panel pay-panel--center">
      <p className="pay-panel-title">Scan QRIS KostKu di bawah ini</p>
      <div className="qr-box">
        <QrView qris={qris} />
      </div>
      <p className="pay-hint">
        Nominal: <strong>{formatRupiah(qris.amount ?? bill.amount)}</strong>
      </p>
      <p className={`qr-timer ${secondsLeft <= 60 ? 'qr-timer--urgent' : ''}`} aria-live="polite">
        Bayar sebelum <strong>{formatCountdown(secondsLeft)}</strong>
      </p>
      <p className="pay-hint">
        Gunakan aplikasi e-wallet atau m-banking untuk memindai. Status diperbarui otomatis,
        tidak perlu upload bukti. Jangan tutup halaman ini sampai pembayaran selesai.
      </p>
      {import.meta.env.DEV && !qris.qrImageUrl && (
        <button
          type="button"
          className="qr-dev-btn"
          onClick={() => simulateQrisPaid(billId)}
        >
          [DEV] Simulasikan pembayaran berhasil
        </button>
      )}
    </div>
  );
}