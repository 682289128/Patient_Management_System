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
  

  // DEMO MODE: lets you test the page before the register servlet exists.
  // Change this to false when the servlet is ready.
  const USE_DEMO = true;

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
    if (data.password.length < 8) return 'Password must be at least 8 characters.';
    if (data.password !== data.confirmPassword) return 'Passwords do not match.';
    return '';
  }

  function goToOverview() {
  setTimeout(function () {
    window.location.href = 'patient/overview.html';
  }, 1500);
}

  // REAL REGISTRATION: sends the form to the Register servlet (mapped to /register).
  // The servlet must reply with JSON:
  //   success: { "success": true }
  //   failure: { "success": false, "message": "This email is already registered." }
  // The servlet must also validate everything again on the server.
  function realRegister(data) {
    fetch('register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        role: 'PATIENT',
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        dob: data.dob,
        gender: data.gender,
        password: data.password
      })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.success) {
          showSuccess('Account created. Redirecting to login...');
          goToLogin();
        } else {
          showError(result.message || 'Registration failed. Please try again.');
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
    successBox.hidden = true;

    const data = {
      fullName: form.fullName.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      dob: form.dob.value,
      gender: form.gender.value,
      password: form.password.value,
      confirmPassword: form.confirmPassword.value
    };

    const problem = validate(data);
    if (problem) {
      showError(problem);
      return;
    } 

setLoading(true);

// Allow the spinner to run for 3 seconds before proceeding
setTimeout(function () {

  if (USE_DEMO) {
    showSuccess('Account created (demo). Redirecting to Dashbaord...');
    goToOverview();
  } else {
    realRegister(data);
  }

}, 3000);
  });
});