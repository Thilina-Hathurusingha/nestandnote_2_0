// Admin POS Page JavaScript
let categories = [];
let products = [];
let filteredProducts = [];
let saleItems = [];
let totalAmount = 0;
let mainCategory = 'stationery';

// Configurable grid size
const PRODUCT_GRID_ROWS = 3; // Number of rows
const PRODUCT_GRID_COLS = 4; // Number of columns
const PRODUCTS_PER_PAGE = PRODUCT_GRID_ROWS * PRODUCT_GRID_COLS;
const BW_PRINT_COST = [2.0, 6.0, 8.0]; // cost per side, profit for one side, profit for two side
const COLOR_PRINT_COST = [8.0, 8.0, 6.0]; // cost per side, profit for one side, profit for two side
const BW_PRINT_COST_HIGH = [3.0, 10.0, 12.0]; // cost per side, profit for one side, profit for two side
const COLOR_PRINT_COST_HIGH = [10.0, 10.0, 15.0]; // cost per side, profit for one side, profit for two side
const PRINT_PAPER_ITEM_CODE = ['PETA0013', 'PETA0014', 'PETA0015', 'PETA0016', 'PETA0017', 'PETA0018', 'PETA0019', 'PETA0020', 'PETA0021', 'PETA0022'];

let currentProductPage = 1;

// Load categories for filter dropdown, filtered by main category
async function loadCategories() {
  categories = await window.ProductAPI.getCategories();
  updateCategoryDropdown();
}

function updateCategoryDropdown() {
  const categorySelect = document.getElementById('category-select');
  if (!categorySelect) return;
  categorySelect.innerHTML = '<option value="">All Categories</option>';
  // Hardcoded mapping: update these IDs to match your DB
  const stationeryCategoryIds = [1, 2, 3, 4];
  const diaperCategoryIds = [5, 6, 7, 8];
  let relevantCategories = [];
  if (mainCategory === 'stationery') {
    relevantCategories = categories.filter(cat => stationeryCategoryIds.includes(Number(cat.id)));
  } else if (mainCategory === 'diapers') {
    relevantCategories = categories.filter(cat => diaperCategoryIds.includes(Number(cat.id)));
  }
  relevantCategories.forEach(cat => {
    categorySelect.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
  });
}



function filterProducts() {
  const search = document.getElementById('search-bar').value.trim().toLowerCase();
  const categoryId = document.getElementById('category-select').value;
  filteredProducts = products.filter(p => {
    const matchesSearch = !search || (p.name && p.name.toLowerCase().includes(search));
    const matchesCategory = !categoryId || p.category_id == categoryId;
    return matchesSearch && matchesCategory;
  });
  currentProductPage = 1;
}

function renderProductList() {
  const container = document.getElementById('product-list');
  container.innerHTML = '';
  // Pagination logic
  const totalProducts = filteredProducts.length;
  const totalPages = Math.ceil(totalProducts / PRODUCTS_PER_PAGE);
  if (currentProductPage > totalPages) currentProductPage = 1;
  const startIdx = (currentProductPage - 1) * PRODUCTS_PER_PAGE;
  const endIdx = startIdx + PRODUCTS_PER_PAGE;
  const pageProducts = filteredProducts.slice(startIdx, endIdx);

  // Determine Bootstrap column class based on PRODUCT_GRID_COLS
  let colClass = 'col-lg-3';
  if (PRODUCT_GRID_COLS === 4) colClass = 'col-lg-3';
  else if (PRODUCT_GRID_COLS === 3) colClass = 'col-lg-4';
  else if (PRODUCT_GRID_COLS === 2) colClass = 'col-lg-6';
  else if (PRODUCT_GRID_COLS === 1) colClass = 'col-lg-12';
  else colClass = `col-lg-${12 / PRODUCT_GRID_COLS}`;

  if (pageProducts.length === 0) {
    container.innerHTML = '<div class="col-12 text-center text-muted">No products found.</div>';
  } else {
    pageProducts.forEach((product, idx) => {
      const card = document.createElement('div');
      card.className = `${colClass} col-md-4`;
      card.innerHTML = `
        <div class="card h-100 product-card" style="cursor:pointer;">
          <img src="${product.image || 'https://via.placeholder.com/100x100?text=Product'}" class="card-img-top" alt="${product.name}">
          <div class="card-body p-2">
            <h6 class="card-title mb-1">${product.name}</h6>
            <div class="text-success fw-bold mb-2">$${product.discount_price ? product.discount_price.toFixed(2) : ''}</div>
            <button class="btn btn-sm btn-outline-success w-100 add-btn" data-idx="${startIdx + idx}"><i class="bi bi-plus-circle"></i> Add</button>
          </div>
        </div>
      `;
      container.appendChild(card);
    });
    // Add animation event listeners to all add buttons
    const addBtns = container.querySelectorAll('.add-btn');
    addBtns.forEach(btn => {
      btn.addEventListener('click', function(e) {
        btn.classList.add('add-animate');
        setTimeout(() => btn.classList.remove('add-animate'), 300);
        window.addItemToSaleFromList(parseInt(btn.getAttribute('data-idx')));
      });
    });
  }
  renderProductPagination(totalPages);
}

