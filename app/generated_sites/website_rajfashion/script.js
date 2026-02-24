const WEBSITE_SLUG = 'website_rajfashion';
const API_BASE = `/api/${WEBSITE_SLUG}`;

// Application State
let state = {
    user: JSON.parse(localStorage.getItem('user')) || null,
    cartCount: 0,
    view: 'home' // home, plp, pdp, cart, wishlist, login, register, checkout
};

// Router
const router = {
    navigate: (view, params = null) => {
        state.view = view;
        render(view, params);
        window.scrollTo(0, 0);
    }
};

// API Helpers
const api = {
    get: async (endpoint) => {
        try {
            const response = await fetch(`${API_BASE}${endpoint}`);
            return await response.json();
        } catch (e) {
            console.error("API Error:", e);
            return { success: false };
        }
    },
    post: async (endpoint, body = {}) => {
        try {
            const response = await fetch(`${API_BASE}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            return await response.json();
        } catch (e) {
            return { success: false };
        }
    },
    delete: async (endpoint) => {
        try {
            const response = await fetch(`${API_BASE}${endpoint}`, { method: 'DELETE' });
            return await response.json();
        } catch (e) {
            return { success: false };
        }
    }
};

// UI Components
const showToast = (msg) => {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
};

const updateAuthNav = () => {
    const authNav = document.getElementById('auth-nav');
    if (state.user) {
        authNav.innerText = `Logout (${state.user.name.split(' ')[0]})`;
        authNav.onclick = () => {
            localStorage.removeItem('user');
            state.user = null;
            updateAuthNav();
            router.navigate('home');
        };
    } else {
        authNav.innerText = 'Login';
        authNav.onclick = () => router.navigate('login');
    }
};

// Page Renders
async function render(view, params) {
    const root = document.getElementById('app-root');
    updateAuthNav();

    switch (view) {
        case 'home':
            root.innerHTML = `
                <section class="hero">
                    <div class="container">
                        <h1>Summer Collection 2024</h1>
                        <p>Discover the new era of fashion with RajFashion</p>
                        <button class="btn btn-primary" onclick="router.navigate('plp')" style="margin-top: 20px;">Shop Now</button>
                    </div>
                </section>
                <div class="container">
                    <h2 style="text-align:center">Featured Styles</h2>
                    <div id="featured-products" class="product-grid"></div>
                </div>
            `;
            loadFeatured();
            break;

        case 'plp':
            root.innerHTML = `
                <div class="container">
                    <h1 style="margin-top:40px">All Collections</h1>
                    <div id="product-list" class="product-grid">Loading products...</div>
                </div>
            `;
            loadProducts();
            break;

        case 'pdp':
            const productData = await api.get(`/product/${params.id}`);
            const p = productData.product;
            root.innerHTML = `
                <div class="container">
                    <div class="pdp-container">
                        <img src="${p.image_url}" class="pdp-image" />
                        <div class="pdp-details">
                            <h1>${p.title}</h1>
                            <p class="pdp-price">₹${p.special_price} <span class="mrp">₹${p.mrp}</span></p>
                            <p style="margin-bottom:20px; color:#666">Stock: ${p.stock_count} units available</p>
                            <div style="display:flex; gap:10px">
                                <button class="btn btn-primary" onclick="addToCart(${p.id})">Add to Cart</button>
                                <button class="btn" style="border:1px solid #ddd" onclick="addToWishlist(${p.id})">Wishlist</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            break;

        case 'cart':
            const cartData = await api.get('/cart');
            renderCartItems(cartData);
            break;

        case 'wishlist':
            const wishlistData = await api.get('/wishlist');
            renderWishlistItems(wishlistData);
            break;

        case 'login':
            root.innerHTML = `
                <div class="auth-form">
                    <h2>Login</h2>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" id="login-email">
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="login-pass">
                    </div>
                    <button class="btn btn-primary" style="width:100%" onclick="handleLogin()">Sign In</button>
                    <p style="margin-top:15px; text-align:center; font-size:14px">No account? <span onclick="router.navigate('register')" style="color:var(--accent); cursor:pointer">Register</span></p>
                </div>
            `;
            break;

        case 'register':
            root.innerHTML = `
                <div class="auth-form">
                    <h2>Register</h2>
                    <div class="form-group"><label>Full Name</label><input type="text" id="reg-name"></div>
                    <div class="form-group"><label>Email</label><input type="email" id="reg-email"></div>
                    <div class="form-group"><label>Password</label><input type="password" id="reg-pass"></div>
                    <button class="btn btn-primary" style="width:100%" onclick="handleRegister()">Sign Up</button>
                </div>
            `;
            break;

        case 'checkout':
            if (!state.user) { router.navigate('login'); return; }
            renderCheckout();
            break;
    }
}

// Feature Actions
async function loadProducts() {
    const data = await api.get('/products');
    const container = document.getElementById('product-list');
    if (data.products) {
        container.innerHTML = data.products.map(p => `
            <div class="product-card">
                <img src="${p.image_url}" class="product-image" onclick="router.navigate('pdp', {id: ${p.id}})" />
                <div class="product-info">
                    <h3>${p.title}</h3>
                    <p class="price-tag">₹${p.special_price} <span class="mrp">₹${p.mrp}</span></p>
                    <button class="btn btn-primary" style="margin-top:10px; width:100%" onclick="addToCart(${p.id})">Add to Cart</button>
                </div>
            </div>
        `).join('');
    }
}

async function loadFeatured() {
    const data = await api.get('/products');
    const container = document.getElementById('featured-products');
    if (data.products && container) {
        container.innerHTML = data.products.slice(0, 4).map(p => `
            <div class="product-card">
                <img src="${p.image_url}" class="product-image" onclick="router.navigate('pdp', {id: ${p.id}})" />
                <div class="product-info">
                    <h3>${p.title}</h3>
                    <p class="price-tag">₹${p.special_price}</p>
                </div>
            </div>
        `).join('');
    }
}

async function addToCart(id) {
    const res = await api.post(`/cart/${id}`);
    if (res.success) {
        showToast("Added to cart!");
        updateCartBadge();
    }
}

async function addToWishlist(id) {
    const res = await api.post(`/wishlist/${id}`);
    if (res.success) showToast("Added to wishlist!");
}

async function updateCartBadge() {
    const res = await api.get('/cart');
    if (res.total_items !== undefined) {
        document.getElementById('cart-count').innerText = res.total_items;
    }
}

async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-pass').value;
    const res = await api.post('/login', { email, password: pass });
    if (res.success) {
        state.user = { id: res.user_id, name: "User" }; // Usually backends return name
        localStorage.setItem('user', JSON.stringify(state.user));
        router.navigate('home');
        showToast("Welcome back!");
    }
}

async function handleRegister() {
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const pass = document.getElementById('reg-pass').value;
    const res = await api.post('/register', { name, email, password: pass });
    if (res.success) {
        showToast("Account created! Please login.");
        router.navigate('login');
    }
}

function renderCartItems(data) {
    const container = document.getElementById('app-root');
    let html = `<div class="container" style="margin: 40px auto"><h1>Your Shopping Cart</h1>`;
    
    if (!data.cart || data.cart.length === 0) {
        html += `<p>Your cart is empty.</p></div>`;
    } else {
        html += data.cart.map(item => `
            <div class="cart-item">
                <img src="${item.product.image}" />
                <div style="flex:1">
                    <h3>${item.product.title}</h3>
                    <p>Qty: ${item.quantity}</p>
                    <p>₹${item.product.price}</p>
                </div>
                <button class="btn" onclick="removeItem(${item.product_id})">Remove</button>
            </div>
        `).join('');
        html += `
            <div style="text-align:right; margin-top:30px">
                <h3>Total: ₹${data.total_price}</h3>
                <button class="btn btn-primary" onclick="router.navigate('checkout')">Proceed to Checkout</button>
            </div></div>`;
    }
    container.innerHTML = html;
}

async function removeItem(id) {
    await api.delete(`/cart/${id}`);
    router.navigate('cart');
}

async function renderCheckout() {
    const cart = await api.get('/cart');
    const root = document.getElementById('app-root');
    root.innerHTML = `
        <div class="container" style="margin: 40px auto">
            <h1>Checkout</h1>
            <div style="display:grid; grid-template-columns: 2fr 1fr; gap: 40px">
                <div>
                    <h3>Shipping Information</h3>
                    <div class="form-group"><label>Address</label><input type="text"></div>
                    <div class="form-group"><label>Phone</label><input type="text"></div>
                    <button class="btn btn-primary" onclick="placeOrder()">Complete Purchase</button>
                </div>
                <div style="background: var(--light-bg); padding: 20px">
                    <h3>Order Summary</h3>
                    <p>Subtotal: ₹${cart.total_price}</p>
                    <p>Shipping: FREE</p>
                    <hr style="margin:10px 0">
                    <h3>Total: ₹${cart.total_price}</h3>
                </div>
            </div>
        </div>
    `;
}

async function placeOrder() {
    const res = await api.post('/checkout');
    if (res.success) {
        document.getElementById('app-root').innerHTML = `
            <div class="container" style="text-align:center; padding: 100px 0">
                <h1>Order Confirmed!</h1>
                <p>Order ID: ${res.order.order_id}</p>
                <p>Thank you for shopping with RajFashion.</p>
                <button class="btn btn-primary" onclick="router.navigate('home')" style="margin-top:20px">Back to Home</button>
            </div>
        `;
        updateCartBadge();
    }
}

function renderWishlistItems(data) {
    const root = document.getElementById('app-root');
    if (!data.wishlist || data.wishlist.length === 0) {
        root.innerHTML = `<div class="container"><h1>Wishlist</h1><p>No items found.</p></div>`;
        return;
    }
    root.innerHTML = `<div class="container"><h1>Your Wishlist</h1><div class="product-grid">` + 
        data.wishlist.map(item => `
            <div class="product-card">
                <img src="${item.product.image}" class="product-image" />
                <div class="product-info">
                    <h3>${item.product.title}</h3>
                    <button class="btn btn-primary" onclick="addToCart(${item.product_id})">Add to Cart</button>
                </div>
            </div>
        `).join('') + `</div></div>`;
}

// Init
window.onload = () => {
    router.navigate('home');
    updateCartBadge();
};