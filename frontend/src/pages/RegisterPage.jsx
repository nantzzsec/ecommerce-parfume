
import React, { useState } from 'react';
import { api } from '../api';
import { useNavigate, Link } from 'react-router-dom';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/register', form);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Register gagal');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h2 className="auth-title">Buat akun baru</h2>
        <p className="auth-subtitle">
          Daftar dan mulai kurasi koleksi parfum favoritmu.
        </p>
        {error && <p style={{ color: '#e03131', fontSize: 13 }}>{error}</p>}
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Nama lengkap</label>
            <input
              name="name"
              className="input"
              value={form.name}
              onChange={handleChange}
              placeholder="Nama kamu"
              required
            />
          </div>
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
            Daftar
          </button>
        </form>
        <p
          style={{
            marginTop: 12,
            fontSize: 13,
          }}
        >
          Sudah punya akun?{' '}
          <Link to="/login" style={{ color: '#ff6b6b' }}>
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
