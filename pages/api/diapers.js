// Diapers Page JavaScript
let products = [];
let currentPage = 1;
let totalPages = 1;
let totalItems = 0;
let itemsPerPage = 8; // CONFIGURABLE: Change this value to adjust items per page
let selectedCategoryId = null;
let searchQuery = '';
let categories = [];
let sortOrder = 'default'; // NEW: Track selected sort order

async function loadCategories() {
  try {
    console.log('DEBUG: Loading categories...');
    categories = await window.ProductAPI.getCategories('diapers');
    console.log('DEBUG: Categories loaded:', categories);
    
    // Populate category dropdown
    const categorySelect = document.getElementById('categorySelect');
    if (categorySelect) {
      categorySelect.innerHTML = '<option value="">All Categories</option>';
      categories.forEach(category => {
        categorySelect.innerHTML += `<option value="${category.id}">${category.name}</option>`;
      });
    }
  } catch (error) {
    console.error('DEBUG: Error loading categories:', error);
  }
}

function handleCategoryChange() {
  console.log('DEBUG: handleCategoryChange() called')
  const categorySelect = document.getElementById('categorySelect');
  console.log('DEBUG: categorySelect:', categorySelect);
  selectedCategoryId = categorySelect.value ? parseInt(categorySelect.value) : null;
  console.log('DEBUG: selectedCategoryId:', selectedCategoryId);
  currentPage = 1; // Reset to first page when category changes
  loadProducts();
}

function handleSearch() {
  const searchInput = document.getElementById('searchInput');
  searchQuery = searchInput.value.trim();
  currentPage = 1; // Reset to first page when search changes
  
  // Update clear button visibility
  const clearButton = document.getElementById('clearSearch');
  if (clearButton) {
    clearButton.style.display = searchQuery ? 'block' : 'none';
  }
  
  loadProducts();
}

function clearSearch() {
  const searchInput = document.getElementById('searchInput');
  searchInput.value = '';
  searchQuery = '';
  currentPage = 1; // Reset to first page when search is cleared
  
  // Hide clear button
  const clearButton = document.getElementById('clearSearch');
  if (clearButton) {
    clearButton.style.display = 'none';
  }
  
  loadProducts();
}

function handleSortChange() {
  const sortSelect = document.getElementById('sortSelect');
  switch (sortSelect.value) {
    case 'Price: Low to High':
      sortOrder = 'price_asc';
      break;
    case 'Price: High to Low':
      sortOrder = 'price_desc';
      break;
    case 'Name: A-Z':
      sortOrder = 'name_asc';
      break;
    default:
      sortOrder = 'default';
  }
  currentPage = 1;
  loadProducts();
}

function renderProducts() {
  const container = document.querySelector('.row.g-4');
  container.innerHTML = '';
  
  // Add search results indicator
  if (searchQuery) {
    const resultsIndicator = document.createElement('div');
    resultsIndicator.className = 'col-12 mb-3';
    resultsIndicator.innerHTML = `
      <div class="alert alert-info">
        <i class="bi bi-search"></i>
        Search results for "${searchQuery}": ${totalItems} product${totalItems !== 1 ? 's' : ''} found
        <button type="button" class="btn-close float-end" onclick="clearSearch()"></button>
      </div>
    `;
    container.appendChild(resultsIndicator);
  }
  
  if (products.length === 0) {
    container.innerHTML += `
      <div class="col-12 text-center py-5">
        <div class="alert alert-warning">
          <i class="bi bi-exclamation-triangle"></i>
          ${searchQuery ? `No products found for "${searchQuery}"` : 'No products available'}
          ${searchQuery ? '<br><small>Try different keywords or clear the search</small>' : ''}
        </div>
      </div>
    `;
  } else {
    products.forEach(product => {
      container.innerHTML += renderProductCard(product, 'diapers');
    });
  }
  initializeProductCards();
}

