/* =========================================================
   Unicare - Doctor Consultation Records
   Location: src/main/webapp/js/doctor-records.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo doctor ===== */
  const doctor = {
    fullName: 'Dr. Amina Bello',
    specialty: 'General Practitioner'
  };

  /* ===== Demo patients ===== */
  const patients = [
    {
      id: 'PT-0001',
      name: 'Grace Okafor',
      phone: '0700 123 456'
    },
    {
      id: 'PT-0002',
      name: 'John Kamau',
      phone: '0722 456 789'
    },
    {
      id: 'PT-0003',
      name: 'Mary Adeyemi',
      phone: '0733 222 111'
    },
    {
      id: 'PT-0004',
      name: 'David Mwangi',
      phone: '0744 888 123'
    },
    {
      id: 'PT-0005',
      name: 'Linda Achieng',
      phone: '0755 321 654'
    }
  ];

  /* ===== Demo consultation records ===== */
  const records = [
    {
      id: 1,
      patientId: 'PT-0001',
      date: '2026-12-02',
      diagnosis: 'Viral flu',
      notes: 'Rest, fluids, paracetamol'
    },
    {
      id: 2,
      patientId: 'PT-0002',
      date: '2026-11-30',
      diagnosis: 'Mild hypertension',
      notes: 'Reduce salt; recheck in 4 weeks'
    },
    {
      id: 3,
      patientId: 'PT-0003',
      date: '2026-11-27',
      diagnosis: 'Seasonal allergy',
      notes: 'Antihistamine for 7 days'
    },
    {
      id: 4,
      patientId: 'PT-0004',
      date: '2026-11-24',
      diagnosis: 'Lower back pain',
      notes: 'Physiotherapy referral'
    },
    {
      id: 5,
      patientId: 'PT-0005',
      date: '2026-11-18',
      diagnosis: 'Migraine',
      notes: 'Track triggers; follow up'
    }
  ];

  /* ===== Page elements ===== */
  const recordSearch =
    document.getElementById('recordSearch');

  const recordsBody =
    document.getElementById('recordsBody');

  const noteForm =
    document.getElementById('noteForm');

  const patientSelect =
    document.getElementById('patient');

  const visitDate =
    document.getElementById('visitDate');

  const diagnosis =
    document.getElementById('diagnosis');

  const notes =
    document.getElementById('notes');

  const noteError =
    document.getElementById('noteError');

  const noteSuccess =
    document.getElementById('noteSuccess');

  const recordDialog =
    document.getElementById('recordDialog');

  const recordDetails =
    document.getElementById('recordDetails');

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

  /* ===== Doctor identity ===== */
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

  /* ===== Local date ===== */
  function getLocalDateString(date) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
      .padStart(2, '0');

    const day = String(date.getDate())
      .padStart(2, '0');

    return year + '-' + month + '-' + day;
  }

  /* ===== Find patient ===== */
  function findPatient(id) {
    return patients.find(function (patient) {
      return patient.id === id;
    });
  }

  /* ===== Populate patient dropdown ===== */
  function renderPatientOptions() {
    patientSelect.replaceChildren();

    const placeholder = document.createElement('option');

    placeholder.value = '';
    placeholder.textContent = 'Select patient';

    patientSelect.appendChild(placeholder);

    patients.forEach(function (patient) {
      const option = document.createElement('option');

      option.value = patient.id;
      option.textContent = patient.name;

      patientSelect.appendChild(option);
    });

    // Match the default selection in the design.
    if (patients.length > 0) {
      patientSelect.value = patients[0].id;
    }
  }

  /* ===== Search records ===== */
  function getFilteredRecords() {
    const search = recordSearch.value
      .trim()
      .toLowerCase();

    const phoneSearch = search.replace(/\s/g, '');

    return records
      .filter(function (record) {

        const patient = findPatient(record.patientId);

        if (!patient) return false;

        if (!search) return true;

        return (
          patient.name.toLowerCase().includes(search) ||
          patient.id.toLowerCase().includes(search) ||
          patient.phone.replace(/\s/g, '')
            .includes(phoneSearch)
        );

      })
      .sort(function (a, b) {
        return b.date.localeCompare(a.date);
      });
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

  /* ===== Short note preview ===== */
  function getShortNote(value) {
    if (value.length <= 90) {
      return value;
    }

    return value.slice(0, 87) + '...';
  }

  /* ===== Create consultation row ===== */
  function createRecordRow(record) {
    const row = document.createElement('tr');

    const patient = findPatient(record.patientId);

    row.appendChild(
      createCell(formatDate(record.date), 'date-cell')
    );

    row.appendChild(
      createCell(
        patient ? patient.name : 'Unknown patient',
        'patient-name'
      )
    );

    row.appendChild(
      createCell(record.diagnosis)
    );

    row.appendChild(
      createCell(getShortNote(record.notes), 'notes-cell')
    );

    /* View button */
    const actionCell = document.createElement('td');

    const viewBtn = document.createElement('button');

    viewBtn.type = 'button';
    viewBtn.className = 'view-btn';
    viewBtn.textContent = 'View';

    viewBtn.setAttribute(
      'aria-label',
      'View consultation for ' +
      (patient ? patient.name : 'patient')
    );

    viewBtn.addEventListener('click', function () {
      viewRecord(record.id);
    });

    actionCell.appendChild(viewBtn);
    row.appendChild(actionCell);

    return row;
  }

  /* ===== Render consultation records ===== */
  function renderRecords() {
    recordsBody.replaceChildren();

    const filteredRecords = getFilteredRecords();

    if (filteredRecords.length === 0) {
      const row = document.createElement('tr');

      const cell = document.createElement('td');

      cell.colSpan = 5;
      cell.className = 'empty-row';

      cell.textContent =
        'No consultation records found.';

      row.appendChild(cell);
      recordsBody.appendChild(row);

      return;
    }

    filteredRecords.forEach(function (record) {
      recordsBody.appendChild(
        createRecordRow(record)
      );
    });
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

  /* ===== View consultation ===== */
  function viewRecord(id) {
    const record = records.find(function (item) {
      return item.id === id;
    });

    if (!record) return;

    const patient = findPatient(record.patientId);

    recordDetails.replaceChildren();

    const details = [
      ['Patient', patient ? patient.name : 'Unknown'],
      ['Patient ID', record.patientId],
      ['Doctor', doctor.fullName],
      ['Visit date', formatDate(record.date)],
      ['Diagnosis', record.diagnosis],
      ['Notes', record.notes]
    ];

    details.forEach(function (detail) {
      recordDetails.appendChild(
        createDetailRow(detail[0], detail[1])
      );
    });

    recordDialog.showModal();
  }

  /* ===== Close record dialog ===== */
  document.getElementById('closeRecord')
    .addEventListener('click', function () {
      recordDialog.close();
    });

  /* ===== Live search ===== */
  recordSearch.addEventListener('input', function () {
    renderRecords();
  });

  /* ===== Form messages ===== */
  function hideMessages() {
    noteError.hidden = true;
    noteSuccess.hidden = true;

    noteError.textContent = '';
    noteSuccess.textContent = '';
  }

  function showError(message) {
    noteSuccess.hidden = true;

    noteError.textContent = message;
    noteError.hidden = false;
  }

  function showSuccess(message) {
    noteError.hidden = true;

    noteSuccess.textContent = message;
    noteSuccess.hidden = false;
  }

  /* ===== Save consultation note ===== */
  noteForm.addEventListener('submit', function (event) {

    event.preventDefault();

    hideMessages();

    const patientId = patientSelect.value;
    const date = visitDate.value;

    const diagnosisValue = diagnosis.value.trim();
    const notesValue = notes.value.trim();

    if (!findPatient(patientId)) {
      showError('Please select a patient.');
      return;
    }

    if (!date) {
      showError('Please select a visit date.');
      return;
    }

    if (!diagnosisValue) {
      showError('Please enter a diagnosis.');
      return;
    }

    if (!notesValue) {
      showError('Please enter consultation notes.');
      return;
    }

    /* Create a demo consultation */
    const nextId = Math.max(
      0,
      ...records.map(function (record) {
        return record.id;
      })
    ) + 1;

    const newRecord = {
      id: nextId,
      patientId: patientId,
      date: date,
      diagnosis: diagnosisValue,
      notes: notesValue
    };

    records.push(newRecord);

    /* Clear the search so the new record is included */
    recordSearch.value = '';

    /* Refresh the table */
    renderRecords();

    showSuccess(
      'Consultation note saved successfully (demo).'
    );

    /* Clear diagnosis and notes */
    diagnosis.value = '';
    notes.value = '';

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
  renderDoctor();
  renderPatientOptions();

  // Default visit date for the design preview.
  visitDate.value = '2026-12-17';

  renderRecords();

});