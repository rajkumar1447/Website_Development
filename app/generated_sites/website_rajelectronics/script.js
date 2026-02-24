const CONFIG = {
    website: 'rajelectronics',
    baseUrl: '/api/website_rajelectronics'
};

let state = {
    products: [],
    cart: [],
    wishlist: [],
    user: JSON.parse(localStorage.getItem('raj_user')) || null
};

// --- API HELPER ---
async function apiRequest(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    
    try {
        const response = await fetch(`${CONFIG.baseUrl}${endpoint}`, options);
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return { success: false, message: 'Server connection failed' };
    }
}

// --- ROUTER ---
async function navigateTo(view, params = null) {
    const root = document.getElementById('app-root');
    root.innerHTML = '<div class="container"><p>Loading...</p></div>';

    switch(view) {
        case 'home':
            renderHome();
            break;
        case 'products':
            renderPLP();
            break;
        case 'product':
            renderPDP(params);
            break;
        case 'cart':
            renderCart();
            break;
        case 'wishlist':
            renderWishlist();
            break;
        case 'checkout':
            renderCheckout();
            break;
    }
    updateNav();
}

// --- VIEWS ---

function renderHome() {
    const root = document.getElementById('app-root');
    root.innerHTML = `
        <section class="hero">
            <div class="container">
                <h1>The Future of Electronics</h1>
                <p>Premium Gadgets. Unbeatable Prices.</p>
                <br>
                <button class="btn" onclick="navigateTo('products')">Shop Now</button>
            </div>
        </section>
        <section class="container">
            <h2 style="margin: 2rem 0">Featured Categories</h2>
            <div class="product-grid">
                <div class="product-card" style="padding: 2rem; text-align: center">
                    <i class="fas fa-laptop fa-3x" style="color: var(--primary)"></i>
                    <h3>Laptops</h3>
                </div>
                <div class="product-card" style="padding: 2rem; text-align: center">
                    <i class="fas fa-mobile-alt fa-3x" style="color: var(--primary)"></i>
                    <h3>Smartphones</h3>
                </div>
                <div class="product-card" style="padding: 2rem; text-align: center">
                    <i class="fas fa-headphones fa-3x" style="color: var(--primary)"></i>
                    <h3>Audio</h3>
                </div>
            </div>
        </section>
    `;
}

async function renderPLP() {
    const data = await apiRequest('/products');
    state.products = data.products || [];
    
    const root = document.getElementById('app-root');
    let html = `<div class="container">
        <h2 style="margin: 2rem 0">Our Products</h2>
        <div class="product-grid">`;
    
    state.products.forEach(p => {
        html += `
            <div class="product-card">
                <img src="${p.image_url}" class="product-image" onclick="navigateTo('product', ${p.id})">
                <div class="product-info">
                    <h3 class="product-title">${p.title}</h3>
                    <div class="price-row">
                        <span class="price-tag">₹${p.special_price}</span>
                        <span class="mrp">₹${p.mrp}</span>
                    </div>
                    <div style="margin-top: 1rem; display: flex; gap: 0.5rem">
                        <button class="btn" style="flex:1" onclick="addToCart(${p.id})">Add to Cart</button>
                        <button class="btn" style="background: #e2e8f0; color: var(--secondary)" onclick="addToWishlist(${p.id})"><i class="far fa-heart"></i></button>
                    </div>
                </div>
            </div>
        `;
    });
    
    html += `</div></div>`;
    root.innerHTML = html;
}

