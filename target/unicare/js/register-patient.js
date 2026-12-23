/* Patient registration behaviour - src/main/webapp/js/register-patient.js */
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
    btnText.textContent = loading ? 'Creating Account...' : 'Create Account';
  }

  // Date of birth cannot be in the future
  form.dob.max = new Date().toISOString().split('T')[0];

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

  // Returns an error message, or '' when everything is valid
  function validate(data) {
    if (!data.fullName) return 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(data.email)) return 'Please enter a valid email address.';
    if (!/^\+?[0-9\s-]{9,15}$/.test(data.phone)) return 'Please enter a valid phone number.';
    if (!data.dob) return 'Please select your date of birth.';
    if (!data.gender) return 'Please select your gender.';

    // Optional fields: address and emergency contact.
    // The emergency name and phone go together: fill both or leave both empty.
    if (data.address.length > 255) return 'Home address is too long (255 characters at most).';
    if (data.emergencyName.length > 100) return 'Emergency contact name is too long (100 characters at most).';
    if (data.emergencyName && !data.emergencyPhone) return 'Please add the emergency contact phone, or clear the name.';
    if (data.emergencyPhone && !data.emergencyName) return 'Please add the emergency contact name, or clear the phone.';
    if (data.emergencyPhone && !/^\+?[0-9\s-]{9,15}$/.test(data.emergencyPhone)) return 'Please enter a valid emergency contact phone number.';

    if (data.password.length < 8) return 'Password must be at least 8 characters.';
    if (data.password !== data.confirmPassword) return 'Passwords do not match.';
    return '';
  }

  async function register(data) {
    try {
      const response = await fetch('api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        credentials: 'same-origin',
        body: new URLSearchParams({
          role: 'PATIENT',
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          dob: data.dob,
          gender: data.gender,
          address: data.address,
          emergencyName: data.emergencyName,
          emergencyPhone: data.emergencyPhone,
          password: data.password
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        showError(result.message || 'Registration failed. Please try again.');
        return;
      }

      showSuccess('Account created. Redirecting to your dashboard...');
      window.location.href = result.redirect || 'patient/overview.html';
    } catch (error) {
      showError('Registration request failed. Please try again.');
      console.error('Patient registration failed:', error);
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
      dob: form.dob.value,
      gender: form.gender.value,
      address: form.address.value.trim(),
      emergencyName: form.emergencyName.value.trim(),
      emergencyPhone: form.emergencyPhone.value.trim(),
      password: form.password.value,
      confirmPassword: form.confirmPassword.value
    };

    const problem = validate(data);
    if (problem) {
      showError(problem);
      return;
    } 
    setLoading(true);
    register(data);
  });
});
