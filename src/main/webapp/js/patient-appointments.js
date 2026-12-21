/* =========================================================
   Unicare - Patient Appointments
   Location: src/main/webapp/js/patient-appointments.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo patient ===== */
  const patient = {
    fullName: 'Grace Okafor'
  };

  /* ===== Demo appointments ===== */
  const appointments = [
    {
      id: 1,
      doctor: 'Dr. Amina Bello',
      specialization: 'General Practice',
      date: '2026-12-18',
      time: '10:30',
      reason: 'Routine check-up',
      status: 'Confirmed'
    },
    {
      id: 2,
      doctor: 'Dr. Samuel Mensah',
      specialization: 'Cardiology',
      date: '2026-12-22',
      time: '14:00',
      reason: 'Chest discomfort',
      status: 'Pending'
    },
    {
      id: 3,
      doctor: 'Dr. Amina Bello',
      specialization: 'General Practice',
      date: '2026-12-02',
      time: '09:00',
      reason: 'Fever and cough',
      status: 'Completed'
    },
    {
      id: 4,
      doctor: 'Dr. Peter Njoroge',
      specialization: 'Dermatology',
      date: '2026-11-25',
      time: '11:15',
      reason: 'Skin rash',
      status: 'Cancelled'
    },
    {
      id: 5,
      doctor: 'Dr. Samuel Mensah',
      specialization: 'Cardiology',
      date: '2026-11-10',
      time: '15:30',
      reason: 'Blood pressure review',
      status: 'Completed'
    },
    {
      id: 6,
      doctor: 'Dr. Amina Bello',
      specialization: 'General Practice',
      date: '2026-10-28',
      time: '08:45',
      reason: 'Follow-up visit',
      status: 'Completed'
    }
  ];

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
    appointmentsBody.replaceChildren();

    const filtered = getFilteredAppointments();

    if (filtered.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');

      cell.colSpan = 7;
      cell.className = 'empty-row';

      cell.textContent =
        'No appointments found for this status.';

      row.appendChild(cell);
      appointmentsBody.appendChild(row);

      return;
    }

    filtered.forEach(function (appointment) {
      appointmentsBody.appendChild(
        createAppointmentRow(appointment)
      );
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
      renderAppointments();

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

  /* ===== Confirm cancellation ===== */
  confirmCancel.addEventListener('click', function () {
    const appointment = appointments.find(function (item) {
      return item.id === selectedAppointmentId;
    });

    if (
      appointment &&
      (
        appointment.status === 'Pending' ||
        appointment.status === 'Confirmed'
      )
    ) {
      // Demo update.
      appointment.status = 'Cancelled';

      showFeedback(
        'Appointment cancelled successfully (demo).'
      );
    }

    selectedAppointmentId = null;

    cancelDialog.close();
    renderAppointments();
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

  confirmLogout.addEventListener('click', function () {
    // Preview navigation.
    window.location.href = '../login.html';
  });

  /* ===== Initialize page ===== */
  renderPatient();
  renderAppointments();

});