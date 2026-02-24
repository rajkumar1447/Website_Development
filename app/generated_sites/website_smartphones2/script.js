const WEBSITE = 'website_smartphones2';
const API_BASE = `/api/${WEBSITE}`;

let state = {
    products: [],
    cart: [],
    wishlist: [],
    userId: localStorage.getItem('userId') || null,
    currentView: 'home'
};

// Navigation
async function navigateTo(view, params = null) {
    state.currentView = view;
    const app = document.getElementById('app-content');
    
    switch(view) {
        case 'home':
            app.innerHTML = renderHero() + '<div class="container" id="featured-products"></div>';
            loadFeatured();
            break;
        case 'products':
            app.innerHTML = '<div class="container"><h2 style="margin-top:20px">All Smartphones</h2><div class="product-grid" id="plp-grid"></div></div>';
            loadProducts();
            break;
        case 'pdp':
            loadPDP(params);
            break;
        case 'cart':
            loadCartView();
            break;
        case 'wishlist':
            loadWishlistView();
            break;
        case 'checkout':
            if(!state.userId) { openAuthModal(); return; }
            loadCheckoutView();
            break;
    }
    updateBadges();
}

// Components
const renderHero = () => `
    <section class="hero">
        <div class="container">
            <h1>Next-Gen Connectivity</h1>
            <p>Discover the latest in mobile technology with SmartPhones2.</p>
            <button class="btn-primary" style="margin-top:20px" onclick="navigateTo('products')">Shop Now</button>
        </div>
    </section>
`;

const renderProductCard = (p) => `
    <div class="product-card">
        <img src="${p.image_url}" alt="${p.title}" onclick="navigateTo('pdp', ${p.id})">
        <h3 onclick="navigateTo('pdp', ${p.id})">${p.title}</h3>
        <p class="price-tag"><span class="mrp">$${p.mrp}</span>$${p.special_price}</p>
        <div style="display:flex; gap:10px; margin-top:15px">
            <button class="btn-primary" style="flex:1" onclick="addToCart(${p.id})">Add to Cart</button>
            <button class="btn-outline" onclick="addToWishlist(${p.id})"><i class="fa-heart fa-regular"></i></button>
        </div>
    </div>
`;

// API Functions
async function loadProducts() {
    const res = await fetch(`${API_BASE}/products`);
    const data = await res.json();
    state.products = data.products;
    const grid = document.getElementById('plp-grid');
    if(grid) grid.innerHTML = data.products.map(p => renderProductCard(p)).join('');
}

async function loadFeatured() {
    const res = await fetch(`${API_BASE}/products`);
    const data = await res.json();
    const grid = document.getElementById('featured-products');
    grid.innerHTML = '<h2 style="margin-top:40px">Featured Items</h2><div class="product-grid">' + 
                     data.products.slice(0, 4).map(p => renderProductCard(p)).join('') + '</div>';
}

