/* Admin Doctor Approvals behaviour */

document.addEventListener('DOMContentLoaded', function () {

  const body = document.getElementById('doctorsBody');
  const pills = document.querySelectorAll('.pill');

  const LOGIN_PAGE = '../login.html';

  let currentStatus = 'ALL';
  let reviewing = false;
  let loadVersion = 0;

  const reviewDialog = document.getElementById('reviewDialog');
  const reviewTitle = document.getElementById('reviewTitle');
  const reviewMessage = document.getElementById('reviewMessage');
  const closeReview = document.getElementById('closeReview');

  const rejectDialog = document.getElementById('rejectDialog');
  const rejectMessage = document.getElementById('rejectMessage');
  const cancelReject = document.getElementById('cancelReject');
  const confirmReject = document.getElementById('confirmReject');

  let selectedDoctor = null;

  const chipClass = {
    PENDING: 'chip-pending',
    APPROVED: 'chip-approved',
    REJECTED: 'chip-rejected'
  };

  const chipLabel = {
    PENDING: 'Pending',
    APPROVED: 'Approved',
    REJECTED: 'Rejected'
  };

  // ===== Small helpers =====

  function esc(text) {
    const div = document.createElement('div');
    div.textContent = text == null ? '' : text;
    return div.innerHTML;
  }

  function initials(name) {
    const words = String(name || '')
      .split(' ')
      .filter(function (w) {
        return w && w !== 'Dr.';
      });

    if (words.length === 0) return 'DR';

    return words.length > 1
      ? words[0][0] + words[words.length - 1][0]
      : words[0][0];
  }

  // ===== Session protection =====

  function checkSession(response) {
    if (response.status === 401 || response.status === 403) {
      window.location.replace(LOGIN_PAGE);
      throw new Error('Session ended');
    }

    return response;
  }

  // ===== Show confirmation dialog =====

  function showReview(title, message, rejected) {

    reviewTitle.textContent = title;
    reviewMessage.textContent = message;

    reviewDialog.classList.toggle('is-rejected', rejected);

    const path = reviewDialog.querySelector('.success-check path');

    path.setAttribute(
      'd',
      rejected ? 'M17 17 L35 35 M35 17 L17 35' : 'M15 27l8 8 15-17'
    );

    reviewDialog.querySelector('.success-check').hidden = false;

    if (!reviewDialog.open) {
      reviewDialog.showModal();
    }
  }

  // ===== Render doctors =====

  function render(list) {

    body.innerHTML = '';

    if (list.length === 0) {
      body.innerHTML =
        '<tr><td colspan="7" class="empty">' +
        'No doctors found.' +
        '</td></tr>';

      return;
    }

    list.forEach(function (d) {

      const id = Number(d.id);

      const actions = d.status === 'PENDING'
        ? '<div class="acts">' +
            '<button class="btn" data-id="' + id +
            '" data-action="APPROVE">Approve</button>' +

            '<button class="btn btn-reject" data-id="' + id +
            '" data-action="REJECT">Reject</button>' +
          '</div>'
        : '&mdash;';

      const row = document.createElement('tr');

      row.innerHTML =

        '<td><div class="person">' +
'<div class="mini-avatar">' +
  '<span class="avatar-initials">' +
    esc(initials(d.name)) +
  '</span>' +
'</div>' +
            esc(initials(d.name)) +
          '</div>' +
          '<b>' + esc(d.name) + '</b>' +
        '</div></td>' +

        '<td>' + esc(d.specialization) + '</td>' +

        '<td>' + esc(d.license) + '</td>' +

        '<td>' + esc(d.email) + '</td>' +

        '<td>' + esc(d.registered) + '</td>' +

        '<td><span class="chip ' +
          (chipClass[d.status] || '') + '">' +
          esc(chipLabel[d.status] || d.status) +
        '</span></td>' +

        '<td>' + actions + '</td>';

        // ===== Load doctor's profile picture =====

if (d.photoPath) {

  const avatar = row.querySelector('.mini-avatar');
  const img = document.createElement('img');

  img.alt = d.name + "'s profile picture";

  img.onload = function () {
    avatar.replaceChildren(img);
  };

  img.onerror = function () {
    img.remove();
  };

  img.src = '../api/admin/user-photo?id=' +
    encodeURIComponent(d.userId);
}
      body.appendChild(row);
    });
  }

  // ===== Load doctors from database =====

  function loadDoctors() {

    const version = ++loadVersion;

    body.innerHTML =
      '<tr><td colspan="7" class="empty">' +
      'Loading doctors...' +
      '</td></tr>';

    fetch('../api/admin/approvals?status=' +
      encodeURIComponent(currentStatus), {
      credentials: 'same-origin'
    })

      .then(checkSession)

      .then(function (response) {

        if (!response.ok) {
          throw new Error('Could not load doctors.');
        }

        return response.json();
      })

      .then(function (list) {

        if (version !== loadVersion) return;

        render(list);
      })

      .catch(function (error) {

        if (error.message === 'Session ended') return;
        if (version !== loadVersion) return;

        body.innerHTML =
          '<tr><td colspan="7" class="empty">' +
          'Could not load data. Please refresh.' +
          '</td></tr>';
      });
  }

  // ===== Approve / Reject doctor =====

  function doctorAction(id, action, doctorName) {

    if (reviewing) return;

    reviewing = true;

    body.querySelectorAll('button[data-action]')
      .forEach(function (button) {
        button.disabled = true;
      });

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

        return response.json().then(function (result) {

          if (!response.ok || !result.success) {
            throw new Error(
              result.message || 'Action failed. Please try again.'
            );
          }

          return result;
        });
      })

      .then(function () {

        if (action === 'APPROVE') {

          showReview(
            'Doctor approved',
            doctorName +
              "'s registration has been successfully approved. " +
              'The doctor can now log in to UniCare.',
            false
          );

        } else {

          showReview(
            'Registration rejected',
            doctorName +
              "'s registration has been successfully rejected.",
            true
          );
        }

        loadDoctors();
      })

      .catch(function (error) {

        if (error.message === 'Session ended') return;

        showReview(
          'Action failed',
          error.message || 'Could not reach the server.',
          true
        );

        loadDoctors();
      })

      .finally(function () {

        reviewing = false;

        body.querySelectorAll('button[data-action]')
          .forEach(function (button) {
            button.disabled = false;
          });
      });
  }

  // ===== Status tabs =====

  pills.forEach(function (pill) {

    pill.addEventListener('click', function () {

      pills.forEach(function (p) {
        p.classList.remove('on');
      });

      pill.classList.add('on');

      currentStatus = pill.dataset.status;

      loadDoctors();
    });
  });

  // ===== Approve / Reject buttons =====

  body.addEventListener('click', function (event) {

    const button = event.target.closest('button[data-action]');

    if (!button || reviewing) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    const row = button.closest('tr');
    const doctorName = row.querySelector('.person b').textContent;

    if (action === 'REJECT') {

      selectedDoctor = {
        id: id,
        name: doctorName
      };

      rejectMessage.textContent =
        'Are you sure you want to reject ' +
        doctorName + "'s registration?";

      rejectDialog.showModal();

      return;
    }

    doctorAction(id, action, doctorName);
  });

  // ===== Cancel rejection =====

  cancelReject.addEventListener('click', function () {

    selectedDoctor = null;
    rejectDialog.close();
  });

  // ===== Confirm rejection =====

  confirmReject.addEventListener('click', function () {

    if (!selectedDoctor) return;

    const doctor = selectedDoctor;

    selectedDoctor = null;
    rejectDialog.close();

    doctorAction(doctor.id, 'REJECT', doctor.name);
  });

  // ===== Close result dialog =====

  closeReview.addEventListener('click', function () {
    reviewDialog.close();
  });

  // ===== Close dialogs by clicking outside =====

  [reviewDialog, rejectDialog].forEach(function (dialog) {

    dialog.addEventListener('click', function (event) {

      if (event.target === dialog) {

        const rect = dialog.getBoundingClientRect();

        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          dialog.close();
        }
      }
    });
  });

  // ===== Logout confirmation =====

  const logoutModal = document.getElementById('logoutModal');

  document.getElementById('logoutLink')
    .addEventListener('click', function (event) {

      event.preventDefault();
      logoutModal.hidden = false;
    });

  document.getElementById('logoutCancel')
    .addEventListener('click', function () {

      logoutModal.hidden = true;
    });

  logoutModal.addEventListener('click', function (event) {

    if (event.target === logoutModal) {
      logoutModal.hidden = true;
    }
  });

  document.addEventListener('keydown', function (event) {

    if (event.key === 'Escape') {
      logoutModal.hidden = true;
    }
  });

  // ===== End session =====

  document.getElementById('logoutConfirm')
    .addEventListener('click', function () {

      fetch('../api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      })
        .catch(function () {})
        .then(function () {
          window.location.replace(LOGIN_PAGE);
        });
    });

  // ===== Initial loading =====

  loadDoctors();

});