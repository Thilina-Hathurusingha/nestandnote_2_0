// --- Stock Modal Logic ---
let stockModal = null;
let stockItemCode = null;

window.editStock = openStockModal;
// Admin Products Page JavaScript
const ITEMS_PER_PAGE = 25; // Configurable number of items per page
let filteredProducts = [];
let categories = [];
let currentPage = 1;
let totalPages = 1;
let totalItems = 0;
let searchQuery = '';
let currentCategory = 'stationery'; // Default to stationery
let vendors = [];

function openStockModal(itemCode) {
  stockItemCode = itemCode;
  let modalDiv = document.getElementById('stockModal');
  if (!modalDiv) {
    modalDiv = document.createElement('div');
    modalDiv.id = 'stockModal';
    modalDiv.className = 'modal fade';
    modalDiv.tabIndex = -1;
    modalDiv.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Update Stock</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <form id="stock-form">
            <div class="modal-body">
      <div class="mb-3">
        <label for="stock-type" class="form-label">Type</label>
        <select class="form-select" id="stock-type" required>
          <option value="">Select Type</option>
          <option value="new">New Stock</option>
          <option value="damage">Damage</option>
        </select>
      </div>
      <div class="mb-3">
        <label for="stock-count" class="form-label">Count</label>
        <input type="number" class="form-control" id="stock-count" min="1" required />
      </div>
      <div class="mb-3" id="stock-wp-group" style="display:none;">
        <label for="stock-wp" class="form-label">WP</label>
        <input type="number" class="form-control" id="stock-wp" min="0" step="0.01" />
      </div>
      <div class="mb-3" id="stock-mrp-group" style="display:none;">
        <label for="stock-mrp" class="form-label">MRP</label>
        <input type="number" class="form-control" id="stock-mrp" min="0" step="0.01" />
      </div>
      <div class="mb-3" id="stock-discount-group" style="display:none;">
        <label for="stock-discount" class="form-label">Discount Price</label>
        <input type="number" class="form-control" id="stock-discount" min="0" step="0.01" />
      </div>
      <div class="mb-3" id="stock-remarks-group">
        <label for="stock-remarks" class="form-label">Remarks</label>
        <input type="text" class="form-control" id="stock-remarks" />
      </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Submit</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(modalDiv);
  }
  stockModal = new bootstrap.Modal(modalDiv);
  // Attach submit handler (remove previous to avoid duplicates)
  const stockForm = document.getElementById('stock-form');
  const stockType = document.getElementById('stock-type');
  const stockWPGroup = document.getElementById('stock-wp-group');
  const stockWPInput = document.getElementById('stock-wp');
  const stockMRPGroup = document.getElementById('stock-mrp-group');
  const stockMRPInput = document.getElementById('stock-mrp');
  const stockDiscountGroup = document.getElementById('stock-discount-group');
  const stockDiscountInput = document.getElementById('stock-discount');

  // Set default values for WP, MRP, Discount Price from selected item
  let selectedProduct = null;
  if (filteredProducts && filteredProducts.length > 0) {
    selectedProduct = filteredProducts.find(p => p.item_code === itemCode);
  }
  if (selectedProduct) {
    stockWPInput.value = selectedProduct.wp !== undefined && selectedProduct.wp !== null ? selectedProduct.wp : '';
    stockMRPInput.value = selectedProduct.mrp !== undefined && selectedProduct.mrp !== null ? selectedProduct.mrp : '';
    stockDiscountInput.value = selectedProduct.discount_price !== undefined && selectedProduct.discount_price !== null ? selectedProduct.discount_price : '';
  } else {
    stockWPInput.value = '';
    stockMRPInput.value = '';
    stockDiscountInput.value = '';
  }
  // Show/hide WP, MRP, Discount fields based on type
  stockType.onchange = function() {
    if (stockType.value === 'new') {
      stockWPGroup.style.display = '';
      stockWPInput.required = true;
      stockMRPGroup.style.display = '';
      stockMRPInput.required = true;
      stockDiscountGroup.style.display = '';
      stockDiscountInput.required = true;
    } else {
      stockWPGroup.style.display = 'none';
      stockWPInput.required = false;
      stockWPInput.value = '';
      stockMRPGroup.style.display = 'none';
      stockMRPInput.required = false;
      stockMRPInput.value = '';
      stockDiscountGroup.style.display = 'none';
      stockDiscountInput.required = false;
      stockDiscountInput.value = '';
    }
  };
  stockForm.onsubmit = async function(e) {
    e.preventDefault();
    const type = stockType.value;
    const count = parseInt(document.getElementById('stock-count').value, 10);
    const wp = stockWPInput.value;
    const mrp = stockMRPInput.value;
    const discount = stockDiscountInput.value;
    const remarks = document.getElementById('stock-remarks').value;
    if (!type || !count || count < 1) {
      alert('Please select type and enter a valid count.');
      return;
    }
    if (type === 'new') {
      if (!wp || isNaN(parseFloat(wp))) {
        alert('Please enter a valid WP for New Stock.');
        return;
      }
      if (!mrp || isNaN(parseFloat(mrp))) {
        alert('Please enter a valid MRP for New Stock.');
        return;
      }
      if (!discount || isNaN(parseFloat(discount))) {
        alert('Please enter a valid Discount Price for New Stock.');
        return;
      }
    }
    shop = document.getElementById('category-select').value || 'stationery';
    // Send to backend with action=stock_update
    try {
      const res = await fetch(`/server/manage_product.php?action=stock_update`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          shop,
          type,
          count,
          item_code: stockItemCode,
          wp: type === 'new' ? parseFloat(wp) : undefined,
          mrp: type === 'new' ? parseFloat(mrp) : undefined,
          discount_price: type === 'new' ? parseFloat(discount) : undefined,
          remarks
        })
      });
      if (res.ok) {
        alert('Stock updated successfully');
        loadProducts();
        stockModal.hide();
      } else {
        alert('Failed to update stock');
      }
    } catch (err) {
      alert('Error updating stock');
    }
  };
  // Reset form (except for default values above)
  document.getElementById('stock-type').value = '';
  document.getElementById('stock-count').value = '';
  stockWPGroup.style.display = 'none';
  stockWPInput.required = false;
  stockMRPGroup.style.display = 'none';
  stockMRPInput.required = false;
  stockDiscountGroup.style.display = 'none';
  stockDiscountInput.required = false;
  stockModal.show();
}

