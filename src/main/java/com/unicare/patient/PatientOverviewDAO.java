package com.unicare.patient;

import com.unicare.util.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

import java.util.LinkedHashMap;
import java.util.Map;

public class PatientOverviewDAO {

    public Map<String, Object> getOverview(int patientId)
            throws SQLException {

        Map<String, Object> overview = new LinkedHashMap<>();

        try (Connection connection = DBConnection.getConnection()) {

            // Upcoming appointments
            String upcomingSql = """
                SELECT COUNT(*)
                FROM appointments
                WHERE patient_id = ?
                  AND status IN ('PENDING', 'CONFIRMED')
                  AND appointment_datetime >= NOW()
                """;

            overview.put(
                "upcomingCount",
                count(connection, upcomingSql, patientId)
            );

            // Completed visits
            String completedSql = """
                SELECT COUNT(*)
                FROM appointments
                WHERE patient_id = ?
                  AND status = 'COMPLETED'
                """;

            overview.put(
                "completedCount",
                count(connection, completedSql, patientId)
            );

            // Medical records
            String recordsSql = """
                SELECT COUNT(*)
                FROM consultations
                WHERE patient_id = ?
                """;

            overview.put(
                "recordsCount",
                count(connection, recordsSql, patientId)
            );

            // Next appointment
            overview.put(
                "nextAppointment",
                getNextAppointment(connection, patientId)
            );
        }

        return overview;
    }

    private int count(Connection connection, String sql,
                      int patientId) throws SQLException {

        try (PreparedStatement statement =
                     connection.prepareStatement(sql)) {

            statement.setInt(1, patientId);

            try (ResultSet result = statement.executeQuery()) {
                return result.next() ? result.getInt(1) : 0;
            }
        }
    }

    private Map<String, Object> getNextAppointment(
            Connection connection, int patientId)
            throws SQLException {

        String sql = """
            SELECT
                a.appointment_id,
                u.full_name AS doctor_name,
                d.specialization,
                a.appointment_datetime,
                a.reason,
                a.status
            FROM appointments a
            JOIN doctors d
                ON a.doctor_id = d.doctor_id
            JOIN users u
                ON d.user_id = u.user_id
            WHERE a.patient_id = ?
              AND a.status IN ('PENDING', 'CONFIRMED')
              AND a.appointment_datetime >= NOW()
            ORDER BY a.appointment_datetime ASC
            LIMIT 1
            """;

        try (PreparedStatement statement =
                     connection.prepareStatement(sql)) {

            statement.setInt(1, patientId);

            try (ResultSet result = statement.executeQuery()) {

                if (!result.next()) {
                    return null;
                }

                Map<String, Object> appointment =
                    new LinkedHashMap<>();

                appointment.put(
                    "appointmentId",
                    result.getInt("appointment_id")
                );

                appointment.put(
                    "doctorName",
                    result.getString("doctor_name")
                );

                appointment.put(
                    "specialization",
                    result.getString("specialization")
                );

                appointment.put(
                    "appointmentDatetime",
                    result.getTimestamp("appointment_datetime")
                          .toLocalDateTime().toString()
                );

                appointment.put(
                    "reason",
                    result.getString("reason")
                );

                appointment.put(
                    "status",
                    result.getString("status")
                );

                return appointment;
            }
        }
    }
}