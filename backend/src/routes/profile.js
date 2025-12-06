// backend/src/routes/profile.js
const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authRequired } = require('../middleware/auth');

// GET /api/profile
router.get('/', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, email, role, phone, address_line, city, postal_code, created_at
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/profile
// update name + phone + alamat (email TIDAK boleh diubah)
router.put('/', authRequired, async (req, res) => {
  const { name, phone, address_line, city, postal_code } = req.body;

  try {
    await pool.query(
      `UPDATE users
       SET name = ?, phone = ?, address_line = ?, city = ?, postal_code = ?
       WHERE id = ?`,
      [name, phone, address_line, city, postal_code, req.user.id]
    );

    res.json({ message: 'Profile updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
