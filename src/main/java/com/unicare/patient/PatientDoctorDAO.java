package com.unicare.patient;

import com.unicare.util.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class PatientDoctorDAO {

    // ===== Booking schedule: change the times here, in ONE place =====
    // Every doctor can be booked from FIRST_SLOT to LAST_SLOT (the START time
    // of the last appointment), one slot every SLOT_MINUTES minutes.
    public static final LocalTime FIRST_SLOT = LocalTime.of(8, 0);
    public static final LocalTime LAST_SLOT = LocalTime.of(16, 30);
    public static final int SLOT_MINUTES = 30;

    /** Approved doctors. Pass a specialization to filter, or null/blank for all. */
    public List<DoctorOption> findApprovedDoctors(String specialization) throws SQLException {
        boolean filtered = specialization != null && !specialization.isBlank();

        String sql = """
                SELECT d.doctor_id, u.full_name, d.specialization
                FROM doctors d
                JOIN users u ON u.user_id = d.user_id
                WHERE u.role = 'DOCTOR' AND u.status = 'ACTIVE'
                """
                + (filtered ? " AND d.specialization = ?\n" : "")
                + " ORDER BY d.specialization, u.full_name";

        List<DoctorOption> doctors = new ArrayList<>();

        try (Connection connection = DBConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            if (filtered) {
                statement.setString(1, specialization.trim());
            }

            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    doctors.add(new DoctorOption(
                            result.getInt("doctor_id"),
                            result.getString("full_name"),
                            result.getString("specialization")));
                }
            }
        }
        return doctors;
    }

    public boolean isApprovedDoctor(int doctorId) throws SQLException {
        try (Connection connection = DBConnection.getConnection()) {
            return isApprovedDoctor(connection, doctorId);
        }
    }

    /** Same check, on an open connection (used inside the booking transaction). */
    public static boolean isApprovedDoctor(Connection connection, int doctorId)
            throws SQLException {
        String sql = """
                SELECT 1
                FROM doctors d
                JOIN users u ON u.user_id = d.user_id
                WHERE d.doctor_id = ? AND u.role = 'DOCTOR' AND u.status = 'ACTIVE'
                """;

        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, doctorId);
            try (ResultSet result = statement.executeQuery()) {
                return result.next();
            }
        }
    }

    /**
     * Times still free for this doctor on this date.
     * A time is taken when the doctor has a PENDING or CONFIRMED appointment then.
     * Times that have already passed today are not offered.
     */
    public List<LocalTime> findFreeSlots(int doctorId, LocalDate date) throws SQLException {
        String sql = """
                SELECT appointment_datetime
                FROM appointments
                WHERE doctor_id = ?
                  AND appointment_datetime >= ?
                  AND appointment_datetime < ?
                  AND status IN ('PENDING', 'CONFIRMED')
                """;

        Set<LocalTime> taken = new HashSet<>();

        try (Connection connection = DBConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, doctorId);
            statement.setTimestamp(2, Timestamp.valueOf(date.atStartOfDay()));
            statement.setTimestamp(3, Timestamp.valueOf(date.plusDays(1).atStartOfDay()));

            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    taken.add(result.getTimestamp("appointment_datetime")
                            .toLocalDateTime().toLocalTime());
                }
            }
        }

        List<LocalTime> free = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (LocalTime time = FIRST_SLOT;
             !time.isAfter(LAST_SLOT);
             time = time.plusMinutes(SLOT_MINUTES)) {

            boolean alreadyPassed = !LocalDateTime.of(date, time).isAfter(now);

            if (!taken.contains(time) && !alreadyPassed) {
                free.add(time);
            }
        }
        return free;
    }

    /** True only for times that exist in the schedule (for example 10:30, never 10:07). */
    public static boolean isValidSlotTime(LocalTime time) {
        if (time.isBefore(FIRST_SLOT) || time.isAfter(LAST_SLOT)) {
            return false;
        }
        if (time.getSecond() != 0 || time.getNano() != 0) {
            return false;
        }
        long minutesFromStart = Duration.between(FIRST_SLOT, time).toMinutes();
        return minutesFromStart % SLOT_MINUTES == 0;
    }

    public record DoctorOption(int id, String name, String specialization) {
    }
}
