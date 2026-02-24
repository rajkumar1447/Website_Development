const WEBSITE = 'website_smartphones1';
const API_BASE = `/api/${WEBSITE}`;

// State Management
let state = {
    user: JSON.parse(localStorage.getItem('user')) || null,
    cartCount: 0,
    wishlistCount: 0
};

const router = {
    navigate: (view, params = {}) => {
        window.location.hash = `${view}${params.id ? '/' + params.id : ''}`;
    }
};

const showToast = (message) => {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
};

// API Helpers
async function apiRequest(endpoint, method = 'GET', body = null) {
    try {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' }
        };
        if (body) options.body = JSON.stringify(body);
        
        const response = await fetch(`${API_BASE}${endpoint}`, options);
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return { success: false, message: 'Server error' };
    }
}

// Update Badge Counts
async function updateCounts() {
    const cartData = await apiRequest('/cart');
    const wishData = await apiRequest('/wishlist');
    
    state.cartCount = cartData.total_items || 0;
    state.wishlistCount = wishData.total_items || 0;
    
    document.getElementById('cart-count').textContent = state.cartCount;
    document.getElementById('wishlist-count').textContent = state.wishlistCount;
    
    const authSection = document.getElementById('auth-section');
    if (state.user) {
        authSection.innerHTML = `<span class='user-name'>Hi, ${state.user.name || 'User'}</span> <button onclick="logout()" class="btn-outline">Logout</button>`;
    } else {
        authSection.innerHTML = `<button onclick="router.navigate('login')" class="btn-outline">Login</button>`;
    }
}

function logout() {
    localStorage.removeItem('user');
    state.user = null;
    router.navigate('home');
    updateCounts();
}

