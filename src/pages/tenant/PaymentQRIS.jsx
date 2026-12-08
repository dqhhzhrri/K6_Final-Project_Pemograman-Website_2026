import { formatRupiah } from '../../utils/format';

const SIZE = 25;

function finderCell(lx, ly) {
  if (lx > 6 || ly > 6) return false;
  const border = lx === 0 || lx === 6 || ly === 0 || ly === 6;
  const center = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
  return border || center;
}

// qris dummy
function buildPattern() {
  const cells = [];
  let seed = 7;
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

const PATTERN = buildPattern();

export default function PaymentQRIS({ amount }) {
  return (
    <div className="pay-panel pay-panel--center">
      <p className="pay-panel-title">Scan QRIS KostKu di bawah ini</p>
      <div className="qr-box">
        {/* TODO: ngeganti ke gambar QRIS asli */}
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} shapeRendering="crispEdges" role="img" aria-label="QR contoh">
          {PATTERN.map((c) => (
            <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill="var(--accent-dark)" />
          ))}
        </svg>
      </div>
      <p className="pay-hint">
        Nominal: <strong>{formatRupiah(amount)}</strong>
      </p>
      <p className="pay-hint">Gunakan aplikasi pembayaran pilihanmu untuk memindai. (QR ini masih contoh.)</p>
    </div>
  );
}