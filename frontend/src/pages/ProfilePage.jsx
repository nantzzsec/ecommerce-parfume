import React, { useEffect, useState } from 'react';
import { api, getToken } from '../api';
import { useNavigate } from 'react-router-dom';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address_line: '',
    city: '',
    postal_code: '',
  });
  const [saving, setSaving] = useState(false);

  const [otpEmail, setOtpEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpMessage, setOtpMessage] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    if (!getToken()) {
      navigate('/login');
      return;
    }
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await api.get('/profile');
      setProfile(res.data);
      setForm({
        name: res.data.name || '',
        phone: res.data.phone || '',
        address_line: res.data.address_line || '',
        city: res.data.city || '',
        postal_code: res.data.postal_code || '',
      });
      setOtpEmail(res.data.email); // default email user
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profile', form);
      alert('Profil berhasil disimpan');
      loadProfile();
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan profil');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestOtp = async () => {
    try {
      setOtpMessage('');
      await api.post('/auth/request-password-otp', { email: otpEmail });
      setOtpMessage('OTP sudah dikirim ke email.');
    } catch (err) {
      console.error(err);
      setOtpMessage(err.response?.data?.message || 'Gagal mengirim OTP');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const body = {
        email: otpEmail,
        otp,
        new_password: newPassword,
      };
      await api.post('/auth/change-password-otp', body);
      alert('Password berhasil diubah');
      setOtp('');
      setNewPassword('');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Gagal mengubah password');
    }
  };

  if (!profile) return <p>Memuat profil...</p>;

  return (
    <div className="profile-card card">
      <div className="page-header" style={{ marginBottom: 10 }}>
        <h1 className="page-title">Profil akun</h1>
        <p className="page-subtitle">
          Kelola informasi akun dan alamat utama untuk pengiriman.
        </p>
      </div>

      {/* FORM PROFIL + ALAMAT */}
      <form className="form" onSubmit={handleSaveProfile}>
        <div className="form-group">
          <label className="form-label">Nama lengkap</label>
          <input
            name="name"
            className="input"
            value={form.name}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Email</label>
          <input
            className="input"
            value={profile.email}
            disabled
          />
        </div>

        <div className="form-group">
          <label className="form-label">No. Telepon</label>
          <input
            name="phone"
            className="input"
            value={form.phone}
            onChange={handleChange}
            placeholder="08xxxxxxxxxx"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Alamat lengkap</label>
          <textarea
            name="address_line"
            className="textarea"
            value={form.address_line}
            onChange={handleChange}
            placeholder="Nama jalan, nomor rumah, RT/RW, dll."
          />
        </div>

        <div className="form-row">
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Kota / Kabupaten</label>
            <input
              name="city"
              className="input"
              value={form.city}
              onChange={handleChange}
            />
          </div>
          <div className="form-group" style={{ width: 120 }}>
            <label className="form-label">Kode pos</label>
            <input
              name="postal_code"
              className="input"
              value={form.postal_code}
              onChange={handleChange}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan profil'}
        </button>
      </form>

      <hr style={{ margin: '18px 0', borderColor: '#eee' }} />

      {/* GANTI PASSWORD DENGAN OTP */}
      <div>
        <h3 style={{ marginTop: 0, marginBottom: 10, fontSize: 16 }}>
          Ganti password dengan OTP
        </h3>

        <div className="form-group">
          <label className="form-label">Email tujuan OTP</label>
          <input
            className="input"
            value={otpEmail}
            onChange={(e) => setOtpEmail(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={handleRequestOtp}
          style={{ marginBottom: 8 }}
        >
          Kirim OTP ke email
        </button>
        {otpMessage && (
          <p style={{ fontSize: 12, color: '#6c757d' }}>{otpMessage}</p>
        )}

        <form className="form" onSubmit={handleChangePassword}>
          <div className="form-group">
            <label className="form-label">Kode OTP</label>
            <input
              className="input"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6 digit OTP"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password baru</label>
            <input
              type="password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password baru"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Ubah password
          </button>
        </form>
      </div>
    </div>
  );
}
