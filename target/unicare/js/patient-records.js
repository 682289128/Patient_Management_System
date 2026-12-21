/* =========================================================
   Unicare - Patient Medical Records
   Location: src/main/webapp/js/patient-records.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo patient ===== */
  const patient = {
    fullName: 'Grace Okafor'
  };

  /* ===== Demo consultation records ===== */
  const records = [
    {
      id: 1,
      date: '2026-12-02',
      doctor: 'Dr. Amina Bello',
      diagnosis: 'Viral flu',
      shortNotes: 'Rest, fluids, and paracetamol',
      notes:
        'Patient presented with fever and cough for three days. ' +
        'Advised rest, plenty of fluids, and paracetamol. ' +
        'Return if symptoms persist beyond one week.',
      nextSteps: [
        'Follow the instructions shared during the visit.',
        'Return for review if symptoms persist beyond one week.'
      ]
    },
    {
      id: 2,
      date: '2026-11-10',
      doctor: 'Dr. Samuel Mensah',
      diagnosis: 'Mild hypertension',
      shortNotes: 'Reduce salt; recheck in 4 weeks',
      notes:
        'Blood pressure was reviewed during the consultation. ' +
        'The doctor documented dietary advice and requested ' +
        'a follow-up blood pressure review in four weeks.',
      nextSteps: [
        'Follow the dietary advice provided by the doctor.',
        'Attend the follow-up review in four weeks.'
      ]
    },
    {
      id: 3,
      date: '2026-10-28',
      doctor: 'Dr. Amina Bello',
      diagnosis: 'Seasonal allergy',
      shortNotes: 'Antihistamine for 7 days',
      notes:
        'Patient reported seasonal allergy symptoms. ' +
        'The doctor documented a treatment plan and advised ' +
        'the patient to return if symptoms continued.',
      nextSteps: [
        'Follow the treatment plan provided during the visit.',
        'Arrange a review if symptoms continue.'
      ]
    }
  ];

  /* ===== Page elements ===== */
  const recordsBody =
    document.getElementById('recordsBody');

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

  /* ===== Format date ===== */
  function formatDate(value) {
    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /* ===== Sort records by date ===== */
  function getSortedRecords() {
    return records.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });
  }

  /* ===== Create table cell ===== */
  function createCell(value) {
    const cell = document.createElement('td');

    cell.textContent = value;

    return cell;
  }

  /* ===== Create record row ===== */
  function createRecordRow(record) {
    const row = document.createElement('tr');

    row.appendChild(
      createCell(formatDate(record.date)
    ));

    row.appendChild(
      createCell(record.doctor)
    );

    row.appendChild(
      createCell(record.diagnosis)
    );

    row.appendChild(
      createCell(record.shortNotes)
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

  /* ===== Render records table ===== */
  function renderRecords() {
    recordsBody.replaceChildren();

    const sortedRecords = getSortedRecords();

    if (sortedRecords.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');

      cell.colSpan = 5;
      cell.className = 'empty-row';
      cell.textContent = 'No consultation records available.';

      row.appendChild(cell);
      recordsBody.appendChild(row);

      return;
    }

    sortedRecords.forEach(function (record) {
      recordsBody.appendChild(
        createRecordRow(record)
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

    latestDate.textContent = formatDate(latest.date);
    latestDoctor.textContent = latest.doctor;
    latestDiagnosis.textContent = latest.diagnosis;
    latestNotes.textContent = latest.notes;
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

    recordNotes.textContent =
      record.notes || 'No additional notes.';

    const steps = record.nextSteps || [];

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

  /* ===== Initialize page ===== */
  renderPatient();
  renderRecords();
  renderLatestConsultation();

});