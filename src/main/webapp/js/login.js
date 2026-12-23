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

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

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
        showError(data.message || 'Login failed. Please try again.');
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

    setLoading(true);
    login(email, password);
  });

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