// Load categories from the correct shop
async function loadCategories(shop) {
  const res = await fetch(`/server/category.php?action=getCategories&shop=${shop}`);
  categories = await res.json();
  populateSubcategoryDropdown();
}

// Load vendors from the correct shop
async function loadVendorsList(shop) {
  const res = await fetch(`/server/manage_vendor.php?action=get_vendors&shop=${shop}`);
  vendors = await res.json();
}

// Load products from the correct shop
async function loadProducts(page = 1) {
  const subcategory = document.getElementById('subcategory-select').value;
  let url = '';
  if (currentCategory === 'stationery') {
    url = `/server/manage_product.php?action=getProducts_stationery&page=${page}&limit=${ITEMS_PER_PAGE}`;
  } else if (currentCategory === 'diapers') {
    url = `/server/manage_product.php?action=getProducts_diapers&page=${page}&limit=${ITEMS_PER_PAGE}`;
  } else if (currentCategory === 'services') {
    url = `/server/manage_product.php?action=getProducts_services&page=${page}&limit=${ITEMS_PER_PAGE}`;
  }
  if (subcategory) {
    url += `&category_id=${subcategory}`;
  }
  if (searchQuery) {
    url += `&search=${encodeURIComponent(searchQuery)}`;
  }
  const res = await fetch(url);
  const data = await res.json();
  filteredProducts = data.products;
  currentPage = data.pagination.current_page;
  totalPages = data.pagination.total_pages;
  totalItems = data.pagination.total_items;
  renderProducts();
  renderPagination();
}