async function loadPDP(id) {
    const res = await fetch(`${API_BASE}/product/${id}`);
    const { product: p } = await res.json();
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="container pdp-container">
            <div class="pdp-image"><img src="${p.image_url}"></div>
            <div class="pdp-info">
                <h1>${p.title}</h1>
                <p class="price-tag" style="font-size: 2rem"><span class="mrp">$${p.mrp}</span> $${p.special_price}</p>
                <p style="margin: 20px 0">Experience the pinnacle of mobile innovation. High performance meets elegant design.</p>
                <p>Status: <strong>${p.stock_status}</strong> (${p.stock_count} left)</p>
                <div style="margin-top:30px; display:flex; gap:20px">
                    <button class="btn-primary" onclick="addToCart(${p.id})">Add to Cart</button>
                    <button class="btn-outline" onclick="addToWishlist(${p.id})">Wishlist</button>
                </div>
            </div>
        </div>
    `;
}

async function addToCart(id) {
    const res = await fetch(`${API_BASE}/cart/${id}`, { method: 'POST' });
    const data = await res.json();
    alert(data.message);
    updateBadges();
}

async function addToWishlist(id) {
    const res = await fetch(`${API_BASE}/wishlist/${id}`, { method: 'POST' });
    const data = await res.json();
    alert(data.message);
    updateBadges();
}

async function loadCartView() {
    const res = await fetch(`${API_BASE}/cart`);
    const data = await res.json();
    state.cart = data.cart;
    const app = document.getElementById('app-content');
    let html = `<div class="container"><h2>Your Cart (${data.total_items})</h2>`;
    if(data.cart.length === 0) html += `<p>Cart is empty</p>`;
    else {
        html += data.cart.map(item => `
            <div class="list-item">
                <img src="${item.product.image}">
                <div style="flex:1">
                    <h4>${item.product.title}</h4>
                    <p>$${item.product.price} x ${item.quantity}</p>
                </div>
                <button class="btn-outline" onclick="removeFromCart(${item.product_id})">Remove</button>
            </div>
        `).join('');
        html += `<div style="text-align:right"><h3>Total: $${data.total_price}</h3>
                 <button class="btn-primary" onclick="navigateTo('checkout')">Proceed to Checkout</button></div>`;
    }
    html += `</div>`;
    app.innerHTML = html;
}

async function loadWishlistView() {
    const res = await fetch(`${API_BASE}/wishlist`);
    const data = await res.json();
    const app = document.getElementById('app-content');
    let html = `<div class="container"><h2>Your Wishlist</h2>`;
    if(data.wishlist.length === 0) html += `<p>Wishlist is empty</p>`;
    else {
        html += data.wishlist.map(item => `
            <div class="list-item">
                <img src="${item.product.image}">
                <div style="flex:1"><h4>${item.product.title}</h4></div>
                <button class="btn-primary" onclick="addToCart(${item.product_id})">Add to Cart</button>
                <button class="btn-outline" onclick="removeFromWishlist(${item.product_id})">Remove</button>
            </div>
        `).join('');
    }
    app.innerHTML = html + `</div>`;
}

async function removeFromCart(id) {
    await fetch(`${API_BASE}/cart/${id}`, { method: 'DELETE' });
    loadCartView();
    updateBadges();
}

async function removeFromWishlist(id) {
    await fetch(`${API_BASE}/wishlist/${id}`, { method: 'DELETE' });
    loadWishlistView();
    updateBadges();
}

async function loadCheckoutView() {
    const res = await fetch(`${API_BASE}/cart`);
    const data = await res.json();
    const app = document.getElementById('app-content');
    app.innerHTML = `
        <div class="container" style="max-width: 600px">
            <h2>Checkout</h2>
            <div style="background:white; padding:20px; border-radius:10px; margin-top:20px">
                <h4>Order Summary</h4>
                <p>Items Total: $${data.total_price}</p>
                <p>Shipping: Free</p>
                <hr style="margin:10px 0">
                <h3>Grand Total: $${data.total_price}</h3>
                <input type="text" placeholder="Shipping Address">
                <input type="text" placeholder="Credit Card Number">
                <button class="btn-primary" style="width:100%" onclick="processCheckout()">Place Order</button>
            </div>
        </div>
    `;
}

async function processCheckout() {
    const res = await fetch(`${API_BASE}/checkout`, { method: 'POST' });
    const data = await res.json();
    if(data.success) {
        alert(data.message);
        navigateTo('home');
    }
}

// Auth logic
function openAuthModal() {
    if(state.userId) { 
        localStorage.removeItem('userId');
        state.userId = null;
        document.getElementById('auth-btn').innerText = 'Login';
        alert('Logged out');
        return;
    }
    document.getElementById('auth-modal').style.display = 'block';
}

function closeAuthModal() { document.getElementById('auth-modal').style.display = 'none'; }

function toggleAuth() {
    document.getElementById('login-form-div').classList.toggle('hidden');
    document.getElementById('register-form-div').classList.toggle('hidden');
}

async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        body: JSON.stringify({ email, password: 'password123' })
    });
    const data = await res.json();
    if(data.success) {
        state.userId = data.user_id;
        localStorage.setItem('userId', data.user_id);
        document.getElementById('auth-btn').innerText = 'Logout';
        closeAuthModal();
        alert(data.message);
    }
}

async function handleRegister() {
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const res = await fetch(`${API_BASE}/register`, {
        method: 'POST',
        body: JSON.stringify({ name, email, password: 'password123' })
    });
    const data = await res.json();
    if(data.success) {
        alert(data.message);
        toggleAuth();
    }
}

async function updateBadges() {
    const cartRes = await fetch(`${API_BASE}/cart`);
    const cartData = await cartRes.json();
    document.getElementById('cart-count').innerText = cartData.total_items || 0;

    const wishRes = await fetch(`${API_BASE}/wishlist`);
    const wishData = await wishRes.json();
    document.getElementById('wishlist-count').innerText = wishData.total_items || 0;
}

// Initialize
window.onload = () => {
    if(state.userId) document.getElementById('auth-btn').innerText = 'Logout';
    navigateTo('home');
};