// View Renderers
const views = {
    home: async () => {
        const data = await apiRequest('/products');
        const featured = (data.products || []).slice(0, 3);
        
        return `
            <section class="hero">
                <div class="container">
                    <h1>The Future of Mobile is Here.</h1>
                    <p>Discover the latest in smartphone technology.</p>
                    <button class="btn-primary" style="margin-top: 20px" onclick="router.navigate('plp')">Shop Now</button>
                </div>
            </section>
            <section class="container">
                <h2 style="margin-top:40px">Featured Products</h2>
                <div class="product-grid">
                    ${featured.map(p => renderProductCard(p)).join('')}
                </div>
            </section>
        `;
    },

    plp: async () => {
        const data = await apiRequest('/products');
        return `
            <div class="container">
                <h1 style="margin: 40px 0">All Smartphones</h1>
                <div class="product-grid">
                    ${(data.products || []).map(p => renderProductCard(p)).join('')}
                </div>
            </div>
        `;
    },

    pdp: async (id) => {
        const data = await apiRequest(`/product/${id}`);
        const p = data.product;
        return `
            <div class="container pdp-container">
                <div class="pdp-image">
                    <img src="${p.image_url}" alt="${p.title}">
                </div>
                <div class="pdp-details">
                    <h1>${p.title}</h1>
                    <p class="stock-status">Status: ${p.stock_status}</p>
                    <div class="price-section" style="margin: 20px 0">
                        <span class="price-tag">$${p.special_price}</span>
                        <span class="mrp">$${p.mrp}</span>
                    </div>
                    <p style="color: #666; margin-bottom: 30px">Experience the pinnacle of mobile technology with the ${p.title}. Featuring advanced optics and the fastest processor on the market.</p>
                    <div style="display:flex; gap: 10px">
                        <button class="btn-primary" onclick="addToCart(${p.id})">Add to Cart</button>
                        <button class="btn-outline" onclick="addToWishlist(${p.id})">Add to Wishlist</button>
                    </div>
                </div>
            </div>
        `;
    },

    cart: async () => {
        const data = await apiRequest('/cart');
        return `
            <div class="container">
                <h1 style="margin: 40px 0">Your Cart</h1>
                ${!data.cart || data.cart.length === 0 ? '<p>Your cart is empty.</p>' : `
                    <div class="cart-list">
                        ${data.cart.map(item => `
                            <div class="list-item">
                                <img src="${item.product.image}" alt="">
                                <div style="flex:1">
                                    <h3>${item.product.title}</h3>
                                    <p>$${item.product.price} x ${item.quantity}</p>
                                </div>
                                <button onclick="removeFromCart(${item.product_id})" class="btn-outline">Remove</button>
                            </div>
                        `).join('')}
                    </div>
                    <div style="text-align: right; margin-top: 30px">
                        <h3>Total: $${data.total_price}</h3>
                        <button class="btn-primary" style="margin-top:20px" onclick="router.navigate('checkout')">Proceed to Checkout</button>
                    </div>
                `}
            </div>
        `;
    },

    wishlist: async () => {
        const data = await apiRequest('/wishlist');
        return `
            <div class="container">
                <h1 style="margin: 40px 0">Your Wishlist</h1>
                <div class="product-grid">
                    ${(data.wishlist || []).map(item => renderProductCard({ ...item.product, id: item.product_id, special_price: item.product.price, image_url: item.product.image })).join('')}
                </div>
            </div>
        `;
    },

    login: () => `
        <div class="auth-form">
            <h2>Login</h2>
            <form onsubmit="handleLogin(event)">
                <div class="form-group"><label>Email</label><input type="email" id="l-email" required></div>
                <div class="form-group"><label>Password</label><input type="password" id="l-pass" required></div>
                <button type="submit" class="btn-primary" style="width:100%">Login</button>
            </form>
            <p style="margin-top:20px">Don't have an account? <a href="#" onclick="router.navigate('register')">Register</a></p>
        </div>
    `,

    register: () => `
        <div class="auth-form">
            <h2>Register</h2>
            <form onsubmit="handleRegister(event)">
                <div class="form-group"><label>Name</label><input type="text" id="r-name" required></div>
                <div class="form-group"><label>Email</label><input type="email" id="r-email" required></div>
                <div class="form-group"><label>Password</label><input type="password" id="r-pass" required></div>
                <button type="submit" class="btn-primary" style="width:100%">Register</button>
            </form>
        </div>
    `,

    checkout: async () => {
        if (!state.user) {
            router.navigate('login');
            return '';
        }
        const data = await apiRequest('/cart');
        return `
            <div class="container">
                <h1 style="margin: 40px 0">Checkout</h1>
                <div class="pdp-container">
                    <div class="order-form">
                        <h3>Shipping Details</h3>
                        <div class="form-group"><label>Address</label><input type="text" placeholder="123 Street"></div>
                        <div class="form-group"><label>City</label><input type="text" placeholder="New York"></div>
                        <button class="btn-primary" onclick="placeOrder()">Place Order</button>
                    </div>
                    <div class="summary" style="background: var(--light-bg); padding: 20px; border-radius: 12px">
                        <h3>Order Summary</h3>
                        <div style="margin: 20px 0">
                            <div style="display:flex; justify-content: space-between"><span>Subtotal:</span><span>$${data.total_price}</span></div>
                            <div style="display:flex; justify-content: space-between"><span>Tax:</span><span>$${(data.total_price * 0.1).toFixed(2)}</span></div>
                            <hr style="margin: 10px 0">
                            <div style="display:flex; justify-content: space-between"><strong>Grand Total:</strong><strong>$${(data.total_price * 1.1).toFixed(2)}</strong></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
};

function renderProductCard(p) {
    return `
        <div class="product-card" onclick="router.navigate('pdp', {id: ${p.id}})">
            <img src="${p.image_url}" alt="${p.title}">
            <h3>${p.title}</h3>
            <div class="price-section">
                <span class="price-tag">$${p.special_price}</span>
                <span class="mrp">$${p.mrp}</span>
            </div>
            <button class="btn-outline" style="margin-top:15px; width:100%" onclick="event.stopPropagation(); addToCart(${p.id})">Add to Cart</button>
        </div>
    `;
}

// Handlers
async function addToCart(id) {
    const res = await apiRequest(`/cart/${id}`, 'POST');
    if (res.success) {
        showToast('Added to cart!');
        updateCounts();
    }
}

async function addToWishlist(id) {
    const res = await apiRequest(`/wishlist/${id}`, 'POST');
    if (res.success) {
        showToast('Added to wishlist!');
        updateCounts();
    }
}

async function removeFromCart(id) {
    await apiRequest(`/cart/${id}`, 'DELETE');
    handleRoute();
    updateCounts();
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('l-email').value;
    const res = await apiRequest('/login', 'POST', { email });
    if (res.success) {
        state.user = { id: res.user_id, name: email.split('@')[0] };
        localStorage.setItem('user', JSON.stringify(state.user));
        router.navigate('home');
        updateCounts();
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const res = await apiRequest('/register', 'POST', { name: document.getElementById('r-name').value });
    if (res.success) {
        showToast('Registered! Please login.');
        router.navigate('login');
    }
}

async function placeOrder() {
    const res = await apiRequest('/checkout', 'POST');
    if (res.success) {
        document.getElementById('app-root').innerHTML = `
            <div class="container" style="text-align:center; padding: 100px 0">
                <h1 style="color: var(--success)">✔ Order Confirmed!</h1>
                <p style="margin: 20px 0">Order ID: ${res.order.order_id}</p>
                <button class="btn-primary" onclick="router.navigate('home')">Keep Shopping</button>
            </div>
        `;
        updateCounts();
    }
}

async function handleRoute() {
    const hash = window.location.hash.substring(1) || 'home';
    const [view, id] = hash.split('/');
    const root = document.getElementById('app-root');
    
    root.innerHTML = '<div class="container">Loading...</div>';
    
    if (views[view]) {
        root.innerHTML = await views[view](id);
    }
}

window.addEventListener('hashchange', handleRoute);
window.addEventListener('load', () => {
    handleRoute();
    updateCounts();
});