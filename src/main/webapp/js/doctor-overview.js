/* =========================================================
   Unicare - Doctor Overview
   Location: src/main/webapp/js/doctor-overview.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo doctor ===== */
  const doctor = {
    fullName: 'Dr. Amina Bello',
    lastName: 'Bello',
    specialty: 'General Practitioner',
    totalPatients: 128,
    pendingRequests: 6,
    completedThisWeek: 19
  };

  /* ===== Demo appointments =====
     patientId must match the patient IDs used on the Patients page
     and in patient-profile.js (PT-0001, PT-0002, ...). */
  const appointments = [
    {
      id: 1,
      patientId: 'PT-0001',
      patient: 'Grace Okafor',
      date: '2026-12-18',
      time: '10:30',
      status: 'Confirmed'
    },
    {
      id: 2,
      patientId: 'PT-0002',
      patient: 'John Kamau',
      date: '2026-12-18',
      time: '11:15',
      status: 'Pending'
    },
    {
      id: 3,
      patientId: 'PT-0003',
      patient: 'Mary Adeyemi',
      date: '2026-12-18',
      time: '13:00',
      status: 'Pending'
    },
    {
      id: 4,
      patientId: 'PT-0004',
      patient: 'David Mwangi',
      date: '2026-12-19',
      time: '09:30',
      status: 'Confirmed'
    },
    {
      id: 5,
      patientId: 'PT-0006',
      patient: 'Peter Otieno',
      date: '2026-12-18',
      time: '15:00',
      status: 'Confirmed'
    }
  ];

  /* ===== Demo recent patients ===== */
  const recentPatients = [
    {
      name: 'Grace Okafor',
      lastVisit: '2026-12-02'
    },
    {
      name: 'Peter Otieno',
      lastVisit: '2026-11-30'
    },
    {
      name: 'Linda Achieng',
      lastVisit: '2026-11-27'
    },
    {
      name: 'Samuel Kiptoo',
      lastVisit: '2026-11-24'
    }
  ];

  // Fixed date for the design preview.
  const demoToday = '2026-12-18';

  /* ===== Page elements ===== */
  const appointmentsBody =
    document.getElementById('appointmentsBody');

  const recentPatientsList =
    document.getElementById('recentPatients');

  const feedback =
    document.getElementById('appointmentFeedback');

  const patientDialog =
    document.getElementById('patientDialog');

  const appointmentDetails =
    document.getElementById('appointmentDetails');

  const openPatientProfile =
    document.getElementById('openPatientProfile');

  /* ===== Doctor initials ===== */
  function getInitials(name) {
    return name
      .replace(/^Dr\.\s*/i, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join('');
  }

  /* ===== Render doctor identity ===== */
  function renderDoctor() {
    const initials = getInitials(doctor.fullName);

    document.getElementById('sidebarInitials')
      .textContent = initials;

    document.getElementById('headerInitials')
      .textContent = initials;

    document.getElementById('sidebarDoctorName')
      .textContent = doctor.fullName;

    document.getElementById('headerDoctorName')
      .textContent = doctor.fullName;

    document.getElementById('doctorSpecialty')
      .textContent = doctor.specialty;

    document.getElementById('welcomeTitle')
      .textContent = 'Good morning, Dr. ' + doctor.lastName;
  }

  /* ===== Format date ===== */
  function formatDate(value) {
    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /* ===== Format time ===== */
  function formatTime(value) {
    const parts = value.split(':');

    const hours = Number(parts[0]);
    const minutes = parts[1];

    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;

    return displayHours + ':' + minutes + ' ' + period;
  }

  /* ===== Summary cards ===== */
  function renderSummary() {
    const todayAppointments = appointments.filter(
      function (appointment) {
        return appointment.date === demoToday;
      }
    );

    document.getElementById('patientCount')
      .textContent = doctor.totalPatients;

    document.getElementById('todayCount')
      .textContent = todayAppointments.length;

    document.getElementById('pendingCount')
      .textContent = doctor.pendingRequests;

    document.getElementById('completedCount')
      .textContent = doctor.completedThisWeek;

    document.getElementById('welcomeSubtitle')
      .textContent =
        'You have ' + todayAppointments.length +
        (todayAppointments.length === 1
          ? ' appointment today.'
          : ' appointments today.');
  }

  /* ===== Create table cell ===== */
  function createCell(value) {
    const cell = document.createElement('td');

    cell.textContent = value;

    return cell;
  }

  /* ===== Create appointment row ===== */
  function createAppointmentRow(appointment) {
    const row = document.createElement('tr');

    row.appendChild(createCell(appointment.patient));

    row.appendChild(
      createCell(formatDate(appointment.date))
    );

    row.appendChild(
      createCell(formatTime(appointment.time))
    );

    /* Status badge */
    const statusCell = document.createElement('td');

    const badge = document.createElement('span');

    badge.className =
      'status ' + appointment.status.toLowerCase();

    badge.textContent = appointment.status;

    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    /* Action button */
    const actionCell = document.createElement('td');

    const actionBtn = document.createElement('button');

    actionBtn.type = 'button';

    if (appointment.status === 'Pending') {

      actionBtn.className = 'confirm-btn';
      actionBtn.textContent = 'Confirm';

      actionBtn.addEventListener('click', function () {
        confirmAppointment(appointment.id);
      });

    } else {

      actionBtn.className = 'action-btn';
      actionBtn.textContent = 'View';

      actionBtn.addEventListener('click', function () {
        viewAppointment(appointment.id);
      });

    }

    actionCell.appendChild(actionBtn);
    row.appendChild(actionCell);

    return row;
  }

  /* ===== Render upcoming appointments ===== */
  function renderAppointments() {
    appointmentsBody.replaceChildren();

    const upcoming = appointments
      .filter(function (appointment) {
        return appointment.date >= demoToday;
      })
      .slice(0, 4);

    if (upcoming.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');

      cell.colSpan = 5;
      cell.textContent = 'No upcoming appointments.';

      row.appendChild(cell);
      appointmentsBody.appendChild(row);

      return;
    }

    upcoming.forEach(function (appointment) {
      appointmentsBody.appendChild(
        createAppointmentRow(appointment)
      );
    });
  }

  /* ===== Confirm appointment ===== */
  function confirmAppointment(id) {
    const appointment = appointments.find(
      function (item) {
        return item.id === id;
      }
    );

    if (!appointment || appointment.status !== 'Pending') {
      return;
    }

    // Demo update for the current page.
    appointment.status = 'Confirmed';

    doctor.pendingRequests = Math.max(
      0,
      doctor.pendingRequests - 1
    );

    feedback.textContent =
      'Appointment with ' +
      appointment.patient +
      ' confirmed (demo).';

    feedback.hidden = false;

    renderSummary();
    renderAppointments();
  }

  /* ===== Create detail row ===== */
  function createDetailRow(label, value) {
    const row = document.createElement('div');

    row.className = 'detail-row';

    const title = document.createElement('dt');
    title.textContent = label;

    const description = document.createElement('dd');
    description.textContent = value;

    row.appendChild(title);
    row.appendChild(description);

    return row;
  }

  /* ===== View appointment ===== */
  function viewAppointment(id) {
    const appointment = appointments.find(
      function (item) {
        return item.id === id;
      }
    );

    if (!appointment) return;

    appointmentDetails.replaceChildren();

    appointmentDetails.appendChild(
      createDetailRow('Patient', appointment.patient)
    );

    appointmentDetails.appendChild(
      createDetailRow('Date', formatDate(appointment.date))
    );

    appointmentDetails.appendChild(
      createDetailRow('Time', formatTime(appointment.time))
    );

    appointmentDetails.appendChild(
      createDetailRow('Status', appointment.status)
    );

    // Opens THIS patient's profile (for example patient-profile.html?id=PT-0001)
    openPatientProfile.href =
      'patient-profile.html?id=' +
      encodeURIComponent(appointment.patientId);

    patientDialog.showModal();
  }

  /* ===== Close appointment dialog ===== */
  document.getElementById('closePatientDialog')
    .addEventListener('click', function () {
      patientDialog.close();
    });

  /* ===== Render recent patients ===== */
  function renderRecentPatients() {
    recentPatientsList.replaceChildren();

    recentPatients.forEach(function (patient) {

      const row = document.createElement('div');
      row.className = 'recent-row';

      const name = document.createElement('span');
      name.className = 'recent-name';
      name.textContent = patient.name;

      const date = document.createElement('span');
      date.className = 'recent-date';

      const formatted = new Date(
        patient.lastVisit + 'T12:00:00'
      ).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short'
      });

      date.textContent = 'Last visit ' + formatted;

      row.appendChild(name);
      row.appendChild(date);

      recentPatientsList.appendChild(row);

    });
  }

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
    // Preview navigation.
    window.location.href = '../login.html';
  });

  /* ===== Initialize dashboard ===== */
  renderDoctor();
  renderSummary();
  renderAppointments();
  renderRecentPatients();

});
