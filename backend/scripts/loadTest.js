/**
 * Uji performa target: 100 request < 1 detik.
 * Penggunaan:
 *   npm run bench
 *   TARGET_URL=http://localhost:3000/api/dashboard/summary AUTH_TOKEN=<jwt> npm run bench
 */
const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3000/api/health';
const TOTAL_REQUESTS = Number(process.env.TOTAL_REQUESTS) || 100;
const AUTH_TOKEN = process.env.AUTH_TOKEN || '';

async function runLoadTest() {
  const headers = AUTH_TOKEN ? { Authorization: `Bearer ${AUTH_TOKEN}` } : {};

  // Warm-up 1 request agar koneksi & Neon pool siap
  await fetch(TARGET_URL, { headers });

  const latencies = [];
  let successCount = 0;
  let failCount = 0;

  const startedAt = performance.now();
  await Promise.all(
    Array.from({ length: TOTAL_REQUESTS }, async () => {
      const reqStart = performance.now();
      try {
        const res = await fetch(TARGET_URL, { headers });
        await res.text();
        latencies.push(performance.now() - reqStart);
        if (res.ok) successCount += 1;
        else failCount += 1;
      } catch {
        latencies.push(performance.now() - reqStart);
        failCount += 1;
      }
    })
  );
  const totalMs = performance.now() - startedAt;

  latencies.sort((a, b) => a - b);
  const avgMs = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const p95Ms = latencies[Math.floor(latencies.length * 0.95) - 1] ?? 0;

  console.log('=== HASIL LOAD TEST KOSTKU BACKEND ===');
  console.log(`Target URL     : ${TARGET_URL}`);
  console.log(`Total Request  : ${TOTAL_REQUESTS}`);
  console.log(`Sukses / Gagal : ${successCount} / ${failCount}`);
  console.log(`Total Waktu    : ${totalMs.toFixed(2)} ms`);
  console.log(`Rata-rata      : ${avgMs.toFixed(2)} ms`);
  console.log(`P95 Latency    : ${p95Ms.toFixed(2)} ms`);
  console.log(`Status Target  : ${totalMs < 1000 && failCount === 0 ? 'PASS (< 1 detik)' : 'PERLU OPTIMASI'}`);

  if (failCount > 0) process.exit(1);
}

runLoadTest().catch((err) => {
  console.error('Load test gagal dijalankan:', err.message);
  process.exit(1);
});