function renderProductPagination(totalPages) {
  console.log("Rendering pagination, totalPages:", totalPages);
  const paginationDiv = document.getElementById('product-pagination');
  paginationDiv.innerHTML = '';
  paginationDiv.style.display = '';
  let paginationHTML = `
    <nav aria-label="Product pagination">
      <ul class="pagination justify-content-center mb-0">
  `;
  // First page button
  if (currentProductPage > 1) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToProductPage(1)" title="Go to first page">
          <i class="bi bi-chevron-double-left"></i>
        </a>
      </li>
    `;
  }
  // Previous button
  if (currentProductPage > 1) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToProductPage(${currentProductPage - 1})">Previous</a>
      </li>
    `;
  }
  // Page numbers (show up to 5 pages around current)
  const startPage = Math.max(1, currentProductPage - 2);
  const endPage = Math.min(totalPages, currentProductPage + 2);
  for (let i = startPage; i <= endPage; i++) {
    paginationHTML += `
      <li class="page-item ${i === currentProductPage ? 'active' : ''}">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToProductPage(${i})">${i}</a>
      </li>
    `;
  }
  // Next button
  if (currentProductPage < totalPages) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToProductPage(${currentProductPage + 1})">Next</a>
      </li>
    `;
  }
  // Last page button
  if (currentProductPage < totalPages) {
    paginationHTML += `
      <li class="page-item">
        <a class="page-link" href="#" onclick="event.preventDefault(); goToProductPage(${totalPages})" title="Go to last page">
          <i class="bi bi-chevron-double-right"></i>
        </a>
      </li>
    `;
  }
  paginationHTML += `
      </ul>
    </nav>
    <div class="text-center mt-2 w-100">
      <small class="text-muted">
        Showing ${((currentProductPage - 1) * PRODUCTS_PER_PAGE) + 1} to ${Math.min(currentProductPage * PRODUCTS_PER_PAGE, filteredProducts.length)} of ${filteredProducts.length} items
      </small>
    </div>
  `;
  paginationDiv.innerHTML = paginationHTML;
}

window.goToProductPage = function(page) {
  currentProductPage = page;
  renderProductList();
};

window.addItemToSaleFromList = async function(idx) {
  const product = filteredProducts[idx];
  if (!product) return;
  // Use stock and batch_stock for validation
  const stock = product.stock !== undefined ? parseInt(product.stock, 10) : 0;
  const batchStock = product.batch_stock !== undefined ? parseInt(product.batch_stock, 10) : 0;
  // Find all saleItems for this item_code
  const saleItemsForProduct = saleItems.filter(item => item.item_code === product.item_code);
  // Sum total quantity for this product
  let totalQty = saleItemsForProduct.reduce((sum, item) => sum + item.quantity, 0);
  // Find the saleItem for the current batch (by matching mrp/discount_price)
  let currentBatchItem = saleItemsForProduct.find(item => item.mrp === (product.mrp ) && item.discount_price === (product.discount_price || null));
  let currentQty = currentBatchItem ? currentBatchItem.quantity : 0;

  // Special handling for NNA
  switch(product.item_code){
    case "NNA1":
      showNNA001(product, product.item_code);
      return;
    case "NNA2":
      showNNA002(product, product.item_code);
      return;
  }
  /*if("NNA000" === product.item_code){
    // Special handling for NNA000
    showMrpNamePopup(product, product.item_code);
    return; 
  }*/

  if (stock <= 0) {
    alert('No stock available for this product.');
    return;
  }
  if (totalQty + 1 > stock) {
    alert('Cannot add more than available stock.');
    return;
  }
  // If current batch is over, fetch next batch info and add as new saleItem
  if (currentQty == batchStock)  {
    // Fetch next batch info from backend
    try {
      const res = await fetch(`/server/manage_product.php?action=getNextBatch&item_code=${encodeURIComponent(product.item_code)}&batch_id=${encodeURIComponent(product.batch_id)}`);
      if (!res.ok) throw new Error('Failed to fetch next batch info');
      const nextBatch = await res.json();
      if (!nextBatch || !nextBatch.mrp) {
        alert('No more stock batches available.');
        return;
      }
      if(nextBatch.batch_id <= currentBatchItem.batch_id){
        alert('No new batch available, current batch is already the latest. 2');
        return;
      }
      // Add new saleItem for next batch
      console.log("Adding new item to saleItems:", product.name, " -> ", nextBatch.batch_stock);
      saleItems.push({
        item_code: product.item_code,
        name: product.name,
        mrp: nextBatch.mrp,
        discount_price: nextBatch.discount_price || null,
        quantity: 1,
        subtotal: (nextBatch.discount_price && nextBatch.discount_price < nextBatch.mrp) ? nextBatch.discount_price : nextBatch.mrp,
        stock: stock,
        batch_stock: nextBatch.batch_stock || 0,
        batch_id: nextBatch.batch_id || null,
        shop: document.getElementById("main-category-select").value
      });
      // Update product details in filteredProducts with new mrp, discount_price
      product.mrp = nextBatch.mrp;
      product.discount_price = nextBatch.discount_price || null;
      product.batch_stock = nextBatch.batch_stock || 0;
      product.batch_id = nextBatch.batch_id || null;

      renderSaleItems();
      return;
    } catch (err) {
      alert('Failed to fetch next batch info.');
      return;
    }
  }
  // Add to saleItems or increment quantity
  // Add to saleItems or increment quantity for current batch
  if (currentBatchItem) {
    currentBatchItem.quantity += 1;
    currentBatchItem.subtotal = currentBatchItem.quantity * ((product.discount_price && product.discount_price < product.mrp) ? product.discount_price : product.mrp);
  } else {
    console.log("Adding new item to saleItems:", product.name, " -> ", batchStock);
    saleItems.push({
      item_code: product.item_code,
      name: product.name,
      mrp: product.mrp || product.price,
      discount_price: product.discount_price || null,
      quantity: 1,
      subtotal: (product.discount_price && product.discount_price < product.mrp) ? product.discount_price : product.mrp,
      stock: stock,
      batch_stock: batchStock,
      batch_id: product.batch_id,
      shop: document.getElementById("main-category-select").value
    });
  }
  renderSaleItems();

  function showNNA002(product, key){
    // Print type options
    const printTypes = [
        'B&W Single Side',
        'B&W Double Side',
        'Color Single Side',
        'Color Double Side'
    ];

    const printQuality = [
        'Standard Quality',
        'High Quality'
    ];

    // Modal HTML
    let modal = document.getElementById('nna002Modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'nna002Modal';
        modal.innerHTML = `
        <div class="modal fade" id="nna002ModalInner" tabindex="-1" aria-labelledby="nna002ModalLabel" aria-hidden="true">
          <div class="modal-dialog">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title" id="nna002ModalLabel">Select Print Type & Item</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
              </div>
              <div class="modal-body">
                <form id="nna002Form">
                  <div class="mb-3">
                    <label for="nameInput" class="form-label">Product Name</label>
                    <input type="text" class="form-control" id="nameInput" required>
                  </div>
                  <div class="mb-3">
                    <label for="printTypeSelect" class="form-label">Print Type</label>
                    <select class="form-select" id="printTypeSelect" required></select>
                  </div>
                  <div class="mb-3">
                    <label for="printQualitySelect" class="form-label">Print Quality</label>
                    <select class="form-select" id="printQualitySelect" required></select>
                  </div>
                  <div class="mb-3">
                    <label for="itemNameSelect" class="form-label">Item Name</label>
                    <select class="form-select" id="itemNameSelect" required></select>
                  </div>
                  <div class="mb-3">
                    <label for="qtyInput" class="form-label">QTY</label>
                    <input type="number" min="1" step="1" class="form-control" id="qtyInput" required>
                  </div>
                  <button type="submit" class="btn btn-primary">Add</button>
                </form>
              </div>
            </div>
          </div>
        </div>
        `;
        document.body.appendChild(modal);
    }

    // Populate print type dropdown
    const printTypeSelect = modal.querySelector('#printTypeSelect');
    printTypeSelect.innerHTML = '';
    printTypes.forEach(type => {
        const opt = document.createElement('option');
        opt.value = type;
        opt.textContent = type;
        printTypeSelect.appendChild(opt);
    });

    // Populate print quality dropdown
    const printQualitySelect = modal.querySelector('#printQualitySelect');
    printQualitySelect.innerHTML = '';
    printQuality.forEach(type => {
        const opt = document.createElement('option');
        opt.value = type;
        opt.textContent = type;
        printQualitySelect.appendChild(opt);
    });

    // Load item names from backend
  // Load item names from backend
  const itemNameSelect = modal.querySelector('#itemNameSelect');
  itemNameSelect.innerHTML = '<option value="">Loading...</option>';
  fetch('/server/product.php?action=get_items&shop=stationery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item_codes: PRINT_PAPER_ITEM_CODE })
  })
  .then(res => res.json())
  .then(data => {
    itemNameSelect.innerHTML = '';
    if (data.items && Array.isArray(data.items)) {
      data.items.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.item_code;
        opt.textContent = item.name;
        opt.mrp = item.mrp;
        itemNameSelect.appendChild(opt);
      });
    } else {
      itemNameSelect.innerHTML = '<option value="">No items found</option>';
    }
  })
  .catch(() => {
    itemNameSelect.innerHTML = '<option value="">Failed to load items</option>';
  });

    // Show modal (Bootstrap 5)
    let bsModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('nna002ModalInner'));
    bsModal.show();

    // Handle form submit
    const form = modal.querySelector('#nna002Form');
    form.onsubmit = function(e) {
        e.preventDefault();
        const printType = printTypeSelect.value;
        if (!printType) {printType='B&W Single Side';}
        const name = document.getElementById('nameInput').value.trim();
        if (!name) {
            alert('Please enter a valid product name.');
            return;
        }
        const qty = parseInt(document.getElementById('qtyInput').value);
        if (!qty || qty <= 0) {qty = 1;}
        const printQuality = printQualitySelect.value;
        if (!printQuality) {printQuality = 'Standard Quality';}
        const itemCode = itemNameSelect.value;
        const itemName = itemNameSelect.options[itemNameSelect.selectedIndex].text;
        const paper_mrp = itemNameSelect.options[itemNameSelect.selectedIndex].mrp;
        console.log("Selected item code:", itemCode);
        console.log("paper cost ", paper_mrp)

        let cost = paper_mrp;

        let mrp = 0;
        if (printQuality === 'Standard Quality') {
            if (printType === 'B&W Single Side') {
              cost += BW_PRINT_COST[0]; 
              mrp = BW_PRINT_COST[1] + cost;
            }
            else if (printType === 'B&W Double Side') {
              cost += BW_PRINT_COST[0] * 2;
              mrp = BW_PRINT_COST[2]  + cost;
            }
            else if (printType === 'Color Single Side') {
              cost += COLOR_PRINT_COST[0];
              mrp = COLOR_PRINT_COST[1] + cost;
            }
            else if (printType === 'Color Double Side') {
              cost += COLOR_PRINT_COST[0] * 2;
              mrp = COLOR_PRINT_COST[2]  + cost;
            }
        } else if (printQuality === 'High Quality') {
            if (printType === 'B&W Single Side') {
              cost += BW_PRINT_COST_HIGH[0];
              mrp = BW_PRINT_COST_HIGH[1] + cost;
            } else if (printType === 'B&W Double Side') {
              cost += BW_PRINT_COST_HIGH[0] * 2;
              mrp = BW_PRINT_COST_HIGH[2] + cost;
            } else if (printType === 'Color Single Side') {
              cost += COLOR_PRINT_COST_HIGH[0];
              mrp = COLOR_PRINT_COST_HIGH[1] + cost;
            } else if (printType === 'Color Double Side') {
              cost += COLOR_PRINT_COST_HIGH[0] * 2;
              mrp = COLOR_PRINT_COST_HIGH[2] + cost;
            }
        }

        let Shop = document.getElementById("main-category-select").value;
        
        saleItems.push({
            item_code: key,
            name: name,
            mrp: mrp,
            discount_price: mrp,
            quantity: qty,
            subtotal: mrp * qty,
            shop: Shop,
            batch_id: product.batch_id,
            nna002_item_code: itemCode,
            cost : cost,
        });
        bsModal.hide();
        renderSaleItems();
    };
  }

  function showNNA001(product, key) {
    // Create modal if not exists
    let modal = document.getElementById('mrpNameModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'mrpNameModal';
      modal.innerHTML = `
        <div class="modal fade" id="mrpNameModalInner" tabindex="-1" aria-labelledby="mrpNameModalLabel" aria-hidden="true">
          <div class="modal-dialog">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title" id="mrpNameModalLabel">Enter Product Details</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
              </div>
              <div class="modal-body">
                <form id="mrpNameForm">
                  <div class="mb-3">
                    <label for="mrpInput" class="form-label">MRP</label>
                    <input type="number" min="0.01" step="0.01" class="form-control" id="mrpInput" required>
                  </div>
                  <div class="mb-3">
                    <label for="nameInput" class="form-label">Product Name</label>
                    <input type="text" class="form-control" id="nameInput" required>
                  </div>
                  <button type="submit" class="btn btn-primary">Add</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }
    // Set default values
    document.getElementById('mrpInput').value = '';
    document.getElementById('nameInput').value = product.name || '';
    // Show modal (Bootstrap 5)
    let bsModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('mrpNameModalInner'));
    bsModal.show();
    // Handle form submit
    const form = document.getElementById('mrpNameForm');
    form.onsubmit = function(e) {
      e.preventDefault();
      const mrp = parseFloat(document.getElementById('mrpInput').value);
      const name = document.getElementById('nameInput').value.trim();
      if (!mrp || mrp <= 0 || !name) {
        alert('Please enter a valid MRP and name.');
        return;
      }
      let Shop = document.getElementById("main-category-select").value;
      saleItems.push({
        item_code: key,
        name: name,
        mrp: mrp,
        discount_price : mrp,
        quantity: 1,
        subtotal: mrp,
        shop: Shop,
        batch_id: 0,
      });
      bsModal.hide();
      renderSaleItems();
    };
  }
};



