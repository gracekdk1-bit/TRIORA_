// admin.js - powers admin.html. Uses the same login cookie as the rest
// of the API (credentials: 'include' sends it automatically since this
// page is served from the same origin as the backend).

const API_BASE = ''; // same origin - see pb-config.js for the same idea

function money(n) {
  return `Rs. ${Number(n).toLocaleString('en-IN')}`;
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

async function checkLoggedIn() {
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: 'include' });
    return res.ok;
  } catch {
    return false;
  }
}

function showLogin() {
  document.getElementById('login-screen').classList.remove('hidden');
  document.getElementById('admin-dashboard').classList.add('hidden');
}

function showDashboard() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('admin-dashboard').classList.remove('hidden');
  loadProducts();
  loadOrders();
}

async function handleLogin(e) {
  e.preventDefault();
  const form = e.target;
  const email = form.email.value.trim();
  const password = form.password.value;
  const msg = document.getElementById('login-msg');
  msg.textContent = '';
  msg.className = 'admin-msg';

  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Login failed');
    }

    form.reset();
    showDashboard();
  } catch (err) {
    msg.textContent = err.message;
    msg.className = 'admin-msg error';
  }
}

async function handleLogout() {
  await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST', credentials: 'include' });
  showLogin();
}

async function loadProducts() {
  const tbody = document.getElementById('products-table-body');
  try {
    const res = await fetch(`${API_BASE}/api/products`, { credentials: 'include' });
    const data = await res.json();
    const products = data.products || [];

    if (products.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7">No products yet.</td></tr>';
      return;
    }

    tbody.innerHTML = products
      .map(
        (p) => `
        <tr data-id="${p.id}">
          <td><img src="${(p.images && p.images[0]) || ''}" alt=""></td>
          <td>${escapeHTML(p.name)}</td>
          <td>${escapeHTML(p.theme)}</td>
          <td>${money(p.price)}</td>
          <td>${p.stock}</td>
          <td>${p.featured ? 'Yes' : ''}</td>
          <td><button type="button" class="btn-sm btn-danger delete-product-btn" data-id="${p.id}">Delete</button></td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.delete-product-btn').forEach((btn) => {
      btn.addEventListener('click', () => deleteProduct(btn.dataset.id));
    });
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7">Couldn\'t load products.</td></tr>';
  }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product? This can\'t be undone.')) return;
  try {
    await fetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE', credentials: 'include' });
    loadProducts();
  } catch (err) {
    alert('Could not delete product.');
  }
}

async function handleAddProduct(e) {
  e.preventDefault();
  const form = e.target;
  const msg = document.getElementById('product-msg');
  msg.textContent = '';
  msg.className = 'admin-msg';

  const sizes = form.sizes.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const images = form.images.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const payload = {
    name: form.name.value.trim(),
    price: Number(form.price.value),
    theme: form.theme.value,
    tag: form.tag.value.trim(),
    description: form.description.value.trim(),
    sizes,
    images,
    stock: Number(form.stock.value),
    featured: form.featured.checked
  };

  try {
    const res = await fetch(`${API_BASE}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Could not add product');
    }

    form.reset();
    msg.textContent = 'Product added!';
    msg.className = 'admin-msg success';
    loadProducts();
  } catch (err) {
    msg.textContent = err.message;
    msg.className = 'admin-msg error';
  }
}

async function loadOrders() {
  const tbody = document.getElementById('orders-table-body');
  try {
    const res = await fetch(`${API_BASE}/api/orders`, { credentials: 'include' });
    const data = await res.json();
    const orders = data.orders || [];

    if (orders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">No orders yet.</td></tr>';
      return;
    }

    const statuses = ['new', 'confirmed', 'shipped', 'done'];

    tbody.innerHTML = orders
      .map((o) => {
        const itemsText = o.items.map((i) => `${i.name} x${i.qty}`).join(', ');
        const options = statuses
          .map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${s}</option>`)
          .join('');
        return `
          <tr data-id="${o.id}">
            <td>${new Date(o.created_at).toLocaleString()}</td>
            <td>${escapeHTML(o.customer_name)}<br><span style="opacity:.6">${escapeHTML(o.address)}</span></td>
            <td>${escapeHTML(o.phone)}</td>
            <td>${escapeHTML(itemsText)}</td>
            <td>${money(o.total)}</td>
            <td><select class="status-select" data-id="${o.id}">${options}</select></td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.status-select').forEach((select) => {
      select.addEventListener('change', () => updateOrderStatus(select.dataset.id, select.value));
    });
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6">Couldn\'t load orders.</td></tr>';
  }
}

async function updateOrderStatus(id, status) {
  try {
    await fetch(`${API_BASE}/api/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status })
    });
  } catch (err) {
    alert('Could not update order status.');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('product-form').addEventListener('submit', handleAddProduct);

  const loggedIn = await checkLoggedIn();
  if (loggedIn) {
    showDashboard();
  } else {
    showLogin();
  }
});