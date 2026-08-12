// routes/contact.js
// Handles your contact form. Submissions are saved to the database.
// (If you also want an email sent to you, see the note in README.md.)

const express = require('express');
const db = require('../db/init');

const router = express.Router();

// POST /api/contact
router.post('/', (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email, and message are required' });
  }

  db.prepare('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)')
    .run(name, email, message);

  res.status(201).json({ ok: true });
});

module.exports = router;