function renderSaleItems() {
  const tbody = document.getElementById('sale-items-tbody');
  tbody.innerHTML = '';
  totalAmount = 0;
  saleItems.forEach((item, idx) => {
    totalAmount += item.subtotal;
    // Disable input if quantity == batch_stock (batch maxed out)
    const disableQty = item.quantity >= item.batch_stock && item.batch_stock > 0;
    // Add button to manually load next batch next to delete button
    const nextBatchBtn = `<button class="btn btn-sm btn-secondary ms-1" onclick="loadNextBatchForSaleItem(${idx})" title="Load next batch">Next Batch</button>`;
    tbody.innerHTML += `
      <tr>
        <td>${item.name}</td>
        <td>$${item.discount_price.toFixed(2)}</td>
        <td>
          <input type="number" min="1" value="${item.quantity}" class="form-control form-control-sm" style="width:70px;display:inline-block" onchange="updateItemQuantity(${idx}, this.value)"${disableQty ? ' disabled' : ''}>
        </td>
        <td>$${item.subtotal.toFixed(2)}</td>
        <td>
          <button class="btn btn-danger btn-sm" onclick="removeItemFromSale(${idx})"><i class="bi bi-trash"></i></button>
          ${nextBatchBtn}
        </td>
      </tr>
    `;
// Manually load next batch for a sale item
window.loadNextBatchForSaleItem = async function(idx) {
  const item = saleItems[idx];
  const product = filteredProducts.find(p => p.item_code === item.item_code);
  const stock = product && product.stock !== undefined ? parseInt(product.stock, 10) : (item.stock !== undefined ? parseInt(item.stock, 10) : 0);
  try {
    const res = await fetch(`/server/manage_product.php?action=getNextBatch&item_code=${encodeURIComponent(item.item_code)}&batch_id=${encodeURIComponent(product.batch_id)}`);
    if (!res.ok) throw new Error('Failed to fetch next batch info');
    const nextBatch = await res.json();
    if (!nextBatch || !nextBatch.mrp) {
      alert('No more stock batches available.');
      return;
    }
    if (nextBatch.batch_id <= item.batch_id) {
      alert('No new batch available, current batch is already the latest.');
      return;
    }
    const shop = document.getElementById("main-category-select").value;
    // Add new saleItem for next batch (default quantity 1)
    console.log("Adding new item to saleItems:", item.name, " -> ", nextBatch.batch_stock);
    saleItems.push({
      item_code: item.item_code,
      name: item.name,
      mrp: nextBatch.mrp,
      discount_price: nextBatch.discount_price || null,
      quantity: 1,
      subtotal: (nextBatch.discount_price && nextBatch.discount_price < nextBatch.mrp) ? nextBatch.discount_price : nextBatch.mrp,
      stock: stock,
      batch_stock: nextBatch.batch_stock || 0,
      batch_id: nextBatch.batch_id || null,
      shop: shop
    });
    console.log('Next batch added:', saleItems, " shop  is ", shop);
    // Optionally update filteredProducts for UI
    if (product) {
      product.mrp = nextBatch.mrp;
      product.discount_price = nextBatch.discount_price || null;
      product.batch_stock = nextBatch.batch_stock || 0;
      product.batch_id = nextBatch.batch_id;
    }
    renderSaleItems();
  } catch (err) {
    alert('Failed to fetch next batch info.');
  }
};
  });
  document.getElementById('total-amount').textContent = `$${totalAmount.toFixed(2)}`;
  updateChangeAmount();
}

