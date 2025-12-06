const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const snap = require('../config/midtrans');
const { authRequired, adminOnly } = require('../middleware/auth');
require('dotenv').config();

// Helper generate order_code unik
function generateOrderCode() {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `ORD-${timestamp}-${random}`;
}

// Buat order dan dapatkan snapToken
router.post('/', authRequired, async (req, res) => {
  const { items } = req.body; // [{product_id, quantity}]
  const userId = req.user.id;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: 'Items empty' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Ambil data produk
    const productIds = items.map((i) => i.product_id);
    const [products] = await conn.query(
      `SELECT * FROM products WHERE id IN (${productIds.map(() => '?').join(',')})`,
      productIds
    );

    if (products.length !== items.length) {
      throw new Error('Some products not found');
    }

    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of items) {
      const product = products.find((p) => p.id === item.product_id);
      if (!product) throw new Error('Product not found');

      const quantity = item.quantity;
      const price = product.price;
      totalAmount += price * quantity;

      orderItemsData.push({
        product_id: product.id,
        quantity,
        price,
      });
    }

    const orderCode = generateOrderCode();

    // Insert order
    const [orderResult] = await conn.query(
      'INSERT INTO orders (user_id, order_code, total_amount, status) VALUES (?, ?, ?, ?)',
      [userId, orderCode, totalAmount, 'pending']
    );

    const orderId = orderResult.insertId;

    // Insert order_items
    for (const oi of orderItemsData) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, oi.product_id, oi.quantity, oi.price]
      );
    }

    // Buat Snap transaction
    const parameter = {
      transaction_details: {
        order_id: orderCode,
        gross_amount: totalAmount,
      },
      customer_details: {
        first_name: req.user.name,
        email: req.user.email,
      },
      item_details: orderItemsData.map((oi) => ({
        id: String(oi.product_id),
        price: oi.price,
        quantity: oi.quantity,
        name: products.find((p) => p.id === oi.product_id).name,
      })),
    };

    const transaction = await snap.createTransaction(parameter);
    const snapToken = transaction.token;

    // Update order dengan snap token
    await conn.query(
      'UPDATE orders SET snap_token = ?, midtrans_order_id = ? WHERE id = ?',
      [snapToken, transaction.order_id || orderCode, orderId]
    );

    await conn.commit();

    res.json({ order_id: orderId, order_code: orderCode, snapToken });
  } catch (err) {
    console.error(err);
    await conn.rollback();
    res.status(500).json({ message: 'Failed to create order' });
  } finally {
    conn.release();
  }
});

// Webhook notification Midtrans
router.post('/midtrans-notification', async (req, res) => {
  const notification = req.body;
  const orderCode = notification.order_id;
  const transactionStatus = notification.transaction_status;
  const fraudStatus = notification.fraud_status;

  let newStatus = 'pending';
  if (transactionStatus === 'settlement' && fraudStatus === 'accept') {
    newStatus = 'paid';
  } else if (transactionStatus === 'cancel' || transactionStatus === 'expire' || transactionStatus === 'deny') {
    newStatus = 'failed';
  }

  try {
    await pool.query('UPDATE orders SET status = ? WHERE order_code = ?', [newStatus, orderCode]);
    res.status(200).json({ message: 'OK' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating order' });
  }
});

// Admin: statistik sederhana
router.get('/stats', authRequired, adminOnly, async (req, res) => {
  try {
    const [[{ total_sales }]] = await pool.query(
      "SELECT COALESCE(SUM(total_amount),0) as total_sales FROM orders WHERE status='paid'"
    );
    const [[{ total_orders }]] = await pool.query(
      "SELECT COUNT(*) as total_orders FROM orders WHERE status='paid'"
    );
    const [[{ total_products }]] = await pool.query(
      "SELECT COUNT(*) as total_products FROM products"
    );

    res.json({ total_sales, total_orders, total_products });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
