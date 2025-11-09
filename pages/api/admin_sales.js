// admin_sales.js - Loads sales summary data for admin_sales.html

// Fetch sales summary from server and update cards
function loadSalesSummary() {
  const filters = getFilters();
  const params = new URLSearchParams({
    start_date: filters.startDate,
    end_date: filters.endDate,
    shop_type: filters.shopType,
    product_type: filters.productType
  });
  fetch(`/server/sales_data.php?action=loadSalesSummary&${params.toString()}`)
    .then(response => response.json())
    .then(data => {
      document.getElementById('total-sale').textContent = Number(data.total_sale).toFixed(2) ?? '--';
      document.getElementById('total-cost').textContent = Number(data.total_cost).toFixed(2) ?? '--';
      document.getElementById('net-profit').textContent = Number(data.net_profit).toFixed(2) ?? '--';
    })
    .catch(err => {
      document.getElementById('total-sale').textContent = '--';
      document.getElementById('total-cost').textContent = '--';
      document.getElementById('net-profit').textContent = '--';
      console.error('Failed to load sales summary:', err);
    });
}

// Load summary on page load
window.addEventListener('DOMContentLoaded', loadSalesSummary);

// Chart.js line chart instance
let salesBarChart = null;

function fetchLineChartData(filters) {
  // Build query string from filters
  const params = new URLSearchParams({
    start_date: filters.startDate,
    end_date: filters.endDate,
    shop_type: filters.shopType,
    product_type: filters.productType
  });
  return fetch(`/server/sales_data.php?action=loadDaitlySale&${params.toString()}`)
    .then(res => res.json());
}

function renderLineChart(labels, salesData, profitData) {
  const ctx = document.getElementById('sales-bar-chart').getContext('2d');
  if (salesBarChart) {
    salesBarChart.destroy();
  }
  salesBarChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Sale',
          data: salesData,
          borderColor: 'rgba(0,123,255,1)',
          backgroundColor: 'rgba(0,123,255,0.1)',
          fill: false,
          tension: 0.3,
          pointRadius: 3
        },
        {
          label: 'Profit',
          data: profitData,
          borderColor: 'rgba(40,167,69,1)',
          backgroundColor: 'rgba(40,167,69,0.1)',
          fill: false,
          tension: 0.3,
          pointRadius: 3
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        x: { title: { display: true, text: 'Date' } },
        y: { title: { display: true, text: 'Amount' }, beginAtZero: true }
      }
    }
  });
}

function getFilters() {
  return {
    startDate: document.getElementById('filter-start-date').value,
    endDate: document.getElementById('filter-end-date').value,
    shopType: document.getElementById('filter-shop-type').value,
    productType: document.getElementById('filter-product-type').value
  };
}

function loadLineChart() {
  const filters = getFilters();
  fetchLineChartData(filters)
    .then(result => {
      // result: { labels, data, profit_data }
      renderLineChart(result.labels, result.data, result.profit_data);
    })
    .catch(err => {
      renderLineChart([], [], []);
      console.error('Failed to load line chart data:', err);
    });
}

document.getElementById('filter-apply-btn').addEventListener('click', () => {
  loadSalesSummary();
  loadLineChart();
});

// Optionally, load chart on page load
window.addEventListener('DOMContentLoaded', loadLineChart);
