// server.js - main entry point
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

const seed = require('./db/seed');
const authRoutes = require('./routes/auth');
const productsRoutes = require('./routes/products');
const ordersRoutes = require('./routes/orders');
const contactRoutes = require('./routes/contact');

// Populate a few sample products on first run so the shop isn't empty
seed();

const app = express();
const PORT = process.env.PORT || 3000;

// --- Middleware ---
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || '*',
    credentials: true // allows cookies to be sent from the frontend
  })
);

// Optional: serve your existing HTML/CSS/JS site directly from this
// same server. Put your site files in the /public folder and visiting
// "/" will show your index.html. If you'd rather host the frontend
// separately (e.g. GitHub Pages / Netlify), you can ignore this.
app.use(express.static(path.join(__dirname, 'public')));
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// --- API routes ---
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/contact', contactRoutes);

// Simple health check - useful for confirming the server is alive
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