function handleCategoryChange() {
  const categorySelect = document.getElementById('category-select');
  currentCategory = categorySelect.value;
  currentPage = 1; // Reset to first page when category changes
  loadCategories(currentCategory);
  document.getElementById('subcategory-select').value = '';
  loadProducts();
}

// Function to update subcategory options based on category
function updateSubcategoryOptions(category) {
  const subcategorySelect = document.getElementById('subcategory-select');
  const modalSubcategorySelect = document.getElementById('product-subcategory');
  
  let options = '';
  
  if (category === 'stationery') {
    options = `
      <option value="">All Subcategories</option>
      <option value="Notebooks">Notebooks</option>
      <option value="Pens">Pens</option>
      <option value="Paints & Art Supplies">Paints & Art Supplies</option>
      <option value="Desk Organizers">Desk Organizers</option>
    `;
  } else if (category === 'diapers') {
    options = `
      <option value="">All Subcategories</option>
      <option value="Baby Diapers">Baby Diapers</option>
      <option value="Baby Wipes">Baby Wipes</option>
      <option value="Baby Care">Baby Care</option>
    `;
  }
  
  if (subcategorySelect) {
    subcategorySelect.innerHTML = options;
  }
  
  if (modalSubcategorySelect) {
    modalSubcategorySelect.innerHTML = options;
  }
}

// Populate subcategory dropdown with categories from the correct shop
function populateSubcategoryDropdown() {
  const subcategorySelect = document.getElementById('subcategory-select');
  const modalSubcategorySelect = document.getElementById('product-subcategory');
  let options = '<option value="">All categories</option>';
  categories.forEach(cat => {
    options += `<option value="${cat.id}">${cat.name}</option>`;
  });
  if (subcategorySelect) subcategorySelect.innerHTML = options;
  if (modalSubcategorySelect) modalSubcategorySelect.innerHTML = options;
}

// Function to get category name by category_id
function getCategoryNameById(categoryId) {
  if (categories && categories.length > 0) {
    const category = categories.find(cat => cat.id === categoryId);
    return category ? category.name : '';
  }
  return '';
}

// Function to determine if category is stationery or diapers based on category_id
function getCategoryType(categoryId) {
  // You can define which category IDs belong to stationery vs diapers
  // For now, let's assume category_id 1-4 are stationery, 5+ are diapers
  // Adjust this logic based on your actual database structure
  if (categoryId <= 4) {
    return 'stationery';
  } else {
    return 'diapers';
  }
}

