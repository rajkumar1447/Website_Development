const CONFIG = {
    website: 'website_sampleelectronics',
    apiBase: '/api/website_sampleelectronics'
};

let state = {
    user: JSON.parse(localStorage.getItem('user')) || null,
    cartCount: 0,
    wishlistCount: 0
};

// Router
window.addEventListener('hashchange', handleRoute);
window.addEventListener('load', () => {
    handleRoute();
    updateCounts();
});

function handleRoute() {
    const hash = window.location.hash || '#home';
    const [route, id] = hash.split('/');
    
    if (route === '#home') renderHome();
    else if (route === '#products') renderPLP();
    else if (route === '#product') renderPDP(id);
    else if (route === '#cart') renderCart();
    else if (route === '#wishlist') renderWishlist();
    else if (route === '#login') renderLogin();
    else if (route === '#register') renderRegister();
    else if (route === '#checkout') renderCheckout();
}

function navigateTo(path) {
    window.location.hash = path;
}

// API Helpers
async function apiFetch(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    
    try {
        const response = await fetch(`${CONFIG.apiBase}${endpoint}`, options);
        return await response.json();
    } catch (err) {
        console.error('API Error:', err);
        showToast('Something went wrong');
    }
}

// State Management
async function updateCounts() {
    const cartRes = await apiFetch('/cart');
    const wishRes = await apiFetch('/wishlist');
    if (cartRes) document.getElementById('cart-count').innerText = cartRes.total_items || 0;
    if (wishRes) document.getElementById('wishlist-count').innerText = wishRes.total_items || 0;
}

// Rendering Functions
async function renderHome() {
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <section class="hero">
            <div class="container">
                <h1>The Future of Electronics</h1>
                <p>Discover cutting-edge gadgets and premium accessories.</p>
                <button class="btn btn-primary" style="width:auto; margin-top:20px" onclick="navigateTo('products')">Shop Now</button>
            </div>
        </section>
        <div class="container">
            <h2 style="margin: 2rem 0">Featured Products</h2>
            <div id="featured-products" class="product-grid"></div>
        </div>
    `;
    
    const data = await apiFetch('/products');
    const featured = data.products.slice(0, 4);
    renderProductGrid(featured, 'featured-products');
}

async function renderPLP() {
    const app = document.getElementById('app-content');
    app.innerHTML = `<div class="container"><h2 style="margin: 2rem 0">All Products</h2><div id="all-products" class="product-grid"></div></div>`;
    const data = await apiFetch('/products');
    renderProductGrid(data.products, 'all-products');
}

function renderProductGrid(products, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = products.map(p => `
        <div class="product-card">
            <button class="wishlist-btn" onclick="addToWishlist(${p.id})"><i class="fa-regular fa-heart"></i></button>
            <img src="${p.image_url}" class="product-image" onclick="navigateTo('product/${p.id}')">
            <div class="product-info">
                <h3 class="product-title">${p.title}</h3>
                <div class="price-row">
                    <span class="special-price">$${p.special_price}</span>
                    <span class="mrp">$${p.mrp}</span>
                </div>
                <button class="btn btn-primary" onclick="addToCart(${p.id})">Add to Cart</button>
            </div>
        </div>
    `).join('');
}

async function renderPDP(id) {
    const app = document.getElementById('app-content');
    const data = await apiFetch(`/product/${id}`);
    const p = data.product;
    
    app.innerHTML = `
        <div class="container pdp-container">
            <div class="pdp-image">
                <img src="${p.image_url}" alt="${p.title}">
            </div>
            <div class="pdp-details">
                <h1>${p.title}</h1>
                <p style="color: var(--text-muted); margin: 1rem 0">Product ID: #00${p.id}</p>
                <div class="price-row">
                    <span class="special-price" style="font-size: 2rem">$${p.special_price}</span>
                    <span class="mrp" style="font-size: 1.2rem">$${p.mrp}</span>
                </div>
                <p style="margin: 2rem 0">Experience premium quality with our latest ${p.name}. Built for performance and style.</p>
                <div style="display: flex; gap: 1rem">
                    <button class="btn btn-primary" onclick="addToCart(${p.id})">Add to Cart</button>
                    <button class="btn" style="background: #eee" onclick="addToWishlist(${p.id})"><i class="fa-regular fa-heart"></i> Wishlist</button>
                </div>
            </div>
        </div>
    `;
}

async function renderCart() {
    const app = document.getElementById('app-content');
    const data = await apiFetch('/cart');
    
    if (!data.cart || data.cart.length === 0) {
        app.innerHTML = `<div class="container" style="text-align:center; padding: 5rem 0"><h2>Your cart is empty</h2><button class="btn btn-primary" style="width:auto; margin-top:20px" onclick="navigateTo('products')">Go Shopping</button></div>`;
        return;
    }

    app.innerHTML = `
        <div class="container" style="padding: 3rem 0">
            <h2>Shopping Cart</h2>
            <div style="margin-top: 2rem">
                ${data.cart.map(item => `
                    <div class="list-item">
                        <img src="${item.product.image}">
                        <div style="flex:1">
                            <h3>${item.product.title}</h3>
                            <p>Qty: ${item.quantity}</p>
                        </div>
                        <p class="special-price">$${item.product.price}</p>
                        <button class="btn" style="width:auto; background:#fee2e2; color:#ef4444" onclick="removeFromCart(${item.product_id})"><i class="fa-solid fa-trash"></i></button>
                    </div>
                `).join('')}
            </div>
            <div style="text-align: right; margin-top: 2rem; background: white; padding: 2rem; border-radius:12px">
                <h3>Total: $${data.total_price}</h3>
                <button class="btn btn-primary" style="width:200px; margin-top:1rem" onclick="proceedToCheckout()">Checkout</button>
            </div>
        </div>
    `;
}

async function renderWishlist() {
    const app = document.getElementById('app-content');
    const data = await apiFetch('/wishlist');
    
    app.innerHTML = `
        <div class="container" style="padding: 3rem 0">
            <h2>Your Wishlist</h2>
            <div style="margin-top: 2rem">
                ${data.wishlist.length ? data.wishlist.map(item => `
                    <div class="list-item">
                        <img src="${item.product.image}">
                        <div style="flex:1">
                            <h3>${item.product.title}</h3>
                        </div>
                        <button class="btn btn-primary" style="width:auto" onclick="addToCart(${item.product_id})">Move to Cart</button>
                        <button class="btn" style="width:auto" onclick="removeFromWishlist(${item.product_id})"><i class="fa-solid fa-trash"></i></button>
                    </div>
                `).join('') : '<p>Wishlist is empty</p>'}
            </div>
        </div>
    `;
}

function renderLogin() {
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="auth-card">
            <h2 style="margin-bottom:1.5rem">Login</h2>
            <form onsubmit="handleLogin(event)">
                <div class="form-group"><label>Email</label><input type="email" id="login-email" required></div>
                <div class="form-group"><label>Password</label><input type="password" id="login-password" required></div>
                <button type="submit" class="btn btn-primary">Login</button>
            </form>
            <p style="margin-top:1rem; text-align:center">Don't have an account? <a href="#" onclick="navigateTo('register')">Register</a></p>
        </div>
    `;
}

