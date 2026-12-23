package com.unicare.auth;

import com.unicare.util.JsonUtil;
import com.unicare.util.PasswordUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import java.util.regex.Pattern;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/auth/register")
public class RegisterServlet extends HttpServlet {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE_PATTERN =
            Pattern.compile("^\\+?[0-9\\s-]{9,20}$");
    private static final Pattern LICENSE_PATTERN =
            Pattern.compile("^[A-Za-z0-9-]{4,30}$");

    private final AuthDAO authDAO = new AuthDAO();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding(StandardCharsets.UTF_8.name());

        String role = value(request, "role").toUpperCase(Locale.ROOT);
        String fullName = value(request, "fullName");
        String email = value(request, "email").toLowerCase(Locale.ROOT);
        String phone = value(request, "phone");
        String password = request.getParameter("password");

        String validationError = validateCommon(fullName, email, password);
        if (validationError != null) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, validationError);
            return;
        }

        try {
            String passwordHash = PasswordUtil.hashPassword(password);
            if ("PATIENT".equals(role)) {
                registerPatient(request, response, fullName, email, phone, passwordHash);
            } else if ("DOCTOR".equals(role)) {
                registerDoctor(request, response, fullName, email, phone, passwordHash);
            } else {
                sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                        "Unsupported registration role.");
            }
        } catch (SQLException exception) {
            if (exception.getErrorCode() == 1062) {
                String message = "DOCTOR".equals(role)
                        ? "This email or medical license number is already registered."
                        : "This email is already registered.";
                sendError(response, HttpServletResponse.SC_CONFLICT, message);
                return;
            }
            throw new ServletException("Could not register the account.", exception);
        } catch (IllegalArgumentException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, exception.getMessage());
        }
    }

    private void registerPatient(
            HttpServletRequest request,
            HttpServletResponse response,
            String fullName,
            String email,
            String phone,
            String passwordHash) throws IOException, SQLException {

        String dob = value(request, "dob");
        LocalDate dateOfBirth;
        try {
            dateOfBirth = LocalDate.parse(dob);
        } catch (DateTimeParseException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "Please enter a valid date of birth.");
            return;
        }

        String gender = value(request, "gender");
        String address = value(request, "address");
        String emergencyName = value(request, "emergencyName");
        String emergencyPhone = value(request, "emergencyPhone");
        String validationError = validatePatient(
                phone, dateOfBirth, gender, address, emergencyName, emergencyPhone);
        if (validationError != null) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, validationError);
            return;
        }

        AuthDAO.RegisteredPatient patient = authDAO.registerPatient(
                fullName, email, passwordHash, phone, dateOfBirth, gender,
                address, emergencyName, emergencyPhone);
        SessionUtil.startPatientSession(
                request, patient.userId(), patient.patientId(), fullName);

        response.setStatus(HttpServletResponse.SC_CREATED);
        JsonUtil.sendJson(response,
                "{\"success\":true,\"redirect\":\"patient/overview.html\"}");
    }

    private void registerDoctor(
            HttpServletRequest request,
            HttpServletResponse response,
            String fullName,
            String email,
            String phone,
            String passwordHash) throws IOException, SQLException {

        String specialization = value(request, "specialization");
        String licenseNumber = value(request, "licenseNumber");
        String validationError = validateDoctor(phone, specialization, licenseNumber);
        if (validationError != null) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, validationError);
            return;
        }

        authDAO.registerDoctor(
                fullName, email, passwordHash, phone, specialization, licenseNumber);

        response.setStatus(HttpServletResponse.SC_CREATED);
        JsonUtil.sendJson(response,
                "{\"success\":true,\"message\":\"Registration submitted. Your account is pending administrator approval.\"}");
    }

    private String validateCommon(String fullName, String email, String password) {
        if (fullName.isBlank() || fullName.length() > 100) {
            return "Please enter a full name of 1 to 100 characters.";
        }
        if (email.length() > 150 || !EMAIL_PATTERN.matcher(email).matches()) {
            return "Please enter a valid email address.";
        }
        if (password == null || password.length() < 8
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            return "Password must be at least 8 characters and no more than 72 UTF-8 bytes.";
        }
        return null;
    }

    private String validatePatient(
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address,
            String emergencyName,
            String emergencyPhone) {

        if (!PHONE_PATTERN.matcher(phone).matches()) {
            return "Please enter a valid phone number.";
        }
        if (dateOfBirth.isAfter(LocalDate.now())) {
            return "Date of birth cannot be in the future.";
        }
        if (!gender.equals("Female") && !gender.equals("Male") && !gender.equals("Other")) {
            return "Please select a valid gender.";
        }
        if (address.length() > 255) {
            return "Home address must be 255 characters or fewer.";
        }
        if (emergencyName.length() > 100) {
            return "Emergency contact name must be 100 characters or fewer.";
        }
        if (emergencyName.isBlank() != emergencyPhone.isBlank()) {
            return "Provide both emergency contact fields or leave both empty.";
        }
        if (!emergencyPhone.isBlank() && !PHONE_PATTERN.matcher(emergencyPhone).matches()) {
            return "Please enter a valid emergency contact phone number.";
        }
        return null;
    }

    private String validateDoctor(String phone, String specialization, String licenseNumber) {
        if (!PHONE_PATTERN.matcher(phone).matches()) {
            return "Please enter a valid phone number.";
        }
        if (specialization.isBlank() || specialization.length() > 50) {
            return "Please select a valid specialization.";
        }
        if (!LICENSE_PATTERN.matcher(licenseNumber).matches()) {
            return "Please enter a valid medical license number.";
        }
        return null;
    }

    private String value(HttpServletRequest request, String name) {
        String value = request.getParameter(name);
        return value == null ? "" : value.trim();
    }

    private void sendError(HttpServletResponse response, int status, String message)
            throws IOException {
        response.setStatus(status);
        JsonUtil.sendJson(response,
                "{\"success\":false,\"message\":" + JsonUtil.quote(message) + "}");
    }
}
