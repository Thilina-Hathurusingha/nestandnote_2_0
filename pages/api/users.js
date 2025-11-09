// User API utility
window.UserAPI = {
  async login(email, password) {
    // Replace the URL with your backend endpoint
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) return { success: false };
    return await res.json(); // Should return { success: true, isAdmin: true/false }
  },
  // You can add more methods for signup, profile, etc. later
}; 