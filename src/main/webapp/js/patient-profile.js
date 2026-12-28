/* =========================================================
   Unicare - Patient Profile
   Location: src/main/webapp/js/patient-profile.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ===== Backend endpoint ===== */

  const API = '../api/patient/profile';

  /* ===== Patient data ===== */

  let patient = {};
  let editingKey = null;
  let saving = false;

  /* ===== Editable fields ===== */

  const fields = [
    {
      key: 'fullName',
      label: 'Full name',
      type: 'text',
      maxLength: 100
    },
    {
      key: 'email',
      label: 'Email address',
      type: 'email',
      maxLength: 150
    },
    {
      key: 'phone',
      label: 'Phone number',
      type: 'tel',
      maxLength: 20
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
      options: ['Female', 'Male', 'Other']
    },
    {
      key: 'address',
      label: 'Home address',
      type: 'text',
      maxLength: 255,
      optional: true
    },
    {
      key: 'emergencyName',
      label: 'Emergency contact name',
      type: 'text',
      maxLength: 100,
      optional: true
    },
    {
      key: 'emergencyPhone',
      label: 'Emergency contact phone',
      type: 'tel',
      maxLength: 20,
      optional: true
    }
  ];

  /* ===== Page elements ===== */

  const profileFields =
    document.getElementById('profileFields');

  const headerSubtitle =
    document.getElementById('headerSubtitle');

  const feedback =
    document.getElementById('profileFeedback');

  const photoInput =
    document.getElementById('profilePhotoInput');

  const changePhotoBtn =
    document.getElementById('changePhotoBtn');

  const removePhotoBtn =
    document.getElementById('removePhotoBtn');

  const profileImage =
    document.getElementById('profileImage');

  const profileInitials =
    document.getElementById('profileInitials');

  const photoFeedback =
    document.getElementById('photoFeedback');

  const defaultSubtitle =
    'View your details. Use Edit beside any field to change it.';

  /* ===== Backend request ===== */

  async function requestProfile(options = {}) {

    const response = await fetch(API, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...options
    });

    if (response.status === 401 ||
        response.status === 403) {

      window.location.href = '../login.html';

      throw new Error('Please log in again.');
    }

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || 'Something went wrong.'
      );
    }

    return data;
  }

  /* ===== Load patient profile ===== */

  async function loadProfile() {

    const data = await requestProfile();

    patient = data.patient;

    renderSummary();
    renderFields();
    renderPhoto();
  }

  /* ===== Date formatting ===== */

  function formatDate(value, fullMonth) {

    if (!value) return 'Not provided';

    const datePart = String(value).substring(0, 10);

    const date = new Date(datePart + 'T12:00:00');

    if (Number.isNaN(date.getTime())) {
      return 'Not provided';
    }

    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: fullMonth ? 'long' : 'short',
      year: 'numeric'
    });
  }

  /* ===== Patient initials ===== */

  function getInitials(name) {

    return (name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join('') || '--';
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

    document.getElementById('headerInitials')
      .textContent = initials;

    profileInitials.textContent = initials;

    document.getElementById('headerName')
      .textContent = patient.fullName;

    document.getElementById('profileName')
      .textContent = patient.fullName;

    document.getElementById('patientId')
      .textContent =
        'Patient ID: PT-' +
        String(patient.id).padStart(4, '0');

    document.getElementById('summaryEmail')
      .textContent = patient.email || 'Not provided';

    document.getElementById('summaryPhone')
      .textContent = patient.phone || 'Not provided';

    document.getElementById('summaryRegistered')
      .textContent = formatDate(patient.registered, false);
  }

  /* ===== Feedback messages ===== */

  function showFeedback(message, isError = false) {

    feedback.textContent = message;
    feedback.hidden = false;

    feedback.classList.toggle('error', isError);
    feedback.classList.toggle('success', !isError);
  }

  function hideFeedback() {

    feedback.hidden = true;
    feedback.textContent = '';
  }

  function showPhotoFeedback(message, isError = false) {

    photoFeedback.textContent = message;
    photoFeedback.hidden = false;

    photoFeedback.classList.toggle('error', isError);
    photoFeedback.classList.toggle('success', !isError);
  }

  /* ===== Pencil icon ===== */

  function createEditIcon() {

    const namespace = 'http://www.w3.org/2000/svg';

    const svg = document.createElementNS(
      namespace, 'svg'
    );

    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');

    const use = document.createElementNS(
      namespace, 'use'
    );

    use.setAttribute('href', '#icon-edit');

    svg.appendChild(use);

    return svg;
  }

  /* ===== Create information row ===== */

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

    editBtn.setAttribute(
      'aria-label', 'Edit ' + field.label
    );

    editBtn.appendChild(createEditIcon());
    editBtn.appendChild(
      document.createTextNode('Edit')
    );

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

    fields.forEach(function (field, index) {

      const row = createInfoRow(field);

      row.style.setProperty('--row-index', index);

      profileFields.appendChild(row);
    });
  }

  /* ===== Restore normal row ===== */

  function restoreRow(key) {

    const field = fields.find(function (item) {
      return item.key === key;
    });

    const oldRow =
      document.getElementById('row-' + key);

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

      if (field.maxLength) {
        input.maxLength = field.maxLength;
      }
    }

    input.id = 'input-' + field.key;
    input.className = 'edit-input';
    input.name = field.key;

    input.value = patient[field.key] || '';
    input.required = !field.optional;

    if (field.type === 'date') {

      const today = new Date();

      const year = today.getFullYear();

      const month = String(
        today.getMonth() + 1
      ).padStart(2, '0');

      const day = String(
        today.getDate()
      ).padStart(2, '0');

      input.max = year + '-' + month + '-' + day;
    }

    return input;
  }

  /* ===== Validate edited value ===== */

  function validateValue(field, value) {

    if (!value && !field.optional) {

      return 'Please enter ' +
        field.label.toLowerCase() + '.';
    }

    if (!value && field.optional) {
      return '';
    }

    if (field.type === 'tel') {

      const digits = value.replace(/\D/g, '');

      if (digits.length < 9 ||
          digits.length > 15 ||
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

  /* ===== Save profile to database ===== */

  async function saveProfile(updatedPatient) {

    const formData = new URLSearchParams();

    formData.set('action', 'update');

    fields.forEach(function (field) {

      formData.set(
        field.key,
        updatedPatient[field.key] || ''
      );
    });

    return await requestProfile({
      method: 'POST',
      body: formData
    });
  }

  /* ===== Open inline editor ===== */

  function openEditor(field) {

    if (saving) return;

    if (editingKey) {
      closeEditor();
    }

    hideFeedback();

    editingKey = field.key;

    headerSubtitle.textContent =
      'Editing one field. Save or Cancel to finish.';

    const row =
      document.getElementById('row-' + field.key);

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

    form.addEventListener('submit', async function (event) {

      event.preventDefault();

      if (saving) return;

      const value = input.value.trim();

      const problem = validateValue(field, value);

      if (problem) {

        error.textContent = problem;
        error.hidden = false;

        input.setAttribute('aria-invalid', 'true');
        input.focus();

        return;
      }

      const updatedPatient = {
        ...patient,
        [field.key]: value
      };

      saving = true;

      saveBtn.disabled = true;
      cancelBtn.disabled = true;
      input.disabled = true;

      saveBtn.textContent = 'Saving...';

      try {

        await saveProfile(updatedPatient);

        patient = updatedPatient;

        const restoredRow = closeEditor();

        renderSummary();

        showFeedback(
          field.label + ' updated successfully.'
        );

        if (restoredRow) {
          restoredRow.querySelector('.edit-btn').focus();
        }

      } catch (err) {

        error.textContent = err.message;
        error.hidden = false;

      } finally {

        saving = false;

        saveBtn.disabled = false;
        cancelBtn.disabled = false;
        input.disabled = false;

        saveBtn.textContent = 'Save';
      }
    });

    /* ===== Cancel editing ===== */

    cancelBtn.addEventListener('click', function () {

      if (saving) return;

      const restoredRow = closeEditor();

      if (restoredRow) {
        restoredRow.querySelector('.edit-btn').focus();
      }
    });

    input.focus();
  }

  /* =====================================================
     PROFILE PICTURE FUNCTIONALITY
     ===================================================== */

  function renderPhoto() {

    if (patient.photoPath) {

      profileImage.src =
        API + '?action=photo&t=' + Date.now();

      profileImage.hidden = false;
      profileInitials.hidden = true;
      removePhotoBtn.hidden = false;

    } else {

      profileImage.removeAttribute('src');

      profileImage.hidden = true;
      profileInitials.hidden = false;
      removePhotoBtn.hidden = true;
    }
  }

  /* ===== Open file selector ===== */

  changePhotoBtn.addEventListener('click', function () {
    photoInput.click();
  });

  /* ===== Upload profile picture ===== */

  photoInput.addEventListener('change', async function () {

    const file = photoInput.files[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png'
    ];

    if (!allowedTypes.includes(file.type)) {

      showPhotoFeedback(
        'Please select a JPG or PNG image.', true
      );

      photoInput.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {

      showPhotoFeedback(
        'Image must be 5 MB or smaller.', true
      );

      photoInput.value = '';
      return;
    }

    const formData = new FormData();

    formData.append('action', 'uploadPhoto');
    formData.append('photo', file);

    changePhotoBtn.disabled = true;
    removePhotoBtn.disabled = true;

    showPhotoFeedback('Uploading profile picture...');

    try {

      await requestProfile({
        method: 'POST',
        body: formData
      });

      patient.photoPath = 'uploaded';

      renderPhoto();

      showPhotoFeedback(
        'Profile picture updated successfully.'
      );

    } catch (err) {

      showPhotoFeedback(err.message, true);

    } finally {

      changePhotoBtn.disabled = false;
      removePhotoBtn.disabled = false;
      photoInput.value = '';
    }
  });

  /* ===== Remove profile picture ===== */

  removePhotoBtn.addEventListener('click', async function () {

    changePhotoBtn.disabled = true;
    removePhotoBtn.disabled = true;

    try {

      const body = new URLSearchParams();

      body.set('action', 'removePhoto');

      await requestProfile({
        method: 'POST',
        body: body
      });

      patient.photoPath = null;

      renderPhoto();

      showPhotoFeedback(
        'Profile picture removed successfully.'
      );

    } catch (err) {

      showPhotoFeedback(err.message, true);

    } finally {

      changePhotoBtn.disabled = false;
      removePhotoBtn.disabled = false;
    }
  });

  /* =====================================================
     LOGOUT CONFIRMATION
     ===================================================== */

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

  confirmLogout.addEventListener('click', async function () {

    confirmLogout.disabled = true;
    confirmLogout.textContent = 'Logging out...';

    try {

      const body = new URLSearchParams();

      body.set('action', 'logout');

      await requestProfile({
        method: 'POST',
        body: body
      });

      window.location.href = '../login.html';

    } catch (err) {

      logoutDialog.close();

      showFeedback(
        'Logout failed. Please try again.', true
      );

    } finally {

      confirmLogout.disabled = false;
      confirmLogout.textContent = 'Logout';
    }
  });

  /* ===== Initialize page ===== */

  loadProfile().catch(function (err) {

    showFeedback(
      'Unable to load profile: ' + err.message,
      true
    );
  });

});