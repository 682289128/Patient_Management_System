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
  btnText.textContent = loading
    ? 'Submitting...'
    : 'Submit for Approval';
}
  

  // DEMO MODE: lets you test the page before the register servlet exists.
  // Change this to false when the servlet is ready.
  const USE_DEMO = true;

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
    if (!data.specialization) return 'Please select your specialization.';
    if (!/^[A-Za-z0-9-]{4,20}$/.test(data.licenseNumber)) return 'Please enter a valid medical license number.';
    if (data.password.length < 8) return 'Password must be at least 8 characters.';
    if (data.password !== data.confirmPassword) return 'Passwords do not match.';
    return '';
  }

  function goToDashboard() {
    setTimeout(function () { window.location.href = 'doctor/overview.html'; }, 2500);
  }

  // REAL REGISTRATION: sends the form to the Register servlet (mapped to /register).
  // The servlet must save the doctor with status PENDING, then reply with JSON:
  //   success: { "success": true }
  //   failure: { "success": false, "message": "This email is already registered." }
  // The servlet must also validate everything again on the server.
  function realRegister(data) {
    fetch('register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        role: 'DOCTOR',
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        specialization: data.specialization,
        licenseNumber: data.licenseNumber,
        password: data.password
      })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.success) {
          showSuccess('Registration submitted. Your account is pending administrator approval.');
          goToDashboard();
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

// Allow the spinner to run for 3 seconds before proceeding
setTimeout(function () {

  if (USE_DEMO) {
    showSuccess('Registration submitted (demo). Your account is pending administrator approval.');
    goToDashboard();
  } else {
    realRegister(data);
  }

}, 3000);
  });
});