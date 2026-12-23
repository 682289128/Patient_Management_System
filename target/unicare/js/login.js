/* Login page behaviour - src/main/webapp/js/login.js */
document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');
  const submitBtn = document.getElementById('submitBtn');
const spinner = document.getElementById('loadingSpinner');
const btnText = document.getElementById('btnText');

function setLoading(loading) {
  submitBtn.disabled = loading;
  spinner.hidden = !loading;
  btnText.textContent = loading ? 'Logging in...' : 'Login';
}

  // DEMO MODE: lets you test the page before the login servlet exists.
  // Change this to false when the servlet is ready.
  const USE_DEMO = true;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }
 
  // Demo accounts (password for all: demo123). Delete this when USE_DEMO is false.
 function demoLogin(email, password) {
  const accounts = {
    'patient@demo.com': 'patient/overview.html',
    'doctor@demo.com':  'doctor/overview.html',
    'admin@demo.com':   'admin/overview.html'
  };

  if (accounts[email] && password === 'demo123') {
    window.location.href = accounts[email];
  } else {
    showError('Invalid email or password.');
    setLoading(false);
  }
}

  // REAL LOGIN: sends the form to the Login servlet (mapped to /login).
  // The servlet must reply with JSON:
  //   success: { "success": true,  "redirect": "patient/overview.html" }
  //   failure: { "success": false, "message": "Invalid email or password." }
  // The servlet also uses "message" for Pending or inactive accounts.
  function realLogin(email, password) {
    fetch('login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email: email, password: password })
    })
      .then(function (response) { return response.json(); })
      .then(function (data) {
        if (data.success) {
          window.location.href = data.redirect;
        } else {
  showError(data.message || 'Invalid email or password.');
  setLoading(false);
}
      })
      .catch(function () {
  showError('Could not reach the server. Please try again.');
  setLoading(false);
});
  }

form.addEventListener('submit', function (event) {
  event.preventDefault();
  errorBox.hidden = true;

  const email = form.email.value.trim();
  const password = form.password.value;

  if (!email || !password) {
    showError('Please enter your email and password.');
    return;
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    showError('Please enter a valid email address.');
    return;
  }

  // Start loading animation
  setLoading(true);

  // Wait 3 seconds before processing login
  setTimeout(function () {

    if (USE_DEMO) {
      demoLogin(email, password);
    } else {
      realLogin(email, password);
    }

  }, 3000);
});

// Forgot password modal
const forgotPasswordLink = document.getElementById('forgotPasswordLink');
const forgotPasswordModal = document.getElementById('forgotPasswordModal');
const closeForgotModal = document.getElementById('closeForgotModal');
const modalOkBtn = document.getElementById('modalOkBtn');

function closeModal() {
  forgotPasswordModal.hidden = true;
}

forgotPasswordLink.addEventListener('click', function (event) {
  event.preventDefault();
  forgotPasswordModal.hidden = false;
});

closeForgotModal.addEventListener('click', closeModal);
modalOkBtn.addEventListener('click', closeModal);

// Close when clicking outside the card
forgotPasswordModal.addEventListener('click', function (event) {
  if (event.target === forgotPasswordModal) {
    closeModal();
  }
});

// Close with Escape key
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && !forgotPasswordModal.hidden) {
    closeModal();
  }
});
});