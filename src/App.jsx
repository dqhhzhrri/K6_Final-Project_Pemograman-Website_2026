import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import OwnerLayout from './layouts/OwnerLayout';
import OwnerDashboard from './pages/owner/OwnerDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/owner/dashboard" replace />} />
        <Route path="/owner" element={<OwnerLayout />}>
          <Route path="dashboard" element={<OwnerDashboard />} />
          <Route
            path="keuangan"
            element={<h2>Halaman Laporan Keuangan (Segera Dibuat)</h2>}
          />
          <Route
            path="verifikasi"
            element={<h2>Halaman Verifikasi Pembayaran (Segera Dibuat)</h2>}
          />
          <Route
            path="penghuni"
            element={<h2>Form Tambah Penghuni</h2>}
          />
          <Route
            path="kamar"
            element={<h2>Form Tambah Kamar</h2>}
          />
          <Route
            path="tagihan"
            element={<h2>Form Catat Pemasukan / Pengeluaran</h2>}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
