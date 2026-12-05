import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { RiLogoutBoxRLine } from '@remixicon/react';
import Button from '../components/common/Button';
import { getSession, logout } from '../services/authService';
import '../styles/tenant.css';

export default function TenantLayout() {
  const navigate = useNavigate();
  const user = getSession();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="tenant-shell">
      <header className="tenant-header">
        <div className="tenant-brand">KostKu</div>

        <nav className="tenant-nav">
          <NavLink to="/tenant/dashboard">Beranda</NavLink>
        </nav>

        <div className="tenant-user">
          <span className="tenant-user-name">{user?.name}</span>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <RiLogoutBoxRLine size={16} /> Keluar
          </Button>
        </div>
      </header>

      <main className="tenant-main">
        <Outlet />
      </main>
    </div>
  );
}