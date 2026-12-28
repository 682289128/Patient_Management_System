package com.unicare.patient;

import com.unicare.util.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class PatientMessageDAO {

    public record Doctor(int id, String name, String specialization,
                         boolean active, boolean hasAppointment) {
    }

    public record Message(int id, int doctorId, String senderRole, String type, String body,
                          String filePath, String fileName, String mimeType, int size,
                          int duration, int replyTo, String status, LocalDateTime when,
                          boolean edited, boolean hidden) {
    }

    public String findPatientName(int patientId) throws SQLException {
        String sql = "SELECT full_name FROM patients WHERE patient_id = ?";
        try (Connection c = DBConnection.getConnection();
             PreparedStatement s = c.prepareStatement(sql)) {
            s.setInt(1, patientId);
            try (ResultSet r = s.executeQuery()) {
                return r.next() ? r.getString(1) : "Patient";
            }
        }
    }

    /** Approved doctors, plus any doctor this patient already has messages with. */
    public List<Doctor> findDoctors(int patientId) throws SQLException {
        String sql = """
                SELECT d.doctor_id, u.full_name, d.specialization, u.status,
                       EXISTS (SELECT 1 FROM appointments a
                               WHERE a.doctor_id = d.doctor_id AND a.patient_id = ?) AS linked
                FROM doctors d
                JOIN users u ON u.user_id = d.user_id
                WHERE u.status = 'ACTIVE'
                   OR EXISTS (SELECT 1 FROM messages m
                              WHERE m.doctor_id = d.doctor_id AND m.patient_id = ?)
                ORDER BY u.full_name
                """;
        List<Doctor> doctors = new ArrayList<>();
        try (Connection c = DBConnection.getConnection();
             PreparedStatement s = c.prepareStatement(sql)) {
            s.setInt(1, patientId);
            s.setInt(2, patientId);
            try (ResultSet r = s.executeQuery()) {
                while (r.next()) {
                    doctors.add(new Doctor(r.getInt("doctor_id"), r.getString("full_name"),
                            r.getString("specialization"),
                            "ACTIVE".equals(r.getString("status")), r.getBoolean("linked")));
                }
            }
        }
        return doctors;
    }

    /** Every message of this patient, oldest first, keyed by message id. */
    public Map<Integer, Message> findMessages(int patientId) throws SQLException {
        // The patient's page has now received the doctor's messages
        update("UPDATE messages SET status = 'delivered' "
                + "WHERE patient_id = ? AND sender_role = 'DOCTOR' AND status = 'sent'", patientId);

        Map<Integer, Message> messages = new LinkedHashMap<>();
        String sql = "SELECT * FROM messages WHERE patient_id = ? ORDER BY message_id";
        try (Connection c = DBConnection.getConnection();
             PreparedStatement s = c.prepareStatement(sql)) {
            s.setInt(1, patientId);
            try (ResultSet r = s.executeQuery()) {
                while (r.next()) {
                    Message m = map(r);
                    messages.put(m.id(), m);
                }
            }
        }
        return messages;
    }

    /** One message of this patient that they have not deleted, or null. */
    public Message findMessage(int patientId, int messageId) throws SQLException {
        String sql = "SELECT * FROM messages WHERE message_id = ? AND patient_id = ? "
                + "AND deleted_by_patient = 0";
        try (Connection c = DBConnection.getConnection();
             PreparedStatement s = c.prepareStatement(sql)) {
            s.setInt(1, messageId);
            s.setInt(2, patientId);
            try (ResultSet r = s.executeQuery()) {
                return r.next() ? map(r) : null;
            }
        }
    }

    public boolean isApprovedDoctor(int doctorId) throws SQLException {
        try (Connection c = DBConnection.getConnection()) {
            return PatientDoctorDAO.isApprovedDoctor(c, doctorId);
        }
    }

    public int insert(int patientId, int doctorId, String type, String body, String filePath,
                      String fileName, String mimeType, int size, int duration,
                      int replyTo) throws SQLException {
        String sql = """
                INSERT INTO messages (patient_id, doctor_id, sender_role, type, body, file_path,
                    file_name, mime_type, file_size, duration_seconds, reply_to_id)
                VALUES (?, ?, 'PATIENT', ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        try (Connection c = DBConnection.getConnection();
             PreparedStatement s = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            Object[] values = {patientId, doctorId, type, body, filePath, fileName, mimeType,
                    size, duration, replyTo > 0 ? replyTo : null};
            for (int i = 0; i < values.length; i++) {
                s.setObject(i + 1, values[i]);
            }
            s.executeUpdate();
            try (ResultSet keys = s.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new SQLException("Message creation did not return an ID.");
                }
                return keys.getInt(1);
            }
        }
    }

    public void markRead(int patientId, int doctorId) throws SQLException {
        update("UPDATE messages SET status = 'read' "
                + "WHERE patient_id = ? AND doctor_id = ? AND sender_role = 'DOCTOR'",
                patientId, doctorId);
    }

    /** Only the patient's own text messages can be edited. */
    public boolean edit(int patientId, int messageId, String body) throws SQLException {
        return update("UPDATE messages SET body = ?, edited_at = NOW() "
                + "WHERE message_id = ? AND patient_id = ? AND sender_role = 'PATIENT' "
                + "AND type = 'text' AND deleted_by_patient = 0",
                body, messageId, patientId) == 1;
    }

    /** Own message: removed for both people. Doctor's message: hidden for the patient only. */
    public boolean delete(int patientId, int messageId) throws SQLException {
        return update("UPDATE messages SET deleted_by_patient = 1, "
                + "deleted_by_doctor = IF(sender_role = 'PATIENT', 1, deleted_by_doctor) "
                + "WHERE message_id = ? AND patient_id = ?",
                messageId, patientId) == 1;
    }

    private int update(String sql, Object... values) throws SQLException {
        try (Connection c = DBConnection.getConnection();
             PreparedStatement s = c.prepareStatement(sql)) {
            for (int i = 0; i < values.length; i++) {
                s.setObject(i + 1, values[i]);
            }
            return s.executeUpdate();
        }
    }

    private Message map(ResultSet r) throws SQLException {
        return new Message(r.getInt("message_id"), r.getInt("doctor_id"),
                r.getString("sender_role"), r.getString("type"), r.getString("body"),
                r.getString("file_path"), r.getString("file_name"), r.getString("mime_type"),
                r.getInt("file_size"), r.getInt("duration_seconds"), r.getInt("reply_to_id"),
                r.getString("status"), r.getTimestamp("created_at").toLocalDateTime(),
                r.getTimestamp("edited_at") != null, r.getBoolean("deleted_by_patient"));
    }
}
