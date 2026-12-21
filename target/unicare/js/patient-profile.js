/* =========================================================
   Unicare - Patient Profile
   Location: src/main/webapp/js/patient-profile.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Demo patient data ===== */
  const patient = {
    id: 'PT-0001',
    fullName: 'Grace Okafor',
    email: 'grace.okafor@email.com',
    phone: '0700 123 456',
    dob: '1995-03-14',
    gender: 'Female',
    address: '14 Palm Street, Nairobi',
    emergencyName: 'Daniel Okafor',
    emergencyPhone: '0711 987 654',
    registered: '2026-10-12'
  };

  /* ===== Editable fields ===== */
  const fields = [
    {
      key: 'fullName',
      label: 'Full name',
      type: 'text'
    },
    {
      key: 'email',
      label: 'Email address',
      type: 'email'
    },
    {
      key: 'phone',
      label: 'Phone number',
      type: 'tel'
    },
    {
      key: 'dob',
      label: 'Date of birth',
      type: 'date'
    },
    {
      key: 'gender',
      label: 'Gender',
      type: 'select',
      options: ['Female', 'Male', 'Other', 'Prefer not to say']
    },
    {
      key: 'address',
      label: 'Home address',
      type: 'text'
    },
    {
      key: 'emergencyName',
      label: 'Emergency contact name',
      type: 'text'
    },
    {
      key: 'emergencyPhone',
      label: 'Emergency contact phone',
      type: 'tel'
    }
  ];

  /* ===== Page elements ===== */
  const profileFields = document.getElementById('profileFields');
  const headerSubtitle = document.getElementById('headerSubtitle');
  const feedback = document.getElementById('profileFeedback');

  const defaultSubtitle =
    'View your details. Use Edit beside any field to change it.';

  let editingKey = null;

  /* ===== Date formatting ===== */
  function formatDate(value, fullMonth) {
    if (!value) return 'Not provided';

    const date = new Date(value + 'T12:00:00');

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: fullMonth ? 'long' : 'short',
      year: 'numeric'
    });
  }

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

  /* ===== Display field value ===== */
  function displayValue(key) {
    if (key === 'dob') {
      return formatDate(patient.dob, true);
    }

    return patient[key] || 'Not provided';
  }

  /* ===== Update profile summary ===== */
  function renderSummary() {
    const initials = getInitials(patient.fullName);

    document.getElementById('headerInitials').textContent = initials;
    document.getElementById('profileInitials').textContent = initials;

    document.getElementById('headerName').textContent = patient.fullName;
    document.getElementById('profileName').textContent = patient.fullName;

    document.getElementById('patientId').textContent =
      'Patient ID: ' + patient.id;

    document.getElementById('summaryEmail').textContent =
      patient.email || 'Not provided';

    document.getElementById('summaryPhone').textContent =
      patient.phone || 'Not provided';

    document.getElementById('summaryRegistered').textContent =
      formatDate(patient.registered, false);
  }

  /* ===== Show feedback ===== */
  function showFeedback(message) {
    feedback.textContent = message;
    feedback.hidden = false;
  }

  function hideFeedback() {
    feedback.hidden = true;
    feedback.textContent = '';
  }

  /* ===== Pencil icon ===== */
  function createEditIcon() {
    const namespace = 'http://www.w3.org/2000/svg';

    const svg = document.createElementNS(namespace, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');

    const use = document.createElementNS(namespace, 'use');
    use.setAttribute('href', '#icon-edit');

    svg.appendChild(use);

    return svg;
  }

  /* ===== Create normal information row ===== */
  function createInfoRow(field) {
    const row = document.createElement('div');
    row.className = 'info-row';
    row.id = 'row-' + field.key;

    const content = document.createElement('div');
    content.className = 'info-content';

    const label = document.createElement('span');
    label.className = 'info-label';
    label.textContent = field.label;

    const value = document.createElement('p');
    value.className = 'info-value';
    value.textContent = displayValue(field.key);

    content.appendChild(label);
    content.appendChild(value);

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'edit-btn';
    editBtn.setAttribute('aria-label', 'Edit ' + field.label);

    editBtn.appendChild(createEditIcon());
    editBtn.appendChild(document.createTextNode('Edit'));

    editBtn.addEventListener('click', function () {
      openEditor(field);
    });

    row.appendChild(content);
    row.appendChild(editBtn);

    return row;
  }

  /* ===== Render all fields ===== */
  function renderFields() {
    profileFields.replaceChildren();

    fields.forEach(function (field) {
      profileFields.appendChild(createInfoRow(field));
    });
  }

  /* ===== Restore a normal row ===== */
  function restoreRow(key) {
    const field = fields.find(function (item) {
      return item.key === key;
    });

    const oldRow = document.getElementById('row-' + key);

    if (field && oldRow) {
      const newRow = createInfoRow(field);
      oldRow.replaceWith(newRow);

      return newRow;
    }

    return null;
  }

  /* ===== Close editor ===== */
  function closeEditor() {
    if (!editingKey) return null;

    const row = restoreRow(editingKey);

    editingKey = null;
    headerSubtitle.textContent = defaultSubtitle;

    return row;
  }

  /* ===== Create input ===== */
  function createInput(field) {
    let input;

    if (field.type === 'select') {
      input = document.createElement('select');

      field.options.forEach(function (optionValue) {
        const option = document.createElement('option');

        option.value = optionValue;
        option.textContent = optionValue;

        input.appendChild(option);
      });

    } else {
      input = document.createElement('input');
      input.type = field.type;

      if (field.type !== 'date') {
        input.maxLength = 200;
      }
    }

    input.id = 'input-' + field.key;
    input.className = 'edit-input';
    input.name = field.key;
    input.value = patient[field.key] || '';
    input.required = true;

    if (field.type === 'date') {
      const today = new Date();

      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');

      input.max = year + '-' + month + '-' + day;
    }

    return input;
  }

  /* ===== Validate edited value ===== */
  function validateValue(field, value) {
    if (!value) {
      return 'Please enter ' + field.label.toLowerCase() + '.';
    }

    if (field.type === 'tel') {
      const digits = value.replace(/\D/g, '');

      if (digits.length < 9 || digits.length > 15 ||
          !/^\+?[\d\s()-]+$/.test(value)) {
        return 'Please enter a valid phone number.';
      }
    }

    if (field.type === 'email' &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Please enter a valid email address.';
    }

    return '';
  }

  /* ===== Open inline editor ===== */
  function openEditor(field) {

    // Only one field is edited at a time.
    if (editingKey) {
      closeEditor();
    }

    hideFeedback();

    editingKey = field.key;

    headerSubtitle.textContent =
      'Editing one field. Save or Cancel to finish.';

    const row = document.getElementById('row-' + field.key);

    row.classList.add('editing');
    row.replaceChildren();

    const form = document.createElement('form');
    form.className = 'edit-form';
    form.noValidate = true;

    const fieldWrap = document.createElement('div');
    fieldWrap.className = 'edit-field';

    const label = document.createElement('label');
    label.htmlFor = 'input-' + field.key;
    label.textContent = field.label;

    const input = createInput(field);

    const error = document.createElement('p');
    error.className = 'field-error';
    error.id = 'error-' + field.key;
    error.setAttribute('role', 'alert');
    error.hidden = true;

    input.setAttribute('aria-describedby', error.id);

    fieldWrap.appendChild(label);
    fieldWrap.appendChild(input);
    fieldWrap.appendChild(error);

    const actions = document.createElement('div');
    actions.className = 'edit-actions';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.className = 'save-btn';
    saveBtn.textContent = 'Save';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'cancel-btn';
    cancelBtn.textContent = 'Cancel';

    actions.appendChild(saveBtn);
    actions.appendChild(cancelBtn);

    form.appendChild(fieldWrap);
    form.appendChild(actions);

    row.appendChild(form);

    /* ===== Save edited field ===== */
    form.addEventListener('submit', function (event) {
      event.preventDefault();

      const value = input.value.trim();
      const problem = validateValue(field, value);

      if (problem) {
        error.textContent = problem;
        error.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }

      // Demo update for this page.
      patient[field.key] = value;

      const restoredRow = closeEditor();

      renderSummary();

      showFeedback(field.label + ' updated successfully (demo).');

      if (restoredRow) {
        restoredRow.querySelector('.edit-btn').focus();
      }
    });

    /* ===== Cancel editing ===== */
    cancelBtn.addEventListener('click', function () {
      const restoredRow = closeEditor();

      if (restoredRow) {
        restoredRow.querySelector('.edit-btn').focus();
      }
    });

    input.focus();
  }

  /* ===== Logout confirmation ===== */
  const logoutBtn = document.getElementById('logoutBtn');
  const logoutDialog = document.getElementById('logoutDialog');
  const cancelLogout = document.getElementById('cancelLogout');
  const confirmLogout = document.getElementById('confirmLogout');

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

  /* ===== Profile image upload ===== */
const photoInput = document.getElementById('profilePhotoInput');
const changePhotoBtn = document.getElementById('changePhotoBtn');
const removePhotoBtn = document.getElementById('removePhotoBtn');

const profileImage = document.getElementById('profileImage');
const profileInitials = document.getElementById('profileInitials');
const photoFeedback = document.getElementById('photoFeedback');

let photoUrl = null;

function showPhotoFeedback(message) {
  photoFeedback.textContent = message;
  photoFeedback.hidden = false;
}

/* Open file selector */
changePhotoBtn.addEventListener('click', function () {
  photoInput.click();
});

/* Preview selected image */
photoInput.addEventListener('change', function () {
  const file = photoInput.files[0];

  if (!file) return;

  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

  if (!allowedTypes.includes(file.type)) {
    showPhotoFeedback('Please select a JPG, PNG, or WebP image.');
    photoInput.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showPhotoFeedback('Image must be smaller than or equal to 5 MB.');
    photoInput.value = '';
    return;
  }

  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
  }

  photoUrl = URL.createObjectURL(file);

  profileImage.src = photoUrl;
  profileImage.hidden = false;
  profileInitials.hidden = true;

  removePhotoBtn.hidden = false;

  showPhotoFeedback('Profile photo selected.');

  photoInput.value = '';
});

/* Remove image */
removePhotoBtn.addEventListener('click', function () {
  profileImage.removeAttribute('src');
  profileImage.hidden = true;
  profileInitials.hidden = false;

  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
    photoUrl = null;
  }

  removePhotoBtn.hidden = true;

  showPhotoFeedback('Profile photo removed.');
});

  /* ===== Initialize page ===== */
  renderSummary();
  renderFields();

});


