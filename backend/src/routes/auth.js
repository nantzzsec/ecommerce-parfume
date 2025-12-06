// backend/src/routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const nodemailer = require('nodemailer'); // <--- tambahan
require('dotenv').config();

/* ===================== EMAIL / OTP SETUP ===================== */

// transporter untuk kirim email OTP
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

function generateOtp() {
  // 6 digit OTP
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/* ===================== REGISTER ===================== */

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const [userExists] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );
    if (userExists.length > 0) {
      return res.status(400).json({ message: 'Email already used' });
    }

    const hash = await bcrypt.hash(password, 10);

    // default semua user baru -> role "user"
    await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, hash, 'user']
    );

    res.json({ message: 'Register success' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* ===================== LOGIN ===================== */

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = rows[0];

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // token berisi role juga
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    // kirim role di top-level DAN di dalam user
    res.json({
      token,
      role: user.role,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* ===================== OTP GANTI PASSWORD ===================== */
/**
 * POST /api/auth/request-password-otp
 * body: { email }
 * kirim OTP ke email untuk ganti password
 */
router.post('/request-password-otp', async (req, res) => {
  const { email } = req.body;

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [
      email,
    ]);
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Email tidak terdaftar' });
    }

    const user = rows[0];
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 menit

    await pool.query(
      'UPDATE users SET reset_otp_code = ?, reset_otp_expires_at = ? WHERE id = ?',
      [otp, expiresAt, user.id]
    );

    await transporter.sendMail({
      from: `"Le Parfum" <${process.env.SMTP_USER}>`,
      to: user.email,
      subject: 'Kode OTP untuk ganti password',
      text: `Kode OTP kamu: ${otp} (berlaku 10 menit). Jika kamu tidak meminta perubahan password, abaikan email ini.`,
    });

    res.json({ message: 'OTP sudah dikirim ke email kamu' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * POST /api/auth/change-password-otp
 * body: { email, otp, new_password }
 * validasi OTP lalu ganti password
 */
router.post('/change-password-otp', async (req, res) => {
  const { email, otp, new_password } = req.body;

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [
      email,
    ]);
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Email tidak terdaftar' });
    }

    const user = rows[0];

    // cek OTP dan masa berlaku
    if (
      !user.reset_otp_code ||
      !user.reset_otp_expires_at ||
      user.reset_otp_code !== otp ||
      new Date(user.reset_otp_expires_at) < new Date()
    ) {
      return res
        .status(400)
        .json({ message: 'OTP tidak valid atau sudah kadaluarsa' });
    }

    const hash = await bcrypt.hash(new_password, 10);

    await pool.query(
      'UPDATE users SET password_hash = ?, reset_otp_code = NULL, reset_otp_expires_at = NULL WHERE id = ?',
      [hash, user.id]
    );

    res.json({ message: 'Password berhasil diubah' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
