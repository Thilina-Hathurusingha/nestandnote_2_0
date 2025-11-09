// Signup Page JavaScript

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('signup-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const mobile = document.getElementById('signup-mobile').value.trim();
    const address = document.getElementById('signup-address').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;
    const messageDiv = document.getElementById('signup-message');
    
    // Validate required fields
    if (!name || !mobile || !address || !password || !confirmPassword) {
      messageDiv.textContent = 'Please fill in all required fields.';
      messageDiv.className = 'mt-3 text-center text-danger';
      return;
    }
    if (password !== confirmPassword) {
      messageDiv.textContent = 'Passwords do not match.';
      messageDiv.className = 'mt-3 text-center text-danger';
      return;
    }
    
    try {
      const response = await fetch('/server/signup.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mobile, address, email, password })
      });
      const result = await response.json();
      
      if (response.ok) {

        document.getElementById('signup-form').reset();

        // If the response includes user_id, store it for immediate login
        if (result.user_id) {
          localStorage.setItem('userId', result.user_id);
          localStorage.setItem('profileName', result.name);
          localStorage.setItem('profileEmail', result.email);
          localStorage.setItem('profileAddress', result.address);
          localStorage.setItem('profileMobile', result.mobile);
        }

        // Set signup success flag for login page
        localStorage.setItem('signupSuccess', 'true');

        // Show loading animation before redirect
        showLoading('Redirecting to login...');
        // Redirect to login page after successful signup
        setTimeout(() => {
          window.location.href = 'login.html';
        }, 2000);
      } else {
        messageDiv.textContent = result.error || 'Signup failed.';
        messageDiv.className = 'mt-3 text-center text-danger';
      }
    } catch (error) {
      messageDiv.textContent = 'Signup failed. Please try again.';
      messageDiv.className = 'mt-3 text-center text-danger';
      console.error('Signup error:', error);
    }
  });
}); 