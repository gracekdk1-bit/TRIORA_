// pb-products.js
// Fills in the product grids (homepage, shop page, theme pages) and the
// individual product page, using data from the backend API instead of
// hardcoded HTML. Depends on pb-config.js being loaded first.

(function () {
  function apiUrl(path) {
    const base = (window.PB_CONFIG && window.PB_CONFIG.apiBase) || '';
    return base + path;
  }

  function money(n) {
    return `Rs. ${Number(n).toLocaleString('en-IN')}`;
  }

  // Builds one product card's HTML. Matches the .card / .product-image /
  // .tag / .heart / .price / .cart-btn classes already styled in style.css,
  // and the data-id / data-name / data-price attributes script.js expects.
  function cardHTML(product) {
    const image = (product.images && product.images[0]) || '';
    const tagHTML = product.tag
      ? `<span class="tag">${escapeHTML(product.tag)}</span>`
      : '';

    return `
      <div class="card" data-id="${product.id}" data-name="${escapeHTML(product.name)}" data-price="${product.price}">
        <a href="product.html?id=${product.id}" class="product-link">
          <div class="product-image">
            <img src="${image}" alt="${escapeHTML(product.name)}">
            ${tagHTML}
            <span class="heart" aria-hidden="true">&#9825;</span>
          </div>
          <h3>${escapeHTML(product.name)}</h3>
        </a>
        <p class="price">${money(product.price)}</p>
        <button type="button" class="cart-btn">Add to Cart</button>
      </div>
    `;
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  // Fills every [data-pb-grid] container on the page with matching products.
  // The attribute's value is used as a theme filter ("" = all themes).
  // An optional data-pb-limit caps how many are shown (used on the homepage).
  async function renderGrids() {
    const grids = document.querySelectorAll('[data-pb-grid]');
    if (grids.length === 0) return;

    for (const grid of grids) {
      const theme = grid.getAttribute('data-pb-grid');
      const limit = grid.getAttribute('data-pb-limit');

      const params = new URLSearchParams();
      if (theme) params.set('theme', theme);
      if (limit) params.set('limit', limit);

      try {
        const res = await fetch(apiUrl(`/api/products?${params.toString()}`));
        const data = await res.json();
        const products = data.products || [];

        if (products.length === 0) {
          grid.innerHTML = '<p class="cart-empty">No products here yet.</p>';
          continue;
        }

        grid.innerHTML = products.map(cardHTML).join('');
      } catch (err) {
        console.error('Failed to load products:', err);
        grid.innerHTML = '<p class="cart-empty">Couldn\'t load products. Is the backend running?</p>';
      }
    }

    // Cards were just injected, so (re)bind the Add to Cart buttons on them.
    if (window.initAddToCartButtons) window.initAddToCartButtons();
  }

  // Fills in the product detail page (product.html) based on ?id= in the URL.
  async function renderProductDetail() {
    const section = document.querySelector('[data-pb-product]');
    if (!section) return;

    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) {
      section.innerHTML = '<p class="cart-empty">No product specified.</p>';
      return;
    }

    let product;
    try {
      const res = await fetch(apiUrl(`/api/products/${id}`));
      if (!res.ok) throw new Error('Not found');
      const data = await res.json();
      product = data.product;
    } catch (err) {
      section.innerHTML = '<p class="cart-empty">Sorry, we couldn\'t find that product.</p>';
      return;
    }

    const themeClass = 'theme-' + product.theme.toLowerCase().replace(/\s+/g, '-');
    const images = product.images && product.images.length ? product.images : [''];

    const slidesHTML = images
      .map(
        (src) => `
        <div class="gallery-slide${src ? '' : ' img-missing'}">
          <img src="${src}" alt="${escapeHTML(product.name)}">
          <span class="ph-label">No photo available</span>
        </div>
      `
      )
      .join('');

    const sizesHTML = (product.sizes || [])
      .map((s) => `<button type="button" class="pd-size-btn">${escapeHTML(s)}</button>`)
      .join('');

    const stockText =
      product.stock > 0 ? `${product.stock} in stock` : 'Out of stock';

    section.innerHTML = `
      <div class="gallery">
        <div class="gallery-track">${slidesHTML}</div>
        <div class="gallery-nav">
          <button type="button" class="gallery-prev" aria-label="Previous photo">&#8249;</button>
          <button type="button" class="gallery-next" aria-label="Next photo">&#8250;</button>
        </div>
        <div class="gallery-dots"></div>
      </div>

      <div class="pd-info">
        <span class="theme-tag ${themeClass}">${escapeHTML(product.theme)}</span>
        <h1>${escapeHTML(product.name)}</h1>
        <p class="price">${money(product.price)}</p>
        <p class="pd-stock">${stockText}</p>
        <div class="pd-description"><p>${escapeHTML(product.description || '')}</p></div>
        <div class="pd-sizes">${sizesHTML}</div>
        <button
          type="button"
          class="pd-add-btn"
          data-id="${product.id}"
          data-name="${escapeHTML(product.name)}"
          data-price="${product.price}"
          data-image="${images[0] || ''}"
          ${product.stock > 0 ? '' : 'disabled'}
        >
          ${product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
        </button>
      </div>
    `;

    document.title = `${product.name} | TRIORA`;

    // The gallery/size/add-to-bag interactions live in script.js. That file
    // wires them up on the initial DOMContentLoaded, but this content was
    // just injected afterward - so re-run those setup functions now.
    if (window.initGalleries) window.initGalleries();
    if (window.initProductDetailButtons) window.initProductDetailButtons();
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderGrids();
    renderProductDetail();
  });
})();