async function renderPDP(id) {
    const data = await apiRequest(`/product/${id}`);
    const p = data.product;
    
    const root = document.getElementById('app-root');
    root.innerHTML = `
        <div class="container">
            <div class="pdp-container">
                <img src="${p.image_url}" class="pdp-image">
                <div>
                    <span style="color: var(--primary); font-weight: bold">In Stock: ${p.stock_count}</span>
                    <h1 style="font-size: 2.5rem; margin: 1rem 0">${p.title}</h1>
                    <p style="font-size: 1.2rem; color: #64748b; margin-bottom: 2rem">Experience the best in technology with ${p.name}. Built for performance and designed for style.</p>
                    <div style="margin-bottom: 2rem">
                        <span class="price-tag" style="font-size: 2rem">₹${p.special_price}</span>
                        <span class="mrp" style="font-size: 1.5rem">₹${p.mrp}</span>
                    </div>
                    <button class="btn" onclick="addToCart(${p.id})" style="padding: 1rem 3rem">Add to Shopping Cart</button>
                </div>
            </div>
        </div>
    `;
}

async function renderCart() {
    const data = await apiRequest('/cart');
    const items = data.cart || [];
    const root = document.getElementById('app-root');
    
    let html = `<div class="container"><h2 style="margin: 2rem 0">Your Shopping Cart</h2>`;
    
    if(items.length === 0) {
        html += `<p>Your cart is empty.</p><br><button class="btn" onclick="navigateTo('products')">Go Shopping</button></div>`;
    } else {
        items.forEach(item => {
            html += `
                <div class="cart-item">
                    <img src="${item.product.image}">
                    <div style="flex: 1">
                        <h3>${item.product.title}</h3>
                        <p>Quantity: ${item.quantity}</p>
                        <p class="price-tag">₹${item.product.price}</p>
                    </div>
                    <button class="btn" style="background: #ef4444" onclick="removeFromCart(${item.product_id})">Remove</button>
                </div>
            `;
        });
        html += `
            <div style="text-align: right; margin-top: 2rem">
                <h3>Total: ₹${data.total_price}</h3>
                <br>
                <button class="btn" onclick="navigateTo('checkout')">Proceed to Checkout</button>
            </div>
        </div>`;
    }
    root.innerHTML = html;
    updateCounts(items.length, null);
}

async function renderWishlist() {
    const data = await apiRequest('/wishlist');
    const items = data.wishlist || [];
    const root = document.getElementById('app-root');
    let html = `<div class="container"><h2 style="margin: 2rem 0">My Wishlist</h2><div class="product-grid">`;
    
    if(items.length === 0) {
        html = `<div class="container"><h2 style="margin: 2rem 0">My Wishlist</h2><p>Your wishlist is empty.</p></div>`;
    } else {
        items.forEach(item => {
            html += `
                <div class="product-card">
                    <img src="${item.product.image}" class="product-image">
                    <div class="product-info">
                        <h3>${item.product.title}</h3>
                        <p class="price-tag">₹${item.product.price}</p>
                        <button class="btn" onclick="addToCart(${item.product_id})" style="margin-top:1rem">Move to Cart</button>
                        <button class="btn" style="background: #ef4444" onclick="removeFromWishlist(${item.product_id})">Delete</button>
                    </div>
                </div>
            `;
        });
        html += `</div></div>`;
    }
    root.innerHTML = html;
}

async function renderCheckout() {
    if(!state.user) {
        showAuthModal();
        return;
    }

    const root = document.getElementById('app-root');
    root.innerHTML = `
        <div class="container" style="max-width: 600px; padding: 4rem 0">
            <h2>Checkout</h2>
            <div style="background: white; padding: 2rem; border-radius: 12px; margin-top: 1rem">
                <p><strong>Shipping to:</strong> ${state.user.name}</p>
                <p><strong>Email:</strong> ${state.user.email}</p>
                <hr style="margin: 1rem 0">
                <button class="btn" style="width: 100%" onclick="placeOrder()">Confirm Order</button>
            </div>
        </div>
    `;
}

// --- ACTIONS ---

async function addToCart(id) {
    const res = await apiRequest(`/cart/${id}`, 'POST');
    if(res.success) alert('Added to cart!');
    renderCart();
}

