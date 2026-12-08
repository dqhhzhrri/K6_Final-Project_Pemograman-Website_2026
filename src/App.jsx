import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from './layouts/AuthLayout';
import OwnerLayout from './layouts/OwnerLayout';
import TenantLayout from './layouts/TenantLayout';
import Login from './pages/auth/Login';
import OwnerDashboard from './pages/owner/OwnerDashboard';
import MonthlyReport from './pages/owner/MonthlyReport';
import PaymentVerification from './pages/owner/PaymentVerification';
import ManageTenants from './pages/owner/ManageTenants';
import ManageRooms from './pages/owner/ManageRooms';
import ManageBills from './pages/owner/ManageBills';
import TenantDashboard from './pages/tenant/TenantDashboard';
import PaymentMethod from './pages/tenant/PaymentMethod';
import UploadProof from './pages/tenant/UploadProof';
import BillDetail from './pages/tenant/BillDetail';
import PaymentHistory from './pages/tenant/PaymentHistory';
import Complaint from './pages/tenant/Complaint';
import ProtectedRoute from './components/common/ProtectedRoute';
import ManageComplaints from './pages/owner/ManageComplaints';
import RouteErrorPage from './components/common/RouteErrorPage';
import Button from './components/common/Button';
import { getSession, homePathFor, logout } from './services/authService';
import Profile from './pages/tenant/Profile';
import Landing from './pages/Landing';


function TenantPlaceholder() {
  return (
    <div style={{ padding: '2rem' }}>
      <h2>Dashboard Penghuni (segera dibuat)</h2>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          logout();
          window.location.href = '/login';
        }}
      >
        Keluar
      </Button>
    </div>
  );
}

function NotFoundPage() {
  const session = getSession();

  return (
    <RouteErrorPage
      statusCode="404"
      title="Halaman Tidak Ditemukan"
      description="Halaman yang kamu cari tidak tersedia atau alamatnya salah."
      to={session ? homePathFor(session.role) : '/login'}
    />
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
        </Route>

        <Route path="/tenant" element={<ProtectedRoute role="tenant" />}>
          <Route element={<TenantLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<TenantDashboard />} />
            <Route path="pembayaran" element={<PaymentMethod />} />
            <Route path="tagihan" element={<BillDetail />} />
            <Route path="riwayat" element={<PaymentHistory />} />
            <Route path="komplain" element={<Complaint />} />
            <Route path="pembayaran/bukti" element={<UploadProof />} />
            <Route path="profil" element={<Profile />} />
          </Route>
        </Route>

        <Route path="/owner" element={<ProtectedRoute role="owner" />}>
          <Route element={<OwnerLayout />}>
            <Route path="dashboard" element={<OwnerDashboard />} />
            <Route path="keuangan" element={<MonthlyReport />} />
            <Route path="verifikasi" element={<PaymentVerification />} />
            <Route path="komplain" element={<ManageComplaints />} />
            <Route path="penghuni" element={<ManageTenants />} />
            <Route path="kamar" element={<ManageRooms />} />
            <Route path="tagihan" element={<ManageBills />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
