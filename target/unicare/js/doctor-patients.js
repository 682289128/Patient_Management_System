/* =========================================================
   Unicare - Doctor Patients
   Location: src/main/webapp/js/doctor-patients.js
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
      age: 31,
      gender: 'F',
      phone: '0700 123 456',
      lastVisit: '2026-12-02',
      status: 'Active'
    },
    {
      id: 'PT-0002',
      name: 'John Kamau',
      age: 45,
      gender: 'M',
      phone: '0722 456 789',
      lastVisit: '2026-11-30',
      status: 'Active'
    },
    {
      id: 'PT-0003',
      name: 'Mary Adeyemi',
      age: 28,
      gender: 'F',
      phone: '0733 222 111',
      lastVisit: '2026-11-27',
      status: 'Active'
    },
    {
      id: 'PT-0004',
      name: 'David Mwangi',
      age: 52,
      gender: 'M',
      phone: '0744 888 123',
      lastVisit: '2026-11-24',
      status: 'Active'
    },
    {
      id: 'PT-0005',
      name: 'Linda Achieng',
      age: 36,
      gender: 'F',
      phone: '0755 321 654',
      lastVisit: '2026-11-18',
      status: 'Inactive'
    },
    {
      id: 'PT-0006',
      name: 'Peter Otieno',
      age: 60,
      gender: 'M',
      phone: '0766 555 909',
      lastVisit: '2026-11-12',
      status: 'Active'
    },
    {
      id: 'PT-0007',
      name: 'Samuel Kiptoo',
      age: 23,
      gender: 'M',
      phone: '0777 101 202',
      lastVisit: '2026-11-05',
      status: 'Active'
    },
    {
      id: 'PT-0008',
      name: 'Esther Wanjiru',
      age: 41,
      gender: 'F',
      phone: '0788 404 303',
      lastVisit: '2026-10-30',
      status: 'Active'
    }
  ];

  /* ===== Page elements ===== */
  const searchInput =
    document.getElementById('patientSearch');

  const filterButtons =
    document.querySelectorAll('.filter-btn');

  const viewButtons =
    document.querySelectorAll('.view-toggle');

  const listView =
    document.getElementById('listView');

  const cardView =
    document.getElementById('cardView');

  const patientsBody =
    document.getElementById('patientsBody');

  const emptyMessage =
    document.getElementById('emptyMessage');

  let selectedStatus = 'All';
  let selectedView = 'list';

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
    if (!value) return 'No visits yet';

    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /* ===== Search and filter patients ===== */
  function getFilteredPatients() {
    const search = searchInput.value
      .trim()
      .toLowerCase();

    const phoneSearch = search.replace(/\s/g, '');

    return patients.filter(function (patient) {

      const matchesStatus =
        selectedStatus === 'All' ||
        patient.status === selectedStatus;

      const matchesSearch =
        patient.name.toLowerCase().includes(search) ||
        patient.id.toLowerCase().includes(search) ||
        patient.phone.replace(/\s/g, '').includes(phoneSearch);

      return matchesStatus && matchesSearch;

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

  /* ===== Status badge ===== */
  function createStatusBadge(status) {
    const badge = document.createElement('span');

    badge.className =
      'status ' + status.toLowerCase();

    badge.textContent = status;

    return badge;
  }

  /* ===== View profile link ===== */
  function createProfileLink(patient, label) {
    const link = document.createElement('a');

    link.className = 'view-profile-btn';

    link.href =
      'patient-profile.html?id=' +
      encodeURIComponent(patient.id);

    link.textContent = label;

    link.setAttribute(
      'aria-label',
      'View profile of ' + patient.name
    );

    return link;
  }

  /* ===== Create patient table row ===== */
  function createPatientRow(patient) {
    const row = document.createElement('tr');

    row.appendChild(
      createCell(patient.id)
    );

    row.appendChild(
      createCell(patient.name, 'patient-name')
    );

    row.appendChild(
      createCell(patient.age + ' / ' + patient.gender)
    );

    row.appendChild(
      createCell(patient.phone)
    );

    row.appendChild(
      createCell(formatDate(patient.lastVisit))
    );

    /* Status */
    const statusCell = document.createElement('td');

    statusCell.appendChild(
      createStatusBadge(patient.status)
    );

    row.appendChild(statusCell);

    /* View action */
    const actionCell = document.createElement('td');

    actionCell.appendChild(
      createProfileLink(patient, 'View')
    );

    row.appendChild(actionCell);

    return row;
  }

  /* ===== Render list view ===== */
  function renderPatientList(filteredPatients) {
    patientsBody.replaceChildren();

    filteredPatients.forEach(function (patient) {
      patientsBody.appendChild(
        createPatientRow(patient)
      );
    });
  }

  /* ===== Create card detail row ===== */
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

  /* ===== Create patient card ===== */
  function createPatientCard(patient) {
    const card = document.createElement('article');
    card.className = 'patient-card';

    /* Card header */
    const header = document.createElement('div');
    header.className = 'patient-card-header';

    /* Initials */
    const avatar = document.createElement('div');
    avatar.className = 'patient-avatar';
    avatar.textContent = getInitials(patient.name);

    /* Patient name */
    const name = document.createElement('h2');
    name.textContent = patient.name;

    /* Patient ID */
    const id = document.createElement('p');
    id.className = 'patient-id';
    id.textContent = patient.id;

    header.appendChild(avatar);
    header.appendChild(name);
    header.appendChild(id);

    header.appendChild(
      createStatusBadge(patient.status)
    );

    card.appendChild(header);

    /* Patient details */
    const details = document.createElement('dl');
    details.className = 'patient-details';

    details.appendChild(
      createDetailRow(
        'Age / Gender',
        patient.age + ' / ' + patient.gender
      )
    );

    details.appendChild(
      createDetailRow('Phone', patient.phone)
    );

    details.appendChild(
      createDetailRow(
        'Last visit',
        formatDate(patient.lastVisit)
      )
    );

    card.appendChild(details);

    /* View Profile button */
    card.appendChild(
      createProfileLink(patient, 'View Profile')
    );

    return card;
  }

  /* ===== Render card view ===== */
  function renderPatientCards(filteredPatients) {
    cardView.replaceChildren();

    filteredPatients.forEach(function (patient) {
      cardView.appendChild(
        createPatientCard(patient)
      );
    });
  }

  /* ===== Render current view ===== */
  function renderPatients() {
    const filteredPatients = getFilteredPatients();

    const hasResults = filteredPatients.length > 0;

    emptyMessage.hidden = hasResults;

    listView.hidden =
      selectedView !== 'list' || !hasResults;

    cardView.hidden =
      selectedView !== 'cards' || !hasResults;

    if (!hasResults) {
      return;
    }

    if (selectedView === 'list') {
      renderPatientList(filteredPatients);
    } else {
      renderPatientCards(filteredPatients);
    }
  }

  /* ===== Live search ===== */
  searchInput.addEventListener('input', function () {
    renderPatients();
  });

  /* ===== Status filters ===== */
  filterButtons.forEach(function (button) {

    button.addEventListener('click', function () {

      selectedStatus = button.dataset.status;

      filterButtons.forEach(function (item) {
        item.classList.remove('active');
        item.setAttribute('aria-pressed', 'false');
      });

      button.classList.add('active');
      button.setAttribute('aria-pressed', 'true');

      renderPatients();

    });

  });

  /* ===== List / Cards switch ===== */
  viewButtons.forEach(function (button) {

    button.addEventListener('click', function () {

      selectedView = button.dataset.view;

      viewButtons.forEach(function (item) {
        item.classList.remove('active');
        item.setAttribute('aria-pressed', 'false');
      });

      button.classList.add('active');
      button.setAttribute('aria-pressed', 'true');

      renderPatients();

    });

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
  renderPatients();

});