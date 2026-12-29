package com.unicare.patient;

import com.unicare.util.DBConnection;
import com.unicare.util.JsonUtil;

import java.sql.*;

public class PatientRecordsDAO {

    // ===== GET PATIENT NAME =====

    public String getPatientName(int patientId)
            throws SQLException {

        String sql = """
            SELECT full_name
            FROM patients
            WHERE patient_id = ?
            """;

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, patientId);

            try (ResultSet rs = ps.executeQuery()) {

                if (rs.next()) {
                    return rs.getString("full_name");
                }
            }
        }

        return "";
    }

    // ===== GET PATIENT MEDICAL RECORDS =====

    public String getRecords(int patientId)
            throws SQLException {

        String sql = """
            SELECT
                c.consultation_id,
                c.visit_date,
                c.diagnosis,
                c.notes,
                c.next_steps,
                c.follow_up_date,
                u.full_name AS doctor_name

            FROM consultations c

            JOIN doctors d
                ON c.doctor_id = d.doctor_id

            JOIN users u
                ON d.user_id = u.user_id

            WHERE c.patient_id = ?

            ORDER BY
                c.visit_date DESC,
                c.consultation_id DESC
            """;

        StringBuilder records = new StringBuilder("[");

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, patientId);

            try (ResultSet rs = ps.executeQuery()) {

                boolean first = true;

                while (rs.next()) {

                    if (!first) {
                        records.append(",");
                    }

                    first = false;

                    records.append("""
                        {
                            "id": %d,
                            "date": %s,
                            "doctor": %s,
                            "diagnosis": %s,
                            "notes": %s,
                            "nextSteps": %s,
                            "followUpDate": %s
                        }
                        """.formatted(
                            rs.getInt("consultation_id"),

                            JsonUtil.quote(
                                rs.getString("visit_date")
                            ),

                            JsonUtil.quote(
                                rs.getString("doctor_name")
                            ),

                            JsonUtil.quote(
                                rs.getString("diagnosis")
                            ),

                            JsonUtil.quote(
                                rs.getString("notes")
                            ),

                            JsonUtil.quote(
                                rs.getString("next_steps")
                            ),

                            JsonUtil.quote(
                                rs.getString("follow_up_date")
                            )
                        ));
                }
            }
        }

        records.append("]");

        return records.toString();
    }
}