async function removeFromCart(id) {
    await apiRequest(`/cart/${id}`, 'DELETE');
    renderCart();
}

async function addToWishlist(id) {
    const res = await apiRequest(`/wishlist/${id}`, 'POST');
    if(res.success) alert('Added to wishlist!');
}

async function removeFromWishlist(id) {
    await apiRequest(`/wishlist/${id}`, 'DELETE');
    renderWishlist();
}

async function placeOrder() {
    const res = await apiRequest('/checkout', 'POST');
    if(res.success) {
        document.getElementById('app-root').innerHTML = `
            <div class="container" style="text-align:center; padding: 5rem 0">
                <i class="fas fa-check-circle fa-5x" style="color: #22c55e"></i>
                <h1 style="margin: 1rem 0">Order Confirmed!</h1>
                <p>Order ID: ${res.order.order_id}</p>
                <p>Total Paid: ₹${res.order.grand_total}</p>
                <br>
                <button class="btn" onclick="navigateTo('home')">Back to Home</button>
            </div>
        `;
    }
}

// --- AUTH ---

function showAuthModal() {
    const modal = document.getElementById('auth-modal');
    const container = document.getElementById('auth-form-container');
    modal.style.display = 'block';
    
    container.innerHTML = `
        <h3>Login</h3>
        <form class="auth-form" onsubmit="handleLogin(event)">
            <input type="email" id="login-email" placeholder="Email" required>
            <input type="password" id="login-pass" placeholder="Password" required>
            <button type="submit" class="btn" style="width:100%">Login</button>
        </form>
        <p style="margin-top:1rem; text-align:center">New user? <a href="#" onclick="showRegisterForm()">Register</a></p>
    `;
}

function showRegisterForm() {
    const container = document.getElementById('auth-form-container');
    container.innerHTML = `
        <h3>Register</h3>
        <form class="auth-form" onsubmit="handleRegister(event)">
            <input type="text" id="reg-name" placeholder="Full Name" required>
            <input type="email" id="reg-email" placeholder="Email" required>
            <input type="password" id="reg-pass" placeholder="Password" required>
            <button type="submit" class="btn" style="width:100%">Create Account</button>
        </form>
        <p style="margin-top:1rem; text-align:center">Already have an account? <a href="#" onclick="showAuthModal()">Login</a></p>
    `;
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-pass').value;
    
    const res = await apiRequest('/login', 'POST', { email, password });
    if(res.success) {
        state.user = { id: res.user_id, email, name: email.split('@')[0] };
        localStorage.setItem('raj_user', JSON.stringify(state.user));
        document.getElementById('auth-modal').style.display = 'none';
        updateNav();
        navigateTo('checkout');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-pass').value;
    
    const res = await apiRequest('/register', 'POST', { name, email, password });
    if(res.success) {
        alert('Registration successful! Please login.');
        showAuthModal();
    }
}

function logout() {
    state.user = null;
    localStorage.removeItem('raj_user');
    updateNav();
    navigateTo('home');
}

// --- HELPERS ---

function updateNav() {
    const authNav = document.getElementById('auth-nav');
    if(state.user) {
        authNav.innerHTML = `<span>Hi, ${state.user.name}</span> | <a href="#" onclick="logout()">Logout</a>`;
    } else {
        authNav.innerHTML = `<a href="#" onclick="showAuthModal()">Login</a>`;
    }
}

function updateCounts(cartCount, wishCount) {
    if(cartCount !== null) document.getElementById('cart-count').innerText = cartCount;
    if(wishCount !== null) document.getElementById('wishlist-count').innerText = wishCount;
}

// Initialize
document.querySelector('.close-modal').onclick = () => {
    document.getElementById('auth-modal').style.display = 'none';
};

window.onclick = (event) => {
    if (event.target == document.getElementById('auth-modal')) {
        document.getElementById('auth-modal').style.display = 'none';
    }
};

navigateTo('home');