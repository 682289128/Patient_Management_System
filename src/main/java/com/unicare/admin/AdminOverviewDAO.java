package com.unicare.admin;

import com.unicare.util.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class AdminOverviewDAO {

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);

    public record PendingDoctor(
            int id, String name, String specialization, String license, String registered) {
    }

    public record Overview(
            int totalPatients,
            int approvedDoctors,
            int pendingApprovals,
            List<PendingDoctor> pendingDoctors) {
    }

    /** Counts for the three summary cards and the 3 newest pending doctors. */
    public Overview getOverview() throws SQLException {
        try (Connection connection = DBConnection.getConnection()) {
            int patients = count(connection, """
                    SELECT COUNT(*) FROM patients p
                    LEFT JOIN users u ON u.user_id = p.user_id
                    WHERE u.status IS NULL OR u.status = 'ACTIVE'
                    """);
            int approved = count(connection, """
                    SELECT COUNT(*) FROM doctors d
                    JOIN users u ON u.user_id = d.user_id
                    WHERE u.status = 'ACTIVE'
                    """);
            int pending = count(connection, """
                    SELECT COUNT(*) FROM doctors d
                    JOIN users u ON u.user_id = d.user_id
                    WHERE u.status = 'PENDING'
                    """);
            return new Overview(patients, approved, pending, findPendingDoctors(connection, 3));
        }
    }

    private List<PendingDoctor> findPendingDoctors(Connection connection, int limit)
            throws SQLException {
        String sql = """
                SELECT d.doctor_id, u.full_name, d.specialization, d.license_number,
                       u.created_at
                FROM doctors d
                JOIN users u ON u.user_id = d.user_id
                WHERE u.status = 'PENDING'
                ORDER BY u.created_at DESC, d.doctor_id DESC
                LIMIT ?
                """;                                           // created_at (two places)

        List<PendingDoctor> doctors = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, limit);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    Timestamp created = result.getTimestamp("created_at");    // created_at
                    doctors.add(new PendingDoctor(
                            result.getInt("doctor_id"),
                            result.getString("full_name"),
                            result.getString("specialization"),
                            result.getString("license_number"),
                            created == null ? "" : created.toLocalDateTime().format(DATE_FORMAT)));
                }
            }
        }
        return doctors;
    }

    private int count(Connection connection, String sql) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet result = statement.executeQuery()) {
            result.next();
            return result.getInt(1);
        }
    }
}