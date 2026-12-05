import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from './layouts/AuthLayout';
import OwnerLayout from './layouts/OwnerLayout';
import Login from './pages/auth/Login';
import OwnerDashboard from './pages/owner/OwnerDashboard';
import ProtectedRoute from './components/common/ProtectedRoute';
import TenantLayout from './layouts/TenantLayout';
import TenantDashboard from './pages/tenant/TenantDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
        </Route>

      <Route path="/tenant" element={<ProtectedRoute role="tenant" />}>
        <Route element={<TenantLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TenantDashboard />} />
        </Route>
      </Route>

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