function handleSearch() {
  const searchInput = document.getElementById('search-bar');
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
  const searchInput = document.getElementById('search-bar');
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

function renderProducts() {
  const tbody = document.getElementById('products-tbody');
  tbody.innerHTML = '';
  
  // Add search results indicator
  if (searchQuery) {
    const resultsIndicator = document.createElement('tr');
    resultsIndicator.className = 'table-info';
    resultsIndicator.innerHTML = `
      <td colspan="6" class="text-center">
        <i class="bi bi-search"></i>
        Search results for "${searchQuery}": ${totalItems} product${totalItems !== 1 ? 's' : ''} found
        <button type="button" class="btn-close float-end" onclick="clearSearch()"></button>
      </td>
    `;
    tbody.appendChild(resultsIndicator);
  }
  
  if (filteredProducts.length === 0) {
    tbody.innerHTML += `
      <tr>
        <td colspan="6" class="text-center py-5">
          <div class="alert alert-warning">
            <i class="bi bi-exclamation-triangle"></i>
            ${searchQuery ? `No products found for "${searchQuery}"` : 'No products available'}
            ${searchQuery ? '<br><small>Try different keywords or clear the search</small>' : ''}
          </div>
        </td>
      </tr>
    `;
  } else {
    filteredProducts.forEach((p, i) => {
      tbody.innerHTML += `
        <tr>
          <td><img src="../server/${p.image || ''}" alt="${p.name}" class="rounded" style="width:60px;height:60px;object-fit:cover;"></td>
          <td>
            <div class="fw-bold">${p.name}</div>
            <div class="text-muted small">${p.description}</div>
          </td>
          <td class="text-muted">${p.description}</td>
          <td>${p.stock !== undefined ? p.stock : ''}</td>
          <td>
            <span class="fw-bold text-success">Rs.${p.mrp ? p.mrp.toFixed(2) : ''}</span>
            ${p.discount_price ? `<span class="text-muted text-decoration-line-through ms-2">Rs.${p.discount_price.toFixed(2)}</span>` : ''}
          </td>
          <td>
            <div class="d-flex gap-2">
              <button class="btn btn-outline-success btn-sm" onclick="editProduct('${p.item_code}')">Edit</button>
              <button class="btn btn-warning btn-sm" onclick="editStock('${p.item_code}')">Stock</button>
              <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p.item_code}')">Delete</button>
            </div>
          </td>
        </tr>
      `;
    });
  }
}

function renderPagination() {
  const container = document.querySelector('.table-responsive');
  let html = '';
  if (totalPages > 1) {
    html += `<nav><ul class="pagination justify-content-center mt-3">`;
    html += `<li class="page-item${currentPage === 1 ? ' disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage - 1});return false;">Previous</a></li>`;
    for (let i = 1; i <= totalPages; i++) {
      html += `<li class="page-item${i === currentPage ? ' active' : ''}"><a class="page-link" href="#" onclick="goToPage(${i});return false;">${i}</a></li>`;
    }
    html += `<li class="page-item${currentPage === totalPages ? ' disabled' : ''}"><a class="page-link" href="#" onclick="goToPage(${currentPage + 1});return false;">Next</a></li>`;
    html += `</ul></nav>`;
  }
  document.getElementById('pagination-controls')?.remove();
  const paginationDiv = document.createElement('div');
  paginationDiv.id = 'pagination-controls';
  paginationDiv.innerHTML = html;
  container.appendChild(paginationDiv);
}

window.goToPage = function(page) {
  if (page < 1 || page > totalPages) return;
  loadProducts(page);
}

// Product modal functions
let editProductId = null;
let productModal = null;

// Populate the product modal's category dropdown with actual categories
function populateModalCategoryDropdown( selectedCategoryId = '__not_passed__') {
  const modalCategorySelect = document.getElementById('product-category');
  let options = '<option value="">Select Category</option>';
  categories.forEach(cat => {
    options += `<option value="${cat.id}"${selectedCategoryId == cat.id ? ' selected' : ''}>${cat.name}</option>`;
  });
  if(selectedCategoryId !== '__not_passed__'){
    modalCategorySelect.disabled = true;
  }else{
    modalCategorySelect.disabled = false;
  }
  if (modalCategorySelect) modalCategorySelect.innerHTML = options;
}

// Populate the product modal's vendor dropdown with all vendors, and select a specific vendor if provided
function populateModalVendorDropdown(selectedVendorId = '__not_passed__') {
  const modalVendorSelect = document.getElementById('product-vendor');
  let options = '<option value="">Select Vendor</option>';
  vendors.forEach(v => {
    options += `<option value="${v.vendor_id}"${selectedVendorId == v.vendor_id ? ' selected' : ''}>${v.name}</option>`;
  });
  if(selectedVendorId !== '__not_passed__'){
    modalVendorSelect.disabled = true;
  }else{
    modalVendorSelect.disabled = false;
  }
  if (modalVendorSelect) modalVendorSelect.innerHTML = options;
}

// Generate item code based on selected vendor and category (only in Add mode)
function generateItemCode() {
  console.log('DEBUG: Generating item code...');
  // Only generate if in Add mode (editProductId is null)
  if (editProductId) return;
  const vendorSelect = document.getElementById('product-vendor');
  const categorySelect = document.getElementById('product-category');
  const codeInput = document.getElementById('product-code');
  const selectedVendorId = vendorSelect.value;
  const selectedCategoryId = categorySelect.value;
  console.log('DEBUG: Selected vendor ID:', selectedVendorId);
  console.log('DEBUG: Selected category ID:', selectedCategoryId);
  if (!selectedVendorId || !selectedCategoryId) {
    codeInput.value = '';
    return;
  }
  // Find vendor_code
  const vendor = vendors.find(v => v.vendor_id == selectedVendorId);
  console.log('DEBUG: Found vendor:', vendor);
  const vendorCode = vendor ? vendor.vendors_code : '';
  // Find category_code and item_count
  const category = categories.find(c => c.id == selectedCategoryId);
  console.log('DEBUG: Found category:', category);
  const categoryCode = category ? category.category_code : '';
  const itemCount = category ? (parseInt(category.item_count, 10) || 0) : 0;
  /*if (!vendorCode || !categoryCode) {
    codeInput.value = '';
    return;
  }*/
  console.log('DEBUG: Vendor code:', vendorCode);
  console.log('DEBUG: Category code:', categoryCode);
  console.log('DEBUG: Item count:', itemCount);
  // Item code: <vendor_code><category_code><item_count+1>
  const newItemCode = `${vendorCode}${categoryCode}${itemCount + 1}`;
  console.log('DEBUG: Generated item code:', newItemCode);
  codeInput.value = newItemCode;
}

// Update openProductModal to use the new category dropdown logic
function openProductModal(isEdit, productId) {
  console.log('DEBUG: Opening product modal...');
  console.log('DEBUG: productId:', productId);
  console.log('DEBUG: isEdit:', isEdit);

  // Initialize modal if not already done
  if (!productModal) {
    productModal = new bootstrap.Modal(document.getElementById('productModal'));
  }

  // Remove and re-insert the product modal HTML to ensure a fresh form and handler each time
  let modalDiv = document.getElementById('productModal');
  if (modalDiv) {
    modalDiv.parentNode.removeChild(modalDiv);
  }
  // Modal HTML (copied from admin_products.html)
  modalDiv = document.createElement('div');
  modalDiv.className = 'modal fade';
  modalDiv.id = 'productModal';
  modalDiv.tabIndex = -1;
  modalDiv.setAttribute('aria-labelledby', 'productModalLabel');
  modalDiv.innerHTML = `
    <div class="modal-dialog">
      <div class="modal-content">
        <form id="product-form">
          <div class="modal-header">
            <h5 class="modal-title" id="productModalLabel">Add/Edit Product</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label for="product-name" class="form-label">Product Name</label>
              <input type="text" class="form-control" id="product-name" name="product-name" required>
            </div>
            <div class="mb-3">
              <label for="product-vendor" class="form-label">Vendor</label>
              <div class="input-group">
                <select class="form-select" id="product-vendor" name="product-vendor" required>
                  <option value="">Select Vendor</option>
                </select>
                <button class="btn btn-outline-secondary" type="button" id="add-vendor-btn" title="Add Vendor"><i class="bi bi-plus"></i></button>
              </div>
            </div>
            <div class="mb-3">
              <label for="product-category" class="form-label">Category</label>
              <div class="input-group">
                <select class="form-select" id="product-category" name="product-category" required>
                  <option value="">Select Category</option>
                </select>
                <button class="btn btn-outline-secondary" type="button" id="add-category-btn" title="Add Category"><i class="bi bi-plus"></i></button>
              </div>
            </div>
            <div class="mb-3">
              <label for="product-desc" class="form-label">Description</label>
              <textarea class="form-control" id="product-desc" name="product-desc" rows="2" required></textarea>
            </div>
            <div class="mb-3">
              <label for="product-image" class="form-label">Image URL</label>
              <input type="file" class="form-control" id="product-image" name="product-image" accept="image/*">
            </div>
            <div class="mb-3">
              <label for="product-wp" class="form-label">WP</label>
              <input type="number" class="form-control" id="product-wp" name="product-wp" min="0" step="0.01" required>
            </div>
            <div class="mb-3">
              <label for="product-price" class="form-label">Price</label>
              <input type="number" class="form-control" id="product-price" name="product-price" min="0" step="1" required>
            </div>
            <div class="mb-3">
              <label for="product-discountprice" class="form-label">Discount Price</label>
              <input type="number" class="form-control" id="product-discountprice" name="product-discountprice" min="0" step="1">
            </div>
            <div class="mb-3">
              <label for="product-code" class="form-label">Product Code</label>
              <input type="text" class="form-control" id="product-code" name="product-code" required readonly>
            </div>
            <div class="mb-3">
              <label for="product-stock" class="form-label">Stock</label>
              <input type="number" class="form-control" id="product-stock" name="product-stock" min="0" step="1" required>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
            <button type="submit" class="btn btn-success">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(modalDiv);

  productModal = new bootstrap.Modal(modalDiv);
  const form = document.getElementById('product-form');
  form.reset();
  editProductId = null;
  form.onsubmit = null;

  // Always load vendors before showing modal
  const shop = document.getElementById('category-select').value || 'stationery';
  loadVendorsList(shop).then(() => {
    if (isEdit) {
      // Find the product in the current filtered products
      const p = filteredProducts.find(prod => prod.item_code === productId);
      if (p) {
        document.getElementById('productModalLabel').textContent = 'Edit Product';
        document.getElementById('product-name').value = p.name || '';
        populateModalCategoryDropdown(p.category_id);
        populateModalVendorDropdown(p.vendor_id);
        document.getElementById('product-desc').value = p.description || '';
        document.getElementById('product-wp').value = p.wp || '';
        document.getElementById('product-price').value = p.mrp || '';
        document.getElementById('product-discountprice').value = p.discount_price || '';
        document.getElementById('product-code').value = p.item_code || '';
        document.getElementById('product-stock').value = p.stock !== undefined ? p.stock : '';
        editProductId = productId;
        document.getElementById('product-stock').disabled = true;
        document.getElementById('product-wp').disabled = true; // Disable WP field in edit mode
      }
    } else {
      document.getElementById('productModalLabel').textContent = 'Add New Product';
      document.getElementById('product-stock').disabled = false;
      document.getElementById('product-wp').disabled = false; // enabled WP field in edit mode
      populateModalCategoryDropdown();
      populateModalVendorDropdown();
      document.getElementById('product-stock').value = '';
      document.getElementById('product-code').value = '';
    }

    form.onsubmit = async function(e) {
      console.log('DEBUG: Product form submitted');
      e.preventDefault();
      const formData = new FormData(form);
      formData.set('shop', document.getElementById('category-select').value || 'stationery');
      formData.set('price', parseFloat(document.getElementById('product-price').value));
      formData.set('discountPrice', document.getElementById('product-discountprice').value ? parseFloat(document.getElementById('product-discountprice').value) : '');
      formData.set('stock', document.getElementById('product-stock').value ? parseInt(document.getElementById('product-stock').value) : 0);
      for (const [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }
      try {
        if (editProductId) {
          await fetch(`/server/manage_product.php?action=edit&item_code=${editProductId}`, {
            method: 'POST',
            body: formData
          });
        } else {
          await fetch('/server/manage_product.php?action=add', {
            method: 'POST',
            body: formData
          });
        }
        loadProducts();
        productModal.hide();
      } catch (error) {
        console.error('Failed to save product:', error);
        alert('Failed to save product');
      }
    };

    // Attach vendor modal button and vendor dropdown event handlers for this modal instance
    document.getElementById('add-vendor-btn').onclick = function() {
      console.log('DEBUG: Add vendor button clicked');
      showVendorModal();
    };
    document.getElementById('add-category-btn').onclick = function() {
      console.log('DEBUG: Add category button clicked');
      showCategoryModal();
    };

    document.getElementById('product-vendor').addEventListener('change', async function() {
      const vendorId = this.value;
      const shop = document.getElementById('category-select').value || 'stationery';
      if (!vendorId) {
        generateItemCode();
        return;
      }
      const res = await fetch(`/server/manage_category.php?action=get_categories_by_vendor&shop=${shop}&vendor_id=${vendorId}`);
      const cats = await res.json();
      const catSelect = document.getElementById('product-category');
      catSelect.innerHTML = '<option value="">Select Category</option>';
      cats.forEach(cat => {
        catSelect.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
      });
      categories = cats;
      generateItemCode();
    });

    document.getElementById('product-category').addEventListener('change', function() {
      populateSubcategoryDropdown();
      generateItemCode();
    });

    productModal.show();
  });
}

window.editProduct = function(productId) { 
  openProductModal(true, productId); 
};

window.deleteProduct = async function(productId) {
  if (confirm('Are you sure you want to delete this product?')) {
    try {
      const shop = document.getElementById('category-select').value || 'stationery';
      const response = await window.ProductAPI.deleteProduct(productId, shop);
      console.log('DEBUG: Delete product response:', response);
      if (response.success) {
        alert('Product deleted successfully');
      } else {
        console.log('Failed to delete product:', response.statusText);
        throw new Error('Failed to delete product');
      }
    } catch (error) {
      console.log('Failed to delete product:', error);
      alert('Failed to delete product');
    }
    loadProducts();
  }
};

// Helper to get the correct admin endpoint for the current shop
function getAdminProductEndpoint(isEdit, itemCode) {
  if (currentCategory === 'stationery') {
    return isEdit
      ? `/api/admin_products_stationery/${itemCode}`
      : '/api/admin_products_stationery';
  } else {
    return isEdit
      ? `/api/admin_products_diapers/${itemCode}`
      : '/api/admin_products_diapers';
  }
}

// Update product form submission to use the correct endpoint
// Remove subcategory from productData
// Use category from the modal dropdown

// --- Unified DOMContentLoaded for all handlers ---
document.addEventListener('DOMContentLoaded', function() {
  // Only allow access if admin
  if (localStorage.getItem('isAdmin') !== 'true') {
    window.location.href = 'login.html';
  }
  loadCategories('stationery');
  loadProducts();

  // Add event listener for search input with debouncing
  const searchInput = document.getElementById('search-bar');
  if (searchInput) {
    let searchTimeout;
    searchInput.addEventListener('input', function() {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        handleSearch();
      }, 500);
    });
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        clearTimeout(searchTimeout);
        handleSearch();
      }
    });
  }

  document.getElementById('category-select').addEventListener('change', handleCategoryChange);

  document.getElementById('subcategory-select').addEventListener('change', function() {
    loadProducts();
  });
  document.getElementById('add-product-btn').onclick = function() {
    openProductModal(false);
  };

  // ...existing code...

  // ...existing code...
  const vendorForm = document.getElementById('vendor-form');
  if (vendorForm) {
    vendorForm.onsubmit = async function(e) {
      e.preventDefault();
      const name = document.getElementById('vendor-name').value.trim();
      const id = document.getElementById('vendor-id').value;
      const shop = document.getElementById('category-select').value || 'stationery';
      if (!name) return alert('Vendor name required');
      let url = `/server/manage_vendor.php?action=${id ? 'edit_vendor' : 'add_vendor'}&shop=${shop}`;
      let method = id ? 'PUT' : 'POST';
      let body = id ? `vendor_id=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}` : JSON.stringify({name});
      const res = await fetch(url, {
        method,
        headers: id ? {'Content-Type': 'application/x-www-form-urlencoded'} : {'Content-Type': 'application/json'},
        body
      });
      if (res.ok) {
        bootstrap.Modal.getOrCreateInstance(document.getElementById('vendorModal')).hide();
        await loadVendors(shop);
      } else {
        alert('Failed to save vendor');
      }
    };
  }
});



// Show vendor modal for add/edit
function showVendorModal(editCode = '', editName = '') {
  let vendorModalDiv = document.getElementById('vendorModal');
  if (!vendorModalDiv) {
    // Create the vendor modal HTML if not present
    vendorModalDiv = document.createElement('div');
    vendorModalDiv.className = 'modal fade';
    vendorModalDiv.id = 'vendorModal';
    vendorModalDiv.tabIndex = -1;
    vendorModalDiv.setAttribute('aria-labelledby', 'vendorModalLabel');
    vendorModalDiv.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-content">
          <form id="vendor-form">
            <div class="modal-header">
              <h5 class="modal-title" id="vendorModalLabel">Add New Vendor</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <div class="mb-3">
                <label for="vendor-name" class="form-label">Vendor Name</label>
                <input type="text" class="form-control" id="vendor-name" name="vendor-name" required>
              </div>
              <div class="mb-3">
                <label for="vendor-code" class="form-label">Vendor Code</label>
                <input type="text" class="form-control" id="vendor-code" name="vendor-code" maxlength="3" oninput="this.value = this.value.toUpperCase()" required>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="submit" class="btn btn-success">Save</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(vendorModalDiv);
  }
  // Set values after modal is present
  document.getElementById('vendor-name').value = editName;
  document.getElementById('vendor-code').value = editCode;
  let modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('vendorModal'));

  // Register onsubmit callback for vendor-form
  const vendorForm = document.getElementById('vendor-form');
  vendorForm.onsubmit = async function(e) {
    e.preventDefault();
    const name = document.getElementById('vendor-name').value.trim();
    const code = document.getElementById('vendor-code').value.trim().toUpperCase();
    const shop = document.getElementById('category-select').value || 'stationery';
    if (!name || !code) {
      alert('Vendor name and code are required');
      return;
    }
    // Send request to manage_vendor.php to save new vendor
    try {
      const res = await fetch(`/server/manage_vendor.php?action=add_vendor&shop=${shop}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, vendors_code: code })
      });
      if (res.ok) {
        modal.hide();
        await loadVendorsList(shop);
        alert('Vendor saved successfully');
      } else {
        alert('Failed to save vendor');
      }
    } catch (err) {
      alert('Error saving vendor');
    }
  };
  modal.show();
}

