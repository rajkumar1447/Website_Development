const website = 'website_smartphones3';
const apiBase = '/api/' + website;

let state = {
    products: [],
    cart: [],
    wishlist: [],
    user: JSON.parse(localStorage.getItem('user')) || null,
    currentPage: 'home'
};

// Router
async function navigateTo(page, params = {}) {
    state.currentPage = page;
    const app = document.getElementById('app-content');
    app.innerHTML = '<div class="loader">Loading...</div>';

    switch(page) {
        case 'home':
            renderHome();
            break;
        case 'plp':
            await fetchProducts();
            renderPLP();
            break;
        case 'pdp':
            await renderPDP(params.id);
            break;
        case 'cart':
            await fetchCart();
            renderCart();
            break;
        case 'wishlist':
            await fetchWishlist();
            renderWishlist();
            break;
        case 'login':
            renderLogin();
            break;
        case 'register':
            renderRegister();
            break;
        case 'checkout':
            if(!state.user) return navigateTo('login');
            renderCheckout();
            break;
    }
    updateNav();
    window.scrollTo(0, 0);
}

// API Helpers
async function apiFetch(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    const response = await fetch(`${apiBase}${endpoint}`, options);
    return response.json();
}

// Data Fetching
async function fetchProducts() {
    const data = await apiFetch('/products');
    state.products = data.products;
}

async function fetchCart() {
    const data = await apiFetch('/cart');
    state.cart = data.cart || [];
    document.getElementById('cart-count').innerText = data.total_items || 0;
}

async function fetchWishlist() {
    const data = await apiFetch('/wishlist');
    state.wishlist = data.wishlist || [];
    document.getElementById('wishlist-count').innerText = data.total_items || 0;
}

// Handlers
async function addToCart(id) {
    const data = await apiFetch(`/cart/${id}`, 'POST');
    showToast(data.message);
    fetchCart();
}

async function toggleWishlist(id) {
    const isInWishlist = state.wishlist.some(item => item.product_id === id);
    const method = isInWishlist ? 'DELETE' : 'POST';
    const data = await apiFetch(`/wishlist/${id}`, method);
    showToast(data.message);
    fetchWishlist();
}

async function handleCheckout() {
    const data = await apiFetch('/checkout', 'POST');
    if(data.success) {
        document.getElementById('app-content').innerHTML = `
            <div class="container" style="text-align:center; padding: 100px 0;">
                <i class="fa-solid fa-circle-check" style="font-size: 4rem; color: #10b981;"></i>
                <h1 style="margin: 20px 0;">Order Confirmed!</h1>
                <p>Your Order ID is: <b>${data.order.order_id}</b></p>
                <p>Total: $${data.order.grand_total}</p>
                <button class="btn-primary" style="margin-top:30px" onclick="navigateTo('home')">Continue Shopping</button>
            </div>
        `;
        fetchCart();
    }
}

// UI Components
function renderHome() {
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <section class="hero">
            <div class="container">
                <h1>The Next Generation of Smartphones</h1>
                <p>Experience power and elegance with the new SmartPhones3 collection.</p>
                <button class="btn-primary" style="margin-top: 20px; padding: 15px 40px; font-size: 1.1rem;" onclick="navigateTo('plp')">Shop Now</button>
            </div>
        </section>
        <section class="container" style="margin-top: 50px">
            <h2 style="text-align: center">Why Choose Us?</h2>
            <div class="product-grid" id="featured-products"></div>
        </section>
    `;
    // Lazy load some products for home
    fetchProducts().then(() => {
        const slice = state.products.slice(0, 3);
        document.getElementById('featured-products').innerHTML = slice.map(p => productCard(p)).join('');
    });
}

function renderPLP() {
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="container">
            <h2 style="margin-top: 40px">Our Collection</h2>
            <div class="product-grid">
                ${state.products.map(p => productCard(p)).join('')}
            </div>
        </div>
    `;
}

