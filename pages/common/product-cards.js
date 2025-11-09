// Common Product Card JavaScript Functions

// Cart functionality
function updateCartCount() {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById('cart-count');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }
}

function addToCart(product, shop) {
  console.log("Enter add to card", shop);
  let cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const idx = cart.findIndex(item => item.name === product.name);
  if (idx !== -1) {
    // Check if adding one more exceeds stock
    if (cart[idx].qty + 1 > product.stock) {
      cart[idx].qty = product.stock;
      alert('Cannot add more than available stock (' + product.stock + ').');
    } else {
      cart[idx].qty += 1;
    }
  } else {
    // Ensure we have all the necessary product data
    const cartItem = {
      name: product.name,
      mrp:  product.mrp,
      discount_price : product.discount_price,
      image: product.image || '',
      item_code: product.item_code ,
      description: product.description ,
      shop:shop,
      qty: 1,
      stock: product.stock,
    };
    cart.push(cartItem);
    console.log("Added to cart:", cartItem);
  }
  console.log(cart);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}

// Global variable to store all products data
let allProductsData = [];

// Function to set the products data (should be called from the page that loads products)
function setProductsData(products) {
  console.log("Setting products data:", products);
  console.log("First product item_code:", products[0]?.item_code);
  allProductsData = products;
}

// Product card rendering function
function renderProductCard(product, shop) {
  console.log("enter renderProductCard")
  console.log("Product data:", product)
  console.log("Product item_code:", product.item_code)
  // Calculate discount percentage if applicable
  let discountPercent = null;
  if (
    product.discount_price != null &&
    product.mrp != null &&
    product.discount_price < product.mrp
  ) {
    discountPercent = Math.round(
      ((product.mrp - product.discount_price) / product.mrp) * 100
    );
  }
  console.log(`renderProductCard image: server/${product.image}`);
  return `
    <div class="col-md-6 col-lg-3">
      <div class="card shadow-sm product-card position-relative">
        ${
          discountPercent !== null
            ? `<span class="discount-circle-badge">${discountPercent}%</span>`
            : ''
        }
        <img src="../server/${product.image || 'https://via.placeholder.com/400x200?text=Product'}" class="card-img-top" alt="${product.name}">
        <div class="card-body">
          <h5 class="card-title">${product.name}</h5>
          <p class="card-text">${product.description ||  ''}</p>
          <div class="d-flex align-items-center">
            ${
              product.discount_price !== product.mrp && product.discount_price != null
              ? `
                <span class="fw-bold text-success me-2">
                  Rs.${product.discount_price.toFixed(2)}
                </span>
                <span class="text-muted text-decoration-line-through">
                  Rs.${(product.mrp ?? 0).toFixed(2)}
                </span>
              `
              : `
                <span class="fw-bold text-success me-2">
                  RS.${(product.mrp ?? 0).toFixed(2)}
                </span>
              `
            }
          </div>
          <button class="btn btn-success w-100 btn-add-to-cart" data-shop="${shop}" data-item-id="${product.item_code || ''}">Add to Cart</button>
        </div>
      </div>
    </div>
  `;
}

// Initialize product cards with event listeners
function initializeProductCards() {
  updateCartCount();
  
  // Add event listeners to all add-to-cart buttons
  document.querySelectorAll('.btn-add-to-cart').forEach(btn => {
          btn.addEventListener('click', function() {
        const itemId = btn.getAttribute('data-item-id');
        const shop = btn.getAttribute('data-shop');
        console.log("Item_id : " + itemId);
        let productData;
      
      // Try to find the product in the saved list first
      if (itemId && allProductsData.length > 0) {
        productData = allProductsData.find(product => 
          product.item_code === itemId
          );
      }
      
      // If not found in saved list, fall back to extracting from DOM
      if (!productData) {
        console.log("Item_id not found")
      }
      else{
        addToCart(productData, shop);
      }
    });
  });
}



// Loading state for pagination
function showCommonPaginationLoading(page) {
  return `
    <div class="text-center">
      <div class="spinner-border text-success" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-2 text-muted">Loading page ${page}...</p>
    </div>
  `;
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  initializeProductCards();
}); 