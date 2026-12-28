/* Admin overview behaviour - src/main/webapp/js/admin-overview.js */
document.addEventListener('DOMContentLoaded', function () {

  const body = document.getElementById('pendingBody');
  const LOGIN_PAGE = '../login.html';
  // ===== Approval confirmation dialog =====

const approvalDialog =
  document.getElementById('approvalDialog');

const approvalMessage =
  document.getElementById('approvalMessage');

const closeApproval =
  document.getElementById('closeApproval');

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

  // If the session has ended (or the user is not an admin), go back to login
  function checkSession(response) {
    if (response.status === 401 || response.status === 403) {
      window.location.href = LOGIN_PAGE;
      throw new Error('Session ended');
    }
    return response;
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

  // ---------- Load the overview data (GET /api/admin/overview) ----------
  function loadOverview() {
    fetch('../api/admin/overview', { credentials: 'same-origin' })
      .then(checkSession)
      .then(function (response) {
        if (!response.ok) throw new Error('Server error');
        return response.json();
      })
      .then(render)
      .catch(function (error) {
        if (error.message === 'Session ended') return;
        body.innerHTML = '<tr><td colspan="5" class="empty">Could not load data. Please refresh.</td></tr>';
      });
  }

  // ---------- Approve / Reject (POST /api/admin/doctor-action) ----------
// ---------- Approve / Reject ----------
function doctorAction(id, action, doctorName) {

  fetch('../api/admin/approvals', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    credentials: 'same-origin',
    body: new URLSearchParams({
      id: id,
      action: action
    })
  })
    .then(checkSession)

    .then(function (response) {
      return response.json();
    })

    .then(function (result) {

      if (!result.success) {
        alert(result.message || 'Action failed. Please try again.');
        return;
      }

      // Show confirmation after successful approval
      if (action === 'APPROVE') {

        approvalMessage.textContent =
          doctorName +
          "'s registration has been successfully approved. " +
          "The doctor can now log in to UniCare.";

        approvalDialog.showModal();
      }

      loadOverview();
    })

    .catch(function (error) {

      if (error.message === 'Session ended') return;

      alert('Could not reach the server. Please try again.');
    });
}

body.addEventListener('click', function (event) {

  const button =
    event.target.closest('button[data-action]');

  if (!button) return;

  const id = Number(button.dataset.id);
  const action = button.dataset.action;

  // Get the doctor's name from the row
  const row = button.closest('tr');

  const doctorName =
    row.querySelector('.person b').textContent;

  if (action === 'REJECT' &&
      !confirm('Reject this doctor registration?')) {
    return;
  }

  doctorAction(id, action, doctorName);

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

  // Ends the session on the server (POST /api/auth/logout), then goes to the login page
  document.getElementById('logoutConfirm').addEventListener('click', function () {
    fetch('../api/auth/logout', { method: 'POST', credentials: 'same-origin' })
      .catch(function () { })                       // leave the page even if the request fails
      .then(function () { window.location.replace(LOGIN_PAGE); });
  });

  // ===== Close approval confirmation =====

closeApproval.addEventListener('click', function () {
  approvalDialog.close();
});

// Close when clicking outside the dialog
approvalDialog.addEventListener('click', function (event) {

  if (event.target === approvalDialog) {
    approvalDialog.close();
  }

});
  loadOverview();
});