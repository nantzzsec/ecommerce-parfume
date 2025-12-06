// backend/src/routes/products.js
const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authRequired, adminOnly } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, unique + ext);
  },
});

const upload = multer({ storage });

// GET categories
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET products (optional filter by category_id)
router.get('/', async (req, res) => {
  const { category_id } = req.query;
  try {
    let sql = `
      SELECT p.*, c.name AS category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
    `;
    const params = [];
    if (category_id) {
      sql += ' WHERE p.category_id = ?';
      params.push(category_id);
    }
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET single product
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
      [req.params.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ message: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin: create product with image upload
router.post(
  '/',
  authRequired,
  adminOnly,
  upload.single('image'),
  async (req, res) => {
    try {
      const { name, description, price, stock, category_id } = req.body;

      let imageUrl = null;
      if (req.file) {
        imageUrl = `/uploads/${req.file.filename}`;
      }

      await pool.query(
        'INSERT INTO products (name, description, price, stock, category_id, image_url) VALUES (?, ?, ?, ?, ?, ?)',
        [name, description, price, stock, category_id, imageUrl]
      );

      res.json({ message: 'Product created' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// PUT /api/products/:id  -> update produk
router.put(
  '/:id',
  authRequired,
  adminOnly,
  upload.single('image'),
  async (req, res) => {
    const { id } = req.params;
    const { name, description, price, stock, category_id } = req.body;

    try {
      let sql;
      let params;

      if (req.file) {
        // kalau admin upload gambar baru
        const imageUrl = `/uploads/${req.file.filename}`;
        sql =
          'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, category_id = ?, image_url = ? WHERE id = ?';
        params = [name, description, price, stock, category_id, imageUrl, id];
      } else {
        // tanpa ganti gambar
        sql =
          'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, category_id = ? WHERE id = ?';
        params = [name, description, price, stock, category_id, id];
      }

      const [result] = await pool.query(sql, params);

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Product not found' });
      }

      res.json({ message: 'Product updated' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

module.exports = router;
