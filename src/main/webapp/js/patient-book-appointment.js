/* =========================================================
   Unicare - Book Appointment
   Location: src/main/webapp/js/patient-book-appointment.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo patient ===== */
  const patient = {
    fullName: 'Grace Okafor'
  };

  /* ===== Demo doctors ===== */
  const doctors = [
    {
      id: 1,
      name: 'Dr. Amina Bello',
      specialization: 'General Practice'
    },
    {
      id: 2,
      name: 'Dr. Samuel Mensah',
      specialization: 'Cardiology'
    },
    {
      id: 3,
      name: 'Dr. Peter Njoroge',
      specialization: 'Dermatology'
    },
    {
      id: 4,
      name: 'Dr. Sarah Adeyemi',
      specialization: 'Pediatrics'
    }
  ];

  /* ===== Demo appointment times ===== */
  const availableTimes = [
    { value: '08:00', label: '8:00 AM' },
    { value: '08:30', label: '8:30 AM' },
    { value: '09:00', label: '9:00 AM' },
    { value: '09:30', label: '9:30 AM' },
    { value: '10:00', label: '10:00 AM' },
    { value: '10:30', label: '10:30 AM' },
    { value: '11:00', label: '11:00 AM' },
    { value: '11:30', label: '11:30 AM' },
    { value: '12:00', label: '12:00 PM' },
    { value: '13:00', label: '1:00 PM' },
    { value: '14:00', label: '2:00 PM' },
    { value: '15:00', label: '3:00 PM' },
    { value: '16:00', label: '4:00 PM' }
  ];

  /* ===== Page elements ===== */
  const bookingForm =
    document.getElementById('bookingForm');

  const specialization =
    document.getElementById('specialization');

  const doctor =
    document.getElementById('doctor');

  const appointmentDate =
    document.getElementById('appointmentDate');

  const appointmentTime =
    document.getElementById('appointmentTime');

  const reason =
    document.getElementById('reason');

  const feedback =
    document.getElementById('bookingFeedback');

  const successDialog =
    document.getElementById('successDialog');

  const successMessage =
    document.getElementById('successMessage');

  const closeSuccess =
    document.getElementById('closeSuccess');

  /* ===== Demo requests for this page ===== */
  const demoRequests = [];

  /* ===== Patient initials ===== */
  function getInitials(name) {
    return name.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join('');
  }

  /* ===== Patient header ===== */
  function renderPatient() {
    document.getElementById('patientName').textContent =
      patient.fullName;

    document.getElementById('patientInitials').textContent =
      getInitials(patient.fullName);
  }

  /* ===== Local date formatting ===== */
  function getLocalDateString(date) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
      .padStart(2, '0');

    const day = String(date.getDate())
      .padStart(2, '0');

    return year + '-' + month + '-' + day;
  }

  /* ===== Set date limits ===== */
  function initializeDate() {
    const today = new Date();

    appointmentDate.min = getLocalDateString(today);

    // Start with tomorrow as the demo date.
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    appointmentDate.value =
      getLocalDateString(tomorrow);
  }

  /* ===== Display date ===== */
  function formatDate(value) {
    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /* ===== Load doctors ===== */
  function renderDoctors() {
    doctor.replaceChildren();

    const placeholder = document.createElement('option');

    placeholder.value = '';
    placeholder.textContent = 'Select doctor';

    doctor.appendChild(placeholder);

    const matchingDoctors = doctors.filter(function (item) {
      return item.specialization === specialization.value;
    });

    matchingDoctors.forEach(function (item) {
      const option = document.createElement('option');

      option.value = item.id;
      option.textContent = item.name;

      doctor.appendChild(option);
    });

    // Select the first matching doctor for the demo.
    if (matchingDoctors.length > 0) {
      doctor.value = String(matchingDoctors[0].id);
    }
  }

  /* ===== Check whether a demo slot is booked ===== */
  function isSlotBooked(doctorId, date, time) {
    return demoRequests.some(function (request) {
      return (
        request.doctorId === doctorId &&
        request.date === date &&
        request.time === time
      );
    });
  }

  /* ===== Load available times ===== */
  function renderTimes() {
    appointmentTime.replaceChildren();

    const placeholder = document.createElement('option');

    placeholder.value = '';
    placeholder.textContent = 'Select time';

    appointmentTime.appendChild(placeholder);

    if (!doctor.value || !appointmentDate.value) {
      return;
    }

    const now = new Date();

    availableTimes.forEach(function (item) {

      const slotDate = new Date(
        appointmentDate.value + 'T' + item.value + ':00'
      );

      const booked = isSlotBooked(
        doctor.value,
        appointmentDate.value,
        item.value
      );

      if (booked || slotDate <= now) {
        return;
      }

      const option = document.createElement('option');

      option.value = item.value;
      option.textContent = item.label;

      appointmentTime.appendChild(option);

    });

    // Prefer 10:30 AM when it is available.
    const hasDefaultTime = Array.from(
      appointmentTime.options
    ).some(function (option) {
      return option.value === '10:30';
    });

    if (hasDefaultTime) {
      appointmentTime.value = '10:30';
    } else if (appointmentTime.options.length > 1) {
      appointmentTime.selectedIndex = 1;
    }
  }

  /* ===== Feedback ===== */
  function showError(message) {
    feedback.textContent = message;
    feedback.hidden = false;
  }

  function hideError() {
    feedback.textContent = '';
    feedback.hidden = true;
  }

  /* ===== Validate form ===== */
  function validateBooking() {

    if (!specialization.value) {
      return 'Please select a specialization.';
    }

    if (!doctor.value) {
      return 'Please select a doctor.';
    }

    if (!appointmentDate.value) {
      return 'Please select a preferred date.';
    }

    const today = getLocalDateString(new Date());

    if (appointmentDate.value < today) {
      return 'Please select today or a future date.';
    }

    if (!appointmentTime.value) {
      return 'Please select an available time.';
    }

    const slotDate = new Date(
      appointmentDate.value + 'T' +
      appointmentTime.value + ':00'
    );

    if (slotDate <= new Date()) {
      return 'Please select a future appointment time.';
    }

    if (isSlotBooked(
      doctor.value,
      appointmentDate.value,
      appointmentTime.value
    )) {
      return 'This time is already booked. Please select another.';
    }

    if (!reason.value.trim()) {
      return 'Please enter a reason for your visit.';
    }

    if (reason.value.trim().length > 500) {
      return 'The reason must be 500 characters or fewer.';
    }

    return '';
  }

  /* ===== Specialization change ===== */
  specialization.addEventListener('change', function () {
    hideError();

    renderDoctors();
    renderTimes();
  });

  /* ===== Doctor change ===== */
  doctor.addEventListener('change', function () {
    hideError();
    renderTimes();
  });

  /* ===== Date change ===== */
  appointmentDate.addEventListener('change', function () {
    hideError();
    renderTimes();
  });

  /* ===== Submit appointment request ===== */
  bookingForm.addEventListener('submit', function (event) {

    event.preventDefault();

    hideError();

    const problem = validateBooking();

    if (problem) {
      showError(problem);
      return;
    }

    const selectedDoctor = doctors.find(function (item) {
      return String(item.id) === doctor.value;
    });

    const selectedTime =
      appointmentTime.options[
        appointmentTime.selectedIndex
      ].textContent;

    /* Demo appointment request */
    const request = {
      doctorId: doctor.value,
      doctorName: selectedDoctor.name,
      specialization: specialization.value,
      date: appointmentDate.value,
      time: appointmentTime.value,
      reason: reason.value.trim(),
      status: 'Pending'
    };

    demoRequests.push(request);

    successMessage.textContent =
      'Your demo request with ' +
      request.doctorName +
      ' for ' +
      formatDate(request.date) +
      ' at ' +
      selectedTime +
      ' is pending.';

    successDialog.showModal();

    reason.value = '';

    renderTimes();

  });

  /* ===== Close success dialog ===== */
  closeSuccess.addEventListener('click', function () {
    successDialog.close();
  });

  /* ===== Logout ===== */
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
    // Preview navigation.
    window.location.href = '../login.html';
  });

  /* ===== Initialize page ===== */
  renderPatient();
  initializeDate();
  renderDoctors();
  renderTimes();

});