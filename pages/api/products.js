// Product API utility
window.ProductAPI = {
  async getCategories(shop = 'stationery') {
    const res = await fetch(`/server/category.php?action=getCategories&shop=${shop}`);
    if (!res.ok) return [];
    return await res.json();
  },
  
  async getProducts_diapers(page = 1, limit = 8, category_id = null, search = '', sort = 'default') {
    // Replace the URL with your backend endpoint
    console.log('DEBUG: getProducts_diapers() called');
    console.log('DEBUG: page:', page);
    console.log('DEBUG: limit:', limit);
    console.log('DEBUG: category_id:', category_id);
    console.log('DEBUG: search:', search);
    console.log('DEBUG: sort:', sort);
    let url = `/server/product.php?action=getProducts_diapers&page=${page}&limit=${limit}`;

    if (category_id !== null) {
      url += `&category_id=${category_id}`;
    }
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    if (sort && sort !== 'default') {
      url += `&sort=${sort}`;
    }
    const res = await fetch(url);
    if (!res.ok) return { products: [], pagination: {} };
    return await res.json();
  },
  
  async getProducts_stationery(page = 1, limit = 8, category_id = null, search = '', sort = 'default') {
    console.log('DEBUG: getProducts_stationery() called');
    let url = `/server/product.php?action=getProducts_stationery&page=${page}&limit=${limit}`;
    if (category_id !== null) {
      url += `&category_id=${category_id}`;
    }
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    if (sort && sort !== 'default') {
      url += `&sort=${sort}`;
    }
    console.log(url);
    const res = await fetch(url);
    if (!res.ok) return { products: [], pagination: {} };
    return await res.json();
  },

  async getProducts_popular(count = 3) {
    // Replace the URL with your backend endpoint
    console.log('DEBUG: getProducts_popular() called');
    let url = `/server/home.php?action=getProducts_popular&count=${count}`;

    const res = await fetch(url);
    if (!res.ok) return { products: [], pagination: {} };
    return await res.json();
  },
  
  async addProduct(productData) {
    const res = await fetch('/server/manage_product.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData)
    });
    if (!res.ok) throw new Error('Failed to add product');
    return await res.json();
  },
  
  async updateProduct(productId, productData) {
    const res = await fetch(`/server/manage_product.php?item_code=${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData)
    });
    if (!res.ok) throw new Error('Failed to update product');
    return await res.json();
  },

  async deleteProduct(productId, shop = 'stationery') {
    const res = await fetch(`/server/manage_product.php?item_code=${productId}&shop=${shop}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete product');
    return await res.json();
  },

}; 


