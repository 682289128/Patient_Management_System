/* Unicare - Patient Overview
   Location: src/main/webapp/js/patient-overview.js
*/

document.addEventListener('DOMContentLoaded', function () {

  const upcomingCount = document.getElementById('upcomingCount');
  const completedCount = document.getElementById('completedCount');
  const recordsCount = document.getElementById('recordsCount');

  const appointmentsBody =
    document.getElementById('appointmentsBody');

  const nextDoctor = document.getElementById('nextDoctor');
  const nextDate = document.getElementById('nextDate');
  const nextReason = document.getElementById('nextReason');

  /* ===== Format appointment date ===== */
  function formatDateTime(value) {

    const date = new Date(value);

    return {
      date: date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),

      time: date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),

      full: date.toLocaleString('en-GB', {
        weekday: 'long',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    };
  }

  /* ===== Appointment table message ===== */
  function showTableMessage(message) {

    appointmentsBody.replaceChildren();

    const row = document.createElement('tr');
    const cell = document.createElement('td');

    cell.colSpan = 4;
    cell.textContent = message;

    row.appendChild(cell);
    appointmentsBody.appendChild(row);
  }

  /* ===== Display next appointment ===== */
  function renderNextAppointment(appointment) {

    if (!appointment) {

      nextDoctor.textContent = 'No upcoming appointment';
      nextDate.textContent = 'Book an appointment to get started.';
      nextReason.textContent = '';

      showTableMessage('No upcoming appointments.');

      return;
    }

    const formatted =
      formatDateTime(appointment.appointmentDatetime);

    nextDoctor.textContent = appointment.doctorName;
    nextDate.textContent = formatted.full;
    nextReason.textContent = appointment.reason || '';

    appointmentsBody.replaceChildren();

    const row = document.createElement('tr');

    const values = [
      appointment.doctorName,
      formatted.date,
      formatted.time
    ];

    values.forEach(function (value) {

      const cell = document.createElement('td');
      cell.textContent = value;

      row.appendChild(cell);
    });

    const statusCell = document.createElement('td');
    const badge = document.createElement('span');

    const status = appointment.status.toLowerCase();

    badge.className = 'status ' + status;
    badge.textContent =
      status.charAt(0).toUpperCase() + status.slice(1);

    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    appointmentsBody.appendChild(row);
  }

  /* ===== Load dashboard from Java ===== */
  async function loadOverview() {

    upcomingCount.textContent = '...';
    completedCount.textContent = '...';
    recordsCount.textContent = '...';

    showTableMessage('Loading appointments...');

    nextDoctor.textContent = 'Loading...';
    nextDate.textContent = '';
    nextReason.textContent = '';

    try {

      const response = await fetch('../api/patient/overview');

      if (!response.ok) {
        throw new Error('Overview request failed.');
      }

      const data = await response.json();

      upcomingCount.textContent = data.upcomingCount;
      completedCount.textContent = data.completedCount;
      recordsCount.textContent = data.recordsCount;

      renderNextAppointment(data.nextAppointment);

    } catch (error) {

      upcomingCount.textContent = '—';
      completedCount.textContent = '—';
      recordsCount.textContent = '—';

      nextDoctor.textContent = 'Unavailable';
      nextDate.textContent = 'Could not load appointment data.';
      nextReason.textContent = '';

      showTableMessage('Could not load dashboard data.');

      console.error('Overview loading failed:', error);
    }
  }

  /* ===== Patient identity ===== */
  // The overview response does not include a patient name yet.
  document.getElementById('welcomeTitle').textContent =
    'Welcome back';

  document.getElementById('patientName').textContent =
    'Patient';

  document.getElementById('patientInitials').textContent =
    'P';

  /* ===== Logout dialog preview ===== */
  const logoutBtn = document.getElementById('logoutBtn');
  const logoutDialog = document.getElementById('logoutDialog');

  document.getElementById('cancelLogout')
    .addEventListener('click', function () {
      logoutDialog.close();
    });

  logoutBtn.addEventListener('click', function () {
    logoutDialog.showModal();
  });

  // The existing preview redirect remains separate from real logout.

  /* ===== Initialize ===== */
  loadOverview();

});   