window.updateItemQuantity = function(idx, value) {
  console.log("Updating quantity for item idx:", idx, " to value:", value);
  const qty = Math.max(1, parseInt(value) || 1);
  const item = saleItems[idx];
  // Find the product in filteredProducts to get latest stock
  //const product = filteredProducts.find(p => p.item_code === item.item_code);
  //const stock = product && product.stock !== undefined ? parseInt(product.stock, 10) : (item.stock !== undefined ? parseInt(item.stock, 10) : 0);
  //const batchStock = product.batch_stock !== undefined ? parseInt(product.batch_stock, 10) : 0;
  const product = item.item_code;
  const stock = item.stock;
  const batchStock = item.batch_stock;

  if (qty > batchStock) {
    // Try to fetch next batch and add as new saleItem
    (async () => {
      try {
        const res = await fetch(`/server/manage_product.php?action=getNextBatch&item_code=${encodeURIComponent(item.item_code)}&batch_id=${encodeURIComponent(product.batch_id)}`);
        if (!res.ok) throw new Error('Failed to fetch next batch info');
        const nextBatch = await res.json();
        if (!nextBatch || !nextBatch.mrp) {
          alert('No more stock batches available.');
          // Fallback: set to max available in this batch
          saleItems[idx].quantity = batchStock > 0 ? batchStock : 1;
          saleItems[idx].subtotal = saleItems[idx].quantity * saleItems[idx].discount_price;
          renderSaleItems();
          return;
        }

        if(nextBatch.batch_id <= product.batch_id){
          // Fallback: set to max available in this batch
          saleItems[idx].quantity = batchStock > 0 ? batchStock : 1;
          saleItems[idx].subtotal = saleItems[idx].quantity * saleItems[idx].discount_price;
          alert('No new batch available, current batch is already the latest.');
        }
        else{
          // Set current batch to max available
          saleItems[idx].quantity = batchStock > 0 ? batchStock : 1;
          saleItems[idx].subtotal = saleItems[idx].quantity * saleItems[idx].discount_price;
          // Add new saleItem for next batch with remaining qty
          const remainingQty = qty - batchStock;
          if (remainingQty > 0) {
            console.log("Adding new item to saleItems:", item.name, " -> ", nextBatch.batch_stock);
            saleItems.push({
              item_code: item.item_code,
              name: item.name,
              mrp: nextBatch.mrp,
              discount_price: nextBatch.discount_price || null,
              quantity: remainingQty,
              subtotal: remainingQty * ((nextBatch.discount_price && nextBatch.discount_price < nextBatch.mrp) ? nextBatch.discount_price : nextBatch.mrp),
              stock: stock,
              batch_stock: nextBatch.batch_stock || 0,
              batch_id: nextBatch.batch_id || null,
              Shop: document.getElementById("main-category-select").value
            });
            // Optionally update filteredProducts for UI
            if (product) {
              product.mrp = nextBatch.mrp;
              product.discount_price = nextBatch.discount_price || null;
              product.batch_stock = nextBatch.batch_stock || 0;
              product.batch_id = nextBatch.batch_id;
            }
          }
        }
        renderSaleItems();
      } catch (err) {
        alert('Failed to fetch next batch info.');
        // Fallback: set to max available in this batch
        saleItems[idx].quantity = batchStock > 0 ? batchStock : 1;
        saleItems[idx].subtotal = saleItems[idx].quantity * saleItems[idx].discount_price;
        renderSaleItems();
      }
    })();
    return;
  }

  if (qty > stock) {
    alert('Cannot set quantity more than available stock.');
    saleItems[idx].quantity = stock > 0 ? stock : 1;
  } else {
    saleItems[idx].quantity = qty;
  }

  saleItems[idx].subtotal = saleItems[idx].quantity * saleItems[idx].discount_price;
  renderSaleItems();
};

