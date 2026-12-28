-- ==========================================
-- Unicare Patient Management System
-- Location: database/schema.sql
-- ==========================================

USE Patient_Management_System;

-- ===== 1. USERS =====
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,

    role ENUM('PATIENT', 'DOCTOR', 'ADMIN') NOT NULL,

    status ENUM(
        'PENDING', 'ACTIVE', 'REJECTED', 'INACTIVE'
    ) NOT NULL,

    photo_path VARCHAR(255) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ===== 2. DOCTORS =====
CREATE TABLE doctors (
    doctor_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    specialization VARCHAR(50) NOT NULL,
    license_number VARCHAR(30) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,

    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id),

    FOREIGN KEY (reviewed_by)
        REFERENCES users(user_id)
);

-- ===== 3. PATIENTS =====
CREATE TABLE patients (
    patient_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    date_of_birth DATE NOT NULL,

    gender ENUM('Female', 'Male', 'Other') NOT NULL,

    address VARCHAR(255) NULL,
    emergency_contact_name VARCHAR(100) NULL,
    emergency_contact_phone VARCHAR(20) NULL,

    status ENUM('ACTIVE', 'INACTIVE')
        NOT NULL DEFAULT 'ACTIVE',

    created_by INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id),

    FOREIGN KEY (created_by)
        REFERENCES doctors(doctor_id)
);

-- ===== 4. APPOINTMENTS =====
CREATE TABLE appointments (
    appointment_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    appointment_datetime DATETIME NOT NULL,
    reason VARCHAR(255) NOT NULL,

    status ENUM(
        'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'
    ) NOT NULL DEFAULT 'PENDING',

    created_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (patient_id)
        REFERENCES patients(patient_id),

    FOREIGN KEY (doctor_id)
        REFERENCES doctors(doctor_id),

    FOREIGN KEY (created_by)
        REFERENCES users(user_id)
);

-- ===== 5. CONSULTATIONS =====
CREATE TABLE consultations (
    consultation_id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT NULL UNIQUE,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    visit_date DATE NOT NULL,
    diagnosis VARCHAR(150) NOT NULL,
    notes TEXT NOT NULL,
    next_steps TEXT NULL,
    follow_up_date DATE NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (appointment_id)
        REFERENCES appointments(appointment_id),

    FOREIGN KEY (patient_id)
        REFERENCES patients(patient_id),

    FOREIGN KEY (doctor_id)
        REFERENCES doctors(doctor_id)
);

-- ===== 6. PATIENT NOTES =====
CREATE TABLE patient_notes (
    note_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    message VARCHAR(500) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (patient_id)
        REFERENCES patients(patient_id),

    FOREIGN KEY (doctor_id)
        REFERENCES doctors(doctor_id)
);

-- ===== 7. ACCESS LOG =====
CREATE TABLE access_log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT NOT NULL,
    patient_id INT NOT NULL,
    action VARCHAR(30) NOT NULL,
    accessed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (doctor_id)
        REFERENCES doctors(doctor_id),

    FOREIGN KEY (patient_id)
        REFERENCES patients(patient_id)
);

USE Patient_Management_System;

-- ===== 8. MESSAGES =====
CREATE TABLE messages (
    message_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    sender_role ENUM('PATIENT', 'DOCTOR') NOT NULL,

    type ENUM('text', 'audio', 'video', 'image', 'file')
        NOT NULL DEFAULT 'text',
    body VARCHAR(500) NULL,

    -- attachments: the file stays on disk, only its details are stored
    file_path VARCHAR(255) NULL,
    file_name VARCHAR(255) NULL,
    mime_type VARCHAR(100) NULL,
    file_size INT NULL,
    duration_seconds INT NULL,

    reply_to_id INT NULL,
    status ENUM('sent', 'delivered', 'read') NOT NULL DEFAULT 'sent',
    edited_at DATETIME NULL,
    deleted_by_patient TINYINT(1) NOT NULL DEFAULT 0,
    deleted_by_doctor TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (patient_id) REFERENCES patients(patient_id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id),
    FOREIGN KEY (reply_to_id) REFERENCES messages(message_id)
        ON DELETE SET NULL,

    INDEX idx_chat (patient_id, doctor_id, message_id)
);