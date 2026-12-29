/* Login page behaviour - src/main/webapp/js/login.js */
document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');
  const submitBtn = document.getElementById('submitBtn');
  const spinner = document.getElementById('loadingSpinner');
  const btnText = document.getElementById('btnText');

  const emailInput = form.email;
  const passwordInput = form.password;
  const emailError = document.getElementById('emailError');
  const passwordError = document.getElementById('passwordError');

  function setLoading(loading) {
    submitBtn.disabled = loading;
    spinner.hidden = !loading;
    btnText.textContent = loading ? 'Logging in...' : 'Login';
  }

  /* ===== Messages ===== */
  function clearErrors() {
    errorBox.hidden = true;
    emailError.hidden = true;
    passwordError.hidden = true;
    emailInput.classList.remove('invalid');
    passwordInput.classList.remove('invalid');
  }

  function showError(message) {            // general message (for example a Pending account)
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function showFieldError(field, message) { // message under one field only
    const input = field === 'email' ? emailInput : passwordInput;
    const box = field === 'email' ? emailError : passwordError;
    box.textContent = message;
    box.hidden = false;
    input.classList.add('invalid');
  }

  // The error disappears as soon as the user starts correcting the field
  emailInput.addEventListener('input', function () {
    emailError.hidden = true;
    emailInput.classList.remove('invalid');
  });
  passwordInput.addEventListener('input', function () {
    passwordError.hidden = true;
    passwordInput.classList.remove('invalid');
  });

  /* ===== Login request ===== */
  async function login(email, password) {
    try {
      const response = await fetch('api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        credentials: 'same-origin',
        body: new URLSearchParams({ email: email, password: password })
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        const message = data.message || 'Login failed. Please try again.';
        if (data.field === 'email' || data.field === 'password') {
          showFieldError(data.field, message);
          (data.field === 'email' ? emailInput : passwordInput).focus();
        } else {
          showError(message);
        }
        return;
      }

      window.location.href = data.redirect;
    } catch (error) {
      showError('Could not complete the login request. Please try again.');
      console.error('Login request failed:', error);
    } finally {
      setLoading(false);
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearErrors();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let valid = true;

    if (!email) {
      showFieldError('email', 'Please enter your email address.');
      valid = false;
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      showFieldError('email', 'Enter a valid email address.');
      valid = false;
    }

    if (!password) {
      showFieldError('password', 'Please enter your password.');
      valid = false;
    }

    if (!valid) return;

    setLoading(true);
    login(email, password);
  });

  /* ===== Forgot password card ===== */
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

  forgotPasswordModal.addEventListener('click', function (event) {
    if (event.target === forgotPasswordModal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !forgotPasswordModal.hidden) {
      closeModal();
    }
  });
});