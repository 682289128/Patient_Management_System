/* =========================================================
   Unicare - Doctor Patient Profile
   Location: src/main/webapp/js/doctor-patient-profile.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo doctor ===== */
  const doctor = {
    fullName: 'Dr. Amina Bello',
    specialty: 'General Practitioner'
  };

  /* ===== Demo patients (same people as the Patients page) =====
     TODO backend: replace with a fetch() to the patient servlet.
     The servlet must only return this patient if they have an appointment
     with the logged-in doctor, and must write a row to access_log. */
  const patients = [
    {
      id: 'PT-0001', name: 'Grace Okafor', age: 31, gender: 'Female',
      email: 'grace.okafor@email.com', phone: '0700 123 456',
      dob: '1995-03-14', address: '14 Palm Street, Nairobi',
      emergencyName: 'Daniel Okafor', emergencyPhone: '0711 987 654',
      lastVisit: '2026-12-02', registered: '2026-10-12', status: 'Active',
      consultations: [
        { date: '2026-12-02', diagnosis: 'Viral flu', notes: 'Rest, fluids, paracetamol' },
        { date: '2026-11-10', diagnosis: 'Mild hypertension', notes: 'Reduce salt; recheck in 4 weeks' }
      ]
    },
    {
      id: 'PT-0002', name: 'John Kamau', age: 45, gender: 'Male',
      email: 'john.kamau@email.com', phone: '0722 456 789',
      dob: '1981-07-22', address: '8 Mango Close, Nairobi',
      emergencyName: 'Ann Kamau', emergencyPhone: '0712 345 678',
      lastVisit: '2026-11-30', registered: '2026-10-18', status: 'Active',
      consultations: [
        { date: '2026-11-30', diagnosis: 'Mild hypertension', notes: 'Reduce salt; recheck in 4 weeks' }
      ]
    },
    {
      id: 'PT-0003', name: 'Mary Adeyemi', age: 28, gender: 'Female',
      email: 'mary.adeyemi@email.com', phone: '0733 222 111',
      dob: '1998-01-09', address: '21 Acacia Road, Nairobi',
      emergencyName: 'Tunde Adeyemi', emergencyPhone: '0713 222 000',
      lastVisit: '2026-11-27', registered: '2026-10-22', status: 'Active',
      consultations: [
        { date: '2026-11-27', diagnosis: 'Seasonal allergy', notes: 'Antihistamine for 7 days' }
      ]
    },
    {
      id: 'PT-0004', name: 'David Mwangi', age: 52, gender: 'Male',
      email: 'david.mwangi@email.com', phone: '0744 888 123',
      dob: '1974-05-30', address: '5 Baobab Avenue, Thika',
      emergencyName: 'Ruth Mwangi', emergencyPhone: '0714 888 321',
      lastVisit: '2026-11-24', registered: '2026-10-29', status: 'Active',
      consultations: [
        { date: '2026-11-24', diagnosis: 'Lower back pain', notes: 'Physiotherapy referral' }
      ]
    },
    {
      id: 'PT-0005', name: 'Linda Achieng', age: 36, gender: 'Female',
      email: 'linda.achieng@email.com', phone: '0755 321 654',
      dob: '1990-11-03', address: '77 Lake View, Kisumu',
      emergencyName: 'Peter Achieng', emergencyPhone: '0715 321 987',
      lastVisit: '2026-11-18', registered: '2026-11-02', status: 'Inactive',
      consultations: [
        { date: '2026-11-18', diagnosis: 'Migraine', notes: 'Track triggers; follow up' }
      ]
    },
    {
      id: 'PT-0006', name: 'Peter Otieno', age: 60, gender: 'Male',
      email: 'peter.otieno@email.com', phone: '0766 555 909',
      dob: '1966-02-17', address: '3 Riverside Drive, Nairobi',
      emergencyName: 'Jane Otieno', emergencyPhone: '0716 555 101',
      lastVisit: '2026-11-12', registered: '2026-09-15', status: 'Active',
      consultations: [
        { date: '2026-11-12', diagnosis: 'Blood pressure review', notes: 'Continue medication; recheck in 3 months' }
      ]
    },
    {
      id: 'PT-0007', name: 'Samuel Kiptoo', age: 23, gender: 'Male',
      email: 'samuel.kiptoo@email.com', phone: '0777 101 202',
      dob: '2003-08-12', address: '12 Hillside Lane, Eldoret',
      emergencyName: 'Grace Kiptoo', emergencyPhone: '0717 101 303',
      lastVisit: '2026-11-05', registered: '2026-09-28', status: 'Active',
      consultations: [
        { date: '2026-11-05', diagnosis: 'Fever and cough', notes: 'Rest and fluids; return if no better in 5 days' }
      ]
    },
    {
      id: 'PT-0008', name: 'Esther Wanjiru', age: 41, gender: 'Female',
      email: 'esther.wanjiru@email.com', phone: '0788 404 303',
      dob: '1985-04-25', address: '30 Cedar Court, Nakuru',
      emergencyName: 'Paul Wanjiru', emergencyPhone: '0718 404 505',
      lastVisit: '2026-10-30', registered: '2026-09-10', status: 'Active',
      consultations: []
    }
  ];

  /* ===== Page elements ===== */
  const profileContent = document.getElementById('profileContent');
  const notFound = document.getElementById('notFound');
  const noteForm = document.getElementById('noteForm');
  const noteText = document.getElementById('noteText');
  const noteCount = document.getElementById('noteCount');
  const noteFeedback = document.getElementById('noteFeedback');

  /* ===== Helpers ===== */
  function getInitials(name) {
    return name
      .replace(/^Dr\.\s*/i, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); })
      .join('');
  }

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function formatDate(value, long) {
    if (!value) return 'No visits yet';

    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: long ? 'numeric' : '2-digit',
      month: long ? 'long' : 'short',
      year: 'numeric'
    });
  }

  /* ===== Doctor identity ===== */
  function renderDoctor() {
    const initials = getInitials(doctor.fullName);

    setText('sidebarInitials', initials);
    setText('headerInitials', initials);
    setText('sidebarDoctorName', doctor.fullName);
    setText('headerDoctorName', doctor.fullName);
    setText('doctorSpecialty', doctor.specialty);
  }

  /* ===== Find the patient from ?id=PT-0001 ===== */
  function getPatient() {
    const params = new URLSearchParams(window.location.search);
    const id = (params.get('id') || '').trim().toUpperCase();

    return patients.find(function (patient) {
      return patient.id === id;
    });
  }

  /* ===== Consultations table ===== */
  function renderConsultations(list) {
    const body = document.getElementById('consultBody');
    const empty = document.getElementById('consultEmpty');

    body.replaceChildren();

    empty.hidden = list.length > 0;

    list.forEach(function (item) {
      const row = document.createElement('tr');

      [formatDate(item.date), item.diagnosis, item.notes].forEach(function (text) {
        const cell = document.createElement('td');
        cell.textContent = text;
        row.appendChild(cell);
      });

      body.appendChild(row);
    });
  }

  /* ===== Patient profile ===== */
  function renderPatient(patient) {
    const firstName = patient.name.split(' ')[0];
    const initials = getInitials(patient.name);

    document.title = 'Unicare | ' + patient.name;

    setText('headerSubtitle', patient.name + ', ' + patient.id);

    /* Summary card */
    setText('patientAvatar', initials);
    setText('patientName', patient.name);
    setText('patientId', patient.id);

    const status = document.getElementById('patientStatus');
    status.textContent = patient.status;
    status.className = 'status ' + patient.status.toLowerCase();

    setText('summaryAgeGender', patient.age + ' / ' + patient.gender);
    setText('summaryEmail', patient.email);
    setText('summaryLastVisit', formatDate(patient.lastVisit));
    setText('summaryRegistered', formatDate(patient.registered));

    /* Details card */
    setText('detailName', patient.name);
    setText('detailDob', formatDate(patient.dob, true));
    setText('detailPhone', patient.phone);
    setText('detailAddress', patient.address);
    setText('detailEmergency', patient.emergencyName + ', ' + patient.emergencyPhone);

    /* Note card */
    setText('noteTitle', 'Send a note to ' + firstName);

    /* Links that carry the patient with them */
    const target = '?patient=' + encodeURIComponent(patient.id);

    document.getElementById('addNoteBtn').href = 'records.html' + target;
    document.getElementById('viewAllLink').href = 'records.html' + target;

    renderConsultations(patient.consultations);

    profileContent.hidden = false;
  }

  /* ===== Send note ===== */
  function showFeedback(message, type) {
    noteFeedback.textContent = message;
    noteFeedback.className = 'note-feedback ' + type;
  }

  noteText.addEventListener('input', function () {
    noteCount.textContent = noteText.value.length + ' / 500';
    noteText.classList.remove('invalid');
    showFeedback('', '');
  });

  noteForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const message = noteText.value.trim();

    if (!message) {
      noteText.classList.add('invalid');
      showFeedback('Write a note before sending.', 'error');
      noteText.focus();
      return;
    }

    /* TODO backend: POST { patientId, message } to the notes servlet. */
    const firstName = patient ? patient.name.split(' ')[0] : 'the patient';

    noteText.value = '';
    noteCount.textContent = '0 / 500';
    showFeedback('Note sent to ' + firstName + '.', 'success');
  });

  /* ===== Logout confirmation ===== */
  const logoutDialog = document.getElementById('logoutDialog');

  document.getElementById('logoutBtn').addEventListener('click', function () {
    logoutDialog.showModal();
  });

  document.getElementById('cancelLogout').addEventListener('click', function () {
    logoutDialog.close();
  });

  document.getElementById('confirmLogout').addEventListener('click', function () {
    // Frontend preview navigation.
    window.location.href = '../login.html';
  });

  /* ===== Initialize page ===== */
  const patient = getPatient();

  renderDoctor();

  if (patient) {
    renderPatient(patient);
  } else {
    setText('headerSubtitle', 'No patient selected');
    document.getElementById('addNoteBtn').hidden = true;
    notFound.hidden = false;
  }

});
