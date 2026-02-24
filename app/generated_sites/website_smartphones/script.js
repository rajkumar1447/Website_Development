const WEBSITE = 'website_smartphones';
const API_BASE = `/api/${WEBSITE}`;

// State Management
const state = {
    cart: [],
    wishlist: [],
    user: JSON.parse(localStorage.getItem('user')) || null,
    currentPage: 'home'
};

// Router Logic
const router = {
    navigate: async (page, params = {}) => {
        state.currentPage = page;
        const app = document.getElementById('app');
        app.innerHTML = '<div class="container"><p>Loading...</p></div>';

        switch(page) {
            case 'home':
                renderHome();
                break;
            case 'plp':
                renderPLP();
                break;
            case 'pdp':
                renderPDP(params.id);
                break;
            case 'cart':
                renderCart();
                break;
            case 'wishlist':
                renderWishlist();
                break;
            case 'login':
                renderAuth('login');
                break;
            case 'register':
                renderAuth('register');
                break;
            case 'checkout':
                renderCheckout();
                break;
        }
        updateNav();
    }
};

// API Helpers
async function apiFetch(endpoint, method = 'GET', body = null) {
    try {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' },
        };
        if (body) options.body = JSON.stringify(body);
        const res = await fetch(`${API_BASE}${endpoint}`, options);
        return await res.json();
    } catch (e) {
        console.error('API Error:', e);
        return { success: false, message: 'Server connection failed' };
    }
}

// Toast Notification
function showToast(msg) {
    const t = document.getElementById('toast');
    t.innerText = msg;
    t.style.display = 'block';
    setTimeout(() => { t.style.display = 'none'; }, 3000);
}

// Views Rendering
function renderHome() {
    const app = document.getElementById('app');
    app.innerHTML = `
        <section class="hero">
            <div class="container">
                <h1>The Future is in Your Hand</h1>
                <p>Discover the latest flagship smartphones with cutting-edge technology.</p>
                <button class="btn-primary" onclick="router.navigate('plp')">Shop Now</button>
            </div>
        </section>
        <section class="container" style="padding: 50px 0">
            <h2 style="text-align:center; margin-bottom: 30px">Featured Categories</h2>
            <div style="display:flex; justify-content:center; gap: 2rem">
                <div class="product-card" style="width: 200px; padding: 20px; text-align:center">iOS Devices</div>
                <div class="product-card" style="width: 200px; padding: 20px; text-align:center">Android Flagships</div>
                <div class="product-card" style="width: 200px; padding: 20px; text-align:center">Foldables</div>
            </div>
        </section>
    `;
}

async function renderPLP() {
    const data = await apiFetch('/products');
    const app = document.getElementById('app');
    if (!data.products) return;

    let html = `
        <div class="container">
            <h2 style="margin-top: 40px">Smartphone Collection</h2>
            <div class="product-grid">
    `;

    data.products.forEach(p => {
        html += `
            <div class="product-card">
                <button class="wishlist-btn" onclick="addToWishlist(${p.id})"><i class="far fa-heart"></i></button>
                <img src="${p.image_url}" onclick="router.navigate('pdp', {id: ${p.id}})">
                <div class="card-content">
                    <h3>${p.title}</h3>
                    <p class="price-tag">$${p.special_price} <span class="mrp">$${p.mrp}</span></p>
                    <button class="btn-primary" style="width:100%; margin-top:1rem" onclick="addToCart(${p.id})">Add to Cart</button>
                </div>
            </div>
        `;
    });

    html += `</div></div>`;
    app.innerHTML = html;
}

async function renderPDP(id) {
    const data = await apiFetch(`/product/${id}`);
    const p = data.product;
    const app = document.getElementById('app');
    
    app.innerHTML = `
        <div class="container pdp-container">
            <div class="pdp-image">
                <img src="${p.image_url}" alt="${p.title}">
            </div>
            <div class="pdp-details">
                <h1>${p.title}</h1>
                <p class="stock-status">Status: ${p.stock_status} (${p.stock_count} units left)</p>
                <p class="pdp-price">$${p.special_price} <span class="mrp">$${p.mrp}</span></p>
                <p>Experience the ultimate performance with the new ${p.name}. Features professional camera system, ultra-fast processor, and all-day battery life.</p>
                <div class="action-btns">
                    <button class="btn-primary" onclick="addToCart(${p.id})">Add to Cart</button>
                    <button class="btn-primary" style="background:var(--secondary)" onclick="addToWishlist(${p.id})">Add to Wishlist</button>
                </div>
            </div>
        </div>
    `;
}

async function renderCart() {
    const data = await apiFetch('/cart');
    const app = document.getElementById('app');
    
    if (!data.cart || data.cart.length === 0) {
        app.innerHTML = '<div class="container"><h2 style="margin-top:40px">Your cart is empty</h2><button class="btn-primary" onclick="router.navigate(\'plp\')">Go Shopping</button></div>';
        return;
    }

    let html = `<div class="container cart-container"><h2>Shopping Cart</h2>`;
    data.cart.forEach(item => {
        html += `
            <div class="cart-item">
                <img src="${item.product.image}">
                <div style="flex:1">
                    <h4>${item.product.title}</h4>
                    <p>$${item.product.price} x ${item.quantity}</p>
                </div>
                <button class="btn-primary" style="background:red" onclick="removeFromCart(${item.product_id})">Remove</button>
            </div>
        `;
    });

    html += `
        <div class="cart-summary">
            <h3>Total Items: ${data.total_items}</h3>
            <h3>Grand Total: $${data.total_price}</h3>
            <button class="btn-primary" style="width:100%; margin-top:1rem" onclick="handleCheckoutFlow()">Proceed to Checkout</button>
        </div>
    </div>`;
    app.innerHTML = html;
    document.getElementById('cart-count').innerText = data.total_items;
}

