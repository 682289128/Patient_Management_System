/* Admin Doctor Approvals behaviour - src/main/webapp/js/admin-approvals.js */
document.addEventListener('DOMContentLoaded', function () {

  // DEMO MODE: shows sample data so you can build and test before the servlets exist.
  // Change this to false when the servlets are ready.
  const USE_DEMO = true;

  // ---------- Sample data (same shape the servlet must return) ----------
  const demoDoctors = [
    { id: 1, name: 'Dr. Peter Njoroge',  specialization: 'Dermatology',      license: 'MD-204518', email: 'peter.njoroge@email.com',  registered: '16 Dec 2026', status: 'PENDING' },
    { id: 2, name: 'Dr. Faith Wambui',   specialization: 'Pediatrics',       license: 'MD-310942', email: 'faith.wambui@email.com',   registered: '16 Dec 2026', status: 'PENDING' },
    { id: 3, name: 'Dr. Ibrahim Yusuf',  specialization: 'Cardiology',       license: 'MD-178835', email: 'ibrahim.yusuf@email.com',  registered: '15 Dec 2026', status: 'PENDING' },
    { id: 4, name: 'Dr. Ruth Chebet',    specialization: 'General Practice', license: 'MD-266071', email: 'ruth.chebet@email.com',    registered: '14 Dec 2026', status: 'PENDING' },
    { id: 5, name: 'Dr. Kevin Omondi',   specialization: 'Orthopedics',      license: 'MD-199302', email: 'kevin.omondi@email.com',   registered: '13 Dec 2026', status: 'PENDING' },
    { id: 6, name: 'Dr. Amina Bello',    specialization: 'General Practice', license: 'MD-102233', email: 'amina.bello@email.com',    registered: '03 Oct 2026', status: 'APPROVED' },
    { id: 7, name: 'Dr. Samuel Mensah',  specialization: 'Cardiology',       license: 'MD-118876', email: 'samuel.mensah@email.com',  registered: '05 Oct 2026', status: 'APPROVED' },
    { id: 8, name: 'Dr. Hannah Kimani',  specialization: 'Pediatrics',       license: 'MD-145590', email: 'hannah.kimani@email.com',  registered: '07 Nov 2026', status: 'APPROVED' },
    { id: 9, name: 'Dr. Brian Otieno',   specialization: 'Dermatology',      license: 'MD-099120', email: 'brian.otieno@email.com',   registered: '20 Nov 2026', status: 'REJECTED' }
  ];

  const body = document.getElementById('doctorsBody');
  const pills = document.querySelectorAll('.pill');
  let currentStatus = 'PENDING';

  const chipClass = { PENDING: 'chip-pending', APPROVED: 'chip-approved', REJECTED: 'chip-rejected' };
  const chipLabel = { PENDING: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected' };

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

  // ---------- Show the doctors in the table ----------
  function render(list) {
    body.innerHTML = '';
    if (list.length === 0) {
      body.innerHTML = '<tr><td colspan="7" class="empty">No doctors found.</td></tr>';
      return;
    }
    list.forEach(function (d) {
      const id = Number(d.id);
      const actions = d.status === 'PENDING'
        ? '<div class="acts">' +
            '<button class="btn" data-id="' + id + '" data-action="APPROVE">Approve</button>' +
            '<button class="btn btn-reject" data-id="' + id + '" data-action="REJECT">Reject</button>' +
          '</div>'
        : '&mdash;';

      const row = document.createElement('tr');
      row.innerHTML =
        '<td><div class="person"><div class="mini-avatar">' + esc(initials(d.name)) + '</div><b>' + esc(d.name) + '</b></div></td>' +
        '<td>' + esc(d.specialization) + '</td>' +
        '<td>' + esc(d.license) + '</td>' +
        '<td>' + esc(d.email) + '</td>' +
        '<td>' + esc(d.registered) + '</td>' +
        '<td><span class="chip ' + chipClass[d.status] + '">' + chipLabel[d.status] + '</span></td>' +
        '<td>' + actions + '</td>';
      body.appendChild(row);
    });
  }

  // ---------- Load the doctors for the selected tab ----------
  // REAL MODE: GET ../admin-doctors?status=PENDING (or APPROVED / REJECTED)
  // The servlet must return a JSON list of the doctors with that status:
  //   [ { "id": 1, "name": "Dr. Peter Njoroge", "specialization": "Dermatology",
  //       "license": "MD-204518", "email": "peter.njoroge@email.com",
  //       "registered": "16 Dec 2026", "status": "PENDING" } ]
  function loadDoctors() {
    if (USE_DEMO) {
      render(demoDoctors.filter(function (d) { return d.status === currentStatus; }));
      return;
    }
    fetch('../admin-doctors?status=' + currentStatus)
      .then(function (response) { return response.json(); })
      .then(render)
      .catch(function () {
        body.innerHTML = '<tr><td colspan="7" class="empty">Could not load data. Please refresh.</td></tr>';
      });
  }

  // ---------- Approve / Reject ----------
  // REAL MODE: POST ../admin-doctor-action with id and action (APPROVE or REJECT).
  // This is the same servlet the Overview page uses. It must check the user is an ADMIN,
  // update the doctor's status, and reply with JSON:
  //   { "success": true }  or  { "success": false, "message": "..." }
  function doctorAction(id, action) {
    if (USE_DEMO) {
      demoDoctors.forEach(function (d) {
        if (d.id === id) d.status = (action === 'APPROVE') ? 'APPROVED' : 'REJECTED';
      });
      loadDoctors();
      return;
    }
    fetch('../admin-doctor-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ id: id, action: action })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.success) {
          loadDoctors();
        } else {
          alert(result.message || 'Action failed. Please try again.');
        }
      })
      .catch(function () { alert('Could not reach the server. Please try again.'); });
  }

  // ---------- Events ----------
  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      pills.forEach(function (p) { p.classList.remove('on'); });
      pill.classList.add('on');
      currentStatus = pill.dataset.status;
      loadDoctors();
    });
  });

  body.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    if (action === 'REJECT' && !confirm('Reject this doctor registration?')) return;
    doctorAction(id, action);
  });

    // ---------- Logout (with confirmation card) ----------
  const logoutModal = document.getElementById('logoutModal');

  document.getElementById('logoutLink').addEventListener('click', function (event) {
    event.preventDefault();               // do not leave the page yet
    logoutModal.hidden = false;           // show the confirmation card
  });

  document.getElementById('logoutCancel').addEventListener('click', function () {
    logoutModal.hidden = true;
  });

  logoutModal.addEventListener('click', function (event) {
    if (event.target === logoutModal) logoutModal.hidden = true;   // clicking outside closes it
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') logoutModal.hidden = true;
  });

  // REAL MODE: ../logout is the Logout servlet, which ends the session.
  document.getElementById('logoutConfirm').addEventListener('click', function () {
    window.location.href = USE_DEMO ? '../login.html' : '../logout';
  });

  loadDoctors();
});