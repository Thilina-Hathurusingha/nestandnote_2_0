// Checkout Page JavaScript

// Auto-fill form with user profile data if logged in
function autoFillUserData() {
  const isLoggedIn = localStorage.getItem('isLoggedIn');
  
  if (isLoggedIn) {
    const profileName = localStorage.getItem('profileName');
    const profileAddress = localStorage.getItem('profileAddress');
    const profileMobile = localStorage.getItem('profileMobile');
    let hasData = false;
    
    if (profileName) {
      document.getElementById('checkout-name').value = profileName;
      hasData = true;
    }

    if (profileMobile) {
      document.getElementById('checkout-phone').value = profileMobile;
      hasData = true;
    }
    
    if (profileAddress) {
      document.getElementById('checkout-address').value = profileAddress;
      hasData = true;
    }
    
    // Show user status message if data was auto-filled
    if (hasData) {
      const userStatus = document.getElementById('user-status');
      if (userStatus) {
        userStatus.style.display = 'block';
      }
    }
  }
}

function updateCartCount() {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById('cart-count');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }
}

// Function to render checkout items
function renderCheckoutItems() {
  const cart = JSON.parse(localStorage.getItem('cart' ) || '[]');
  const tbody = document.getElementById('checkout-items-tbody');
  const totalItemsElement = document.getElementById('total-items');
  const totalElement = document.getElementById('total');
  const discountElement = document.getElementById('total-discount');
  
  tbody.innerHTML = '';
  let totalItems = 0;
  let total = 0;
  let discount = 0;
  
  if (cart.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No items in cart</td></tr>';
  } else {
    cart.forEach(item => {
      const itemSubtotal = item.discount_price  * item.qty;
      totalItems += item.qty;
      total += itemSubtotal;
      discount += (item.mrp - item.discount_price)  * item.qty;
      
      tbody.innerHTML += `
        <tr>
          <td>${item.name}</td>
          <td class="text-center">${item.qty}</td>
          <td class="text-end">${itemSubtotal.toFixed(2)}</td>
        </tr>
      `;
    });
  }
  
  // Update summary
  totalItemsElement.textContent = totalItems;
  totalElement.textContent = `Rs.${total.toFixed(2)}`;
  discountElement.textContent = `Rs.${discount.toFixed(2)}`;
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
  // Auto-fill form with user profile data if logged in
  autoFillUserData();
  
  // Initialize checkout items on page load
  renderCheckoutItems();
  
  // Form submission handler
  document.getElementById('checkout-form').onsubmit = async function(e) {
    e.preventDefault();
    const name = document.getElementById('checkout-name').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const address = document.getElementById('checkout-address').value.trim();
    const payment = document.querySelector('input[name="payment-method"]:checked');
    const messageDiv = document.getElementById('checkout-message');
    const note = document.getElementById('checkout-note').value.trim();

    if (!name || !address || !payment || !phone) {
      messageDiv.textContent = 'Please fill out name, address and mobile number fields.';
      messageDiv.className = 'text-danger mb-3';
      return;
    }
    
    // Get cart data
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    console.log(cart)
    if (cart.length === 0) {
      messageDiv.textContent = 'Your cart is empty.';
      messageDiv.className = 'text-danger mb-3';
      return;
    }
    
    // Calculate total using the same logic as renderCheckoutItems
    const amount = cart.reduce((sum, item) => sum + ((item.discount_price || item.mrp ) * item.qty), 0);
    const discount = cart.reduce((sum, item) => sum + ((item.mrp - item.discount_price ) * item.qty), 0);
    const totalItems = cart.reduce((sum, item) => sum + (item.qty), 0);

    console.log("amount : ", amount)
    console.log("discount : ", discount)
    console.log("totalItems : ", totalItems)
    
    // Create order data
    const orderData = {
      items: cart.map(item => ({
        name: item.name,
        shop: item.shop || 'unknown',
        qty: item.qty,
        item_code : item.item_code,
      })),
      amount: amount,
      discount: discount,
      totalItems: totalItems,
      address: address,
      phone: phone,
      paymentMethod: payment.value,
      special_note: note
    };
    
    // Check if user is logged in
    let response;
    try {
      if (localStorage.getItem('isLoggedIn')) {
        const userId = localStorage.getItem('userId');
        // Logged in user: send userId and order details
        response = await fetch('/server/order.php?action=create_order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: userId, ...orderData })
        });
      } else {
        // Guest user: send guest info and order details to new API
        response = await fetch('/server/order.php?action=guest_order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, phone, address, ...orderData })
        });
      }
      if (response.ok) {
        messageDiv.textContent = 'Order placed successfully!';
        messageDiv.className = 'text-success mb-3';
        // Clear cart
        localStorage.removeItem('cart');
        updateCartCount();
      } else {
        messageDiv.textContent = 'Failed to place order. Please try again.';
        messageDiv.className = 'text-danger mb-3';
      }
    } catch (error) {
      messageDiv.textContent = 'Failed to place order. Please try again.';
      messageDiv.className = 'text-danger mb-3';
      console.error('Order creation failed:', error);
    }
  };
}); 