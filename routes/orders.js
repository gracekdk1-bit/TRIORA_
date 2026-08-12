// routes/orders.js
// Saves checkout submissions from cart.html so you have a record of every
// order, in addition to the WhatsApp message the customer sends.

const express = require('express');
const db = require('../db/init');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/orders - create an order (public, called from checkout form)
router.post('/', (req, res) => {
  const { customer_name, phone, address, payment_method, items, total } = req.body;

  if (!customer_name || !phone || !address || !payment_method || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Missing required order fields' });
  }

  const result = db
    .prepare(`
      INSERT INTO orders (customer_name, phone, address, payment_method, items, total)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(customer_name, phone, address, payment_method, JSON.stringify(items), total || 0);

  res.status(201).json({ ok: true, orderId: result.lastInsertRowid });
});

// GET /api/orders - list all orders (requires login - for you, the shop owner)
router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  const orders = rows.map((o) => ({ ...o, items: JSON.parse(o.items) }));
  res.json({ orders });
});

// PUT /api/orders/:id/status - update order status (requires login)
router.put('/:id/status', requireAuth, (req, res) => {
  const { status } = req.body;
  const allowed = ['new', 'confirmed', 'shipped', 'done'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${allowed.join(', ')}` });
  }

  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });

  res.json({ ok: true });
});

module.exports = router;
