// routes/products.js
// Product listing/detail (public) and product management (requires login).
//
// Query params for GET /api/products:
//   ?theme=Y2K            filter by theme (Y2K | Femme Fatale | Whimsical)
//   ?featured=1           only featured products (used on the homepage)
//   ?limit=3               cap the number of results

const express = require('express');
const db = require('../db/init');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function parseProduct(row) {
  return {
    ...row,
    sizes: JSON.parse(row.sizes || '[]'),
    images: JSON.parse(row.images || '[]')
  };
}

// GET /api/products
router.get('/', (req, res) => {
  const { theme, featured, limit } = req.query;

  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (theme) {
    sql += ' AND theme = ?';
    params.push(theme);
  }
  if (featured) {
    sql += ' AND featured = 1';
  }

  sql += ' ORDER BY created_at DESC';

  if (limit) {
    sql += ' LIMIT ?';
    params.push(Number(limit));
  }

  const rows = db.prepare(sql).all(...params);
  res.json({ products: rows.map(parseProduct) });
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Product not found' });
  res.json({ product: parseProduct(row) });
});

// POST /api/products - create (requires login)
router.post('/', requireAuth, (req, res) => {
  const { name, price, theme, tag, description, sizes, images, stock, featured } = req.body;

  if (!name || price == null || !theme) {
    return res.status(400).json({ error: 'name, price, and theme are required' });
  }

  const result = db
    .prepare(`
      INSERT INTO products (name, price, theme, tag, description, sizes, images, stock, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      name,
      price,
      theme,
      tag || '',
      description || '',
      JSON.stringify(sizes || []),
      JSON.stringify(images || []),
      stock || 0,
      featured ? 1 : 0
    );

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ product: parseProduct(row) });
});

// PUT /api/products/:id - update (requires login)
router.put('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const merged = {
    name: req.body.name ?? existing.name,
    price: req.body.price ?? existing.price,
    theme: req.body.theme ?? existing.theme,
    tag: req.body.tag ?? existing.tag,
    description: req.body.description ?? existing.description,
    sizes: req.body.sizes ? JSON.stringify(req.body.sizes) : existing.sizes,
    images: req.body.images ? JSON.stringify(req.body.images) : existing.images,
    stock: req.body.stock ?? existing.stock,
    featured: req.body.featured != null ? (req.body.featured ? 1 : 0) : existing.featured
  };

  db.prepare(`
    UPDATE products SET name=?, price=?, theme=?, tag=?, description=?, sizes=?, images=?, stock=?, featured=?
    WHERE id = ?
  `).run(
    merged.name, merged.price, merged.theme, merged.tag, merged.description,
    merged.sizes, merged.images, merged.stock, merged.featured, req.params.id
  );

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json({ product: parseProduct(row) });
});

// DELETE /api/products/:id - delete (requires login)
router.delete('/:id', requireAuth, (req, res) => {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });
  res.json({ ok: true });
});

module.exports = router;
