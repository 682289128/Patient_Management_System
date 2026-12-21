/* =========================================================
   Unicare - Doctor Appointments
   Location: src/main/webapp/js/doctor-appointments.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo appointments ===== */
  const appointments = [
    {
      id: 1,
      patient: 'Grace Okafor',
      date: '2026-12-18',
      time: '10:30',
      reason: 'Routine check-up',
      status: 'Confirmed'
    },
    {
      id: 2,
      patient: 'John Kamau',
      date: '2026-12-18',
      time: '11:15',
      reason: 'Chest discomfort',
      status: 'Pending'
    },
    {
      id: 3,
      patient: 'Mary Adeyemi',
      date: '2026-12-18',
      time: '13:00',
      reason: 'Skin rash',
      status: 'Pending'
    },
    {
      id: 4,
      patient: 'David Mwangi',
      date: '2026-12-19',
      time: '09:30',
      reason: 'Back pain',
      status: 'Confirmed'
    },
    {
      id: 5,
      patient: 'Linda Achieng',
      date: '2026-12-17',
      time: '14:00',
      reason: 'Migraine follow-up',
      status: 'Completed'
    },
    {
      id: 6,
      patient: 'Peter Otieno',
      date: '2026-12-15',
      time: '16:00',
      reason: 'Blood pressure review',
      status: 'Cancelled'
    },
    {
      id: 7,
      patient: 'Samuel Kiptoo',
      date: '2026-12-12',
      time: '10:00',
      reason: 'Fever and cough',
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

  const actionDialog =
    document.getElementById('actionDialog');

  const actionTitle =
    document.getElementById('actionTitle');

  const actionMessage =
    document.getElementById('actionMessage');

  const confirmAction =
    document.getElementById('confirmAction');

  const viewDialog =
    document.getElementById('viewDialog');

  const appointmentDetails =
    document.getElementById('appointmentDetails');

  const newAppointmentDialog =
    document.getElementById('newAppointmentDialog');

  const newAppointmentForm =
    document.getElementById('newAppointmentForm');

  const newAppointmentError =
    document.getElementById('newAppointmentError');

  let selectedStatus = 'All';
  let selectedAppointmentId = null;
  let selectedAction = null;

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

  /* ===== Create table cell ===== */
  function createCell(value, className) {
    const cell = document.createElement('td');

    cell.textContent = value;

    if (className) {
      cell.className = className;
    }

    return cell;
  }

  /* ===== Status badge ===== */
  function createStatusBadge(status) {
    const badge = document.createElement('span');

    badge.className =
      'status ' + status.toLowerCase();

    badge.textContent = status;

    return badge;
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

  /* ===== Create action button ===== */
  function createActionButton(
    label,
    className,
    appointmentId,
    action
  ) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = className;
    button.textContent = label;

    button.addEventListener('click', function () {

      if (action === 'View') {
        viewAppointment(appointmentId);
      } else {
        openActionDialog(appointmentId, action);
      }

    });

    return button;
  }

  /* ===== Create appointment row ===== */
  function createAppointmentRow(appointment) {
    const row = document.createElement('tr');

    row.appendChild(
      createCell(appointment.patient, 'patient-name')
    );

    row.appendChild(
      createCell(formatDate(appointment.date))
    );

    row.appendChild(
      createCell(formatTime(appointment.time))
    );

    row.appendChild(
      createCell(appointment.reason)
    );

    /* Status */
    const statusCell = document.createElement('td');

    statusCell.appendChild(
      createStatusBadge(appointment.status)
    );

    row.appendChild(statusCell);

    /* Actions */
    const actionCell = document.createElement('td');

    const actions = document.createElement('div');
    actions.className = 'row-actions';

    if (appointment.status === 'Pending') {

      actions.appendChild(
        createActionButton(
          'Confirm',
          'primary-btn',
          appointment.id,
          'Confirm'
        )
      );

      actions.appendChild(
        createActionButton(
          'Cancel',
          'cancel-btn',
          appointment.id,
          'Cancel'
        )
      );

    } else if (appointment.status === 'Confirmed') {

      actions.appendChild(
        createActionButton(
          'Complete',
          'primary-btn',
          appointment.id,
          'Complete'
        )
      );

      actions.appendChild(
        createActionButton(
          'Cancel',
          'cancel-btn',
          appointment.id,
          'Cancel'
        )
      );

    } else if (appointment.status === 'Completed') {

      actions.appendChild(
        createActionButton(
          'View',
          'view-btn',
          appointment.id,
          'View'
        )
      );

    } else {

      actions.textContent = '—';

    }

    actionCell.appendChild(actions);
    row.appendChild(actionCell);

    return row;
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

  /* ===== Render appointment table ===== */
  function renderAppointments() {
    appointmentsBody.replaceChildren();

    const filtered = getFilteredAppointments();

    if (filtered.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');

      cell.colSpan = 6;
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

  /* ===== Filter buttons ===== */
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

  /* ===== Open action confirmation ===== */
  function openActionDialog(id, action) {
    const appointment = appointments.find(function (item) {
      return item.id === id;
    });

    if (!appointment) return;

    selectedAppointmentId = id;
    selectedAction = action;

    actionTitle.textContent =
      action + ' Appointment';

    actionMessage.textContent =
      'Are you sure you want to ' +
      action.toLowerCase() +
      ' the appointment with ' +
      appointment.patient + '?';

    confirmAction.textContent =
      action + ' Appointment';

    confirmAction.className =
      action === 'Cancel' ? 'cancel-btn' : 'primary-btn';

    actionDialog.showModal();
  }

  /* ===== Close action dialog ===== */
  document.getElementById('closeAction')
    .addEventListener('click', function () {
      actionDialog.close();
    });

  actionDialog.addEventListener('close', function () {
    selectedAppointmentId = null;
    selectedAction = null;
  });

  /* ===== Update appointment ===== */
  confirmAction.addEventListener('click', function () {

    const appointment = appointments.find(function (item) {
      return item.id === selectedAppointmentId;
    });

    if (!appointment) return;

    const statusChanges = {
      Confirm: 'Confirmed',
      Complete: 'Completed',
      Cancel: 'Cancelled'
    };

    const newStatus = statusChanges[selectedAction];

    if (!newStatus) return;

    // Demo update for the current page.
    appointment.status = newStatus;

    showFeedback(
      'Appointment with ' +
      appointment.patient +
      ' marked as ' +
      newStatus.toLowerCase() +
      ' (demo).'
    );

    actionDialog.close();

    renderAppointments();

  });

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
    const appointment = appointments.find(function (item) {
      return item.id === id;
    });

    if (!appointment) return;

    appointmentDetails.replaceChildren();

    const details = [
      ['Patient', appointment.patient],
      ['Date', formatDate(appointment.date)],
      ['Time', formatTime(appointment.time)],
      ['Reason', appointment.reason],
      ['Status', appointment.status]
    ];

    details.forEach(function (detail) {
      appointmentDetails.appendChild(
        createDetailRow(detail[0], detail[1])
      );
    });

    viewDialog.showModal();
  }

  /* ===== Close View dialog ===== */
  document.getElementById('closeView')
    .addEventListener('click', function () {
      viewDialog.close();
    });

  /* ===== New appointment ===== */
  document.getElementById('newAppointmentBtn')
    .addEventListener('click', function () {

      newAppointmentForm.reset();

      newAppointmentError.hidden = true;

      newAppointmentDialog.showModal();

    });

  /* ===== Close new appointment ===== */
  document.getElementById('closeNewAppointment')
    .addEventListener('click', function () {
      newAppointmentDialog.close();
    });

  /* ===== Create new appointment ===== */
  newAppointmentForm.addEventListener('submit', function (event) {

    event.preventDefault();

    newAppointmentError.hidden = true;

    const patient =
      document.getElementById('newPatient').value;

    const date =
      document.getElementById('newDate').value;

    const time =
      document.getElementById('newTime').value;

    const reason =
      document.getElementById('newReason').value.trim();

    if (!patient || !date || !time || !reason) {

      newAppointmentError.textContent =
        'Please complete all appointment details.';

      newAppointmentError.hidden = false;

      return;
    }

    // Check for overlapping start times in the demo list.
    const timeTaken = appointments.some(function (item) {
      return (
        item.date === date &&
        item.time === time &&
        item.status !== 'Cancelled'
      );
    });

    if (timeTaken) {

      newAppointmentError.textContent =
        'This time is already booked. Select another time.';

      newAppointmentError.hidden = false;

      return;
    }

    const nextId = Math.max(
      0,
      ...appointments.map(function (item) {
        return item.id;
      })
    ) + 1;

    appointments.push({
      id: nextId,
      patient: patient,
      date: date,
      time: time,
      reason: reason,
      status: 'Confirmed'
    });

    /* Return to All so the new appointment is visible */
    selectedStatus = 'All';

    filterButtons.forEach(function (button) {
      const isActive = button.dataset.status === 'All';

      button.classList.toggle('active', isActive);

      button.setAttribute(
        'aria-pressed',
        String(isActive)
      );
    });

    newAppointmentDialog.close();

    showFeedback(
      'New appointment created for ' + patient + ' (demo).'
    );

    renderAppointments();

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

  /* ===== Initialize page ===== */
  renderAppointments();

});