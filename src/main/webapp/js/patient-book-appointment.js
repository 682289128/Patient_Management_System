/* =========================================================
   Unicare - Book Appointment
   Location: src/main/webapp/js/patient-book-appointment.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Server addresses (this page lives in /patient/) ===== */
  const API = {
    me: '../api/patient/me',                       // PatientMeServlet
    doctors: '../api/patient/doctors',             // PatientDoctorServlet
    appointments: '../api/patient/appointments',   // PatientAppointmentServlet
    logout: '../api/auth/logout'                   // LogoutServlet
  };

  const LOGIN_PAGE = '../login.html';
  const REFRESH_MS = 5000;        // how often the free times are refreshed
  const DEFAULT_TIME = '10:30';   // preferred time when it is free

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

  const submitBtn =
    bookingForm.querySelector('button[type="submit"]');

  /* ===== State ===== */
  let doctorsRequest = 0;   // numbers the requests so old answers are ignored
  let slotsRequest = 0;
  let slotsShown = '';      // what the time list currently shows
  let saving = false;

  /* =========================================================
     Talking to the server
     ========================================================= */

  // Sends a request and returns the JSON. Throws an Error with the
  // server's message when something is wrong.
  function api(url, options) {
    return fetch(url, Object.assign({ credentials: 'same-origin' }, options))
      .then(function (response) {
        return response.json()
          .catch(function () { return {}; })
          .then(function (data) {

            // Not logged in (or the session ended): go to the login page
            const sessionEnded =
              response.status === 401 ||
              (response.status === 403 &&
               data.message === 'Authentication required.');

            if (sessionEnded) {
              window.location.href = LOGIN_PAGE;
              throw new Error('Session ended');
            }

            if (!response.ok || data.success === false) {
              const error = new Error(
                data.message || 'Something went wrong. Please try again.'
              );
              error.status = response.status;
              throw error;
            }

            return data;
          });
      });
  }

  function errorText(error) {
    return error instanceof TypeError
      ? 'Could not reach the server. Please try again.'
      : error.message;
  }

  /* =========================================================
     Patient header
     ========================================================= */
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

  function showPatientName(name) {
    document.getElementById('patientName').textContent = name;
    document.getElementById('patientInitials').textContent =
      getInitials(name);
  }

  // Shows the real logged-in patient (no demo name)
  function loadPatient() {
    showPatientName('');

    api(API.me)
      .then(function (data) {
        showPatientName(data.fullName || data.name || 'Patient');
      })
      .catch(function (error) {
        if (error.message === 'Session ended') return;
        showPatientName('Patient');
      });
  }

  /* =========================================================
     Dates and times
     ========================================================= */
  function getLocalDateString(date) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
      .padStart(2, '0');

    const day = String(date.getDate())
      .padStart(2, '0');

    return year + '-' + month + '-' + day;
  }

  function initializeDate() {
    const today = new Date();

    appointmentDate.min = getLocalDateString(today);

    // Start with tomorrow
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    appointmentDate.value =
      getLocalDateString(tomorrow);
  }

  function formatDate(value) {
    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  // "13:00" -> "1:00 PM"
  function formatTimeLabel(value) {
    const parts = value.split(':');

    const hours = Number(parts[0]);
    const minutes = parts[1];

    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;

    return displayHours + ':' + minutes + ' ' + period;
  }
    // True when the date and time are still ahead of the current moment
  function isFutureSlot(date, time) {
    return new Date(date + 'T' + time + ':00') > new Date();
  }

  /* =========================================================
     Feedback
     ========================================================= */
  function showError(message) {
    feedback.textContent = message;
    feedback.hidden = false;
  }

  function hideError() {
    feedback.textContent = '';
    feedback.hidden = true;
  }

  function setSaving(isSaving) {
    saving = isSaving;

    if (submitBtn) {
      submitBtn.disabled = isSaving;
    }
  }

  /* =========================================================
     Doctors (from the database)
     ========================================================= */
  function loadDoctors() {
    const request = ++doctorsRequest;

    doctor.replaceChildren();

    const placeholder = document.createElement('option');

    placeholder.value = '';
    placeholder.textContent = 'Select doctor';

    doctor.appendChild(placeholder);

    if (!specialization.value) {
      return Promise.resolve();
    }

    return api(
      API.doctors + '?specialization=' +
      encodeURIComponent(specialization.value)
    )
      .then(function (data) {
        // A newer request was made meanwhile: ignore this answer
        if (request !== doctorsRequest) return;

        data.doctors.forEach(function (item) {
          const option = document.createElement('option');

          option.value = item.id;
          option.textContent = item.name;

          doctor.appendChild(option);
        });

        if (data.doctors.length > 0) {
          doctor.value = String(data.doctors[0].id);
        } else {
          showError(
            'No doctors are available for this specialization yet.'
          );
        }
      })
      .catch(function (error) {
        if (error.message === 'Session ended') return;
        showError(errorText(error));
      });
  }

  /* =========================================================
     Free times (from the database, refreshed every few seconds)
     ========================================================= */

  // Rebuilds the time list. "preferred" is the time to select.
  function fillTimes(slots, preferred, emptyText) {
    appointmentTime.replaceChildren();

    const placeholder = document.createElement('option');

    placeholder.value = '';
    placeholder.textContent =
      slots.length > 0 ? 'Select time' : emptyText;

    appointmentTime.appendChild(placeholder);

    slots.forEach(function (value) {
      const option = document.createElement('option');

      option.value = value;
      option.textContent = formatTimeLabel(value);

      appointmentTime.appendChild(option);
    });

    if (preferred && slots.indexOf(preferred) !== -1) {
      appointmentTime.value = preferred;
    }
  }

  function applySlots(doctorId, date, serverSlots, isRefresh) {

    // Hide the times that have already passed (only matters for today)
    const slots = serverSlots.filter(function (value) {
      return isFutureSlot(date, value);
    });

    const emptyText = serverSlots.length > 0
      ? 'No more times available today'
      : 'No free times on this date';

    const key = doctorId + '|' + date + '|' + slots.join(',');

    // Nothing changed: leave the list alone (keeps an open dropdown steady)
    if (isRefresh && key === slotsShown) return;

    const previous = appointmentTime.value;

    slotsShown = key;

    if (isRefresh) {
      fillTimes(slots, previous, emptyText);

      // The time the patient had chosen is no longer available
      if (previous && slots.indexOf(previous) === -1) {
        showError(
          serverSlots.indexOf(previous) === -1
            ? 'The time you chose was just booked by someone else. Please choose another.'
            : 'The time you chose has just passed. Please choose another.'
        );
      }
      return;
    }

    const preferred =
      slots.indexOf(DEFAULT_TIME) !== -1 ? DEFAULT_TIME : slots[0];

    fillTimes(slots, preferred, emptyText);
  }

  function loadSlots(isRefresh) {
    const doctorId = doctor.value;
    const date = appointmentDate.value;

    const request = ++slotsRequest;

    if (!doctorId || !date) {
      slotsShown = '';
      fillTimes([], '', 'Select time');
      return Promise.resolve();
    }

    return api(
      API.doctors + '?doctorId=' + encodeURIComponent(doctorId) +
      '&date=' + encodeURIComponent(date)
    )
      .then(function (data) {
        // The patient changed doctor or date meanwhile: ignore this answer
        if (request !== slotsRequest) return;

        applySlots(doctorId, date, data.slots, isRefresh);
      })
      .catch(function (error) {
        if (error.message === 'Session ended') return;

        // A failed refresh stays quiet; the next one will try again
        if (!isRefresh) {
          slotsShown = '';
          fillTimes([], '', 'Select time');
          showError(errorText(error));
        }
      });
  }

  /* =========================================================
     Validate form (the server checks everything again)
     ========================================================= */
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

    if (!reason.value.trim()) {
      return 'Please enter a reason for your visit.';
    }

    if (reason.value.trim().length > 255) {
      return 'The reason must be 255 characters or fewer.';
    }

    return '';
  }

  /* ===== Specialization change ===== */
  specialization.addEventListener('change', function () {
    hideError();

    loadDoctors().then(function () {
      return loadSlots(false);
    });
  });

  /* ===== Doctor change ===== */
  doctor.addEventListener('change', function () {
    hideError();
    loadSlots(false);
  });

  /* ===== Date change ===== */
  appointmentDate.addEventListener('change', function () {
    hideError();
    loadSlots(false);
  });

  /* ===== Submit appointment request ===== */
  bookingForm.addEventListener('submit', function (event) {

    event.preventDefault();

    if (saving) return;

    hideError();

    const problem = validateBooking();

    if (problem) {
      showError(problem);
      return;
    }

    const doctorName =
      doctor.options[doctor.selectedIndex].textContent;

    const timeLabel =
      appointmentTime.options[
        appointmentTime.selectedIndex
      ].textContent;

    const bookedDate = appointmentDate.value;

    setSaving(true);

    api(API.appointments, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        doctorId: doctor.value,
        date: appointmentDate.value,
        time: appointmentTime.value,
        reason: reason.value.trim()
      })
    })
      .then(function () {
        successMessage.textContent =
          'Your request with ' +
          doctorName +
          ' for ' +
          formatDate(bookedDate) +
          ' at ' +
          timeLabel +
          ' has been sent. It stays Pending until the doctor confirms.';

        successDialog.showModal();

        reason.value = '';

        // The time just booked disappears from the list
        return loadSlots(false);
      })
      .catch(function (error) {
        if (error.message === 'Session ended') return;

        showError(errorText(error));

        // Someone else took the time: show what is still free
        if (error.status === 409) {
          return loadSlots(false);
        }
      })
      .then(function () {
        setSaving(false);
      });

  });

  /* ===== Close success dialog ===== */
  closeSuccess.addEventListener('click', function () {
    successDialog.close();
  });

  /* ===== Live refresh of the free times ===== */
  window.setInterval(function () {
    if (document.hidden || saving) return;
    if (!doctor.value || !appointmentDate.value) return;

    loadSlots(true);
  }, REFRESH_MS);

  // Refresh at once when the patient comes back to this tab
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !saving && doctor.value && appointmentDate.value) {
      loadSlots(true);
    }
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

  // Ends the real session on the server, then goes to the login page
  confirmLogout.addEventListener('click', function () {
    fetch(API.logout, { method: 'POST', credentials: 'same-origin' })
      .catch(function () { })   // leave the page even if the request fails
      .then(function () {
        window.location.replace(LOGIN_PAGE);
      });
  });

  /* ===== Initialize page ===== */
  loadPatient();
  initializeDate();

  loadDoctors().then(function () {
    return loadSlots(false);
  });

});