function renderPagination() {
  console.log('DEBUG: Rendering pagination...');
  const paginationContainer = document.getElementById('pagination-container');
  
  if (!paginationContainer) {
    console.error('DEBUG: paginationContainer not found!');
    return;
  }
  
  let paginationHTML = `
    <nav aria-label="Product pagination">
      <ul class="pagination justify-content-center">
  `;
  
  // First page button
  if (currentPage > 1) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToPage(1)" title="Go to first page">
          <i class="bi bi-chevron-double-left"></i>
        </a>
      </li>
    `;
  }
  
  // Previous button
  if (currentPage > 1) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToPage(${currentPage - 1})">Previous</a>
      </li>
    `;
  }
  
  // Page numbers
  const startPage = Math.max(1, currentPage - 2);
  const endPage = Math.min(totalPages, currentPage + 2);
  
  for (let i = startPage; i <= endPage; i++) {
    paginationHTML += `
      <li class="page-item ${i === currentPage ? 'active' : ''}">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToPage(${i})">${i}</a>
      </li>
    `;
  }
  
  // Next button
  if (currentPage < totalPages) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToPage(${currentPage + 1})">Next</a>
      </li>
    `;
  }
  
  // Last page button
  if (currentPage < totalPages) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToPage(${totalPages})" title="Go to last page">
          <i class="bi bi-chevron-double-right"></i>
        </a>
      </li>
    `;
  }
  
  paginationHTML += `
      </ul>
    </nav>
    <div class="text-center mt-2">
      <small class="text-muted">
        Showing ${((currentPage - 1) * itemsPerPage) + 1} to ${Math.min(currentPage * itemsPerPage, totalItems)} of ${totalItems} items
      </small>
    </div>
  `;
  
  paginationContainer.innerHTML = paginationHTML;
}

async function goToPage(page) {
  if (page < 1 || page > totalPages) return;
  
  // Store current scroll position
  const currentScrollPosition = window.scrollY;
  
  // Show loading state
  const paginationContainer = document.getElementById('pagination-container');
  if (paginationContainer) {
    paginationContainer.innerHTML = `
      <div class="text-center">
        <div class="spinner-border text-success" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        <p class="mt-2 text-muted">Loading page ${page}...</p>
      </div>
    `;
  }
  
  currentPage = page;
  await loadProducts();
  
  // Maintain scroll position
  setTimeout(() => {
    window.scrollTo({
      top: currentScrollPosition,
      behavior: 'smooth'
    });
  }, 100);
}

async function loadProducts() {
  console.log('=== DEBUG: Starting loadProducts() function ===');
  console.log('DEBUG: Loading page:', currentPage);
  console.log('DEBUG: Selected category ID:', selectedCategoryId);
  console.log('DEBUG: Search query:', searchQuery);
  console.log('DEBUG: Sort order:', sortOrder); // NEW
  try {
    console.log('DEBUG: Calling window.ProductAPI.getProducts_diapers()...');
    const response = await window.ProductAPI.getProducts_diapers(currentPage, itemsPerPage, selectedCategoryId, searchQuery, sortOrder); // UPDATED
    
    products = response.products || [];
    totalPages = response.pagination?.total_pages || 1;
    totalItems = response.pagination?.total_items || 0;
    
    console.log('DEBUG: Products received:', products.length);
    console.log('DEBUG: Total pages:', totalPages);
    console.log('DEBUG: Total items:', totalItems);

    // Set the products data for the cart functionality
    if (typeof setProductsData === 'function') {
      setProductsData(products);
    }
    
    console.log('DEBUG: Calling renderProducts()...');
    renderProducts();
    console.log('DEBUG: Calling renderPagination()...');
    renderPagination();
    console.log('DEBUG: renderProducts() completed');
    
  } catch (error) {
    console.error('DEBUG: Error in loadProducts():', error);
    console.error('DEBUG: Error stack:', error.stack);
  }
  
  console.log('=== DEBUG: loadProducts() function completed ===');
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
  updateCartCount();
  console.log('=== DEBUG: calling loadProducts() ===');
  loadProducts();
  loadCategories(); // Load categories when the page loads
  
  // Add event listener for category changes
  const categorySelect = document.getElementById('categorySelect');
  if (categorySelect) {
    categorySelect.addEventListener('change', handleCategoryChange);
  }
  
  // Add event listener for search input
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    // Add debounced search to avoid too many API calls
    let searchTimeout;
    searchInput.addEventListener('input', function() {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        handleSearch();
      }, 500); // Wait 500ms after user stops typing
    });
    
    // Also handle Enter key for immediate search
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        clearTimeout(searchTimeout);
        handleSearch();
      }
    });
  }

  // Add event listener for sort dropdown
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', handleSortChange);
  }
}); 