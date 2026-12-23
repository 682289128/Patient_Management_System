/* Doctor registration behaviour - src/main/webapp/js/register-doctor.js */
document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('registerForm');
  const errorBox = document.getElementById('formError');
  const successBox = document.getElementById('formSuccess');
  const submitBtn = document.getElementById('submitBtn');
  const spinner = document.getElementById('loadingSpinner');
  const btnText = document.getElementById('btnText');

  function setLoading(loading) {
    submitBtn.disabled = loading;
    spinner.hidden = !loading;
    btnText.textContent = loading ? 'Submitting...' : 'Submit for Approval';
  }

  function showError(message) {
    successBox.hidden = true;
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function showSuccess(message) {
    errorBox.hidden = true;
    successBox.textContent = message;
    successBox.hidden = false;
  }

  function validate(data) {
    if (!data.fullName) return 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(data.email)) return 'Please enter a valid email address.';
    if (!/^\+?[0-9\s-]{9,15}$/.test(data.phone)) return 'Please enter a valid phone number.';
    if (!data.specialization) return 'Please select your specialization.';
    if (!/^[A-Za-z0-9-]{4,30}$/.test(data.licenseNumber)) {
      return 'Please enter a valid medical license number.';
    }
    if (data.password.length < 8) return 'Password must be at least 8 characters.';
    if (data.password !== data.confirmPassword) return 'Passwords do not match.';
    return '';
  }

  async function registerDoctor(data) {
    try {
      const response = await fetch('api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        credentials: 'same-origin',
        body: new URLSearchParams({
          role: 'DOCTOR',
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          specialization: data.specialization,
          licenseNumber: data.licenseNumber,
          password: data.password
        })
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        showError(result.message || 'Registration failed. Please try again.');
        return;
      }

      showSuccess(result.message
        || 'Registration submitted. Your account is pending administrator approval.');
      form.reset();
    } catch (error) {
      showError('Could not complete the registration request. Please try again.');
      console.error('Doctor registration failed:', error);
    } finally {
      setLoading(false);
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    errorBox.hidden = true;
    successBox.hidden = true;

    const data = {
      fullName: form.fullName.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      specialization: form.specialization.value,
      licenseNumber: form.licenseNumber.value.trim(),
      password: form.password.value,
      confirmPassword: form.confirmPassword.value
    };

    const problem = validate(data);
    if (problem) {
      showError(problem);
      return;
    }

    setLoading(true);
    registerDoctor(data);
  });
});