// Show category modal for add
function showCategoryModal(editCode = '', editName = '') {
  let categoryModalDiv = document.getElementById('categoryModal');
  if (!categoryModalDiv) {
    // Create the category modal HTML if not present
    categoryModalDiv = document.createElement('div');
    categoryModalDiv.className = 'modal fade';
    categoryModalDiv.id = 'categoryModal';
    categoryModalDiv.tabIndex = -1;
    categoryModalDiv.setAttribute('aria-labelledby', 'categoryModalLabel');
    categoryModalDiv.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-content">
          <form id="category-form">
            <div class="modal-header">
              <h5 class="modal-title" id="categoryModalLabel">Add New Category</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <div class="mb-3">
                <label for="category-name" class="form-label">Category Name</label>
                <input type="text" class="form-control" id="category-name" name="category-name" required>
              </div>
              <div class="mb-3">
                <label for="category-code" class="form-label">Category Code</label>
                <input type="text" class="form-control" id="category-code" name="category-code" maxlength="3" oninput="this.value = this.value.toUpperCase()" required>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="submit" class="btn btn-success">Save</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(categoryModalDiv);
  }
  // Set values after modal is present
  document.getElementById('category-name').value = editName;
  document.getElementById('category-code').value = editCode;
  let modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('categoryModal'));

  // Register onsubmit callback for category-form
  const categoryForm = document.getElementById('category-form');
  categoryForm.onsubmit = async function(e) {
    e.preventDefault();
    const name = document.getElementById('category-name').value.trim();
    const code = document.getElementById('category-code').value.trim().toUpperCase();
    const shop = document.getElementById('category-select').value || 'stationery';
    if (!name || !code) {
      alert('Category name and code are required');
      return;
    }
    // Send request to manage_category.php to save new category
    try {
      const res = await fetch(`/server/manage_category.php?action=add_category&shop=${shop}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category_code: code })
      });
      if (res.ok) {
        modal.hide();
        await loadCategories(shop);
        alert('Category saved successfully');
      } else {
        alert('Failed to save category');
      }
    } catch (err) {
      alert('Error saving category');
    }
  };
  modal.show();
}