package com.unicare.patient;

import com.unicare.util.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class PatientAppointmentDAO {

    /**
     * Saves a PENDING appointment, after checking again that the time is free.
     *
     * The doctor's row is locked first (SELECT ... FOR UPDATE). If two patients click
     * the same time together, the second one waits until the first has finished, then
     * sees the new appointment and gets SLOT_TAKEN. So a time can never be booked twice.
     */
    public BookingResult bookAppointment(
            int patientId,
            int userId,
            int doctorId,
            LocalDateTime when,
            String reason) throws SQLException {

        try (Connection connection = DBConnection.getConnection()) {
            connection.setAutoCommit(false);
            try {
                BookingResult result =
                        book(connection, patientId, userId, doctorId, when, reason);

                if (result.outcome() == BookingOutcome.BOOKED) {
                    connection.commit();
                } else {
                    connection.rollback();
                }
                return result;
            } catch (SQLException exception) {
                rollback(connection, exception);
                throw exception;
            }
        }
    }

    private BookingResult book(
            Connection connection,
            int patientId,
            int userId,
            int doctorId,
            LocalDateTime when,
            String reason) throws SQLException {

        // 1. Lock this doctor's row so bookings for this doctor happen one at a time
        String lockSql = "SELECT doctor_id FROM doctors WHERE doctor_id = ? FOR UPDATE";
        try (PreparedStatement statement = connection.prepareStatement(lockSql)) {
            statement.setInt(1, doctorId);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    return new BookingResult(BookingOutcome.DOCTOR_UNAVAILABLE, 0);
                }
            }
        }

        // 2. The doctor must be approved (ACTIVE)
        if (!PatientDoctorDAO.isApprovedDoctor(connection, doctorId)) {
            return new BookingResult(BookingOutcome.DOCTOR_UNAVAILABLE, 0);
        }

        // 3. The patient must still be ACTIVE
        String patientSql = "SELECT status FROM patients WHERE patient_id = ?";
        try (PreparedStatement statement = connection.prepareStatement(patientSql)) {
            statement.setInt(1, patientId);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next() || !"ACTIVE".equals(result.getString("status"))) {
                    return new BookingResult(BookingOutcome.PATIENT_INACTIVE, 0);
                }
            }
        }

        // 4. Is the time still free? PENDING and CONFIRMED appointments block it.
        String takenSql = """
                SELECT 1
                FROM appointments
                WHERE doctor_id = ?
                  AND appointment_datetime = ?
                  AND status IN ('PENDING', 'CONFIRMED')
                LIMIT 1
                """;
        try (PreparedStatement statement = connection.prepareStatement(takenSql)) {
            statement.setInt(1, doctorId);
            statement.setTimestamp(2, Timestamp.valueOf(when));
            try (ResultSet result = statement.executeQuery()) {
                if (result.next()) {
                    return new BookingResult(BookingOutcome.SLOT_TAKEN, 0);
                }
            }
        }

        // 5. Save the request. created_by is the logged-in user (the patient).
        String insertSql = """
                INSERT INTO appointments
                    (patient_id, doctor_id, appointment_datetime, reason, status, created_by)
                VALUES (?, ?, ?, ?, 'PENDING', ?)
                """;
        try (PreparedStatement statement =
                     connection.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setInt(1, patientId);
            statement.setInt(2, doctorId);
            statement.setTimestamp(3, Timestamp.valueOf(when));
            statement.setString(4, reason);
            statement.setInt(5, userId);
            statement.executeUpdate();

            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new SQLException("Appointment creation did not return an ID.");
                }
                return new BookingResult(BookingOutcome.BOOKED, keys.getInt(1));
            }
        }
    }

    /** All appointments of this patient, newest first. */
    public List<PatientAppointment> findByPatient(int patientId) throws SQLException {
        String sql = """
                SELECT a.appointment_id, u.full_name AS doctor_name, d.specialization,
                       a.appointment_datetime, a.reason, a.status
                FROM appointments a
                JOIN doctors d ON d.doctor_id = a.doctor_id
                JOIN users u ON u.user_id = d.user_id
                WHERE a.patient_id = ?
                ORDER BY a.appointment_datetime DESC
                """;

        List<PatientAppointment> appointments = new ArrayList<>();

        try (Connection connection = DBConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, patientId);

            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    appointments.add(new PatientAppointment(
                            result.getInt("appointment_id"),
                            result.getString("doctor_name"),
                            result.getString("specialization"),
                            result.getTimestamp("appointment_datetime").toLocalDateTime(),
                            result.getString("reason"),
                            result.getString("status")));
                }
            }
        }
        return appointments;
    }

    /**
     * Cancels one of THIS patient's own appointments.
     * Only PENDING or CONFIRMED ones can be cancelled. Returns false if nothing changed.
     */
    public boolean cancelAppointment(int patientId, int appointmentId) throws SQLException {
        String sql = """
                UPDATE appointments
                SET status = 'CANCELLED'
                WHERE appointment_id = ?
                  AND patient_id = ?
                  AND status IN ('PENDING', 'CONFIRMED')
                """;

        try (Connection connection = DBConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, appointmentId);
            statement.setInt(2, patientId);
            return statement.executeUpdate() == 1;
        }
    }

    private void rollback(Connection connection, SQLException exception) {
        try {
            connection.rollback();
        } catch (SQLException rollbackException) {
            exception.addSuppressed(rollbackException);
        }
    }

    public enum BookingOutcome {
        BOOKED, SLOT_TAKEN, DOCTOR_UNAVAILABLE, PATIENT_INACTIVE
    }

    public record BookingResult(BookingOutcome outcome, int appointmentId) {
    }

    public record PatientAppointment(
            int id,
            String doctorName,
            String specialization,
            LocalDateTime when,
            String reason,
            String status) {
    }
}
