// Dummy initial data
const initialMedicines = [
    { id: 'm1', sku: 'MED-001', name: 'Amoxicillin 500mg', category: 'Antibiotics', price: 12.50, stock: 120 },
    { id: 'm2', sku: 'MED-002', name: 'Ibuprofen 400mg', category: 'Painkillers', price: 8.99, stock: 45 },
    { id: 'm3', sku: 'MED-003', name: 'Vitamin C 1000mg', category: 'Vitamins', price: 15.00, stock: 8 }, // Low stock
    { id: 'm4', sku: 'MED-004', name: 'Cough Syrup 200ml', category: 'Syrups', price: 9.50, stock: 25 },
    { id: 'm5', sku: 'MED-005', name: 'Paracetamol 500mg', category: 'Painkillers', price: 5.00, stock: 200 },
    { id: 'm6', sku: 'MED-006', name: 'Ciprofloxacin 250mg', category: 'Antibiotics', price: 18.20, stock: 4 } // Low stock
];

// App State
let medicines = JSON.parse(localStorage.getItem('medicines'));
let sales = JSON.parse(localStorage.getItem('sales')) || [];
let cart = [];

if (!medicines) {
    medicines = initialMedicines;
    saveData();
}

// Utils
function saveData() {
    localStorage.setItem('medicines', JSON.stringify(medicines));
    localStorage.setItem('sales', JSON.stringify(sales));
}
function generateId() {
    return 'id_' + Math.random().toString(36).substr(2, 9);
}

// DOM Elements
const views = document.querySelectorAll('.view');
const navItems = document.querySelectorAll('.nav-item');
const dateWidget = document.querySelector('.date-widget');

// Initialize
function init() {
    setupNavigation();
    updateDate();
    refreshAllViews();
    setupModals();
    setupInventorySearch();
    setupPOS();
}

// Navigation
function setupNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            const target = item.dataset.target;
            views.forEach(v => {
                v.classList.remove('active-view');
                if (v.id === target) v.classList.add('active-view');
            });
            refreshAllViews(); // Refresh view data when switching
        });
    });
}

function updateDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateWidget.textContent = new Date().toLocaleDateString('en-US', options);
}

function refreshAllViews() {
    renderDashboard();
    renderInventory();
    renderPOSGrid();
}

// ================= DASHBOARD =================
function renderDashboard() {
    const totalMedicines = medicines.length;
    const lowStockThreshold = 10;
    const lowStockItems = medicines.filter(m => m.stock < lowStockThreshold);
    
    // Calculate total sales
    const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);

    document.getElementById('stat-total-medicines').textContent = totalMedicines;
    document.getElementById('stat-low-stock').textContent = lowStockItems.length;
    document.getElementById('stat-total-sales').textContent = `₹${totalRevenue.toFixed(2)}`;

    // Render Low Stock Table
    const lowStockTbody = document.getElementById('low-stock-tbody');
    lowStockTbody.innerHTML = '';
    lowStockItems.slice(0, 5).forEach(m => {
        lowStockTbody.innerHTML += `
            <tr>
                <td>${m.name}</td>
                <td><span style="font-weight: bold; color: var(--red);">${m.stock}</span></td>
                <td><span class="status-badge badge-low">Low Stock</span></td>
            </tr>
        `;
    });

    // Render Recent Sales Table
    const recentSalesTbody = document.getElementById('recent-sales-tbody');
    recentSalesTbody.innerHTML = '';
    const recentSales = [...sales].reverse().slice(0, 5);
    recentSales.forEach(s => {
        recentSalesTbody.innerHTML += `
            <tr>
                <td>#${s.id.substring(3, 8).toUpperCase()}</td>
                <td>${s.items.length} items</td>
                <td>₹${s.total.toFixed(2)}</td>
                <td>${new Date(s.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
            </tr>
        `;
    });
}

