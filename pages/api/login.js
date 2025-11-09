// Login Page JavaScript

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
  // Show signup success message if redirected from signup
  const messageDiv = document.getElementById('login-message');
  if (localStorage.getItem('signupSuccess') === 'true') {
    messageDiv.textContent = 'Signup successful! You can now login.';
    messageDiv.className = 'mt-3 text-center text-success';
    localStorage.removeItem('signupSuccess');
  }

  document.getElementById('login-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const mobile = document.getElementById('login-mobile').value.trim();
    const password = document.getElementById('login-password').value;
    const messageDiv = document.getElementById('login-message');
    
    if (!mobile || !password) {
      messageDiv.textContent = 'Please fill in all fields.';
      messageDiv.className = 'mt-3 text-center text-danger';
      return;
    }
    
    try {
      const response = await fetch('/server/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, password })
      });
      const result = await response.json();
      
      if (response.ok && result.success) {
        localStorage.setItem('isLoggedIn', 'true');

        localStorage.setItem('userId', result.user_id || '');
        if (result.is_admin) {
          localStorage.setItem('isAdmin', 'true');
        } else {
          localStorage.setItem('isAdmin', 'false');
        }
        messageDiv.textContent = 'Login successful! Welcome back!';
        messageDiv.className = 'mt-3 text-center text-success';

        //save user data
        console.log("Log in");
        console.log(localStorage.getItem('profileMobile'));
        console.log(localStorage.getItem('profileEmail'));
        console.log(localStorage.getItem('profileAddress'));
        localStorage.setItem('profileName', result.name);
        localStorage.setItem('profileEmail', result.email);
        localStorage.setItem('profileAddress', result.address);
        localStorage.setItem('profileMobile', result.mobile);
        
        // Show loading animation before redirect
        showLoading('Please wait...');
        // Redirect after successful login
        setTimeout(() => {
          window.location.href = 'home.html';
        }, 1500);
      } else {
        messageDiv.textContent = result.error || 'Invalid mobile number or password.';
        messageDiv.className = 'mt-3 text-center text-danger';
        // Clear password field on failed login
        document.getElementById('login-password').value = '';
      }
    } catch (error) {
      messageDiv.textContent = 'Login failed. Please try again.';
      messageDiv.className = 'mt-3 text-center text-danger';
      // Clear password field on error
      document.getElementById('login-password').value = '';
      console.error('Login error:', error);
    }
  });
}); 