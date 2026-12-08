import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthLayout from './layouts/AuthLayout';
import OwnerLayout from './layouts/OwnerLayout';
import Login from './pages/auth/Login';
import OwnerDashboard from './pages/owner/OwnerDashboard';
import MonthlyReport from './pages/owner/MonthlyReport';
import PaymentVerification from './pages/owner/PaymentVerification';
import ManageTenants from './pages/owner/ManageTenants';
import ManageRooms from './pages/owner/ManageRooms';
import ManageBills from './pages/owner/ManageBills';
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
          <Route path="keuangan" element={<MonthlyReport />} />
          <Route path="verifikasi" element={<PaymentVerification />} />
          <Route path="penghuni" element={<ManageTenants />} />
          <Route path="kamar" element={<ManageRooms />} />
          <Route path="tagihan" element={<ManageBills />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
