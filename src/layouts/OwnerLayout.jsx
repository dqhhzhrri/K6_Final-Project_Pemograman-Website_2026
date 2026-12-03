import { NavLink, Outlet } from "react-router-dom";
import { RiNotification4Line, RiUserLine } from "@remixicon/react";

export default function OwnerLayout() {
    return (
        <div>
            <header className="owner-navbar">
                <div className="navbar-left">
                    <NavLink to="/owner/dashboard" className="navbar-brand">
                      KostKu
                    </NavLink>
                    <nav className="navbar-links">
                        <NavLink
                          to="/owner/dashboard"
                          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                        >
                          Dashboard
                        </NavLink>
                        <NavLink
                          to="/owner/keuangan"
                          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                        >
                          Keuangan
                        </NavLink>
                        <NavLink
                          to="/owner/verifikasi"
                          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                        >
                            Verifikasi
                        </NavLink>
                    </nav>
                </div>
                <div className="navbar-right">
                    <button type="button" className="icon-btn" aria-label="Notifikasi">
                        <RiNotification4Line size={22} color="rgba(34,37,42,1)" />
                    </button>
                    <button type="button" className="icon-btn" aria-label="Profil Pemilik">
                        <RiUserLine size={22} color="rgba(34,37,42,1)" />
                    </button>
                </div>
            </header>

            <main className="owner-container">
                <Outlet />
            </main>
        </div>

    );
}