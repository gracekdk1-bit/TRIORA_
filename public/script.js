const CART_KEY = 'triora_cart';

// Same API base used by pb-products.js - set in pb-config.js
function apiUrl(path) {
  const base = (window.PB_CONFIG && window.PB_CONFIG.apiBase) || '';
  return base + path;
}

function getCart() {
  const cart = localStorage.getItem(CART_KEY);
  return cart ? JSON.parse(cart) : [];
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function addToCart(item) {
  const cart = getCart();
  const existing = cart.find(p => p.id === item.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...item, qty: 1 });
  }
  saveCart(cart);
}

function removeFromCart(id) {
  const cart = getCart().filter(p => p.id !== id);
  saveCart(cart);
  renderCart();
}

function cartTotal() {
  return getCart().reduce((sum, item) => sum + item.price * item.qty, 0);
}

function cartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

function updateCartCount() {
  const badge = document.querySelector('.cart-count');
  if (!badge) return;
  const count = cartCount();
  badge.textContent = count;
  badge.style.display = count > 0 ? 'inline-flex' : 'none';
}


function initAddToCartButtons() {
  document.querySelectorAll('.cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      if (!card) return;

      const id = card.dataset.id;
      const name = card.dataset.name;
      const price = parseFloat(card.dataset.price);
      const imgEl = card.querySelector('img');
      const image = imgEl ? imgEl.getAttribute('src') : '';

      addToCart({ id, name, price, image });

      const originalText = btn.textContent;
      btn.textContent = 'Added ✓';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 1000);
    });
  });
}


function renderCart() {
  const container = document.querySelector('.cart-items');
  if (!container) return;

  const cart = getCart();

  if (cart.length === 0) {
    container.innerHTML = '<p class="cart-empty">Your cart is empty. <a href="shop.html">Continue shopping →</a></p>';
  } else {
    container.innerHTML = cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-info">
          <h3>${item.name}</h3>
          <p class="price">Rs. ${item.price}</p>
        </div>
        <div class="cart-item-qty">
          <button type="button" class="qty-btn" data-action="decrease" data-id="${item.id}">−</button>
          <span>${item.qty}</span>
          <button type="button" class="qty-btn" data-action="increase" data-id="${item.id}">+</button>
        </div>
        <p class="cart-item-subtotal">Rs. ${item.price * item.qty}</p>
        <button type="button" class="remove-btn" data-id="${item.id}" aria-label="Remove item">✕</button>
      </div>
    `).join('');
  }

  const totalEl = document.querySelector('.cart-total-amount');
  if (totalEl) totalEl.textContent = `Rs. ${cartTotal()}`;

  container.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cart = getCart();
      const item = cart.find(p => p.id === btn.dataset.id);
      if (!item) return;

      if (btn.dataset.action === 'increase') item.qty += 1;
      if (btn.dataset.action === 'decrease') item.qty -= 1;

      if (item.qty <= 0) {
        removeFromCart(item.id);
      } else {
        saveCart(cart);
        renderCart();
      }
    });
  });

  container.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
  });
}

function initCheckoutForm() {
  const form = document.querySelector('.checkout-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const cart = getCart();
    if (cart.length === 0) {
      alert('Your cart is empty. Add something before checking out.');
      return;
    }

    const name = form.querySelector('[name="name"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    const address = form.querySelector('[name="address"]').value.trim();
    const payment = form.querySelector('[name="payment"]').value;

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    // Save the order to the backend so you have a record of it, in
    // addition to the WhatsApp message. If this fails (e.g. backend is
    // offline), we still let the order go through via WhatsApp.
    try {
      await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name,
          phone,
          address,
          payment_method: payment,
          items: cart.map(item => ({ id: item.id, name: item.name, price: item.price, qty: item.qty })),
          total: cartTotal()
        })
      });
    } catch (err) {
      console.error('Could not save order to backend:', err);
    }

    let message = `New Order — TRIORA%0A%0A`;
    message += `Name: ${name}%0APhone: ${phone}%0AAddress: ${address}%0APayment Method: ${payment}%0A%0AItems:%0A`;
    cart.forEach(item => {
      message += `- ${item.name} x${item.qty} = Rs. ${item.price * item.qty}%0A`;
    });
    message += `%0ATotal: Rs. ${cartTotal()}`;

    const whatsappNumber = '9779800000000';
    const whatsappURL = `https://wa.me/${whatsappNumber}?text=${message}`;

    localStorage.removeItem(CART_KEY);
    window.open(whatsappURL, '_blank');

    form.reset();
    updateCartCount();
    renderCart();
    if (submitBtn) submitBtn.disabled = false;

    alert('Order sent! We will confirm your order shortly.');
  });
}

function initContactForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = form.querySelector('[name="name"]').value.trim();
    const email = form.querySelector('[name="email"]').value.trim();
    const message = form.querySelector('[name="message"]').value.trim();

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';
    }

    try {
      const res = await fetch(apiUrl('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message })
      });

      if (!res.ok) throw new Error('Request failed');

      form.reset();
      alert('Message sent! We\'ll get back to you soon.');
    } catch (err) {
      console.error('Could not send message:', err);
      alert('Sorry, something went wrong sending your message. Please try again.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Message';
      }
    }
  });
}

function initGalleries() {
  document.querySelectorAll('.gallery').forEach(gallery => {
    const track = gallery.querySelector('.gallery-track');
    const slides = gallery.querySelectorAll('.gallery-slide');
    const dotsContainer = gallery.querySelector('.gallery-dots');
    const prevBtn = gallery.querySelector('.gallery-prev');
    const nextBtn = gallery.querySelector('.gallery-next');
    if (!track || slides.length === 0) return;

    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'gallery-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Go to photo ${i + 1}`);
      dot.addEventListener('click', () => {
        track.scrollTo({ left: track.clientWidth * i, behavior: 'smooth' });
      });
      dotsContainer?.appendChild(dot);
    });

    const updateDots = () => {
      const index = Math.round(track.scrollLeft / track.clientWidth);
      dotsContainer?.querySelectorAll('.gallery-dot').forEach((d, i) => {
        d.classList.toggle('active', i === index);
      });
    };

    track.addEventListener('scroll', () => window.requestAnimationFrame(updateDots));

    prevBtn?.addEventListener('click', () => {
      track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' });
    });
    nextBtn?.addEventListener('click', () => {
      track.scrollBy({ left: track.clientWidth, behavior: 'smooth' });
    });
  });
}

function initProductDetailButtons() {
  document.querySelectorAll('.pd-add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const { id, name, price, image } = btn.dataset;
      addToCart({ id, name, price: parseFloat(price), image });

      const originalText = btn.textContent;
      btn.textContent = 'Added to Bag ✓';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 1000);
    });
  });

  document.querySelectorAll('.pd-size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.parentElement.querySelectorAll('.pd-size-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  initAddToCartButtons();
  renderCart();
  initCheckoutForm();
  initContactForm();
  initGalleries();
  initProductDetailButtons();
});