/* ========================================
   LUXE STITCHES - BOOKING SYSTEM LOGIC
   Smart tailor management system
   ======================================== */

// Configuration
const CONFIG = {
    ADMIN_PASSWORD: 'luxe2024',
    DAILY_LIMIT: 5,
    WEEKLY_LIMIT: 25,
    GARMENT_TURNAROUND: {
        saree: 5,
        abaya: 7,
        shalwar: 6,
        custom: 7
    }
};

// State Management
let state = {
    currentPage: 'home',
    orders: [],
    isAdminLoggedIn: false,
    settings: { ...CONFIG }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setMinDate();
    navigateTo('home');
});

// ========== PAGE NAVIGATION ==========
function navigateTo(page) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    // Show requested page
    const pageElement = document.getElementById(page + '-page');
    if (pageElement) {
        pageElement.classList.add('active');
        state.currentPage = page;
        
        // Run page-specific setup
        if (page === 'booking') {
            setupBookingPage();
        } else if (page === 'tracking') {
            clearTrackingForm();
        } else if (page === 'admin') {
            setupAdminPage();
        }
    }
}

// ========== BOOKING PAGE LOGIC ==========
function setupBookingPage() {
    updateBookingStatus();
    document.getElementById('booking-form').addEventListener('submit', submitBooking);
}

function setMinDate() {
    const today = new Date();
    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() + 1);
    
    const input = document.getElementById('appointment-date');
    const minDateStr = minDate.toISOString().split('T')[0];
    input.min = minDateStr;
}

function updateBookingStatus() {
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = state.orders.filter(o => o.appointmentDate === today);
    const dailyLimit = state.settings.DAILY_LIMIT;
    
    const statusDiv = document.getElementById('booking-status');
    const todayCount = document.getElementById('today-orders');
    const warningDiv = document.getElementById('booking-warning');
    
    todayCount.textContent = todayOrders.length;
    
    if (todayOrders.length >= dailyLimit) {
        statusDiv.classList.add('show');
        statusDiv.textContent = `❌ Fully Booked Today! We're at capacity (${dailyLimit}/${dailyLimit} orders). Please select another date.`;
        statusDiv.style.background = '#ffe0e0';
        statusDiv.style.borderColor = '#c1440e';
        document.getElementById('submit-btn').disabled = true;
        document.getElementById('submit-btn').style.opacity = '0.5';
    } else if (todayOrders.length >= dailyLimit - 1) {
        warningDiv.style.display = 'block';
        document.getElementById('submit-btn').disabled = false;
        document.getElementById('submit-btn').style.opacity = '1';
    } else {
        warningDiv.style.display = 'none';
        document.getElementById('submit-btn').disabled = false;
        document.getElementById('submit-btn').style.opacity = '1';
    }
}

function updateDeadline() {
    const garmentType = document.getElementById('garment-type').value;
    const appointmentDate = document.getElementById('appointment-date').value;
    const deliveryDiv = document.getElementById('estimated-delivery');
    
    if (!garmentType || !appointmentDate) {
        deliveryDiv.textContent = 'Select garment type and date';
        deliveryDiv.style.color = '#999';
        return;
    }
    
    const days = CONFIG.GARMENT_TURNAROUND[garmentType];
    const appointmentDateObj = new Date(appointmentDate);
    const deliveryDateObj = new Date(appointmentDateObj);
    deliveryDateObj.setDate(deliveryDateObj.getDate() + days);
    
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const deliveryDateStr = deliveryDateObj.toLocaleDateString('en-US', options);
    
    deliveryDiv.textContent = `✓ ${deliveryDateStr} (${days} business days)`;
    deliveryDiv.style.color = '#6b8e23';
    
    // Store for submission
    document.getElementById('booking-form').dataset.deliveryDate = deliveryDateObj.toISOString().split('T')[0];
    document.getElementById('booking-form').dataset.turnaroundDays = days;
}

