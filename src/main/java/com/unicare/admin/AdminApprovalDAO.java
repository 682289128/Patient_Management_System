package com.unicare.admin;

import com.unicare.util.DBConnection;
import com.unicare.util.JsonUtil;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class AdminApprovalDAO {

    // ===== Get Doctors =====

    public String getDoctors(String status) throws SQLException {

        String sql = """
                SELECT
                    d.doctor_id,
                    u.user_id,
                    u.full_name,
                    d.specialization,
                    d.license_number,
                    u.email,
                    u.photo_path,
                    DATE_FORMAT(u.created_at, '%d %b %Y') AS registered,
                    u.status
                FROM doctors d
                JOIN users u ON d.user_id = u.user_id
                WHERE u.role = 'DOCTOR'
                AND (? = 'ALL' OR u.status = ?)
                ORDER BY u.created_at DESC
                """;

        StringBuilder json = new StringBuilder("[");
        boolean first = true;

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement =
                    connection.prepareStatement(sql)
        ) {

            statement.setString(1, status);
            statement.setString(2, status);

            try (ResultSet result = statement.executeQuery()) {

                while (result.next()) {

                    if (!first) {
                        json.append(",");
                    }

                    first = false;

                    String databaseStatus = result.getString("status");

                    String displayStatus =
                            "ACTIVE".equals(databaseStatus)
                                    ? "APPROVED"
                                    : databaseStatus;

                    String photoPath = result.getString("photo_path");

                    json.append("{")
                        .append("\"id\":")
                        .append(result.getInt("doctor_id"))

                        .append(",\"userId\":")
                        .append(result.getInt("user_id"))

                        .append(",\"name\":")
                        .append(JsonUtil.quote(
                                result.getString("full_name")))

                        .append(",\"specialization\":")
                        .append(JsonUtil.quote(
                                result.getString("specialization")))

                        .append(",\"license\":")
                        .append(JsonUtil.quote(
                                result.getString("license_number")))

                        .append(",\"email\":")
                        .append(JsonUtil.quote(
                                result.getString("email")))

                        .append(",\"photoPath\":")
                        .append(JsonUtil.quote(
                                photoPath == null ? "" : photoPath))

                        .append(",\"registered\":")
                        .append(JsonUtil.quote(
                                result.getString("registered")))

                        .append(",\"status\":")
                        .append(JsonUtil.quote(displayStatus))

                        .append("}");
                }
            }
        }

        json.append("]");

        return json.toString();
    }

    // ===== Approve or Reject Doctor =====

    public boolean reviewDoctor(int doctorId, String action)
            throws SQLException {

        String newStatus;

        if ("APPROVE".equals(action)) {
            newStatus = "ACTIVE";
        } else if ("REJECT".equals(action)) {
            newStatus = "REJECTED";
        } else {
            return false;
        }

        String sql = """
                UPDATE users u
                JOIN doctors d ON u.user_id = d.user_id
                SET u.status = ?
                WHERE d.doctor_id = ?
                AND u.role = 'DOCTOR'
                AND u.status = 'PENDING'
                """;

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement =
                    connection.prepareStatement(sql)
        ) {

            statement.setString(1, newStatus);
            statement.setInt(2, doctorId);

            return statement.executeUpdate() > 0;
        }
    }
}