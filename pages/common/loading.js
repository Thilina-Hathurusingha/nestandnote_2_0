// pages/common/loading.js

function showLoading(message = "Loading...") {
  if (document.getElementById('global-loading-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'global-loading-overlay';
  overlay.innerHTML = `
    <div class="global-loading-spinner">
      <div class="spinner"></div>
      <div class="loading-message">${message}</div>
    </div>
  `;
  document.body.appendChild(overlay);
}

function hideLoading() {
  const overlay = document.getElementById('global-loading-overlay');
  if (overlay) overlay.remove();
} 