/* Admin overview behaviour - src/main/webapp/js/admin-overview.js */
document.addEventListener('DOMContentLoaded', function () {

  // DEMO MODE: shows sample data so you can build and test before the servlets exist.
  // Change this to false when the servlets are ready.
  const USE_DEMO = true;

  // ---------- Sample data (same shape the servlet must return) ----------
  const demo = {
    totalPatients: 128,
    approvedDoctors: 14,
    pending: [
      { id: 1, name: 'Dr. Peter Njoroge', specialization: 'Dermatology',     license: 'MD-204518', registered: '16 Dec 2026' },
      { id: 2, name: 'Dr. Faith Wambui',  specialization: 'Pediatrics',      license: 'MD-310942', registered: '16 Dec 2026' },
      { id: 3, name: 'Dr. Ibrahim Yusuf', specialization: 'Cardiology',      license: 'MD-178835', registered: '15 Dec 2026' },
      { id: 4, name: 'Dr. Ruth Chebet',   specialization: 'General Practice', license: 'MD-266071', registered: '14 Dec 2026' },
      { id: 5, name: 'Dr. Kevin Omondi',  specialization: 'Orthopedics',     license: 'MD-199302', registered: '13 Dec 2026' }
    ]
  };

  const body = document.getElementById('pendingBody');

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

  // ---------- Show the data on the page ----------
  function render(data) {
    document.getElementById('statPatients').textContent = data.totalPatients;
    document.getElementById('statDoctors').textContent = data.approvedDoctors;
    document.getElementById('statPending').textContent = data.pendingApprovals;

    body.innerHTML = '';
    if (data.pendingDoctors.length === 0) {
      body.innerHTML = '<tr><td colspan="5" class="empty">No pending approvals.</td></tr>';
      return;
    }
    data.pendingDoctors.forEach(function (d) {
      const id = Number(d.id);
      const row = document.createElement('tr');
      row.innerHTML =
        '<td><div class="person"><div class="mini-avatar">' + esc(initials(d.name)) + '</div><b>' + esc(d.name) + '</b></div></td>' +
        '<td>' + esc(d.specialization) + '</td>' +
        '<td>' + esc(d.license) + '</td>' +
        '<td>' + esc(d.registered) + '</td>' +
        '<td><div class="acts">' +
          '<button class="btn" data-id="' + id + '" data-action="APPROVE">Approve</button>' +
          '<button class="btn btn-reject" data-id="' + id + '" data-action="REJECT">Reject</button>' +
        '</div></td>';
      body.appendChild(row);
    });
  }

  // ---------- Load the overview data ----------
  // REAL MODE: GET ../admin-overview (the AdminOverview servlet) must return JSON:
  //   {
  //     "totalPatients": 128,
  //     "approvedDoctors": 14,
  //     "pendingApprovals": 5,
  //     "pendingDoctors": [   <- the 3 most recent pending doctors
  //       { "id": 1, "name": "Dr. Peter Njoroge", "specialization": "Dermatology",
  //         "license": "MD-204518", "registered": "16 Dec 2026" }
  //     ]
  //   }
  function loadOverview() {
    if (USE_DEMO) {
      render({
        totalPatients: demo.totalPatients,
        approvedDoctors: demo.approvedDoctors,
        pendingApprovals: demo.pending.length,
        pendingDoctors: demo.pending.slice(0, 3)
      });
      return;
    }
    fetch('../admin-overview')
      .then(function (response) { return response.json(); })
      .then(render)
      .catch(function () {
        body.innerHTML = '<tr><td colspan="5" class="empty">Could not load data. Please refresh.</td></tr>';
      });
  }

  // ---------- Approve / Reject ----------
  // REAL MODE: POST ../admin-doctor-action with id and action (APPROVE or REJECT).
  // The servlet must check the user is an ADMIN, update the doctor's status,
  // and reply with JSON: { "success": true }  or  { "success": false, "message": "..." }
  function doctorAction(id, action) {
    if (USE_DEMO) {
      demo.pending = demo.pending.filter(function (d) { return d.id !== id; });
      if (action === 'APPROVE') demo.approvedDoctors++;
      loadOverview();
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
          loadOverview();
        } else {
          alert(result.message || 'Action failed. Please try again.');
        }
      })
      .catch(function () { alert('Could not reach the server. Please try again.'); });
  }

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

  loadOverview();
});