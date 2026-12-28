/* Unicare - Patient Overview
   Location: src/main/webapp/js/patient-overview.js
*/

document.addEventListener('DOMContentLoaded', function () {

  const LOGIN_PAGE = '../login.html';
  const REFRESH_MS = 5000;               // how often the page checks for new data

  const upcomingCount = document.getElementById('upcomingCount');
  const completedCount = document.getElementById('completedCount');
  const recordsCount = document.getElementById('recordsCount');

  const appointmentsBody =
    document.getElementById('appointmentsBody');

  const nextDoctor = document.getElementById('nextDoctor');
  const nextDate = document.getElementById('nextDate');
  const nextReason = document.getElementById('nextReason');

  let lastSnapshot = null;               // the data last drawn (used to skip redraws when nothing changed)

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
    return;
  }

  const formatted =
    formatDateTime(appointment.appointmentDatetime);

  nextDoctor.textContent = appointment.doctorName;
  nextDate.textContent = formatted.full;
  nextReason.textContent = appointment.reason || '';
}

/* ===== Display all upcoming appointments ===== */
function renderAppointments(appointments) {

  appointmentsBody.replaceChildren();

  if (!appointments || appointments.length === 0) {
    showTableMessage('No upcoming appointments.');
    return;
  }

  appointments.forEach(function (appointment) {

    const formatted =
      formatDateTime(appointment.appointmentDatetime);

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

  });
}

  /* ===== Live dashboard: loads now, then every few seconds ===== */
  async function refreshOverview() {

    try {

      const data = await Live.getJson('../api/patient/overview', LOGIN_PAGE);

      const snapshot = JSON.stringify(data);
      if (snapshot === lastSnapshot) {
        return;                          // nothing changed, leave the screen alone
      }
      lastSnapshot = snapshot;

      upcomingCount.textContent = data.upcomingCount;
      completedCount.textContent = data.completedCount;
      recordsCount.textContent = data.recordsCount;

      renderNextAppointment(data.nextAppointment);

renderAppointments(data.upcomingAppointments);

    } catch (error) {

      if (error.message === 'Session ended') return;

      console.error('Overview loading failed:', error);

      // Show an error only if nothing has been drawn yet.
      // Later failures keep what is already on screen.
      if (lastSnapshot === null) {

        upcomingCount.textContent = '—';
        completedCount.textContent = '—';
        recordsCount.textContent = '—';

        nextDoctor.textContent = 'Unavailable';
        nextDate.textContent = 'Could not load appointment data.';
        nextReason.textContent = '';

        showTableMessage('Could not load dashboard data.');
      }
    }
  }

  /* ===== Patient identity and welcome message ===== */
  function getInitials(name) {
    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); })
      .join('');
  }

  function showWelcomeCard(firstName) {

    const card = document.createElement('div');
    card.className = 'welcome-card';
    card.setAttribute('role', 'status');

    const title = document.createElement('h2');
    title.textContent = 'Welcome to Unicare, ' + firstName + '!';

    const text = document.createElement('p');
    text.textContent =
      'Your account is ready. Here you can book appointments, keep your ' +
      'profile up to date, and view your medical records. A good first ' +
      'step is to book your first appointment.';

    const actions = document.createElement('div');
    actions.className = 'welcome-actions';

    const bookLink = document.createElement('a');
    bookLink.className = 'welcome-btn';
    bookLink.href = 'book-appointment.html';
    bookLink.textContent = 'Book my first appointment';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'welcome-btn ghost';
    closeBtn.textContent = 'Maybe later';

    function removeCard() {
      if (!card.parentNode || card.classList.contains('leaving')) return;
      card.classList.add('leaving');                  // plays the fade-out animation
      setTimeout(function () {
        if (card.parentNode) card.parentNode.removeChild(card);
      }, 300);
    }

    closeBtn.addEventListener('click', removeCard);
    setTimeout(removeCard, 20000);       // it also goes away by itself

    actions.appendChild(bookLink);
    actions.appendChild(closeBtn);

    card.appendChild(title);
    card.appendChild(text);
    card.appendChild(actions);

    document.body.appendChild(card);
  }

  function showIdentity(me) {

    const fullName = me.fullName || 'Patient';
    const firstName = fullName.trim().split(/\s+/)[0];

    document.getElementById('patientName').textContent = fullName;
    document.getElementById('patientInitials').textContent = getInitials(fullName);

    document.getElementById('welcomeTitle').textContent =
      firstName + (me.isNewAccount ? ', welcome to Unicare' : ', welcome back');

    if (me.isNewAccount) {
      showWelcomeCard(firstName);
    }
  }

  // Asked once when the page opens (GET /api/patient/me).
  // The server tells us only once that this is a brand-new account.
  Live.getJson('../api/patient/me', LOGIN_PAGE)
    .then(showIdentity)
    .catch(function (error) {
      if (error.message === 'Session ended') return;
      document.getElementById('welcomeTitle').textContent = 'Welcome back';
      console.error('Could not load patient identity:', error);
    });

  /* ===== Logout ===== */
  const logoutBtn = document.getElementById('logoutBtn');
  const logoutDialog = document.getElementById('logoutDialog');
  const confirmLogout = document.getElementById('confirmLogout');

  logoutBtn.addEventListener('click', function () {
    logoutDialog.showModal();
  });

  document.getElementById('cancelLogout')
    .addEventListener('click', function () {
      logoutDialog.close();
    });

  if (confirmLogout) {
    // Ends the session on the server (POST /api/auth/logout), then goes to the login page
    confirmLogout.addEventListener('click', function () {
      confirmLogout.disabled = true;
      fetch('../api/auth/logout', { method: 'POST', credentials: 'same-origin' })
        .catch(function () { })             // leave the page even if the request fails
        .then(function () { window.location.replace(LOGIN_PAGE); });
    });
  }

  /* ===== Start live updates ===== */
  Live.every(refreshOverview, REFRESH_MS);

});