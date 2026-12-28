package com.unicare.admin;

import com.unicare.util.DBConnection;
import com.unicare.util.JsonUtil;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class AdminUserDAO {

    // ===== Get active patients and doctors =====

    public String getUsers() throws SQLException {

        String sql = """
                SELECT
                    user_id,
                    full_name,
                    role,
                    email,
                    photo_path,
                    DATE_FORMAT(created_at, '%d %b %Y') AS joined,
                    status
                FROM users
                WHERE role IN ('PATIENT', 'DOCTOR')
                AND status = 'ACTIVE'
                ORDER BY created_at DESC
                """;

        StringBuilder json = new StringBuilder("[");
        boolean first = true;

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement =
                    connection.prepareStatement(sql);
            ResultSet result = statement.executeQuery()
        ) {

            while (result.next()) {

                if (!first) {
                    json.append(",");
                }

                first = false;

                json.append("{")
                    .append("\"id\":")
                    .append(result.getInt("user_id"))
                    .append(",\"name\":")
                    .append(JsonUtil.quote(
                            result.getString("full_name")))
                    .append(",\"role\":")
                    .append(JsonUtil.quote(
                            result.getString("role")))
                    .append(",\"email\":")
                    .append(JsonUtil.quote(
                            result.getString("email")))
                    .append(",\"photoPath\":")
                    .append(JsonUtil.quote(
                            result.getString("photo_path") == null
                                ? ""
                                : result.getString("photo_path")))
                    .append(",\"joined\":")
                    .append(JsonUtil.quote(
                            result.getString("joined")))
                    .append(",\"status\":")
                    .append(JsonUtil.quote(
                            result.getString("status")))
                    .append("}");
            }
        }

        json.append("]");

        return json.toString();
    }

    // ===== Deactivate user account =====

    public boolean removeUser(int userId)
            throws SQLException {

        String sql = """
                UPDATE users
                SET status = 'INACTIVE'
                WHERE user_id = ?
                AND role IN ('PATIENT', 'DOCTOR')
                AND status = 'ACTIVE'
                """;

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement =
                    connection.prepareStatement(sql)
        ) {

            statement.setInt(1, userId);

            return statement.executeUpdate() > 0;
        }
    }

    // ===== Get user's profile picture filename =====

public String getUserPhoto(int userId) throws SQLException {

    String sql = """
            SELECT photo_path
            FROM users
            WHERE user_id = ?
            AND role IN ('PATIENT', 'DOCTOR')
            """;

    try (
        Connection connection = DBConnection.getConnection();
        PreparedStatement statement =
                connection.prepareStatement(sql)
    ) {

        statement.setInt(1, userId);

        try (ResultSet result = statement.executeQuery()) {

            if (result.next()) {
                return result.getString("photo_path");
            }
        }
    }

    return null;
}
}