/* =========================================================
   Unicare - Patient Appointments
   Location: src/main/webapp/js/patient-appointments.js
   Needs: ../js/live.js loaded before this file
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Server addresses (this page lives in /patient/) ===== */
  const API = {
    me: '../api/patient/me',                       // PatientMeServlet
    appointments: '../api/patient/appointments',   // PatientAppointmentServlet
    logout: '../api/auth/logout'                   // LogoutServlet
  };

  const LOGIN_PAGE = '../login.html';
  const REFRESH_MS = 5000;   // how often the list is refreshed

  /* ===== Appointments (loaded from the database) ===== */
  let appointments = [];
  let lastSnapshot = '';     // what the table currently shows
  let loaded = false;        // true after the first successful load

  /* ===== Page elements ===== */
  const appointmentsBody =
    document.getElementById('appointmentsBody');

  const filterButtons =
    document.querySelectorAll('.filter-btn');

  const feedback =
    document.getElementById('appointmentFeedback');

  const cancelDialog =
    document.getElementById('cancelDialog');

  const cancelMessage =
    document.getElementById('cancelMessage');

  const keepAppointment =
    document.getElementById('keepAppointment');

  const confirmCancel =
    document.getElementById('confirmCancel');

  const viewDialog =
    document.getElementById('viewDialog');

  const appointmentDetails =
    document.getElementById('appointmentDetails');

  const closeView =
    document.getElementById('closeView');

  let selectedStatus = 'All';
  let selectedAppointmentId = null;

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

    Live.getJson(API.me, LOGIN_PAGE)
      .then(function (data) {
        showPatientName(data.fullName || data.name || 'Patient');
      })
      .catch(function (error) {
        if (error.message === 'Session ended') return;
        showPatientName('Patient');
      });
  }

  /* ===== Date formatting ===== */
  function formatDate(value) {
    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /* ===== Time formatting ===== */
  function formatTime(value) {
    const parts = value.split(':');

    const hours = Number(parts[0]);
    const minutes = parts[1];

    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;

    return displayHours + ':' + minutes + ' ' + period;
  }

  /* ===== Feedback ===== */
  function showFeedback(message) {
    feedback.textContent = message;
    feedback.hidden = false;
  }

  function hideFeedback() {
    feedback.textContent = '';
    feedback.hidden = true;
  }

  /* ===== Create table cell ===== */
  function createCell(value) {
    const cell = document.createElement('td');

    cell.textContent = value;

    return cell;
  }

  /* ===== Create status badge ===== */
  function createStatusBadge(status) {
    const badge = document.createElement('span');

    badge.className = 'status ' + status.toLowerCase();
    badge.textContent = status;

    return badge;
  }

  /* ===== One message row (loading, empty, error) ===== */
  function showTableMessage(message) {
    appointmentsBody.replaceChildren();

    const row = document.createElement('tr');
    const cell = document.createElement('td');

    cell.colSpan = 7;
    cell.className = 'empty-row';
    cell.textContent = message;

    row.appendChild(cell);
    appointmentsBody.appendChild(row);
  }

  /* ===== Filter appointments ===== */
  function getFilteredAppointments() {
    if (selectedStatus === 'All') {
      return appointments;
    }

    return appointments.filter(function (appointment) {
      return appointment.status === selectedStatus;
    });
  }

  /* ===== Create appointment row ===== */
  function createAppointmentRow(appointment) {
    const row = document.createElement('tr');

    row.appendChild(createCell(appointment.doctor));

    row.appendChild(
      createCell(appointment.specialization)
    );

    row.appendChild(
      createCell(formatDate(appointment.date))
    );

    row.appendChild(
      createCell(formatTime(appointment.time))
    );

    row.appendChild(createCell(appointment.reason));

    /* Status */
    const statusCell = document.createElement('td');

    statusCell.appendChild(
      createStatusBadge(appointment.status)
    );

    row.appendChild(statusCell);

    /* Action */
    const actionCell = document.createElement('td');

    if (
      appointment.status === 'Pending' ||
      appointment.status === 'Confirmed'
    ) {
      const cancelBtn = document.createElement('button');

      cancelBtn.type = 'button';
      cancelBtn.className = 'action-btn cancel';
      cancelBtn.textContent = 'Cancel';

      cancelBtn.addEventListener('click', function () {
        openCancelDialog(appointment.id);
      });

      actionCell.appendChild(cancelBtn);

    } else if (appointment.status === 'Completed') {
      const viewBtn = document.createElement('button');

      viewBtn.type = 'button';
      viewBtn.className = 'action-btn';
      viewBtn.textContent = 'View';

      viewBtn.addEventListener('click', function () {
        openViewDialog(appointment.id);
      });

      actionCell.appendChild(viewBtn);

    } else {
      actionCell.textContent = '—';
    }

    row.appendChild(actionCell);

    return row;
  }

  /* ===== Render appointment table ===== */
  function renderAppointments() {
    const filtered = getFilteredAppointments();

    if (filtered.length === 0) {
      showTableMessage(
        appointments.length === 0
          ? 'You have no appointments yet. Use Book Appointment to request one.'
          : 'No appointments found for this status.'
      );

      return;
    }

    appointmentsBody.replaceChildren();

    filtered.forEach(function (appointment) {
      appointmentsBody.appendChild(
        createAppointmentRow(appointment)
      );
    });
  }

  /* =========================================================
     Loading from the server (refreshed by live.js)
     ========================================================= */
  function loadAppointments() {
    return Live.getJson(API.appointments, LOGIN_PAGE)
      .then(function (data) {
        const snapshot = JSON.stringify(data.appointments);

        loaded = true;

        // Nothing changed: leave the table alone
        if (snapshot === lastSnapshot) return;

        lastSnapshot = snapshot;
        appointments = data.appointments;

        renderAppointments();
      });
  }

  // The task live.js repeats
  function refresh() {
    return loadAppointments().catch(function (error) {
      if (error.message === 'Session ended') throw error;

      // Only the very first load shows an error in the table;
      // later failed refreshes stay quiet and try again.
      if (!loaded) {
        showTableMessage(
          'Could not load your appointments. Please refresh the page.'
        );
      }

      throw error;
    });
  }

  /* ===== Filter button behaviour ===== */
  filterButtons.forEach(function (button) {

    button.addEventListener('click', function () {

      selectedStatus = button.dataset.status;

      filterButtons.forEach(function (item) {
        item.classList.remove('active');
        item.setAttribute('aria-pressed', 'false');
      });

      button.classList.add('active');
      button.setAttribute('aria-pressed', 'true');

      hideFeedback();

      if (loaded) {
        renderAppointments();
      }

    });

  });

  /* ===== Open cancellation dialog ===== */
  function openCancelDialog(id) {
    const appointment = appointments.find(function (item) {
      return item.id === id;
    });

    if (!appointment) return;

    selectedAppointmentId = id;

    cancelMessage.textContent =
      'Are you sure you want to cancel your appointment with ' +
      appointment.doctor + ' on ' +
      formatDate(appointment.date) + '?';

    cancelDialog.showModal();
  }

  /* ===== Keep appointment ===== */
  keepAppointment.addEventListener('click', function () {
    selectedAppointmentId = null;
    cancelDialog.close();
  });

  /* ===== Confirm cancellation (saved in the database) ===== */
  confirmCancel.addEventListener('click', function () {
    const id = selectedAppointmentId;

    if (id === null) return;

    confirmCancel.disabled = true;

    fetch(API.appointments, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ action: 'cancel', id: id })
    })
      .then(function (response) {
        return response.json()
          .catch(function () { return {}; })
          .then(function (data) {

            const sessionEnded =
              response.status === 401 ||
              (response.status === 403 &&
               data.message === 'Authentication required.');

            if (sessionEnded) {
              window.location.replace(LOGIN_PAGE);
              throw new Error('Session ended');
            }

            if (!response.ok || data.success === false) {
              throw new Error(
                data.message || 'Something went wrong. Please try again.'
              );
            }

            showFeedback('Appointment cancelled successfully.');
          });
      })
      .catch(function (error) {
        if (error.message === 'Session ended') return;

        showFeedback(
          error instanceof TypeError
            ? 'Could not reach the server. Please try again.'
            : error.message
        );
      })
      .then(function () {
        confirmCancel.disabled = false;
        selectedAppointmentId = null;
        cancelDialog.close();

        // Show the real state right away (a failed cancel may mean the
        // doctor changed the appointment first)
        return loadAppointments().catch(function () { });
      });
  });

  cancelDialog.addEventListener('close', function () {
    selectedAppointmentId = null;
  });

  /* ===== View completed appointment ===== */
  function openViewDialog(id) {
    const appointment = appointments.find(function (item) {
      return item.id === id;
    });

    if (!appointment) return;

    appointmentDetails.replaceChildren();

    const details = [
      {
        label: 'Doctor',
        value: appointment.doctor
      },
      {
        label: 'Specialization',
        value: appointment.specialization
      },
      {
        label: 'Date',
        value: formatDate(appointment.date)
      },
      {
        label: 'Time',
        value: formatTime(appointment.time)
      },
      {
        label: 'Reason',
        value: appointment.reason
      },
      {
        label: 'Status',
        value: appointment.status
      }
    ];

    details.forEach(function (detail) {
      const row = document.createElement('div');
      row.className = 'detail-row';

      const label = document.createElement('dt');
      label.textContent = detail.label;

      const value = document.createElement('dd');
      value.textContent = detail.value;

      row.appendChild(label);
      row.appendChild(value);

      appointmentDetails.appendChild(row);
    });

    viewDialog.showModal();
  }

  /* ===== Close view dialog ===== */
  closeView.addEventListener('click', function () {
    viewDialog.close();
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

  showTableMessage('Loading your appointments...');

  // live.js runs refresh now, then again every few seconds
  Live.every(refresh, REFRESH_MS);

});