window.removeItemFromSale = async function(idx) {
  const removedItem = saleItems[idx];
  saleItems.splice(idx, 1);
  // If no more saleItems for this item_code, refresh product details
  /*if (removedItem && !saleItems.some(item => item.item_code === removedItem.item_code)) {
    try {
      // Find the product in filteredProducts
      const productIdx = filteredProducts.findIndex(p => p.item_code === removedItem.item_code);
      if (productIdx !== -1) {
        // Fetch latest product details from backend (single product endpoint)
        const res = await fetch(`/server/manage_product.php?action=getProducts_${mainCategory}&item_code=${encodeURIComponent(removedItem.item_code)}&page=1&limit=1`);
        if (res.ok) {
          const data = await res.json();
          if (data.products && data.products.length > 0) {
            filteredProducts[productIdx] = { ...filteredProducts[productIdx], ...data.products[0] };
          }
        }
      }
    } catch (err) {
      // Ignore fetch errors, just continue
    }
  }*/
  renderSaleItems();
};

function updateChangeAmount() {
  const amountReceived = parseFloat(document.getElementById('amount-received').value) || 0;
  const change = amountReceived - totalAmount;
  document.getElementById('change-amount').textContent = `$${(change > 0 ? change : 0).toFixed(2)}`;
}

// --- REFACTOR: Use admin_products.js logic for categories/products ---

