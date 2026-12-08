import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { RiLogoutBoxRLine, RiMenuLine } from '@remixicon/react';
import TenantNotification from '../components/tenant/TenantNotification';
import { getSession, logout } from '../services/authService';
import '../styles/tenant.css';

const MENU = [['dashboard', 'Beranda'], ['tagihan', 'Tagihan'], ['riwayat', 'Riwayat'], ['komplain', 'Komplain']];

export default function TenantLayout() {
  const navigate = useNavigate();
  const user = getSession();
  const [open, setOpen] = useState(false);

  return (
    <div className="tenant-shell">
      {open && <div className="side-shade" onClick={() => setOpen(false)} />}
      <aside className={`side ${open ? 'open' : ''}`}>
        <div className="tenant-brand">KostKu</div>
        <nav>
          {MENU.map(([path, label]) => (
            <NavLink key={path} to={`/tenant/${path}`} onClick={() => setOpen(false)}>{label}</NavLink>
          ))}
        </nav>
        <button type="button" className="side-logout" onClick={() => { logout(); navigate('/login', { replace: true }); }}>
          <RiLogoutBoxRLine size={18} /> Keluar
        </button>
      </aside>
      <div className="side-content">
        <header className="side-top">
          <button type="button" className="side-burger" aria-label="Buka menu" onClick={() => setOpen(true)}><RiMenuLine /></button>
          <span>{user.name}</span>
          <TenantNotification />
        </header>
        <main className="tenant-main"><Outlet /></main>
      </div>
    </div>
  );
}
