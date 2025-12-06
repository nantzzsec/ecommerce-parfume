// src/pages/AppLayout.jsx
import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { clearToken, getToken, getRole } from '../api';

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = getToken();
  const role = getRole(); // <-- ambil role user

  const handleLogout = () => {
    clearToken();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <div className="app-shell">
      <nav className="navbar">
        <div className="navbar-left">
          <div className="navbar-logo" />
          <div className="navbar-brand">
            <span className="navbar-title">Le Parfum</span>
            <span className="navbar-subtitle">Artisan fragrance market</span>
          </div>
        </div>

        <div className="navbar-links">
          <Link
            to="/"
            className={`nav-link ${isActive('/') ? 'nav-link-active' : ''}`}
          >
            Produk
          </Link>

          <Link
            to="/profile"
            className={`nav-link ${
              isActive('/profile') ? 'nav-link-active' : ''
            }`}
          >
            Profil
          </Link>

          {/* 👇 Hanya tampil kalau role-nya admin */}
          {role === 'admin' && (
            <Link
              to="/admin"
              className={`nav-link ${
                isActive('/admin') ? 'nav-link-active' : ''
              }`}
            >
              Admin
            </Link>
          )}
        </div>

        <div className="navbar-actions">
          {!token ? (
            <>
              <button
                className="btn btn-outline"
                onClick={() => navigate('/login')}
              >
                Masuk
              </button>
              <button
                className="btn btn-primary"
                onClick={() => navigate('/register')}
              >
                Daftar
              </button>
            </>
          ) : (
            <button className="btn btn-outline" onClick={handleLogout}>
              Keluar
            </button>
          )}
        </div>
      </nav>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
