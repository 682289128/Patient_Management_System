package com.unicare.doctor;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import com.unicare.util.DBConnection;
import com.unicare.util.JsonUtil;

public class DoctorProfileDAO {

    /** Returns the doctor's profile as JSON, or null if not found. */
    public String findProfileJson(int userId) throws SQLException {
        String sql = "SELECT u.full_name, u.email, u.photo_path, u.created_at, "
                + "d.phone, d.specialization, d.license_number "
                + "FROM users u JOIN doctors d ON d.user_id = u.user_id "
                + "WHERE u.user_id = ?";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }
                String registered = rs.getTimestamp("created_at").toLocalDateTime()
                        .format(DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH));
                String photo = rs.getString("photo_path");

                return "{"
                        + "\"fullName\":" + JsonUtil.quote(rs.getString("full_name"))
                        + ",\"email\":" + JsonUtil.quote(rs.getString("email"))
                        + ",\"phone\":" + JsonUtil.quote(rs.getString("phone"))
                        + ",\"specialization\":" + JsonUtil.quote(rs.getString("specialization"))
                        + ",\"license\":" + JsonUtil.quote(rs.getString("license_number"))
                        + ",\"registered\":" + JsonUtil.quote(registered)
                        + ",\"photoUrl\":" + JsonUtil.quote(photo == null ? "" : "../api/doctor/photo")
                        + "}";
            }
        }
    }

    /** Updates one field. The SQL is chosen from a fixed list, never from user input. */
    public void updateField(int userId, String field, String value) throws SQLException {
        String sql;
        switch (field) {
            case "fullName":
                sql = "UPDATE users SET full_name = ? WHERE user_id = ?";
                break;
            case "email":
                sql = "UPDATE users SET email = ? WHERE user_id = ?";
                break;
            case "phone":
                sql = "UPDATE doctors SET phone = ? WHERE user_id = ?";
                break;
            case "specialization":
                sql = "UPDATE doctors SET specialization = ? WHERE user_id = ?";
                break;
            default:
                throw new IllegalArgumentException("Field cannot be edited: " + field);
        }

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, value);
            ps.setInt(2, userId);
            ps.executeUpdate();
        }
    }
}