function submitBooking(e) {
    e.preventDefault();
    
    const garmentType = document.getElementById('garment-type').value;
    const appointmentDate = document.getElementById('appointment-date').value;
    const selectedDate = new Date(appointmentDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    
    // Check if today is fully booked
    if (selectedDate.getTime() === today.getTime()) {
        const todayOrders = state.orders.filter(o => o.appointmentDate === appointmentDate);
        if (todayOrders.length >= state.settings.DAILY_LIMIT) {
            alert('❌ That date is fully booked! Please select another date.');
            return;
        }
    }
    
    // Check appointment date for other days
    const ordersOnDate = state.orders.filter(o => o.appointmentDate === appointmentDate);
    if (ordersOnDate.length >= state.settings.DAILY_LIMIT) {
        alert('❌ That date is fully booked! Please select another date.');
        return;
    }
    
    const order = {
        id: generateOrderId(),
        customerName: document.getElementById('customer-name').value,
        customerPhone: document.getElementById('customer-phone').value,
        customerEmail: document.getElementById('customer-email').value,
        garmentType: garmentType,
        appointmentDate: appointmentDate,
        timeSlot: document.getElementById('time-slot').value,
        designNotes: document.getElementById('design-notes').value,
        deliveryDate: document.getElementById('booking-form').dataset.deliveryDate,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        isOverdue: false
    };
    
    state.orders.push(order);
    saveData();
    
    // Show success message
    document.getElementById('booking-form').style.display = 'none';
    const successMsg = document.getElementById('booking-success');
    document.getElementById('order-id-display').textContent = order.id;
    successMsg.style.display = 'block';
    
    // Reset form after 5 seconds
    setTimeout(() => {
        document.getElementById('booking-form').reset();
        document.getElementById('booking-form').style.display = 'block';
        successMsg.style.display = 'none';
        updateBookingStatus();
    }, 5000);
}

function generateOrderId() {
    return 'ORD' + Date.now().toString().slice(-6).toUpperCase();
}

// ========== ORDER TRACKING ==========
function clearTrackingForm() {
    document.getElementById('tracking-input').value = '';
    document.getElementById('tracking-result').innerHTML = '';
}

function searchOrder() {
    const input = document.getElementById('tracking-input').value.trim().toUpperCase();
    const result = document.getElementById('tracking-result');
    
    if (!input) {
        result.innerHTML = '<p style="color: #999; text-align: center;">Please enter a phone number or order ID</p>';
        return;
    }
    
    // Search by order ID or phone number
    const foundOrders = state.orders.filter(o => 
        o.id === input || o.customerPhone.includes(input)
    );
    
    if (foundOrders.length === 0) {
        result.innerHTML = '<p style="color: #c1440e; text-align: center;">❌ No orders found. Please check your phone number or order ID.</p>';
        return;
    }
    
    let html = '';
    foundOrders.forEach(order => {
        const statusColor = {
            'Pending': 'status-pending',
            'In Progress': 'status-in-progress',
            'Ready': 'status-ready'
        }[order.status] || 'status-pending';
        
        const deliveryDate = new Date(order.deliveryDate);
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        const deliveryStr = deliveryDate.toLocaleDateString('en-US', options);
        
        html += `
            <div class="order-status">
                <h3>Order #${order.id}</h3>
                <div class="status-item">
                    <strong>Customer:</strong> ${order.customerName}
                </div>
                <div class="status-item">
                    <strong>Garment Type:</strong> ${capitalizeWords(order.garmentType)}
                </div>
                <div class="status-item">
                    <strong>Current Status:</strong>
                    <span class="status-badge ${statusColor}">${order.status}</span>
                </div>
                <div class="status-item">
                    <strong>Expected Delivery:</strong> ${deliveryStr}
                </div>
                <div class="status-item">
                    <strong>Design Details:</strong> ${order.designNotes || 'No specific notes'}
                </div>
                ${order.status === 'Ready' ? `
                    <div class="status-item" style="background: #d1e7dd; border-color: #6b8e23;">
                        ✓ Your order is ready for pickup!
                    </div>
                ` : ''}
            </div>
        `;
    });
    
    result.innerHTML = html;
}

// ========== ADMIN DASHBOARD ==========
function setupAdminPage() {
    const loginDiv = document.getElementById('admin-login');
    const dashboardDiv = document.getElementById('admin-dashboard');
    
    if (state.isAdminLoggedIn) {
        loginDiv.style.display = 'none';
        dashboardDiv.style.display = 'block';
        loadDashboard();
    } else {
        loginDiv.style.display = 'block';
        dashboardDiv.style.display = 'none';
    }
}

function adminLogin() {
    const password = document.getElementById('admin-password').value;
    
    if (password === CONFIG.ADMIN_PASSWORD) {
        state.isAdminLoggedIn = true;
        document.getElementById('admin-password').value = '';
        setupAdminPage();
    } else {
        alert('❌ Incorrect password');
    }
}

function adminLogout() {
    state.isAdminLoggedIn = false;
    document.getElementById('admin-password').value = '';
    setupAdminPage();
}

function loadDashboard() {
    updateStats();
    updateAlerts();
    loadOrders();
    loadSettings();
}

function updateStats() {
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    
    const todayOrders = state.orders.filter(o => o.appointmentDate === today);
    const tomorrowOrders = state.orders.filter(o => o.appointmentDate === tomorrow);
    const readyOrders = state.orders.filter(o => o.status === 'Ready');
    const overdueOrders = state.orders.filter(o => {
        if (o.status === 'Ready' || o.status === 'Completed') return false;
        return new Date(o.deliveryDate) < new Date() && !o.isOverdue;
    });
    
    // Mark orders as overdue
    overdueOrders.forEach(o => o.isOverdue = true);
    
    document.getElementById('stat-today').textContent = todayOrders.length;
    document.getElementById('stat-due-tomorrow').textContent = tomorrowOrders.length;
    document.getElementById('stat-ready').textContent = readyOrders.length;
    document.getElementById('stat-overdue').textContent = overdueOrders.length;
}

function updateAlerts() {
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const alerts = [];
    
    // Overdue orders
    const overdueOrders = state.orders.filter(o => {
        if (o.status === 'Ready' || o.status === 'Completed') return false;
        return new Date(o.deliveryDate) < new Date();
    });
    
    if (overdueOrders.length > 0) {
        alerts.push({
            type: 'error',
            text: `❌ ${overdueOrders.length} order(s) are overdue! Immediate action needed.`
        });
    }
    
    // Orders due soon
    const dueSoonOrders = state.orders.filter(o => {
        if (o.status === 'Ready' || o.status === 'Completed') return false;
        const deliveryDate = new Date(o.deliveryDate);
        const daysUntil = (deliveryDate - new Date()) / (1000 * 60 * 60 * 24);
        return daysUntil > 0 && daysUntil <= 1;
    });
    
    if (dueSoonOrders.length > 0) {
        alerts.push({
            type: 'warning',
            text: `⚠️ ${dueSoonOrders.length} order(s) due tomorrow or today`
        });
    }
    
    // Today's orders
    const todayOrders = state.orders.filter(o => o.appointmentDate === today);
    if (todayOrders.length > 0) {
        alerts.push({
            type: 'info',
            text: `📅 ${todayOrders.length} appointment(s) scheduled for today`
        });
    }
    
    // Capacity warning
    if (todayOrders.length >= state.settings.DAILY_LIMIT) {
        alerts.push({
            type: 'error',
            text: `⚠️ Daily capacity reached (${todayOrders.length}/${state.settings.DAILY_LIMIT})`
        });
    }
    
    const alertsContainer = document.getElementById('alerts-container');
    if (alerts.length === 0) {
        alertsContainer.innerHTML = '<p class="no-alerts">✓ All clear! No urgent alerts</p>';
        return;
    }
    
    alertsContainer.innerHTML = alerts.map(alert => 
        `<div class="alert-item" style="border-left-color: ${alert.type === 'error' ? '#c1440e' : alert.type === 'warning' ? '#d4a574' : '#2c1810'}">${alert.text}</div>`
    ).join('');
}

function loadOrders() {
    const tbody = document.getElementById('orders-tbody');
    const statusFilter = document.getElementById('status-filter').value;
    const searchInput = document.getElementById('filter-input').value.toLowerCase();
    
    let filteredOrders = state.orders;
    
    // Apply filters
    if (statusFilter) {
        filteredOrders = filteredOrders.filter(o => o.status === statusFilter);
    }
    
    if (searchInput) {
        filteredOrders = filteredOrders.filter(o =>
            o.customerName.toLowerCase().includes(searchInput) ||
            o.customerPhone.includes(searchInput) ||
            o.id.includes(searchInput.toUpperCase())
        );
    }
    
    // Sort by deadline (urgent first)
    filteredOrders.sort((a, b) => new Date(a.deliveryDate) - new Date(b.deliveryDate));
    
    if (filteredOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">No orders found</td></tr>';
        return;
    }
    
    tbody.innerHTML = filteredOrders.map(order => {
        const isOverdue = new Date(order.deliveryDate) < new Date() && order.status !== 'Ready' && order.status !== 'Completed';
        const rowClass = isOverdue ? 'overdue' : '';
        const deliveryDate = new Date(order.deliveryDate);
        const options = { month: 'short', day: 'numeric' };
        const deliveryStr = deliveryDate.toLocaleDateString('en-US', options);
        
        const statusColor = {
            'Pending': 'status-pending',
            'In Progress': 'status-in-progress',
            'Ready': 'status-ready'
        }[order.status] || 'status-pending';
        
        return `
            <tr class="${rowClass}">
                <td><strong>${order.id}</strong></td>
                <td>${order.customerName}</td>
                <td>${order.customerPhone}</td>
                <td>${capitalizeWords(order.garmentType)}</td>
                <td>${isOverdue ? '🔴 ' : ''}${deliveryStr}</td>
                <td><span class="status-badge ${statusColor}">${order.status}</span></td>
                <td>
                    <button class="action-button" onclick="updateOrderStatus('${order.id}', 'In Progress')">In Progress</button>
                    <button class="action-button complete" onclick="updateOrderStatus('${order.id}', 'Ready')">Ready</button>
                    <button class="action-button" onclick="deleteOrder('${order.id}')" style="background: #999;">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterOrders() {
    // Reloads orders with current filters
    document.getElementById('filter-input').value = document.getElementById('filter-input').value;
    loadOrders();
}

function updateOrderStatus(orderId, newStatus) {
    const order = state.orders.find(o => o.id === orderId);
    if (order) {
        order.status = newStatus;
        saveData();
        loadDashboard();
        alert(`✓ Order ${orderId} status updated to: ${newStatus}`);
    }
}

function deleteOrder(orderId) {
    if (confirm('Are you sure you want to delete this order?')) {
        state.orders = state.orders.filter(o => o.id !== orderId);
        saveData();
        loadDashboard();
        alert('✓ Order deleted');
    }
}

function loadSettings() {
    document.getElementById('daily-limit').value = state.settings.DAILY_LIMIT;
    document.getElementById('weekly-limit').value = state.settings.WEEKLY_LIMIT;
}

function saveSettings() {
    state.settings.DAILY_LIMIT = parseInt(document.getElementById('daily-limit').value);
    state.settings.WEEKLY_LIMIT = parseInt(document.getElementById('weekly-limit').value);
    CONFIG.DAILY_LIMIT = state.settings.DAILY_LIMIT;
    CONFIG.WEEKLY_LIMIT = state.settings.WEEKLY_LIMIT;
    saveData();
    loadDashboard();
    alert('✓ Settings saved successfully');
}

// ========== DATA PERSISTENCE ==========
function saveData() {
    const dataToSave = {
        orders: state.orders,
        settings: state.settings
    };
    localStorage.setItem('luxeStitchesData', JSON.stringify(dataToSave));
}

function loadData() {
    const saved = localStorage.getItem('luxeStitchesData');
    if (saved) {
        const data = JSON.parse(saved);
        state.orders = data.orders || [];
        state.settings = data.settings || { ...CONFIG };
        
        // Restore CONFIG from saved settings
        CONFIG.DAILY_LIMIT = state.settings.DAILY_LIMIT || 5;
        CONFIG.WEEKLY_LIMIT = state.settings.WEEKLY_LIMIT || 25;
    }
}

function exportData() {
    const dataStr = JSON.stringify(state.orders, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `luxestitches-orders-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    alert('✓ Orders exported successfully');
}

function clearAllData() {
    if (confirm('⚠️ This will permanently delete ALL orders and reset settings. Are you absolutely sure?')) {
        if (confirm('This action cannot be undone. Type "DELETE" in the next prompt to confirm.')) {
            const confirmation = prompt('Type DELETE to confirm:');
            if (confirmation === 'DELETE') {
                state.orders = [];
                state.settings = { ...CONFIG };
                localStorage.removeItem('luxeStitchesData');
                loadDashboard();
                alert('✓ All data cleared');
            }
        }
    }
}

// ========== UTILITY FUNCTIONS ==========
function capitalizeWords(str) {
    return str.split(' ').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

// Track filter input in real-time
document.addEventListener('DOMContentLoaded', () => {
    const filterInput = document.getElementById('filter-input');
    if (filterInput) {
        filterInput.addEventListener('keyup', loadOrders);
    }
});