async function renderPDP(id) {
    const data = await apiFetch(`/product/${id}`);
    const p = data.product;
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="container pdp-container">
            <div class="pdp-image">
                <img src="${p.image_url}" alt="${p.title}">
            </div>
            <div class="pdp-details">
                <p style="color: var(--primary); font-weight: 600">NEW RELEASE</p>
                <h1 style="font-size: 3rem; margin: 10px 0;">${p.title}</h1>
                <div class="product-price">
                    <span class="special-price" style="font-size: 2rem">$${p.special_price}</span>
                    <span class="mrp" style="font-size: 1.2rem">$${p.mrp}</span>
                </div>
                <p style="margin: 20px 0; color: var(--secondary);">Status: <b style="color: var(--dark)">${p.stock_status} (${p.stock_count} units left)</b></p>
                <p style="margin-bottom: 30px">The latest ${p.name} features breakthrough technology, stunning display, and unmatched performance.</p>
                <div style="display: flex; gap: 20px;">
                    <button class="btn-primary" style="flex:1" onclick="addToCart(${p.id})">Add to Cart</button>
                    <button class="btn-outline" onclick="toggleWishlist(${p.id})"><i class="fa-regular fa-heart"></i></button>
                </div>
            </div>
        </div>
    `;
}

function productCard(p) {
    return `
        <div class="product-card">
            <button class="wishlist-btn-abs" onclick="toggleWishlist(${p.id})">
                <i class="fa-solid fa-heart"></i>
            </button>
            <img src="${p.image_url}" class="product-img" onclick="navigateTo('pdp', {id: ${p.id}})">
            <div class="product-info">
                <h3 class="product-title" onclick="navigateTo('pdp', {id: ${p.id}})">${p.title}</h3>
                <div class="product-price">
                    <span class="special-price">$${p.special_price}</span>
                    <span class="mrp">$${p.mrp}</span>
                </div>
                <div class="card-actions">
                    <button class="btn-primary" style="width: 100%" onclick="addToCart(${p.id})">Add to Cart</button>
                </div>
            </div>
        </div>
    `;
}

function renderCart() {
    const app = document.getElementById('app-content');
    if (state.cart.length === 0) {
        app.innerHTML = '<div class="container" style="padding: 80px 0; text-align: center"><h2>Your cart is empty</h2><button class="btn-primary" style="margin-top:20px" onclick="navigateTo(\'plp\')">Start Shopping</button></div>';
        return;
    }
    
    const total = state.cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

    app.innerHTML = `
        <div class="container" style="padding: 40px 0">
            <h1>Shopping Cart</h1>
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 40px; margin-top: 30px;">
                <div>
                    ${state.cart.map(item => `
                        <div class="list-item">
                            <img src="${item.product.image}">
                            <div style="flex: 1">
                                <h3>${item.product.title}</h3>
                                <p>$${item.product.price} x ${item.quantity}</p>
                            </div>
                            <button class="btn-outline" style="color: var(--danger); border-color: var(--danger)" onclick="removeFromCart(${item.product_id})">Remove</button>
                        </div>
                    `).join('')}
                </div>
                <div class="cart-summary">
                    <h3>Summary</h3>
                    <div style="display: flex; justify-content: space-between; margin: 20px 0;">
                        <span>Subtotal</span>
                        <b>$${total.toFixed(2)}</b>
                    </div>
                    <button class="btn-primary" style="width: 100%" onclick="navigateTo('checkout')">Proceed to Checkout</button>
                </div>
            </div>
        </div>
    `;
}

function renderCheckout() {
    const total = state.cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const tax = total * 0.18;
    const grandTotal = total + tax;

    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="container" style="max-width: 600px; padding: 40px 0">
            <h1>Checkout</h1>
            <div class="cart-summary">
                <div style="margin-bottom: 20px">
                    <h4>Shipping Address</h4>
                    <p>Default Home Address - ${state.user.name}</p>
                </div>
                <hr>
                <div style="margin: 20px 0">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;"><span>Subtotal</span><span>$${total.toFixed(2)}</span></div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;"><span>Tax (GST 18%)</span><span>$${tax.toFixed(2)}</span></div>
                    <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: 1.2rem; margin-top: 20px;"><span>Total</span><span>$${grandTotal.toFixed(2)}</span></div>
                </div>
                <button class="btn-primary" style="width: 100%" onclick="handleCheckout()">Place Order</button>
            </div>
        </div>
    `;
}

async function removeFromCart(id) {
    await apiFetch(`/cart/${id}`, 'DELETE');
    fetchCart().then(() => renderCart());
}

function renderLogin() {
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="auth-container">
            <h2>Login</h2>
            <form onsubmit="handleAuth(event, 'login')" style="margin-top: 20px">
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="auth-email" required>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="auth-pass" required>
                </div>
                <button type="submit" class="btn-primary" style="width: 100%">Login</button>
            </form>
            <p style="margin-top: 20px; text-align: center">Don't have an account? <a href="#" onclick="navigateTo('register')">Register</a></p>
        </div>
    `;
}

function renderRegister() {
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="auth-container">
            <h2>Register</h2>
            <form onsubmit="handleAuth(event, 'register')" style="margin-top: 20px">
                <div class="form-group">
                    <label>Full Name</label>
                    <input type="text" id="auth-name" required>
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="auth-email" required>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="auth-pass" required>
                </div>
                <button type="submit" class="btn-primary" style="width: 100%">Create Account</button>
            </form>
            <p style="margin-top: 20px; text-align: center">Already have an account? <a href="#" onclick="navigateTo('login')">Login</a></p>
        </div>
    `;
}

async function handleAuth(e, type) {
    e.preventDefault();
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-pass').value;
    const name = type === 'register' ? document.getElementById('auth-name').value : '';

    const body = type === 'register' ? { name, email, password } : { email, password };
    const data = await apiFetch(`/${type}`, 'POST', body);

    if (data.success) {
        if (type === 'login') {
            state.user = { id: data.user_id, email, name: 'Customer' };
            localStorage.setItem('user', JSON.stringify(state.user));
            navigateTo('home');
        } else {
            showToast("Registration successful! Please login.");
            navigateTo('login');
        }
    } else {
        showToast(data.message || "Authentication failed");
    }
}

function updateNav() {
    const authSection = document.getElementById('auth-section');
    if (state.user) {
        authSection.innerHTML = `<span style="margin-right: 15px">Hi, <b>User</b></span><button class="btn-outline" onclick="logout()">Logout</button>`;
    } else {
        authSection.innerHTML = `<button class="btn-outline" onclick="navigateTo('login')">Login</button>`;
    }
}

function logout() {
    state.user = null;
    localStorage.removeItem('user');
    navigateTo('home');
}

function showToast(msg) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.style.background = '#333';
    toast.style.color = '#fff';
    toast.style.padding = '12px 24px';
    toast.style.borderRadius = '8px';
    toast.style.marginBottom = '10px';
    toast.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
    toast.innerText = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchCart();
    fetchWishlist();
    navigateTo('home');
});