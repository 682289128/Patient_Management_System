package com.unicare.doctor;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import com.unicare.util.DBConnection;
import com.unicare.util.JsonUtil;

public class DoctorPatientDAO {

    /** A doctor sees patients they added or have an appointment with. */
    private static final String VISIBLE =
            "(p.created_by = ? OR EXISTS (SELECT 1 FROM appointments a "
            + "WHERE a.patient_id = p.patient_id AND a.doctor_id = ?))";

    public int getDoctorId(int userId) throws SQLException {
        String sql = "SELECT doctor_id FROM doctors WHERE user_id = ?";
        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return rs.getInt(1);
                }
                throw new SQLException("Doctor not found.");
            }
        }
    }

    public String listJson(int doctorId, String search) throws SQLException {
        String sql = "SELECT p.patient_id, p.full_name, p.gender, p.phone, p.status, "
                + "TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age, "
                + "(SELECT MAX(c.visit_date) FROM consultations c "
                + " WHERE c.patient_id = p.patient_id) AS last_visit "
                + "FROM patients p WHERE " + VISIBLE
                + " AND p.full_name LIKE ? ORDER BY p.full_name";

        StringBuilder json = new StringBuilder("[");
        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, doctorId);
            ps.setInt(2, doctorId);
            ps.setString(3, "%" + search + "%");
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (json.length() > 1) {
                        json.append(',');
                    }
                    json.append("{\"id\":").append(text(code(rs.getInt("patient_id"))))
                        .append(",\"name\":").append(text(rs.getString("full_name")))
                        .append(",\"age\":").append(rs.getInt("age"))
                        .append(",\"gender\":").append(text(rs.getString("gender").substring(0, 1)))
                        .append(",\"phone\":").append(text(rs.getString("phone")))
                        .append(",\"lastVisit\":").append(text(rs.getString("last_visit")))
                        .append(",\"status\":").append(text(status(rs.getString("status"))))
                        .append('}');
                }
            }
        }
        return json.append(']').toString();
    }

    /** Returns one patient and records the access, or null if not this doctor's patient. */
    public String findJson(int doctorId, int patientId) throws SQLException {
        String sql = "SELECT p.*, TIMESTAMPDIFF(YEAR, p.date_of_birth, CURDATE()) AS age "
                + "FROM patients p WHERE p.patient_id = ? AND " + VISIBLE;
        String visits = "SELECT visit_date, diagnosis, notes FROM consultations "
                + "WHERE patient_id = ? ORDER BY visit_date DESC";
        String log = "INSERT INTO access_log (doctor_id, patient_id, action) "
                + "VALUES (?, ?, 'VIEW_PROFILE')";

        try (Connection con = DBConnection.getConnection()) {
            StringBuilder json = new StringBuilder();
            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, patientId);
                ps.setInt(2, doctorId);
                ps.setInt(3, doctorId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        return null;
                    }
                    String created = rs.getString("created_at");
                    json.append("{\"id\":").append(text(code(patientId)))
                        .append(",\"name\":").append(text(rs.getString("full_name")))
                        .append(",\"age\":").append(rs.getInt("age"))
                        .append(",\"gender\":").append(text(rs.getString("gender")))
                        .append(",\"email\":").append(text(rs.getString("email")))
                        .append(",\"phone\":").append(text(rs.getString("phone")))
                        .append(",\"dob\":").append(text(rs.getString("date_of_birth")))
                        .append(",\"address\":").append(text(rs.getString("address")))
                        .append(",\"emergencyName\":").append(text(rs.getString("emergency_contact_name")))
                        .append(",\"emergencyPhone\":").append(text(rs.getString("emergency_contact_phone")))
                        .append(",\"registered\":").append(text(created.substring(0, 10)))
                        .append(",\"status\":").append(text(status(rs.getString("status"))));
                }
            }

            String lastVisit = "";
            StringBuilder list = new StringBuilder();
            try (PreparedStatement ps = con.prepareStatement(visits)) {
                ps.setInt(1, patientId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        if (list.length() > 0) {
                            list.append(',');
                        } else {
                            lastVisit = rs.getString("visit_date");
                        }
                        list.append("{\"date\":").append(text(rs.getString("visit_date")))
                            .append(",\"diagnosis\":").append(text(rs.getString("diagnosis")))
                            .append(",\"notes\":").append(text(rs.getString("notes")))
                            .append('}');
                    }
                }
            }

            try (PreparedStatement ps = con.prepareStatement(log)) {
                ps.setInt(1, doctorId);
                ps.setInt(2, patientId);
                ps.executeUpdate();
            }

            return json.append(",\"lastVisit\":").append(text(lastVisit))
                    .append(",\"consultations\":[").append(list).append("]}")
                    .toString();
        }
    }

    /** Adds a patient without a login and returns the new code, e.g. PT-0004. */
    public String add(int doctorId, String fullName, String email, String phone,
            String dob, String gender, String address,
            String emergencyName, String emergencyPhone) throws SQLException {
        String sql = "INSERT INTO patients (full_name, email, phone, date_of_birth, gender, "
                + "address, emergency_contact_name, emergency_contact_phone, created_by) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            String[] values = {fullName, email, phone, dob, gender,
                    address, emergencyName, emergencyPhone};
            for (int i = 0; i < values.length; i++) {
                ps.setString(i + 1, values[i]);
            }
            ps.setInt(9, doctorId);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                return code(keys.getInt(1));
            }
        }
    }

    private static String code(int patientId) {
        return String.format("PT-%04d", patientId);
    }

    private static String status(String value) {
        return "ACTIVE".equals(value) ? "Active" : "Inactive";
    }

    private static String text(String value) {
        return JsonUtil.quote(value == null ? "" : value);
    }
}