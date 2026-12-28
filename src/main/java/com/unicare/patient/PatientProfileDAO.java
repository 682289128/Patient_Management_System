package com.unicare.patient;

import com.unicare.util.DBConnection;
import com.unicare.util.JsonUtil;

import java.sql.*;

public class PatientProfileDAO {

    // ===== GET PATIENT PROFILE =====
    public String getProfile(int patientId) throws SQLException {

        String sql = """
            SELECT p.*, u.photo_path
            FROM patients p
            LEFT JOIN users u ON p.user_id = u.user_id
            WHERE p.patient_id = ?
            """;

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, patientId);

            try (ResultSet rs = ps.executeQuery()) {

                if (rs.next()) {

                    return """
                        {
                            "id": %d,
                            "fullName": %s,
                            "email": %s,
                            "phone": %s,
                            "dob": %s,
                            "gender": %s,
                            "address": %s,
                            "emergencyName": %s,
                            "emergencyPhone": %s,
                            "registered": %s,
                            "photoPath": %s
                        }
                        """.formatted(
                            rs.getInt("patient_id"),
                            JsonUtil.quote(rs.getString("full_name")),
                            JsonUtil.quote(rs.getString("email")),
                            JsonUtil.quote(rs.getString("phone")),
                            JsonUtil.quote(rs.getString("date_of_birth")),
                            JsonUtil.quote(rs.getString("gender")),
                            JsonUtil.quote(rs.getString("address")),
                            JsonUtil.quote(rs.getString("emergency_contact_name")),
                            JsonUtil.quote(rs.getString("emergency_contact_phone")),
                            JsonUtil.quote(rs.getString("created_at")),
                            JsonUtil.quote(rs.getString("photo_path"))
                        );
                }
            }
        }

        return null;
    }

    // ===== UPDATE PATIENT PROFILE =====
    public boolean updateProfile(
            int patientId,
            String fullName,
            String email,
            String phone,
            String dob,
            String gender,
            String address,
            String emergencyName,
            String emergencyPhone) throws SQLException {

        String patientSql = """
            UPDATE patients
            SET full_name = ?,
                email = ?,
                phone = ?,
                date_of_birth = ?,
                gender = ?,
                address = ?,
                emergency_contact_name = ?,
                emergency_contact_phone = ?
            WHERE patient_id = ?
            """;

        String userSql = """
            UPDATE users
            SET full_name = ?, email = ?
            WHERE user_id = (
                SELECT user_id FROM patients
                WHERE patient_id = ?
            )
            """;

        try (Connection con = DBConnection.getConnection()) {

            con.setAutoCommit(false);

            try (PreparedStatement ps =
                    con.prepareStatement(patientSql);
                 PreparedStatement us =
                    con.prepareStatement(userSql)) {

                ps.setString(1, fullName);
                ps.setString(2, email);
                ps.setString(3, phone);
                ps.setDate(4, Date.valueOf(dob));
                ps.setString(5, gender);
                ps.setString(6, address);
                ps.setString(7, emergencyName);
                ps.setString(8, emergencyPhone);
                ps.setInt(9, patientId);

                ps.executeUpdate();

                us.setString(1, fullName);
                us.setString(2, email);
                us.setInt(3, patientId);

                us.executeUpdate();

                con.commit();
                return true;

            } catch (SQLException e) {
                con.rollback();
                throw e;
            }
        }
    }

    // ===== UPDATE PROFILE PICTURE =====
    public void updatePhoto(int patientId, String filename)
            throws SQLException {

        String sql = """
            UPDATE users
            SET photo_path = ?
            WHERE user_id = (
                SELECT user_id FROM patients
                WHERE patient_id = ?
            )
            """;

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, filename);
            ps.setInt(2, patientId);

            if (ps.executeUpdate() == 0) {
                throw new SQLException("Patient account not found.");
            }
        }
    }

    // ===== GET PROFILE PICTURE =====
    public String getPhoto(int patientId) throws SQLException {

        String sql = """
            SELECT u.photo_path
            FROM users u
            JOIN patients p ON p.user_id = u.user_id
            WHERE p.patient_id = ?
            """;

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, patientId);

            try (ResultSet rs = ps.executeQuery()) {

                if (rs.next()) {
                    return rs.getString("photo_path");
                }
            }
        }

        return null;
    }
}