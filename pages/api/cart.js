// Cart Page JavaScript

function updateCartCount() {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById('cart-count');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }
}

function renderCart() {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const tbody = document.getElementById('cart-tbody');
  const emptyMsg = document.getElementById('cart-empty');
  let total = 0;
  let dis = 0;
  
  tbody.innerHTML = '';
  
  if (cart.length === 0) {
    emptyMsg.style.display = 'block';
  } else {
    emptyMsg.style.display = 'none';
  }
  
  cart.forEach((item, i) => {
    const subtotal = item.discount_price * item.qty;
    total += subtotal;
    dis += (item.mrp - item.discount_price) * item.qty
    tbody.innerHTML += `
      <tr>
        <td><img src="${item.image}" alt="${item.name}" class="rounded" style="width:60px;height:60px;object-fit:cover;"></td>
        <td>${item.name}</td>
        <td>${item.mrp.toFixed(2)}</td>
        <td>
          ${item.mrp !== item.discount_price ? item.discount_price.toFixed(2) : ''}
        </td>
        <td><input type="number" min="1" value="${item.qty}" class="form-control form-control-sm cart-qty-input" data-idx="${i}" style="width:70px;"></td>
        <td>${subtotal.toFixed(2)}</td>
        <td><button class="btn btn-danger btn-sm cart-remove-btn" data-idx="${i}">Remove</button></td>
      </tr>
    `;
  });
  
  document.getElementById('cart-total').textContent = total.toFixed(2);
  document.getElementById('cart-discount').textContent = dis.toFixed(2);
  updateCartCount();
  
  // Add event listeners for quantity change and remove
  document.querySelectorAll('.cart-qty-input').forEach(input => {
    input.addEventListener('change', function() {
      let cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const idx = parseInt(this.getAttribute('data-idx'));
      let val = parseInt(this.value);
      if (isNaN(val) || val < 1) val = 1;
      // Check against stock
      const stock = cart[idx].stock;
      if (val > stock) {
        val = stock;
        alert('Cannot set quantity higher than available stock (' + stock + ').');
      }
      cart[idx].qty = val;
      this.value = val;
      localStorage.setItem('cart', JSON.stringify(cart));
      renderCart();
    });
  });
  
  document.querySelectorAll('.cart-remove-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      let cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const idx = parseInt(this.getAttribute('data-idx'));
      cart.splice(idx, 1);
      localStorage.setItem('cart', JSON.stringify(cart));
      renderCart();
    });
  });
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
  renderCart();
}); 