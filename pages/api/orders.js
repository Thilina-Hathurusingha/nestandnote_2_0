// Order API utility
window.OrderAPI = {
  async getOrders() {
    const res = await fetch('/server/order.php?action=get_orders');
    if (!res.ok) return [];
    return await res.json();
  },
  async createOrder(orderData) {
    const res = await fetch('/server/order.php?action=create_order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });
    if (!res.ok) throw new Error('Failed to create order');
    return await res.json();
  },
  async updateOrderStatus(orderId, status) {
    const res = await fetch(`/server/order.php?action=update_order_status&order_id=${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error('Failed to update order');
    return await res.json();
  }
}; 