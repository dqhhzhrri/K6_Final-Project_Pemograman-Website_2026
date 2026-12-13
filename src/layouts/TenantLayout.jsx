import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { RiLogoutBoxRLine, RiMenuLine } from '@remixicon/react';
import Avatar from '../components/common/Avatar';
import TenantNotification from '../components/tenant/TenantNotification';
import useProfilePhoto from '../hooks/useProfilePhoto';
import { getSession, logout } from '../services/authService';
import { clearAllDataCaches } from '../services/syncService';
import '../styles/tenant.css';

const MENU = [
  ['dashboard', 'Beranda'],
  ['tagihan', 'Tagihan'],
  ['riwayat', 'Riwayat'],
  ['komplain', 'Komplain'],
  ['profil', 'Profil'],
];

export default function TenantLayout() {
  const navigate = useNavigate();
  const user = getSession();
  const photo = useProfilePhoto(user?.id, user?.avatarUrl);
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
        <button type="button" className="side-logout" onClick={() => { logout(); navigate('/login', { replace: true }); queueMicrotask(() => clearAllDataCaches()); }}>
          <RiLogoutBoxRLine size={18} /> Keluar
        </button>
      </aside>
      <div className="side-content">
        <header className="side-top">
          <button type="button" className="side-burger" aria-label="Buka menu" onClick={() => setOpen(true)}><RiMenuLine /></button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Link to="/tenant/profil" className="tenant-avatar-link" aria-label="Profil saya">
              <Avatar name={user?.name} photo={photo} size={36} />
            </Link>
            <span>{user?.name}</span>
          </div>
          <TenantNotification />
        </header>
        <main className="tenant-main"><Outlet /></main>
      </div>
    </div>
  );
}