function renderRegister() {
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="auth-card">
            <h2 style="margin-bottom:1.5rem">Create Account</h2>
            <form onsubmit="handleRegister(event)">
                <div class="form-group"><label>Full Name</label><input type="text" id="reg-name" required></div>
                <div class="form-group"><label>Email</label><input type="email" id="reg-email" required></div>
                <div class="form-group"><label>Password</label><input type="password" id="reg-password" required></div>
                <button type="submit" class="btn btn-primary">Register</button>
            </form>
            <p style="margin-top:1rem; text-align:center">Already have an account? <a href="#" onclick="navigateTo('login')">Login</a></p>
        </div>
    `;
}

async function renderCheckout() {
    if (!state.user) { navigateTo('login'); return; }
    const app = document.getElementById('app-content');
    const cartData = await apiFetch('/cart');

    app.innerHTML = `
        <div class="container" style="padding: 3rem 0; max-width: 600px">
            <h2>Checkout</h2>
            <div style="background: white; padding: 2rem; border-radius: 12px; margin-top: 2rem; box-shadow: var(--shadow)">
                <h3>Order Summary</h3>
                <hr style="margin: 1rem 0">
                <div id="checkout-items">
                    ${cartData.cart.map(i => `<p style="display:flex; justify-content:space-between"><span>${i.product.title} (x${i.quantity})</span> <span>$${i.product.price * i.quantity}</span></p>`).join('')}
                </div>
                <hr style="margin: 1rem 0">
                <p style="display:flex; justify-content:space-between; font-weight:700"><span>Total</span> <span>$${cartData.total_price}</span></p>
                <button class="btn btn-primary" style="margin-top: 2rem" onclick="confirmOrder()">Confirm Order</button>
            </div>
        </div>
    `;
}

// Logic Functions
async function addToCart(id) {
    const res = await apiFetch(`/cart/${id}`, 'POST');
    if (res.success) {
        showToast('Added to cart');
        updateCounts();
    }
}

async function removeFromCart(id) {
    await apiFetch(`/cart/${id}`, 'DELETE');
    renderCart();
    updateCounts();
}

async function addToWishlist(id) {
    const res = await apiFetch(`/wishlist/${id}`, 'POST');
    if (res.success) {
        showToast('Added to wishlist');
        updateCounts();
    }
}

async function removeFromWishlist(id) {
    await apiFetch(`/wishlist/${id}`, 'DELETE');
    renderWishlist();
    updateCounts();
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const res = await apiFetch('/login', 'POST', { email, password });
    if (res.success) {
        state.user = { id: res.user_id, email };
        localStorage.setItem('user', JSON.stringify(state.user));
        showToast('Welcome back!');
        navigateTo('home');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const res = await apiFetch('/register', 'POST', { name, email, password });
    if (res.success) {
        showToast('Registered! Please login');
        navigateTo('login');
    }
}

async function confirmOrder() {
    const res = await apiFetch('/checkout', 'POST');
    if (res.success) {
        const app = document.getElementById('app-content');
        app.innerHTML = `
            <div class="container" style="text-align:center; padding: 5rem 0">
                <i class="fa-solid fa-circle-check" style="font-size: 5rem; color: var(--success); margin-bottom: 2rem"></i>
                <h2>Order Confirmed!</h2>
                <p style="margin: 1rem 0">Order ID: ${res.order.order_id}</p>
                <button class="btn btn-primary" style="width:auto" onclick="navigateTo('home')">Back to Home</button>
            </div>
        `;
        updateCounts();
    }
}

function proceedToCheckout() {
    if (state.user) navigateTo('checkout');
    else navigateTo('login');
}

function showToast(msg) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}