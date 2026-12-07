import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const MONTHLY_FINANCE_DATA = [
  { month: 'Januari', short: 'Jan', pemasukan: 5.2, pengeluaran: 3.5, laba: 1.7 },
  { month: 'Februari', short: 'Feb', pemasukan: 6.4, pengeluaran: 4.3, laba: 2.1 },
  { month: 'Maret', short: 'Mar', pemasukan: 5.9, pengeluaran: 3.8, laba: 2.1 },
  { month: 'April', short: 'Apr', pemasukan: 7.8, pengeluaran: 5.3, laba: 2.5 },
  { month: 'Mei', short: 'Mei', pemasukan: 7.2, pengeluaran: 4.9, laba: 2.3 },
  { month: 'Juni', short: 'Jun', pemasukan: 8.7, pengeluaran: 6.0, laba: 2.7 },
  { month: 'Juli', short: 'Jul', pemasukan: 8.2, pengeluaran: 5.3, laba: 2.9 },
  { month: 'Agustus', short: 'Agu', pemasukan: 9.5, pengeluaran: 6.7, laba: 2.8 },
  { month: 'September', short: 'Sep', pemasukan: 8.9, pengeluaran: 5.8, laba: 3.1 },
  { month: 'Oktober', short: 'Okt', pemasukan: 10.6, pengeluaran: 7.2, laba: 3.4 },
  { month: 'November', short: 'Nov', pemasukan: 10.1, pengeluaran: 6.6, laba: 3.5 },
  { month: 'Desember', short: 'Des', pemasukan: 11.4, pengeluaran: 7.9, laba: 3.5 },
];

const TOTAL_LABA_JT = MONTHLY_FINANCE_DATA.reduce((sum, item) => sum + item.laba, 0)
  .toFixed(1)
  .replace('.', ',');

function StaggeredTick({ x, y, payload, index }) {
  const dy = index % 2 === 0 ? 10 : 24;
  return (
    <text
      x={x}
      y={y}
      dy={dy}
      textAnchor="middle"
      fill="#47484C"
      fontSize={11}
      fontWeight={500}
    >
      {payload.value}
    </text>
  );
}

function FinanceTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div
      style={{
        backgroundColor: '#F9F8F5',
        border: '1.5px solid #22252A',
        borderRadius: '10px',
        padding: '0.55rem 0.8rem',
        fontSize: '0.82rem',
        boxShadow: '0 4px 12px rgba(31, 41, 55, 0.12)',
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: '0.25rem', color: '#14171E' }}>
        {label}
      </div>
      {payload.map((entry) => (
        <div
          key={entry.dataKey}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: '#47484C',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: entry.color,
              display: 'inline-block',
            }}
          />
          <span>{entry.name}:</span>
          <strong style={{ color: '#14171E' }}>
            Rp {String(entry.value).replace('.', ',')} Jt
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function FinanceCharts() {
  return (
    <section className="finance-charts-grid" aria-label="Grafik Keuangan">
      <div className="kost-card finance-card">
        <div className="finance-card-header">
          <h2 className="finance-card-title">Tren Pemasukan dan Pengeluaran</h2>
        </div>

        <div className="finance-chart-subrow">
          <span>Rupiah</span>
          <div className="finance-legend">
            <span className="finance-legend-item">
              <span className="legend-line-solid" aria-hidden="true" />
              Pemasukan
            </span>
            <span className="finance-legend-item">
              <span className="legend-line-dashed" aria-hidden="true" />
              Pengeluaran
            </span>
          </div>
        </div>

        <div className="finance-chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={MONTHLY_FINANCE_DATA}
              margin={{ top: 8, right: 14, left: -16, bottom: 8 }}
            >
              <CartesianGrid stroke="#E2E0D8" vertical={false} />
              <XAxis
                dataKey="month"
                interval={0}
                height={42}
                tickLine={false}
                axisLine={{ stroke: '#D5D4CD' }}
                tick={<StaggeredTick />}
              />
              <YAxis
                domain={[0, 12]}
                ticks={[0, 2, 4, 6, 8, 10, 12]}
                tickFormatter={(v) => (v === 0 ? '0' : `${v} Jt`)}
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#47484C', fontSize: 11 }}
              />
              <Tooltip content={<FinanceTooltip />} />
              <Line
                type="linear"
                dataKey="pemasukan"
                name="Pemasukan"
                stroke="#162B4D"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#162B4D', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="linear"
                dataKey="pengeluaran"
                name="Pengeluaran"
                stroke="#A85532"
                strokeWidth={2.5}
                strokeDasharray="5 3"
                dot={{ r: 3, fill: '#A85532', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="finance-card-footer">
          <span>Ringkasan Januari–Desember</span>
          <span>Jt = juta rupiah</span>
        </div>
      </div>

      <div className="kost-card finance-card">
        <div className="finance-card-header">
          <h2 className="finance-card-title">Laba Bersih</h2>
        </div>

        <div className="finance-chart-wrap" style={{ marginTop: '1.15rem' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={MONTHLY_FINANCE_DATA}
              margin={{ top: 8, right: 8, left: -18, bottom: 8 }}
            >
              <CartesianGrid stroke="#E2E0D8" vertical={false} />
              <XAxis
                dataKey="short"
                interval={0}
                height={42}
                tickLine={false}
                axisLine={{ stroke: '#D5D4CD' }}
                tick={<StaggeredTick />}
              />
              <YAxis
                domain={[0, 4]}
                ticks={[0, 1, 2, 3, 4]}
                tickFormatter={(v) => (v === 0 ? '0' : `${v} Jt`)}
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#47484C', fontSize: 11 }}
              />
              <Tooltip content={<FinanceTooltip />} cursor={{ fill: 'rgba(22, 43, 77, 0.06)' }} />
              <Bar
                dataKey="laba"
                name="Laba Bersih"
                fill="#162B4D"
                radius={[4, 4, 0, 0]}
                maxBarSize={16}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="finance-card-footer">
          <span className="finance-total-highlight">Total Rp{TOTAL_LABA_JT} Jt</span>
          <span>Jt = juta rupiah</span>
        </div>
      </div>
    </section>
  );
}
