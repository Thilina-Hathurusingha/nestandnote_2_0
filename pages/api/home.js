// Home Page JavaScript
stationery_products =[]
diaper_products = []
product = []

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
  updateCartCount();

  console.log('=== DEBUG: calling loadProducts() ===');
  loadProducts();
});


async function loadProducts() {
  console.log('=== DEBUG: Starting loadProducts() function ===');
  count = 4;
  try {
    console.log('DEBUG: Calling window.ProductAPI.getProducts_stationery()...');
    const response = await window.ProductAPI.getProducts_popular(count); // UPDATED
    console.log(response)
    stationery_products = response.stationery || [];
    diaper_products = response.diaper || [];
    console.log(stationery_products)

    // Set the products data for the cart functionality (combine both stationery and diaper products)
    if (typeof setProductsData === 'function') {
      const allProducts = [...stationery_products, ...diaper_products];
      setProductsData(allProducts);
    }

    console.log('DEBUG: Calling renderProducts()...');
    renderProducts();
    console.log('DEBUG: Calling renderPagination()...');
    //renderProducts2();
    console.log('DEBUG: Calling renderPagination()...');
    
  } catch (error) {
    console.error('DEBUG: Error in loadProducts():', error);
    console.error('DEBUG: Error stack:', error.stack);
  }
  
  console.log('=== DEBUG: loadProducts() function completed ===');
}

function renderProducts() {
  const stationery_container = document.getElementById('popular_satationery');
  stationery_container.innerHTML = '';
  

  if (stationery_products.length !== 0) {
    stationery_products.forEach(product => {
      stationery_container.innerHTML += renderProductCard(product, 'stationery');
    });
  }

  const diaper_container = document.getElementById('popular_diapers');
  diaper_container.innerHTML = '';
  

  if (diaper_products.length !== 0) {
    diaper_products.forEach(product => {
      diaper_container.innerHTML += renderProductCard(product, 'diapers');
    });
  }

  initializeProductCards();

}



