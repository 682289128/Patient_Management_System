-- ==========================================
-- Unicare Patient Management System
-- Location: database/sample_data.sql
-- ==========================================

USE Patient_Management_System;

SET @demo_hash = 'PASTE_EXISTING_DEMO_BCRYPT_HASH';

START TRANSACTION;

-- ===== USERS =====

INSERT INTO users
(full_name, email, password_hash, role, status)
VALUES
('Demo Admin', 'admin@unicare.example',
 @demo_hash, 'ADMIN', 'ACTIVE');

SET @admin_id = LAST_INSERT_ID();

INSERT INTO users
(full_name, email, password_hash, role, status)
VALUES
('Dr. Amina Bello', 'amina@unicare.example',
 @demo_hash, 'DOCTOR', 'ACTIVE');

SET @doctor_user_id = LAST_INSERT_ID();

INSERT INTO users
(full_name, email, password_hash, role, status)
VALUES
('Dr. Samuel Mensah', 'samuel@unicare.example',
 @demo_hash, 'DOCTOR', 'PENDING');

SET @pending_doctor_user_id = LAST_INSERT_ID();

INSERT INTO users
(full_name, email, password_hash, role, status)
VALUES
('Grace Okafor', 'grace@unicare.example',
 @demo_hash, 'PATIENT', 'ACTIVE');

SET @patient_user_id = LAST_INSERT_ID();

-- ===== DOCTORS =====

INSERT INTO doctors
(user_id, specialization, license_number, phone,
 reviewed_by, reviewed_at)
VALUES
(@doctor_user_id, 'General Practice', 'MD-100001',
 '0700000101', @admin_id, CURRENT_TIMESTAMP);

SET @doctor_id = LAST_INSERT_ID();

INSERT INTO doctors
(user_id, specialization, license_number, phone)
VALUES
(@pending_doctor_user_id, 'Cardiology', 'MD-100002',
 '0700000102');

-- ===== PATIENTS =====

INSERT INTO patients
(user_id, full_name, email, phone, date_of_birth,
 gender, address, emergency_contact_name,
 emergency_contact_phone)
VALUES
(@patient_user_id, 'Grace Okafor',
 'grace@unicare.example', '0700123456',
 '1995-03-14', 'Female', '14 Palm Street, Nairobi',
 'Daniel Okafor', '0711987654');

SET @grace_id = LAST_INSERT_ID();

-- Patient added by a doctor without a login account

INSERT INTO patients
(user_id, full_name, email, phone, date_of_birth,
 gender, created_by)
VALUES
(NULL, 'John Kamau', 'john@unicare.example',
 '0722456789', '1981-06-20', 'Male', @doctor_id);

SET @john_id = LAST_INSERT_ID();

INSERT INTO patients
(full_name, email, phone, date_of_birth,
 gender, created_by)
VALUES
('Mary Adeyemi', 'mary@unicare.example',
 '0733222111', '1998-09-12', 'Female', @doctor_id);

SET @mary_id = LAST_INSERT_ID();

-- ===== APPOINTMENTS =====

INSERT INTO appointments
(patient_id, doctor_id, appointment_datetime,
 reason, status, created_by)
VALUES
(@grace_id, @doctor_id,
 '2026-12-02 09:00:00',
 'Routine consultation', 'COMPLETED', @patient_user_id);

SET @completed_appointment_id = LAST_INSERT_ID();

INSERT INTO appointments
(patient_id, doctor_id, appointment_datetime,
 reason, status, created_by)
VALUES
(@grace_id, @doctor_id,
 '2026-12-28 10:30:00',
 'Follow-up visit', 'CONFIRMED', @patient_user_id);

INSERT INTO appointments
(patient_id, doctor_id, appointment_datetime,
 reason, status, created_by)
VALUES
(@john_id, @doctor_id,
 '2026-12-28 11:15:00',
 'General consultation', 'PENDING', @doctor_user_id);

INSERT INTO appointments
(patient_id, doctor_id, appointment_datetime,
 reason, status, created_by)
VALUES
(@mary_id, @doctor_id,
 '2026-12-29 13:00:00',
 'Routine check-up', 'CANCELLED', @doctor_user_id);

-- ===== CONSULTATIONS =====

INSERT INTO consultations
(appointment_id, patient_id, doctor_id,
 visit_date, diagnosis, notes, next_steps,
 follow_up_date)
VALUES
(@completed_appointment_id, @grace_id, @doctor_id,
 '2026-12-02', 'Routine assessment',
 'Consultation completed and findings recorded.',
 'Attend the scheduled follow-up visit.',
 '2026-12-28');

-- ===== PATIENT NOTES =====

INSERT INTO patient_notes
(patient_id, doctor_id, message, is_read)
VALUES
(@grace_id, @doctor_id,
 'Your follow-up appointment is scheduled for 28 December.',
 0);

-- ===== ACCESS LOG =====

INSERT INTO access_log
(doctor_id, patient_id, action)
VALUES
(@doctor_id, @grace_id, 'VIEW_PROFILE'),
(@doctor_id, @grace_id, 'VIEW_CONSULTATIONS');

COMMIT;