/* Admin Manage Users behaviour - src/main/webapp/js/admin-users.js */
document.addEventListener('DOMContentLoaded', function () {

  // DEMO MODE: shows sample data so you can build and test before the servlets exist.
  // Change this to false when the servlets are ready.
  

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
'<td><div class="person">' +
  '<div class="mini-avatar">' +
    '<span class="avatar-initials">' +
      esc(initials(u.name)) +
    '</span>' +
  '</div>' +
  '<b>' + esc(u.name) + '</b>' +
'</div></td>' +
        '<td><span class="chip ' + (isDoctor ? 'chip-doctor' : 'chip-patient') + '">' + (isDoctor ? 'Doctor' : 'Patient') + '</span></td>' +
        '<td>' + esc(u.email) + '</td>' +
        '<td>' + esc(u.joined) + '</td>' +
        '<td><span class="chip chip-active">Active</span></td>' +
        '<td><button class="btn btn-remove" data-id="' + Number(u.id) + '">Remove</button></td>';
        if (u.photoPath) {

  const avatar = row.querySelector('.mini-avatar');

  const img = document.createElement('img');

  img.alt = u.name + "'s profile picture";

  img.src = '../api/admin/user-photo?id=' +
    encodeURIComponent(u.id) +
    '&t=' + Date.now();

  img.onload = function () {
    avatar.replaceChildren(img);
  };

  img.onerror = function () {
    img.remove();
  };
}
      body.appendChild(row);
    });
  }

  // ---------- Load the users ----------
// ---------- Load users from database ----------

function loadUsers() {

  body.innerHTML =
    '<tr><td colspan="6" class="empty">' +
    'Loading users...' +
    '</td></tr>';

  fetch('../api/admin/users', {
    credentials: 'same-origin'
  })

    .then(function (response) {

      if (response.status === 401 ||
          response.status === 403) {

        window.location.replace('../login.html');
        throw new Error('Session ended');
      }

      if (!response.ok) {
        throw new Error('Could not load users.');
      }

      return response.json();
    })

    .then(function (data) {

      users = data;
      render();
    })

    .catch(function (error) {

      if (error.message === 'Session ended') return;

      body.innerHTML =
        '<tr><td colspan="6" class="empty">' +
        'Could not load users. Please refresh.' +
        '</td></tr>';
    });
}
  // ---------- Remove a user ----------
  // ---------- Deactivate user ----------

function removeUser(id) {

  fetch('../api/admin/users', {

    method: 'POST',

    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },

    credentials: 'same-origin',

    body: new URLSearchParams({
      id: id
    })
  })

    .then(function (response) {

      if (response.status === 401 ||
          response.status === 403) {

        window.location.replace('../login.html');
        throw new Error('Session ended');
      }

      return response.json();
    })

    .then(function (result) {

      if (result.success) {

        loadUsers();

      } else {

        alert(
          result.message ||
          'Could not remove the user.'
        );
      }
    })

    .catch(function (error) {

      if (error.message === 'Session ended') return;

      alert('Could not reach the server. Please try again.');
    });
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

// ---------- End session ----------

document.getElementById('logoutConfirm')
  .addEventListener('click', function () {

    fetch('../api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin'
    })

      .catch(function () {})

      .then(function () {
        window.location.replace('../login.html');
      });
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