package com.unicare.auth;

import com.unicare.util.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.time.LocalDate;

public class AuthDAO {

    public RegisteredPatient registerPatient(
            String fullName,
            String email,
            String passwordHash,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address,
            String emergencyContactName,
            String emergencyContactPhone) throws SQLException {

        try (Connection connection = DBConnection.getConnection()) {
            connection.setAutoCommit(false);
            try {
                int userId = insertUser(
                        connection, fullName, email, passwordHash, "PATIENT", "ACTIVE");
                int patientId = insertPatient(
                        connection, userId, fullName, email, phone, dateOfBirth,
                        gender, address, emergencyContactName, emergencyContactPhone);
                connection.commit();
                return new RegisteredPatient(userId, patientId);
            } catch (SQLException exception) {
                rollback(connection, exception);
                throw exception;
            }
        }
    }

    public void registerDoctor(
            String fullName,
            String email,
            String passwordHash,
            String phone,
            String specialization,
            String licenseNumber) throws SQLException {

        try (Connection connection = DBConnection.getConnection()) {
            connection.setAutoCommit(false);
            try {
                int userId = insertUser(
                        connection, fullName, email, passwordHash, "DOCTOR", "PENDING");
                insertDoctor(connection, userId, phone, specialization, licenseNumber);
                connection.commit();
            } catch (SQLException exception) {
                rollback(connection, exception);
                throw exception;
            }
        }
    }

    public LoginAccount findLoginAccount(String email) throws SQLException {
        String sql = """
                SELECT u.user_id, u.full_name, u.password_hash, u.role, u.status,
                       p.patient_id, d.doctor_id
                FROM users u
                LEFT JOIN patients p ON p.user_id = u.user_id
                LEFT JOIN doctors d ON d.user_id = u.user_id
                WHERE u.email = ?
                """;

        try (Connection connection = DBConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, email);

            try (ResultSet result = statement.executeQuery()) {
                if (!result.next()) {
                    return null;
                }

                int patientValue = result.getInt("patient_id");
                Integer patientId = result.wasNull() ? null : patientValue;
                int doctorValue = result.getInt("doctor_id");
                Integer doctorId = result.wasNull() ? null : doctorValue;

                return new LoginAccount(
                        result.getInt("user_id"),
                        result.getString("full_name"),
                        result.getString("password_hash"),
                        result.getString("role"),
                        result.getString("status"),
                        patientId,
                        doctorId);
            }
        }
    }

    private int insertUser(
            Connection connection,
            String fullName,
            String email,
            String passwordHash,
            String role,
            String status) throws SQLException {

        String sql = """
                INSERT INTO users (full_name, email, password_hash, role, status)
                VALUES (?, ?, ?, ?, ?)
                """;

        try (PreparedStatement statement =
                     connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setString(1, fullName);
            statement.setString(2, email);
            statement.setString(3, passwordHash);
            statement.setString(4, role);
            statement.setString(5, status);
            statement.executeUpdate();

            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new SQLException("Account creation did not return a user ID.");
                }
                return keys.getInt(1);
            }
        }
    }

    private int insertPatient(
            Connection connection,
            int userId,
            String fullName,
            String email,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address,
            String emergencyContactName,
            String emergencyContactPhone) throws SQLException {

        String sql = """
                INSERT INTO patients
                    (user_id, full_name, email, phone, date_of_birth, gender,
                     address, emergency_contact_name, emergency_contact_phone)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;

        try (PreparedStatement statement =
                     connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setInt(1, userId);
            statement.setString(2, fullName);
            statement.setString(3, email);
            statement.setString(4, phone);
            statement.setDate(5, java.sql.Date.valueOf(dateOfBirth));
            statement.setString(6, gender);
            setNullableString(statement, 7, address);
            setNullableString(statement, 8, emergencyContactName);
            setNullableString(statement, 9, emergencyContactPhone);
            statement.executeUpdate();

            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new SQLException("Patient creation did not return a patient ID.");
                }
                return keys.getInt(1);
            }
        }
    }

    private void insertDoctor(
            Connection connection,
            int userId,
            String phone,
            String specialization,
            String licenseNumber) throws SQLException {

        String sql = """
                INSERT INTO doctors (user_id, specialization, license_number, phone)
                VALUES (?, ?, ?, ?)
                """;

        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, userId);
            statement.setString(2, specialization);
            statement.setString(3, licenseNumber);
            statement.setString(4, phone);
            statement.executeUpdate();
        }
    }

    private void setNullableString(
            PreparedStatement statement, int parameterIndex, String value) throws SQLException {
        if (value == null || value.isBlank()) {
            statement.setNull(parameterIndex, Types.VARCHAR);
        } else {
            statement.setString(parameterIndex, value);
        }
    }

    private void rollback(Connection connection, SQLException exception) {
        try {
            connection.rollback();
        } catch (SQLException rollbackException) {
            exception.addSuppressed(rollbackException);
        }
    }

    public record RegisteredPatient(int userId, int patientId) {
    }

    public record LoginAccount(
            int userId,
            String fullName,
            String passwordHash,
            String role,
            String status,
            Integer patientId,
            Integer doctorId) {
    }
}
