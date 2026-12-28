his project is a cllav=boartiUSE Patient_Management_System;

SET SQL_SAFE_UPDATES = 0;

UPDATE users
SET password_hash = '$2a$10$bCDuslZk29Q72cFIRcac8Oiid9x8Dkny3uY4Ll4BDserVFI3fXLh.'
WHERE email = 'admin@unicare.example';

SET SQL_SAFE_UPDATES = 1;

-- Check: expect one row, hash_length 60, hash_start $2a$
SELECT email, role, status, LENGTH(password_hash) AS hash_length, LEFT(password_hash, 4) AS hash_start
FROM users
WHERE email = 'admin@unicare.example';