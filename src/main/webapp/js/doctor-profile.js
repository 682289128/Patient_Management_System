/* =========================================================
   Unicare - Doctor Profile
   Location: src/main/webapp/js/doctor-profile.js
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  // DEMO MODE: uses the sample doctor below so you can build and test
  // before the servlet exists. Change this to false when it is ready.
  const USE_DEMO = true;

  /* ===== Profile photo settings ===== */
  const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const PHOTO_MAX_BYTES = 5 * 1024 * 1024;   // 5 MB before resizing
  const PHOTO_SIZE = 400;                    // saved as a 400 x 400 square
  const PHOTO_KEY = 'unicare.doctorPhoto';   // demo storage key (browser only)

  /* ===== Demo doctor (same shape the servlet must return) ===== */
  let doctor = {
    fullName: 'Dr. Amina Bello',
    email: 'amina.bello@email.com',
    phone: '0700 555 123',
    specialization: 'General Practice',
    license: 'MD-102233',
    registered: '03 Oct 2026',
    photoUrl: ''          // empty = no photo, show initials
  };

  const specializations = [
    'General Practice',
    'Pediatrics',
    'Cardiology',
    'Dermatology'
  ];

  /* ===== The rows of the Personal Information card ===== */
  const fields = [
    { key: 'fullName',       label: 'Full name',              type: 'text' },
    { key: 'email',          label: 'Email address',          type: 'email' },
    { key: 'phone',          label: 'Phone number',           type: 'tel' },
    { key: 'specialization', label: 'Specialization',         type: 'select' },
    { key: 'license',        label: 'Medical license number', type: 'readonly' }
  ];

  /* ===== Page elements ===== */
  const fieldList = document.getElementById('fieldList');
  const feedback = document.getElementById('profileFeedback');

  const photoInput = document.getElementById('photoInput');
  const changePhotoBtn = document.getElementById('changePhotoBtn');
  const removePhotoBtn = document.getElementById('removePhotoBtn');
  const avatarEditBtn = document.getElementById('avatarEditBtn');
  const photoMsg = document.getElementById('photoMsg');
  const removePhotoDialog = document.getElementById('removePhotoDialog');

  // The row being edited: { key, draft, error }  (null = nothing is being edited)
  let editing = null;
  let activeInput = null;

  /* ===== Helpers ===== */
  function setText(id, text) {
    document.getElementById(id).textContent = text;
  }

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

  function roleTitle(specialization) {
    return specialization === 'General Practice'
      ? 'General Practitioner'
      : specialization;
  }

  function labelOf(key) {
    return fields.find(function (f) { return f.key === key; }).label;
  }

  function showFeedback(message) {
    feedback.textContent = message;
    feedback.hidden = false;
  }

  /* ===== Avatar: photo if there is one, otherwise initials ===== */
  function setAvatar(id, initials) {
    const box = document.getElementById(id);

    box.replaceChildren();

    if (!doctor.photoUrl) {
      box.textContent = initials;
      return;
    }

    const image = document.createElement('img');
    image.alt = '';
    image.src = doctor.photoUrl;

    // If the photo cannot be loaded, fall back to the initials
    image.addEventListener('error', function () {
      box.replaceChildren();
      box.textContent = initials;
    });

    box.appendChild(image);
  }

  /* ===== Sidebar, header and summary card ===== */
  function renderIdentity() {
    const initials = getInitials(doctor.fullName);
    const title = roleTitle(doctor.specialization);

    setAvatar('sidebarInitials', initials);
    setAvatar('headerInitials', initials);
    setAvatar('profileInitials', initials);

    setText('sidebarDoctorName', doctor.fullName);
    setText('headerDoctorName', doctor.fullName);
    setText('summaryName', doctor.fullName);

    setText('doctorSpecialty', title);
    setText('summaryRole', title);

    setText('summaryEmail', doctor.email);
    setText('summaryPhone', doctor.phone);
    setText('summaryRegistered', doctor.registered);

    renderPhotoControls();
  }

  /* ===== Upload / Change / Remove buttons ===== */
  function renderPhotoControls() {
    const hasPhoto = !!doctor.photoUrl;

    changePhotoBtn.textContent = hasPhoto ? 'Change photo' : 'Upload photo';
    removePhotoBtn.hidden = !hasPhoto;
  }

  /* ===== Validation (the servlet must repeat these checks) ===== */
  function validate(key, value) {
    if (key === 'fullName' && value.length < 3) {
      return 'Please enter your full name.';
    }
    if (key === 'email' && !/^\S+@\S+\.\S+$/.test(value)) {
      return 'Please enter a valid email address.';
    }
    if (key === 'phone' && !/^\+?[0-9\s-]{9,15}$/.test(value)) {
      return 'Please enter a valid phone number.';
    }
    if (key === 'specialization' && specializations.indexOf(value) === -1) {
      return 'Please select your specialization.';
    }
    return '';
  }

  /* ===== Input for the row being edited ===== */
  function createInput(field) {
    let input;

    if (field.type === 'select') {
      input = document.createElement('select');

      specializations.forEach(function (name) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        input.appendChild(option);
      });
    } else {
      input = document.createElement('input');
      input.type = field.type;
    }

    input.className = 'field-input';
    input.value = editing.draft;
    input.setAttribute('aria-label', field.label);

    input.addEventListener('input', function () {
      editing.draft = input.value;
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') saveField();
      if (event.key === 'Escape') cancelEdit();
    });

    activeInput = input;
    return input;
  }

  /* ===== Create one row ===== */
  function createRow(field) {
    const isEditing = editing && editing.key === field.key;

    const row = document.createElement('div');
    row.className = 'field-row' + (isEditing ? ' editing' : '');

    const main = document.createElement('div');
    main.className = 'field-main';

    const label = document.createElement('span');
    label.className = 'field-label';
    label.textContent = field.label;
    main.appendChild(label);

    const actions = document.createElement('div');
    actions.className = 'row-actions';

    if (isEditing) {
      main.appendChild(createInput(field));

      if (editing.error) {
        const error = document.createElement('p');
        error.className = 'field-error';
        error.textContent = editing.error;
        main.appendChild(error);
      }

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'primary-btn';
      saveBtn.textContent = 'Save';
      saveBtn.addEventListener('click', saveField);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'secondary-btn';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', cancelEdit);

      actions.appendChild(saveBtn);
      actions.appendChild(cancelBtn);

    } else {
      const value = document.createElement('div');
      value.className = 'field-value';
      value.textContent = doctor[field.key];
      main.appendChild(value);

      if (field.type === 'readonly') {
        const badge = document.createElement('span');
        badge.className = 'status approved';
        badge.textContent = 'Verified';
        actions.appendChild(badge);
      } else {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'action-btn';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', function () {
          startEdit(field.key);
        });
        actions.appendChild(editBtn);
      }
    }

    row.appendChild(main);
    row.appendChild(actions);

    return row;
  }

  /* ===== Show all rows ===== */
  function renderFields() {
    fieldList.replaceChildren();
    activeInput = null;

    fields.forEach(function (field) {
      fieldList.appendChild(createRow(field));
    });

    if (activeInput) activeInput.focus();
  }

  /* ===== Edit mode ===== */
  function startEdit(key) {
    feedback.hidden = true;
    editing = { key: key, draft: doctor[key], error: '' };
    renderFields();
  }

  function cancelEdit() {
    editing = null;
    renderFields();
  }

  function applyChange(key, value, suffix) {
    doctor[key] = value;
    editing = null;

    renderIdentity();
    renderFields();
    showFeedback(labelOf(key) + ' updated' + suffix + '.');
  }

  function showSaveError(message) {
    if (!editing) return;
    editing.error = message;
    renderFields();
  }

  // REAL MODE: POST ../doctor-profile with "field" and "value".
  // The servlet must check the user is a logged-in DOCTOR, validate again,
  // update only that doctor's own row (never the license number), and reply:
  //   { "success": true }  or  { "success": false, "message": "..." }
  function saveField() {
    if (!editing) return;

    const key = editing.key;
    const value = editing.draft.trim();

    const problem = validate(key, value);
    if (problem) {
      showSaveError(problem);
      return;
    }

    if (USE_DEMO) {
      applyChange(key, value, ' (demo)');
      return;
    }

    fetch('../doctor-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ field: key, value: value })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.success) {
          applyChange(key, value, '');
        } else {
          showSaveError(result.message || 'Could not save. Please try again.');
        }
      })
      .catch(function () {
        showSaveError('Could not reach the server. Please try again.');
      });
  }

  /* =========================================================
     Profile photo
     ========================================================= */

  /* ===== Small status line under the photo buttons ===== */
  function showPhotoMessage(message, isError) {
    photoMsg.textContent = message;
    photoMsg.classList.toggle('error', !!isError);
    photoMsg.hidden = !message;
  }

  /* ===== Disable the buttons while a photo is being saved ===== */
  function setPhotoBusy(isBusy) {
    changePhotoBtn.disabled = isBusy;
    removePhotoBtn.disabled = isBusy;
    avatarEditBtn.disabled = isBusy;
  }

  /* ===== Check the chosen file before using it ===== */
  function checkPhotoFile(file) {
    if (PHOTO_TYPES.indexOf(file.type) === -1) {
      return 'Choose a JPG, PNG or WebP image.';
    }
    if (file.size > PHOTO_MAX_BYTES) {
      return 'That photo is too large. Choose one under 5 MB.';
    }
    return '';
  }

  /* ===== Crop to a centered square, shrink, and save as JPEG ===== */
  function prepareSquarePhoto(file) {
    return new Promise(function (resolve, reject) {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();

      image.onload = function () {
        URL.revokeObjectURL(objectUrl);

        const side = Math.min(image.naturalWidth, image.naturalHeight);
        const startX = (image.naturalWidth - side) / 2;
        const startY = (image.naturalHeight - side) / 2;
        const outSize = Math.min(side, PHOTO_SIZE);

        const canvas = document.createElement('canvas');
        canvas.width = outSize;
        canvas.height = outSize;

        const context = canvas.getContext('2d');

        // White background so transparent PNGs do not turn black
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, outSize, outSize);
        context.drawImage(image, startX, startY, side, side, 0, 0, outSize, outSize);

        canvas.toBlob(function (blob) {
          if (!blob) {
            reject(new Error('Could not process image'));
            return;
          }

          resolve({
            blob: blob,
            dataUrl: canvas.toDataURL('image/jpeg', 0.85)
          });
        }, 'image/jpeg', 0.85);
      };

      image.onerror = function () {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not read image'));
      };

      image.src = objectUrl;
    });
  }

  /* ===== Show the new (or removed) photo everywhere ===== */
  function applyPhoto(url, message) {
    doctor.photoUrl = url;

    renderIdentity();
    showPhotoMessage('', false);
    showFeedback(message);
  }

  /* ===== Save a new photo ===== */
  // REAL MODE: POST ../doctor-photo as multipart/form-data, field name "photo".
  // The servlet must:
  //   - use @MultipartConfig and check the user is a logged-in DOCTOR
  //   - accept only JPEG, PNG or WebP (check the file contents, not just the name)
  //   - reject files over the size limit
  //   - save under a new random file name (never use the uploaded file name)
  //   - store the path in the doctor's own row (for example doctors.photo_path)
  // and reply:  { "success": true, "photoUrl": "..." }
  //        or:  { "success": false, "message": "..." }
  function savePhoto(prepared) {
    if (USE_DEMO) {
      try {
        localStorage.setItem(PHOTO_KEY, prepared.dataUrl);
      } catch (e) { /* storage full or blocked: photo stays for this visit only */ }

      applyPhoto(prepared.dataUrl, 'Profile photo updated (demo).');
      setPhotoBusy(false);
      return;
    }

    const formData = new FormData();
    formData.append('photo', prepared.blob, 'photo.jpg');

    fetch('../doctor-photo', { method: 'POST', body: formData })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.success) {
          // The extra number makes the browser load the new picture
          applyPhoto(result.photoUrl + '?v=' + Date.now(), 'Profile photo updated.');
        } else {
          showPhotoMessage(result.message || 'Could not save the photo. Please try again.', true);
        }
      })
      .catch(function () {
        showPhotoMessage('Could not reach the server. Please try again.', true);
      })
      .then(function () {
        setPhotoBusy(false);
      });
  }

  /* ===== A file was chosen ===== */
  function handlePhotoChosen() {
    const file = photoInput.files[0];

    if (!file) return;

    feedback.hidden = true;

    const problem = checkPhotoFile(file);
    if (problem) {
      showPhotoMessage(problem, true);
      photoInput.value = '';
      return;
    }

    setPhotoBusy(true);
    showPhotoMessage('Saving photo...', false);

    prepareSquarePhoto(file)
      .then(savePhoto)
      .catch(function () {
        showPhotoMessage('We could not read that image. Try a different one.', true);
        setPhotoBusy(false);
      })
      .then(function () {
        // Lets the same file be chosen again later
        photoInput.value = '';
      });
  }

  /* ===== Remove the photo ===== */
  // REAL MODE: POST ../doctor-photo with action=remove. The servlet deletes the
  // doctor's own file, clears photo_path, and replies { "success": true }.
  function removePhoto() {
    removePhotoDialog.close();
    feedback.hidden = true;

    setPhotoBusy(true);
    showPhotoMessage('Removing photo...', false);

    if (USE_DEMO) {
      try {
        localStorage.removeItem(PHOTO_KEY);
      } catch (e) { /* ignore */ }

      applyPhoto('', 'Profile photo removed (demo).');
      setPhotoBusy(false);
      return;
    }

    fetch('../doctor-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ action: 'remove' })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.success) {
          applyPhoto('', 'Profile photo removed.');
        } else {
          showPhotoMessage(result.message || 'Could not remove the photo. Please try again.', true);
        }
      })
      .catch(function () {
        showPhotoMessage('Could not reach the server. Please try again.', true);
      })
      .then(function () {
        setPhotoBusy(false);
      });
  }

  /* ===== Photo buttons ===== */
  function openFilePicker() {
    photoInput.click();
  }

  changePhotoBtn.addEventListener('click', openFilePicker);
  avatarEditBtn.addEventListener('click', openFilePicker);
  photoInput.addEventListener('change', handlePhotoChosen);

  removePhotoBtn.addEventListener('click', function () {
    removePhotoDialog.showModal();
  });

  document.getElementById('cancelRemovePhoto').addEventListener('click', function () {
    removePhotoDialog.close();
  });

  document.getElementById('confirmRemovePhoto').addEventListener('click', removePhoto);

  /* ===== Load the profile ===== */
  // REAL MODE: GET ../doctor-profile must return JSON for the logged-in doctor:
  //   { "fullName": "Dr. Amina Bello", "email": "amina.bello@email.com",
  //     "phone": "0700 555 123", "specialization": "General Practice",
  //     "license": "MD-102233", "registered": "03 Oct 2026",
  //     "photoUrl": "uploads/doctors/8f3a1c.jpg" }     (photoUrl: "" when none)
  function loadProfile() {
    if (USE_DEMO) {
      try {
        doctor.photoUrl = localStorage.getItem(PHOTO_KEY) || '';
      } catch (e) {
        doctor.photoUrl = '';
      }

      renderIdentity();
      renderFields();
      return;
    }

    fetch('../doctor-profile')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        doctor = data;
        doctor.photoUrl = data.photoUrl || '';
        renderIdentity();
        renderFields();
      })
      .catch(function () {
        fieldList.textContent = 'Could not load your profile. Please refresh.';
      });
  }

  /* ===== Logout confirmation ===== */
  const logoutDialog = document.getElementById('logoutDialog');

  document.getElementById('logoutBtn').addEventListener('click', function () {
    logoutDialog.showModal();
  });

  document.getElementById('cancelLogout').addEventListener('click', function () {
    logoutDialog.close();
  });

  // REAL MODE: ../logout is the Logout servlet, which ends the session.
  document.getElementById('confirmLogout').addEventListener('click', function () {
    window.location.href = USE_DEMO ? '../login.html' : '../logout';
  });

  /* ===== Initialize page ===== */
  loadProfile();

});