// ================= INVENTORY =================
function renderInventory(searchTerm = '') {
    const tbody = document.getElementById('inventory-tbody');
    tbody.innerHTML = '';
    
    const filtered = medicines.filter(m => 
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        m.sku.toLowerCase().includes(searchTerm.toLowerCase())
    );

    filtered.forEach(m => {
        const isLow = m.stock < 10;
        const badge = isLow ? `<span class="status-badge badge-low">Low</span>` : `<span class="status-badge badge-ok">OK</span>`;
        tbody.innerHTML += `
            <tr>
                <td>${m.sku}</td>
                <td><strong>${m.name}</strong></td>
                <td>${m.category}</td>
                <td>₹${Number(m.price).toFixed(2)}</td>
                <td>${m.stock} ${badge}</td>
                <td>
                    <button class="icon-btn" onclick="editMedicine('${m.id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="icon-btn danger" onclick="deleteMedicine('${m.id}')"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

function setupInventorySearch() {
    const searchInput = document.getElementById('inventory-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            renderInventory(e.target.value);
        });
    }
}

// Modals & Forms
const modal = document.getElementById('medicine-modal');
const form = document.getElementById('medicine-form');

function setupModals() {
    document.getElementById('btn-add-medicine').addEventListener('click', () => {
        form.reset();
        document.getElementById('med-id').value = '';
        document.getElementById('modal-title').textContent = 'Add New Medicine';
        modal.classList.add('active');
    });

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => modal.classList.remove('active'));
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('med-id').value;
        const medData = {
            sku: document.getElementById('med-sku').value,
            name: document.getElementById('med-name').value,
            category: document.getElementById('med-category').value,
            price: parseFloat(document.getElementById('med-price').value),
            stock: parseInt(document.getElementById('med-stock').value)
        };

        if (id) {
            // Update
            const idx = medicines.findIndex(m => m.id === id);
            medicines[idx] = { ...medicines[idx], ...medData };
        } else {
            // Add
            medData.id = generateId();
            medicines.push(medData);
        }

        saveData();
        refreshAllViews();
        modal.classList.remove('active');
    });
}

window.editMedicine = function(id) {
    const m = medicines.find(m => m.id === id);
    if (!m) return;
    document.getElementById('med-id').value = m.id;
    document.getElementById('med-sku').value = m.sku;
    document.getElementById('med-name').value = m.name;
    document.getElementById('med-category').value = m.category;
    document.getElementById('med-price').value = m.price;
    document.getElementById('med-stock').value = m.stock;
    
    document.getElementById('modal-title').textContent = 'Edit Medicine';
    modal.classList.add('active');
};

window.deleteMedicine = function(id) {
    if (confirm('Are you sure you want to delete this medicine?')) {
        medicines = medicines.filter(m => m.id !== id);
        saveData();
        refreshAllViews();
    }
};

// ================= POS SYSTEM =================
function setupPOS() {
    const posSearch = document.getElementById('pos-search');
    if (posSearch) {
        posSearch.addEventListener('input', (e) => {
            renderPOSGrid(e.target.value);
        });
    }

    document.getElementById('btn-checkout').addEventListener('click', checkout);
}

function renderPOSGrid(searchTerm = '') {
    const grid = document.getElementById('pos-product-grid');
    grid.innerHTML = '';
    
    const filtered = medicines.filter(m => 
        m.stock > 0 && // Only show items in stock
        (m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
         m.sku.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    filtered.forEach(m => {
        grid.innerHTML += `
            <div class="product-card" onclick="addToCart('${m.id}')">
                <h4>${m.name}</h4>
                <div class="price">₹${Number(m.price).toFixed(2)}</div>
                <div class="stock">Stock: ${m.stock}</div>
            </div>
        `;
    });
}

window.addToCart = function(id) {
    const med = medicines.find(m => m.id === id);
    if (!med) return;
    
    const existing = cart.find(c => c.id === id);
    if (existing) {
        if (existing.qty < med.stock) {
            existing.qty++;
        } else {
            alert('Not enough stock!');
        }
    } else {
        cart.push({ ...med, qty: 1 });
    }
    renderCart();
};

window.changeCartQty = function(id, delta) {
    const item = cart.find(c => c.id === id);
    if (!item) return;
    
    if (delta > 0) {
        const med = medicines.find(m => m.id === id);
        if (item.qty < med.stock) item.qty++;
        else alert('Not enough stock!');
    } else {
        item.qty--;
        if (item.qty <= 0) {
            cart = cart.filter(c => c.id !== id);
        }
    }
    renderCart();
};

function renderCart() {
    const cartEl = document.getElementById('cart-items');
    cartEl.innerHTML = '';
    
    let subtotal = 0;
    
    cart.forEach(item => {
        const itemTotal = item.price * item.qty;
        subtotal += itemTotal;
        
        cartEl.innerHTML += `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <p>₹${item.price.toFixed(2)}</p>
                </div>
                <div class="cart-item-actions">
                    <button class="qty-btn" onclick="changeCartQty('${item.id}', -1)">-</button>
                    <span>${item.qty}</span>
                    <button class="qty-btn" onclick="changeCartQty('${item.id}', 1)">+</button>
                </div>
            </div>
        `;
    });

    const tax = subtotal * 0.05;
    const total = subtotal + tax;

    document.getElementById('cart-subtotal').textContent = `₹${subtotal.toFixed(2)}`;
    document.getElementById('cart-tax').textContent = `₹${tax.toFixed(2)}`;
    document.getElementById('cart-total').textContent = `₹${total.toFixed(2)}`;
}

function checkout() {
    if (cart.length === 0) return alert('Cart is empty!');
    
    let subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    let total = subtotal * 1.05; // 5% tax

    // Reduce stock
    cart.forEach(cartItem => {
        const medIndex = medicines.findIndex(m => m.id === cartItem.id);
        if (medIndex !== -1) {
            medicines[medIndex].stock -= cartItem.qty;
        }
    });

    // Save sale
    sales.push({
        id: generateId(),
        items: [...cart],
        subtotal,
        total,
        timestamp: new Date().toISOString()
    });

    saveData();
    cart = [];
    renderCart();
    refreshAllViews();
    alert('Checkout successful!');
}

// Start app
init();
