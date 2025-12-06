// src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { api, setToken } from '../api';
import { useNavigate, Link } from 'react-router-dom';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/auth/login', form);
      // backend harus mengirim { token, user: { ..., role } } atau { token, role }
      const token = res.data.token;
      const role =
        res.data.role || res.data.user?.role || 'user'; // fallback user

      setToken(token, role);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h2 className="auth-title">Masuk ke Le Parfum</h2>
        <p className="auth-subtitle">
          Nikmati pengalaman belanja parfum yang elegan dan praktis.
        </p>
        {error && <p style={{ color: '#e03131', fontSize: 13 }}>{error}</p>}
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              name="email"
              type="email"
              className="input"
              value={form.email}
              onChange={handleChange}
              placeholder="contoh@mail.com"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              name="password"
              type="password"
              className="input"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Masuk
          </button>
        </form>
        <p
          style={{
            marginTop: 12,
            fontSize: 13,
          }}
        >
          Belum punya akun?{' '}
          <Link to="/register" style={{ color: '#ff6b6b' }}>
            Buat akun baru
          </Link>
        </p>
      </div>
    </div>
  );
}
