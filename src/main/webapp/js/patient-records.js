/* =========================================================
   Unicare - Patient Medical Records
   Location: src/main/webapp/js/patient-records.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Backend endpoints ===== */

  const API = '../api/patient/records';
  const PROFILE_API = '../api/patient/profile';

  /* ===== Patient and records ===== */

  let patient = {};
  let records = [];

  /* ===== Page elements ===== */

  const recordsBody =
    document.getElementById('recordsBody');

  const recordsFeedback =
    document.getElementById('recordsFeedback');

  const recordDialog =
    document.getElementById('recordDialog');

  const recordDetails =
    document.getElementById('recordDetails');

  const recordNotes =
    document.getElementById('recordNotes');

  const recordNextSteps =
    document.getElementById('recordNextSteps');

  const closeRecord =
    document.getElementById('closeRecord');

  /* ===== Backend request ===== */

  async function requestData(url, options = {}) {

    const response = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...options
    });

    if (response.status === 401 ||
        response.status === 403) {

      window.location.href = '../login.html';

      throw new Error('Please log in again.');
    }

    const data = await response.json();

    if (!response.ok || !data.success) {

      throw new Error(
        data.message || 'Something went wrong.'
      );
    }

    return data;
  }

  /* ===== Feedback ===== */

  function showFeedback(message, isError = false) {

    recordsFeedback.textContent = message;
    recordsFeedback.hidden = false;

    recordsFeedback.classList.toggle(
      'error', isError
    );

    recordsFeedback.classList.toggle(
      'success', !isError
    );
  }

  function hideFeedback() {

    recordsFeedback.hidden = true;
    recordsFeedback.textContent = '';
  }

  /* ===== Patient initials ===== */

  function getInitials(name) {

    return (name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join('') || '--';
  }

  /* ===== Patient header ===== */

  function renderPatient() {

    document.getElementById('patientName')
      .textContent = patient.fullName || 'Patient';

    document.getElementById('patientInitials')
      .textContent = getInitials(patient.fullName);
  }

  /* ===== Format date ===== */

  function formatDate(value) {

    if (!value) return 'Not provided';

    const datePart = String(value).substring(0, 10);

    const date = new Date(datePart + 'T12:00:00');

    if (Number.isNaN(date.getTime())) {
      return 'Not provided';
    }

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /* ===== Sort records ===== */

  function getSortedRecords() {

    return records.slice().sort(function (a, b) {

      const dateOrder =
        String(b.date).localeCompare(String(a.date));

      return dateOrder || b.id - a.id;
    });
  }

  /* ===== Short notes for table ===== */

  function getShortNotes(notes) {

    if (!notes) return 'No notes';

    const cleanNotes = notes.replace(/\s+/g, ' ').trim();

    if (cleanNotes.length <= 65) {
      return cleanNotes;
    }

    return cleanNotes.substring(0, 65) + '…';
  }

  /* ===== Create table cell ===== */

  function createCell(value) {

    const cell = document.createElement('td');

    cell.textContent = value || '—';

    return cell;
  }

  /* ===== Create record row ===== */

  function createRecordRow(record, index) {

    const row = document.createElement('tr');

    row.style.setProperty('--row-index', index);

    row.appendChild(
      createCell(formatDate(record.date))
    );

    row.appendChild(
      createCell(record.doctor)
    );

    row.appendChild(
      createCell(record.diagnosis)
    );

    row.appendChild(
      createCell(getShortNotes(record.notes))
    );

    /* View button */

    const actionCell = document.createElement('td');

    const viewBtn = document.createElement('button');

    viewBtn.type = 'button';
    viewBtn.className = 'view-btn';
    viewBtn.textContent = 'View';

    viewBtn.setAttribute(
      'aria-label',
      'View consultation from ' + formatDate(record.date)
    );

    viewBtn.addEventListener('click', function () {
      openRecord(record.id);
    });

    actionCell.appendChild(viewBtn);
    row.appendChild(actionCell);

    return row;
  }

  /* ===== Empty or loading table ===== */

  function showTableMessage(message) {

    recordsBody.replaceChildren();

    const row = document.createElement('tr');
    const cell = document.createElement('td');

    cell.colSpan = 5;
    cell.className = 'empty-row';
    cell.textContent = message;

    row.appendChild(cell);
    recordsBody.appendChild(row);
  }

  /* ===== Render records table ===== */

  function renderRecords() {

    recordsBody.replaceChildren();

    const sortedRecords = getSortedRecords();

    if (sortedRecords.length === 0) {

      showTableMessage(
        'No consultation records available yet.'
      );

      return;
    }

    sortedRecords.forEach(function (record, index) {

      recordsBody.appendChild(
        createRecordRow(record, index)
      );
    });
  }

  /* ===== Latest consultation ===== */

  function renderLatestConsultation() {

    const sortedRecords = getSortedRecords();

    const latestDate =
      document.getElementById('latestDate');

    const latestDoctor =
      document.getElementById('latestDoctor');

    const latestDiagnosis =
      document.getElementById('latestDiagnosis');

    const latestNotes =
      document.getElementById('latestNotes');

    if (sortedRecords.length === 0) {

      latestDate.textContent = '—';
      latestDoctor.textContent = '—';
      latestDiagnosis.textContent = '—';

      latestNotes.textContent =
        'No consultation notes available yet.';

      return;
    }

    const latest = sortedRecords[0];

    latestDate.textContent =
      formatDate(latest.date);

    latestDoctor.textContent =
      latest.doctor || 'Not provided';

    latestDiagnosis.textContent =
      latest.diagnosis || 'Not provided';

    latestNotes.textContent =
      latest.notes || 'No additional notes.';
  }

  /* ===== Create detail row ===== */

  function createDetailRow(label, value) {

    const row = document.createElement('div');
    row.className = 'detail-row';

    const title = document.createElement('dt');
    title.textContent = label;

    const description = document.createElement('dd');
    description.textContent = value || 'Not provided';

    row.appendChild(title);
    row.appendChild(description);

    return row;
  }

  /* ===== Open consultation record ===== */

  function openRecord(id) {

    const record = records.find(function (item) {
      return item.id === id;
    });

    if (!record) return;

    recordDetails.replaceChildren();
    recordNextSteps.replaceChildren();

    recordDetails.appendChild(
      createDetailRow('Date', formatDate(record.date))
    );

    recordDetails.appendChild(
      createDetailRow('Doctor', record.doctor)
    );

    recordDetails.appendChild(
      createDetailRow('Diagnosis', record.diagnosis)
    );

    recordDetails.appendChild(
      createDetailRow(
        'Follow-up date',
        record.followUpDate
          ? formatDate(record.followUpDate)
          : 'Not scheduled'
      )
    );

    recordNotes.textContent =
      record.notes || 'No additional notes.';

    /* Next steps */

    const steps = (record.nextSteps || '')
      .split(/\r?\n/)
      .map(function (step) {
        return step.trim();
      })
      .filter(Boolean);

    if (steps.length === 0) {

      const item = document.createElement('li');

      item.textContent = 'No next steps provided.';

      recordNextSteps.appendChild(item);

    } else {

      steps.forEach(function (step) {

        const item = document.createElement('li');

        item.textContent = step;

        recordNextSteps.appendChild(item);
      });
    }

    recordDialog.showModal();
  }

  /* ===== Close record ===== */

  closeRecord.addEventListener('click', function () {
    recordDialog.close();
  });

  /* ===== Load records from MySQL ===== */

  async function loadRecords() {

    hideFeedback();

    showTableMessage('Loading medical records...');

    try {

      const data = await requestData(API);

      patient = data.patient;
      records = data.records || [];

      renderPatient();
      renderRecords();
      renderLatestConsultation();

    } catch (err) {

      showTableMessage(
        'Unable to load medical records.'
      );

      showFeedback(err.message, true);

      document.getElementById('patientName')
        .textContent = 'Patient';

      document.getElementById('patientInitials')
        .textContent = '--';

      document.getElementById('latestNotes')
        .textContent = 'Consultation unavailable.';
    }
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

  confirmLogout.addEventListener('click', async function () {

    confirmLogout.disabled = true;
    cancelLogout.disabled = true;

    confirmLogout.textContent = 'Logging out...';

    try {

      const body = new URLSearchParams();

      body.set('action', 'logout');

      await requestData(PROFILE_API, {
        method: 'POST',
        body: body
      });

      window.location.href = '../login.html';

    } catch (err) {

      logoutDialog.close();

      showFeedback(
        'Logout failed. Please try again.',
        true
      );

    } finally {

      confirmLogout.disabled = false;
      cancelLogout.disabled = false;

      confirmLogout.textContent = 'Logout';
    }
  });

  /* ===== Initialize page ===== */

  loadRecords();

});