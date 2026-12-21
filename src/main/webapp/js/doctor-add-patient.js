/* =========================================================
   Unicare - Doctor Add New Patient
   Location: src/main/webapp/js/doctor-add-patient.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Page elements ===== */
  const form = document.getElementById('patientForm');

  const fullName = document.getElementById('fullName');
  const dob = document.getElementById('dob');
  const gender = document.getElementById('gender');
  const phone = document.getElementById('phone');
  const email = document.getElementById('email');
  const address = document.getElementById('address');

  const emergencyName =
    document.getElementById('emergencyName');

  const emergencyPhone =
    document.getElementById('emergencyPhone');

  const errorBox = document.getElementById('formError');
  const successBox = document.getElementById('formSuccess');

  /* ===== Local date ===== */
  function getLocalDateString(date) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
      .padStart(2, '0');

    const day = String(date.getDate())
      .padStart(2, '0');

    return year + '-' + month + '-' + day;
  }

  /* ===== Date of birth limit ===== */
  const today = getLocalDateString(new Date());

  dob.max = today;

  /* ===== Show error ===== */
  function showError(message) {
    successBox.hidden = true;

    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  /* ===== Show success ===== */
  function showSuccess(message) {
    errorBox.hidden = true;

    successBox.textContent = message;
    successBox.hidden = false;
  }

  /* ===== Clear messages ===== */
  function clearMessages() {
    errorBox.hidden = true;
    successBox.hidden = true;

    errorBox.textContent = '';
    successBox.textContent = '';
  }

  /* ===== Phone format ===== */
  function isValidPhone(value) {
    const phoneFormat = /^\+?[\d\s()-]+$/;

    const digits = value.replace(/\D/g, '');

    return (
      phoneFormat.test(value) &&
      digits.length >= 9 &&
      digits.length <= 15
    );
  }

  /* ===== Form validation ===== */
  function validatePatient(data) {

    if (!data.fullName) {
      return 'Please enter the patient’s full name.';
    }

    if (!data.dob) {
      return 'Please select the date of birth.';
    }

    if (data.dob > today) {
      return 'Date of birth cannot be in the future.';
    }

    if (!data.gender) {
      return 'Please select a gender.';
    }

    if (!isValidPhone(data.phone)) {
      return 'Please enter a valid phone number.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      return 'Please enter a valid email address.';
    }

    if (!data.address) {
      return 'Please enter the home address.';
    }

    if (!data.emergencyName) {
      return 'Please enter the emergency contact name.';
    }

    if (!isValidPhone(data.emergencyPhone)) {
      return 'Please enter a valid emergency contact phone number.';
    }

    return '';
  }

  /* ===== Demo patient records ===== */
  const demoPatients = [];

  /* ===== Save patient ===== */
  form.addEventListener('submit', function (event) {

    event.preventDefault();

    clearMessages();

    const data = {
      fullName: fullName.value.trim(),
      dob: dob.value,
      gender: gender.value,
      phone: phone.value.trim(),
      email: email.value.trim(),
      address: address.value.trim(),
      emergencyName: emergencyName.value.trim(),
      emergencyPhone: emergencyPhone.value.trim()
    };

    /* Validate form */
    const problem = validatePatient(data);

    if (problem) {
      showError(problem);
      return;
    }

    /* Create demo patient */
    const patient = {
      ...data,
      id: 'DEMO-' + String(demoPatients.length + 1)
        .padStart(4, '0'),
      status: 'Active',
      registered: today
    };

    demoPatients.push(patient);

    /* Show confirmation */
    showSuccess(
      'Patient ' + patient.fullName +
      ' added successfully (demo).'
    );

    /* Reset form */
    form.reset();

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

  });

  /* ===== Logout confirmation ===== */
  const logoutBtn =
    document.getElementById('logoutBtn');

  const logoutDialog =
    document.getElementById('logoutDialog');

  const cancelLogout =
    document.getElementById('cancelLogout');

  const confirmLogout =
    document.getElementById('confirmLogout');

  logoutBtn.addEventListener('click', function () {
    logoutDialog.showModal();
  });

  cancelLogout.addEventListener('click', function () {
    logoutDialog.close();
  });

  confirmLogout.addEventListener('click', function () {
    // Frontend preview navigation.
    window.location.href = '../login.html';
  });

});