async function renderWishlist() {
    const data = await apiFetch('/wishlist');
    const app = document.getElementById('app');
    
    if (!data.wishlist || data.wishlist.length === 0) {
        app.innerHTML = '<div class="container"><h2 style="margin-top:40px">Your wishlist is empty</h2></div>';
        return;
    }

    let html = `<div class="container cart-container"><h2>My Wishlist</h2>`;
    data.wishlist.forEach(item => {
        html += `
            <div class="cart-item">
                <img src="${item.product.image}">
                <div style="flex:1">
                    <h4>${item.product.title}</h4>
                    <p>$${item.product.price}</p>
                </div>
                <button class="btn-primary" onclick="addToCart(${item.product_id})">Move to Cart</button>
                <button class="btn-primary" style="background:red; margin-left:10px" onclick="removeFromWishlist(${item.product_id})">Remove</button>
            </div>
        `;
    });
    html += `</div>`;
    app.innerHTML = html;
}

function renderAuth(type) {
    const app = document.getElementById('app');
    const isLogin = type === 'login';
    app.innerHTML = `
        <div class="auth-form">
            <h2>${isLogin ? 'Login' : 'Register'}</h2>
            <div id="auth-msg" style="color:red; margin-bottom:10px"></div>
            ${!isLogin ? '<div class="form-group"><label>Name</label><input type="text" id="auth-name"></div>' : ''}
            <div class="form-group">
                <label>Email</label>
                <input type="email" id="auth-email">
            </div>
            <div class="form-group">
                <label>Password</label>
                <input type="password" id="auth-password">
            </div>
            <button class="btn-primary" style="width:100%" onclick="handleAuth('${type}')">${isLogin ? 'Login' : 'Sign Up'}</button>
            <p style="margin-top:1rem; text-align:center; cursor:pointer" onclick="router.navigate('${isLogin ? 'register' : 'login'}')">
                ${isLogin ? 'Need an account? Register' : 'Already have an account? Login'}
            </p>
        </div>
    `;
}

async function renderCheckout() {
    const data = await apiFetch('/cart');
    const app = document.getElementById('app');
    app.innerHTML = `
        <div class="container" style="max-width: 600px; padding: 40px 0">
            <h2>Checkout</h2>
            <div class="cart-summary">
                <div class="form-group"><label>Shipping Address</label><input type="text" placeholder="123 Mobile Street"></div>
                <div class="form-group"><label>Payment Mode</label><input type="text" value="Cash on Delivery" disabled></div>
                <hr style="margin:1rem 0">
                <p>Subtotal: $${data.total_price}</p>
                <p>Tax (GST): $${(data.total_price * 0.18).toFixed(2)}</p>
                <h3>Total: $${(data.total_price * 1.18).toFixed(2)}</h3>
                <button class="btn-primary" style="width:100%; margin-top:2rem" onclick="placeOrder()">Confirm Order</button>
            </div>
        </div>
    `;
}

// Handlers
async function addToCart(id) {
    const res = await apiFetch(`/cart/${id}`, 'POST');
    if (res.success) {
        showToast('Added to cart!');
        updateCartCount();
    }
}

async function removeFromCart(id) {
    const res = await apiFetch(`/cart/${id}`, 'DELETE');
    renderCart();
}

async function addToWishlist(id) {
    const res = await apiFetch(`/wishlist/${id}`, 'POST');
    if (res.success) showToast('Added to wishlist!');
}

async function removeFromWishlist(id) {
    await apiFetch(`/wishlist/${id}`, 'DELETE');
    renderWishlist();
}

async function handleAuth(type) {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const name = !isLogin ? document.getElementById('auth-name')?.value : '';

    const endpoint = type === 'login' ? '/login' : '/register';
    const body = type === 'login' ? { email, password } : { name, email, password };

    const res = await apiFetch(endpoint, 'POST', body);
    if (res.success) {
        if (type === 'login') {
            state.user = { id: res.user_id, email };
            localStorage.setItem('user', JSON.stringify(state.user));
            router.navigate('home');
        } else {
            showToast('Registered! Please login.');
            router.navigate('login');
        }
    } else {
        document.getElementById('auth-msg').innerText = res.message;
    }
}

function handleCheckoutFlow() {
    if (!state.user) {
        showToast('Please login to checkout');
        router.navigate('login');
    } else {
        router.navigate('checkout');
    }
}

async function placeOrder() {
    const res = await apiFetch('/checkout', 'POST');
    if (res.success) {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="container" style="text-align:center; padding: 100px 0">
                <i class="fas fa-check-circle" style="font-size: 5rem; color: green"></i>
                <h1 style="margin-top:20px">Order Confirmed!</h1>
                <p>Order ID: ${res.order.order_id}</p>
                <p>Total Paid: $${res.order.grand_total}</p>
                <button class="btn-primary" style="margin-top:20px" onclick="router.navigate('home')">Back to Home</button>
            </div>
        `;
        updateCartCount();
    }
}

async function updateCartCount() {
    const data = await apiFetch('/cart');
    document.getElementById('cart-count').innerText = data.total_items || 0;
}

function updateNav() {
    const authLink = document.getElementById('auth-link');
    if (state.user) {
        authLink.innerText = 'Logout';
        authLink.onclick = () => {
            state.user = null;
            localStorage.removeItem('user');
            router.navigate('home');
        };
    } else {
        authLink.innerText = 'Login';
        authLink.onclick = () => router.navigate('login');
    }
}

// Init
window.onload = () => {
    router.navigate('home');
    updateCartCount();
};