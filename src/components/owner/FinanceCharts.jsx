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

export default function FinanceCharts({ data }) {
  const chartData = data || [];
  const maxValue = Math.max(
    1,
    ...chartData.flatMap((item) => [item.pemasukan, item.pengeluaran, item.laba])
  );
  const axisMax = Math.ceil(maxValue);
  const axisTicks = [0, 1, 2, 3, 4].map((step) => (axisMax * step) / 4);
  const profitAxisMin = Math.min(0, ...chartData.map((item) => item.laba));
  const profitTicks = [0, 1, 2, 3, 4].map(
    (step) => profitAxisMin + ((axisMax - profitAxisMin) * step) / 4
  );
  const totalProfit = chartData.reduce((sum, item) => sum + item.laba, 0);
  const formattedProfit = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 1,
  }).format(totalProfit);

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
              data={chartData}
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
                domain={[0, axisMax]}
                ticks={axisTicks}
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
              data={chartData}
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
                domain={[profitAxisMin, axisMax]}
                ticks={profitTicks}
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
          <span className="finance-total-highlight">Total Rp{formattedProfit} Jt</span>
          <span>Jt = juta rupiah</span>
        </div>
      </div>
    </section>
  );
}
