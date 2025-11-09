// Profile Page JavaScript

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
  // Check if user is logged in
  const isLoggedIn = localStorage.getItem('isLoggedIn');
  const userId = localStorage.getItem('userId');
  
  if (!isLoggedIn || !userId) {
    // Redirect to login if not logged in
    window.location.href = 'login.html';
    return;
  }

    if (localStorage.getItem('userId')) {
        console.log("profile");
        console.log(localStorage.getItem('profileMobile'));
        console.log(localStorage.getItem('profileEmail'));
        console.log(localStorage.getItem('profileAddress'));
        // Update profile information
        document.getElementById('profile-name').textContent = localStorage.getItem('profileName') || 'User';
        document.getElementById('profile-email').textContent = localStorage.getItem('profileMobile') || 'No mobile number';
        if (localStorage.getItem('profileEmail')) {
        document.getElementById('profile-email').textContent += ` / ${localStorage.getItem('profileEmail')}`;
        }
        document.getElementById('profile-address').textContent = localStorage.getItem('profileAddress') || 'No address provided';
        
        
    } else {
        console.error('Failed to load profile data');
        // Show default values if API fails
        const name = localStorage.getItem('userName') || 'User';
        document.getElementById('profile-name').textContent = name;
    }
   

  // Logout button functionality
  document.getElementById('logout-btn').onclick = function() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('userName');
    localStorage.removeItem('userId');
    localStorage.removeItem('profileName');
    localStorage.removeItem('profileEmail');
    localStorage.removeItem('profileAddress');
    window.location.href = 'login.html';
  };

  // After updating profile info, fetch and render order history
  async function fetchAndRenderOrderHistory(userId) {
    try {
      const res = await fetch(`/api/user_orders?user_id=${userId}`);
      const orders = await res.json();
      const historyContainer = document.getElementById('order-history-list');
      if (!historyContainer) return;
      if (!orders.length) {
        historyContainer.innerHTML = '<div class="text-center text-muted">No orders found.</div>';
        return;
      }
      historyContainer.innerHTML = orders.map(order => `
        <div class="mb-3 p-3 rounded bg-light">
          <div class="fw-bold text-success">Order ID: ${order.id} <span class="badge bg-${order.status === 'Delivered' ? 'success' : order.status === 'Shipped' ? 'info' : order.status === 'Cancelled' ? 'danger' : 'secondary'} ms-2">${order.status}</span></div>
          <div>Date: ${order.date}</div>
          <div class="mt-2">Items:
            <ul class="mb-1">
              ${order.items.map(item => `<li>${item.name} (x${item.qty}) - Rs.${item.mrp ? item.mrp.toFixed(2) : ''} each</li>`).join('')}
            </ul>
          </div>
          <div>Shipping to: ${order.address} <span class="float-end fw-bold">Total: Rs.${order.total ? order.total.toFixed(2) : ''}</span></div>
        </div>
      `).join('');
    } catch (err) {
      const historyContainer = document.getElementById('order-history-list');
      if (historyContainer) historyContainer.innerHTML = '<div class="text-danger">Failed to load order history.</div>';
      console.error('Order history fetch error:', err);
    }
  }

  if (localStorage.getItem('userId')) {
    fetchAndRenderOrderHistory(localStorage.getItem('userId'));
  }
}); 