// Load categories from the correct shop (stationery or diapers)
async function loadCategoriesPOS(shop) {
  const res = await fetch(`/server/category.php?shop=${shop}`);
  categories = await res.json();
  updateCategoryDropdownPOS();
}

function updateCategoryDropdownPOS() {
  const categorySelect = document.getElementById('category-select');
  if (!categorySelect) return;
  categorySelect.innerHTML = '<option value="">All Categories</option>';
  categories.forEach(cat => {
    categorySelect.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
  });
}

// Load products for selected main category and category
async function loadProductsPOS() {
  let url = '';
  const categoryId = document.getElementById('category-select').value;
  if (mainCategory === 'stationery') {
    url = `/server/manage_product.php?action=getProducts_stationery&page=1&limit=1000`;
    if (categoryId) url += `&category_id=${categoryId}`;
  } else if (mainCategory === 'diapers') {
    url = `/server/manage_product.php?action=getProducts_diapers&page=1&limit=1000`;
    if (categoryId) url += `&category_id=${categoryId}`;
  } else if (mainCategory === 'services') {
    url = `/server/manage_product.php?action=getProducts_services&page=1&limit=1000`;
    if (categoryId) url += `&category_id=${categoryId}`;
  }
  const res = await fetch(url);
  const data = await res.json();
  products = data.products || data || [];
  filteredProducts = [...products];
  filterProducts();
  renderProductList();
}

