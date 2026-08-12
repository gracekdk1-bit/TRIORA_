# TRIORA — Backend

A backend for your TRIORA site built with **Node.js + Express** and a
**SQLite** database (one file, `db/database.db` — nothing extra to install).

Your frontend files are already dropped into `public/` and wired up — run
this server and your whole site works, including the parts that were
missing before (`pb-config.js` and `pb-products.js`, which your HTML already
referenced but didn't exist).

## What's included

- **Products API** — powers the product grids on the homepage, shop page,
  and the three theme pages (Y2K, Femme Fatale, Whimsical), plus the
  individual product page. Comes seeded with 9 sample products (3 per
  theme) so the site isn't empty — swap these for your real products
  whenever you're ready (see below).
- **Orders API** — every checkout now also gets saved to the database, not
  just sent via WhatsApp. So you have a record even if you miss the
  WhatsApp message.
- **Contact form** — now actually does something. Submissions are saved to
  the database (previously the form had no JavaScript wired to it at all).
- **User accounts** — register/login, used to protect the "manage
  products" and "view orders" endpoints, so random visitors can't edit your
  shop or see your customer list.

## Project structure

```
backend/
  server.js            <- starts the server
  db/init.js            <- creates the database + tables
  db/seed.js             <- adds sample products on first run
  middleware/auth.js      <- checks if a user is logged in
  routes/auth.js           <- register / login / logout
  routes/products.js        <- product listing, detail, create/edit/delete
  routes/orders.js           <- checkout submissions + order management
  routes/contact.js           <- contact form submissions
  public/                      <- your actual site (HTML/CSS/JS + images)
    index.html, shop.html, product.html, about.html, contact.html, cart.html
    shop-y2k.html, shop-femme-fatale.html, shop-whimsical.html
    style.css, script.js
    pb-config.js    <- NEW: points the frontend at this backend's API
    pb-products.js  <- NEW: fetches products from the API and builds the
                        product cards / product detail page dynamically
```

## 1. Setup

You'll need [Node.js](https://nodejs.org) installed (version 18+).

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set `JWT_SECRET` to any long random string.

## 2. Run it

```bash
npm run dev
```

Visit `http://localhost:3000` — your actual site should load, with the
product grids populated from the database. The first time you run it,
you'll see `Seeded 9 sample products.` in the terminal.

## 3. Managing products

The 9 seeded products are placeholders (using placehold.co images) just so
the site isn't empty. To add your real products, you have two options:

**Option A — Use the API directly** (quickest once you're comfortable with it)

```bash
# 1. Register/login once to get a session (creates a cookie file)
curl -c cookies.txt -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"You","email":"you@example.com","password":"yourpassword"}'

# 2. Add a product
curl -b cookies.txt -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Chrome Butterfly Crop Top",
    "price": 1450,
    "theme": "Y2K",
    "tag": "New",
    "description": "A cropped tee with a metallic butterfly graphic.",
    "sizes": ["S","M","L"],
    "images": ["https://your-image-url.com/photo1.jpg"],
    "stock": 12,
    "featured": true
  }'
```

`theme` must be exactly `"Y2K"`, `"Femme Fatale"`, or `"Whimsical"` (these
match the theme pages). Set `"featured": true` to have a product show up on
the homepage's "Featured Products" section.

For `images`, use real image URLs — upload your product photos somewhere
like Cloudinary, Imgur, or your own hosting, and paste the links in.

**Option B — Edit `db/seed.js` directly**, replacing the sample product
objects with your real ones, then delete `db/database.db` and restart the
server so it reseeds. This is easiest if you're adding many products at
once and are comfortable editing a JS file.

*(A proper admin dashboard UI is a nice next step if you want one later —
just ask.)*

## 4. Viewing orders

Once you're logged in (see Option A above for how to log in via curl —
or build a small admin page that calls `/api/auth/login`), you can see every
order placed:

```bash
curl -b cookies.txt http://localhost:3000/api/orders
```

## 5. Deploying online

Good free/cheap options for this stack:

- **Render** (render.com) — create a new "Web Service", connect your repo,
  build command `npm install`, start command `npm start`. Add a
  **persistent disk** mounted where `db/database.db` lives, or your product
  and order data will reset on every deploy.
- **Railway** (railway.app) — similar, also supports persistent volumes.

Steps:
1. Push this `backend/` folder to a GitHub repo (your `public/` folder,
   containing your whole site, goes with it — one deploy serves everything).
2. Set environment variables (`JWT_SECRET`) in the platform's dashboard —
   never commit your real `.env` file.
3. Update the WhatsApp number in `public/script.js` (`initCheckoutForm`,
   look for `whatsappNumber`) to your real business number before going live.

## Troubleshooting

- **Products not showing up**: open the browser console (F12) on the page —
  `pb-products.js` logs errors there if the API call fails. Make sure the
  server is running and you're viewing the site at `http://localhost:3000`
  (not by double-clicking the HTML file directly — that won't have a
  backend to talk to).
- **"command not found: node"**: install Node.js from nodejs.org.
- **Changes to HTML/CSS not showing**: hard-refresh the page
  (Ctrl/Cmd+Shift+R) — browsers cache aggressively.
