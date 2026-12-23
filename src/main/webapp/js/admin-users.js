/* Admin Manage Users behaviour - src/main/webapp/js/admin-users.js */
document.addEventListener('DOMContentLoaded', function () {

  // DEMO MODE: shows sample data so you can build and test before the servlets exist.
  // Change this to false when the servlets are ready.
  const USE_DEMO = true;

  // ---------- Sample data (same shape the servlet must return) ----------
  let demoUsers = [
    { id: 1,  name: 'Grace Okafor',      role: 'PATIENT', email: 'grace.okafor@email.com',   joined: '12 Oct 2026', status: 'ACTIVE' },
    { id: 2,  name: 'Dr. Amina Bello',   role: 'DOCTOR',  email: 'amina.bello@email.com',    joined: '03 Oct 2026', status: 'ACTIVE' },
    { id: 3,  name: 'John Kamau',        role: 'PATIENT', email: 'john.kamau@email.com',     joined: '18 Oct 2026', status: 'ACTIVE' },
    { id: 4,  name: 'Dr. Samuel Mensah', role: 'DOCTOR',  email: 'samuel.mensah@email.com',  joined: '05 Oct 2026', status: 'ACTIVE' },
    { id: 5,  name: 'Mary Adeyemi',      role: 'PATIENT', email: 'mary.adeyemi@email.com',   joined: '22 Oct 2026', status: 'ACTIVE' },
    { id: 6,  name: 'David Mwangi',      role: 'PATIENT', email: 'david.mwangi@email.com',   joined: '29 Oct 2026', status: 'ACTIVE' },
    { id: 7,  name: 'Dr. Hannah Kimani', role: 'DOCTOR',  email: 'hannah.kimani@email.com',  joined: '07 Nov 2026', status: 'ACTIVE' },
    { id: 8,  name: 'Linda Achieng',     role: 'PATIENT', email: 'linda.achieng@email.com',  joined: '02 Nov 2026', status: 'ACTIVE' },
    { id: 9,  name: 'Peter Otieno',      role: 'PATIENT', email: 'peter.otieno@email.com',   joined: '09 Nov 2026', status: 'ACTIVE' },
    { id: 10, name: 'Samuel Kiptoo',     role: 'PATIENT', email: 'samuel.kiptoo@email.com',  joined: '11 Nov 2026', status: 'ACTIVE' },
    { id: 11, name: 'Esther Wanjiru',    role: 'PATIENT', email: 'esther.wanjiru@email.com', joined: '14 Nov 2026', status: 'ACTIVE' },
    { id: 12, name: 'Ann Njeri',         role: 'PATIENT', email: 'ann.njeri@email.com',      joined: '17 Nov 2026', status: 'ACTIVE' },
    { id: 13, name: 'Brian Mutua',       role: 'PATIENT', email: 'brian.mutua@email.com',    joined: '21 Nov 2026', status: 'ACTIVE' },
    { id: 14, name: 'Catherine Wairimu', role: 'PATIENT', email: 'catherine.w@email.com',    joined: '24 Nov 2026', status: 'ACTIVE' }
  ];

  const body = document.getElementById('usersBody');
  const searchInput = document.getElementById('searchInput');
  const pills = document.querySelectorAll('.pill');
  const removeModal = document.getElementById('removeModal');
  const removeText = document.getElementById('removeText');
  const logoutModal = document.getElementById('logoutModal');

  let users = [];            // all active users loaded from the server
  let currentRole = 'ALL';   // ALL, PATIENT or DOCTOR
  let userToRemove = null;   // the user selected in the confirmation card

  // ---------- Small helpers ----------
  function esc(text) {                       // makes text safe to put inside HTML
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function initials(name) {                  // "Dr. Amina Bello" -> "AB"
    const words = name.split(' ').filter(function (w) { return w !== 'Dr.'; });
    return words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0][0];
  }

  // ---------- Show the users (filtered by tab and search box) ----------
  function render() {
    const term = searchInput.value.trim().toLowerCase();

    const list = users.filter(function (u) {
      const roleOk = currentRole === 'ALL' || u.role === currentRole;
      const textOk = u.name.toLowerCase().indexOf(term) !== -1 || u.email.toLowerCase().indexOf(term) !== -1;
      return roleOk && textOk;
    });

    body.innerHTML = '';
    if (list.length === 0) {
      body.innerHTML = '<tr><td colspan="6" class="empty">No users found.</td></tr>';
      return;
    }
    list.forEach(function (u) {
      const isDoctor = u.role === 'DOCTOR';
      const row = document.createElement('tr');
      row.innerHTML =
        '<td><div class="person"><div class="mini-avatar">' + esc(initials(u.name)) + '</div><b>' + esc(u.name) + '</b></div></td>' +
        '<td><span class="chip ' + (isDoctor ? 'chip-doctor' : 'chip-patient') + '">' + (isDoctor ? 'Doctor' : 'Patient') + '</span></td>' +
        '<td>' + esc(u.email) + '</td>' +
        '<td>' + esc(u.joined) + '</td>' +
        '<td><span class="chip chip-active">Active</span></td>' +
        '<td><button class="btn btn-remove" data-id="' + Number(u.id) + '">Remove</button></td>';
      body.appendChild(row);
    });
  }

  // ---------- Load the users ----------
  // REAL MODE: GET ../admin-users
  // The servlet must return a JSON list of all ACTIVE patients and doctors
  // (never the admin account):
  //   [ { "id": 1, "name": "Grace Okafor", "role": "PATIENT",
  //       "email": "grace.okafor@email.com", "joined": "12 Oct 2026", "status": "ACTIVE" } ]
  function loadUsers() {
    if (USE_DEMO) {
      users = demoUsers;
      render();
      return;
    }
    fetch('../admin-users')
      .then(function (response) { return response.json(); })
      .then(function (data) { users = data; render(); })
      .catch(function () {
        body.innerHTML = '<tr><td colspan="6" class="empty">Could not load data. Please refresh.</td></tr>';
      });
  }

  // ---------- Remove a user ----------
  // REAL MODE: POST ../admin-user-remove with id.
  // The servlet must check the user is an ADMIN and set the account status to INACTIVE
  // (do not delete the rows, so appointments and records are kept), then reply:
  //   { "success": true }  or  { "success": false, "message": "..." }
  function removeUser(id) {
    if (USE_DEMO) {
      demoUsers = demoUsers.filter(function (u) { return u.id !== id; });
      loadUsers();
      return;
    }
    fetch('../admin-user-remove', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ id: id })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.success) {
          loadUsers();
        } else {
          alert(result.message || 'Could not remove the user. Please try again.');
        }
      })
      .catch(function () { alert('Could not reach the server. Please try again.'); });
  }

  // ---------- Events: tabs and search ----------
  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      pills.forEach(function (p) { p.classList.remove('on'); });
      pill.classList.add('on');
      currentRole = pill.dataset.role;
      render();
    });
  });

  searchInput.addEventListener('input', render);

  // ---------- Events: remove confirmation card ----------
  body.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-id]');
    if (!button) return;

    const id = Number(button.dataset.id);
    userToRemove = users.find(function (u) { return u.id === id; });
    if (!userToRemove) return;

    const roleLabel = userToRemove.role === 'DOCTOR' ? 'Doctor' : 'Patient';
    removeText.innerHTML = '<b>' + esc(userToRemove.name) + '</b> (' + roleLabel +
      ') will be deactivated and will no longer be able to log in. Their records are kept.';
    removeModal.hidden = false;
  });

  document.getElementById('removeCancel').addEventListener('click', function () {
    removeModal.hidden = true;
  });

  document.getElementById('removeConfirm').addEventListener('click', function () {
    removeModal.hidden = true;
    if (userToRemove) removeUser(userToRemove.id);
    userToRemove = null;
  });

  // ---------- Logout (with confirmation card) ----------
  document.getElementById('logoutLink').addEventListener('click', function (event) {
    event.preventDefault();               // do not leave the page yet
    logoutModal.hidden = false;           // show the confirmation card
  });

  document.getElementById('logoutCancel').addEventListener('click', function () {
    logoutModal.hidden = true;
  });

  // REAL MODE: ../logout is the Logout servlet, which ends the session.
  document.getElementById('logoutConfirm').addEventListener('click', function () {
    window.location.href = USE_DEMO ? '../login.html' : '../logout';
  });

  // ---------- Close cards by clicking outside or pressing Escape ----------
  [removeModal, logoutModal].forEach(function (modal) {
    modal.addEventListener('click', function (event) {
      if (event.target === modal) modal.hidden = true;
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      removeModal.hidden = true;
      logoutModal.hidden = true;
    }
  });

  loadUsers();
});