// --- Replace event listeners for POS page ---
document.addEventListener('DOMContentLoaded', async function() {
  // Inject CSS for add button animation
  const style = document.createElement('style');
  style.innerHTML = `
    .add-animate {
      animation: addScale 0.3s ease;
    }
    @keyframes addScale {
      0% { transform: scale(1); }
      50% { transform: scale(1.25); background: #d4edda; }
      100% { transform: scale(1); }
    }
  `;
  document.head.appendChild(style);
  document.getElementById('main-category-select').addEventListener('change', function() {
    mainCategory = this.value;
    loadCategoriesPOS(mainCategory);
    document.getElementById('category-select').value = ''; // Reset category filter
    loadProductsPOS();
  });
  document.getElementById('category-select').addEventListener('change', function() {
    // Only call loadProductsPOS, not filterProducts/renderProductList
    loadProductsPOS();
  });
  document.getElementById('search-bar').addEventListener('input', function() {
    filterProducts();
    renderProductList();
  });
  document.getElementById('amount-received').addEventListener('input', updateChangeAmount);
  document.getElementById('checkout-btn').addEventListener('click', async function() {
    // POS checkout: save order to backend
    const userId = localStorage.getItem('userId');
    if (!userId) {
      alert('You must be logged in to complete a sale.');
      return;
    }
    if (saleItems.length === 0) {
      alert('No items in the sale.');
      return;
    }
    // Prepare order data
    console.log('Sale items:', saleItems);
      const orderData = {
        user_id: userId,
        items: saleItems.map(item => {
          let obj = {
            name: item.name,
            item_code: item.item_code,
            qty: item.quantity,
            mrp: item.mrp,
            discount_price: item.discount_price,
            shop: item.shop,
            batch_id: item.batch_id,
          };
          // Add extra data if item_code is 'NNA2'
          if (item.item_code === 'NNA2') {
            obj.item_code_2 = item.nna002_item_code || '';
            obj.cost = item.cost || 0;
          }
          if(item.item_code === 'NNP001' || item.item_code === 'NNP002' || item.item_code === 'NNP003' || item.item_code === 'NNP004'){
            obj.item_code_2 = 'PETA0047' ;
          }
          return obj;
        }),
        amount: totalAmount,
        discount: 0, // You can add discount logic if needed
        totalItems: saleItems.reduce((sum, i) => sum + i.quantity, 0),
        address: '',
        special_note: ''
      };
    try {
      console.log('Sending order data:', orderData);
      showLoading('Saving...');
      const res = await fetch('/server/pos.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      await loadProductsPOS();
      hideLoading();
      console.log('Order response:', res);
      if (res.ok) {
        saleItems = [];
        renderSaleItems();
      } else {
        alert('Failed to place order.');
      }
    } catch (error) {
      hideLoading();
      alert('Failed to load.');
      console.error('POS order creation failed:', error);
    }
  });
  document.getElementById('clear-sale-btn').addEventListener('click', function() {
    saleItems = [];
    renderSaleItems();
  });

  await loadCategoriesPOS(mainCategory);
  await loadProductsPOS();
  renderSaleItems();
});