package com.unicare.doctor;

import java.io.IOException;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/doctor/patients")
public class DoctorPatientServlet extends HttpServlet {

    private final DoctorPatientDAO dao = new DoctorPatientDAO();

    /** ?id=PT-0001 opens one patient; otherwise lists them (?q=name searches). */
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!SessionUtil.requireRole(request, response, "DOCTOR")) {
            return;
        }
        int userId = (Integer) request.getAttribute(SessionUtil.USER_ID);

        try {
            int doctorId = dao.getDoctorId(userId);
            String id = request.getParameter("id");

            if (id == null) {
                String search = request.getParameter("q");
                JsonUtil.sendJson(response,
                        dao.listJson(doctorId, search == null ? "" : search.trim()));
                return;
            }

            int patientId = Integer.parseInt(id.toUpperCase().replace("PT-", ""));
            String patient = dao.findJson(doctorId, patientId);
            if (patient == null) {
                fail(response, 404, "Patient not found.");
                return;
            }
            JsonUtil.sendJson(response, patient);
        } catch (NumberFormatException e) {
            fail(response, 400, "Invalid patient number.");
        } catch (SQLException e) {
            log("Could not load patients", e);
            fail(response, 500, "Could not load patients.");
        }
    }

    /** Adds a new patient. */
    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!SessionUtil.requireRole(request, response, "DOCTOR")) {
            return;
        }
        int userId = (Integer) request.getAttribute(SessionUtil.USER_ID);
        request.setCharacterEncoding("UTF-8");

        String fullName = field(request, "fullName");
        String dob = field(request, "dob");
        String gender = field(request, "gender");
        String phone = field(request, "phone");
        String email = field(request, "email");
        String address = field(request, "address");
        String emergencyName = field(request, "emergencyName");
        String emergencyPhone = field(request, "emergencyPhone");

        String problem = null;
        if (fullName.length() < 3 || fullName.length() > 100) {
            problem = "Please enter the patient's full name.";
        } else if (!isPastDate(dob)) {
            problem = "Please enter a valid date of birth.";
        } else if (!List.of("Female", "Male", "Other").contains(gender)) {
            problem = "Please select a gender.";
        } else if (!isPhone(phone)) {
            problem = "Please enter a valid phone number.";
        } else if (email.length() > 150 || !email.matches("\\S+@\\S+\\.\\S+")) {
            problem = "Please enter a valid email address.";
        } else if (address.isEmpty() || address.length() > 255) {
            problem = "Please enter the home address.";
        } else if (emergencyName.isEmpty() || emergencyName.length() > 100) {
            problem = "Please enter the emergency contact name.";
        } else if (!isPhone(emergencyPhone)) {
            problem = "Please enter a valid emergency contact phone number.";
        }
        if (problem != null) {
            fail(response, 400, problem);
            return;
        }

        try {
            int doctorId = dao.getDoctorId(userId);
            String code = dao.add(doctorId, fullName, email, phone, dob, gender,
                    address, emergencyName, emergencyPhone);
            response.setStatus(201);
            JsonUtil.sendJson(response,
                    "{\"success\":true,\"id\":" + JsonUtil.quote(code) + "}");
        } catch (SQLIntegrityConstraintViolationException e) {
            fail(response, 409, "A patient with that email already exists.");
        } catch (SQLException e) {
            log("Could not add patient", e);
            fail(response, 500, "Could not add the patient.");
        }
    }

    private String field(HttpServletRequest request, String name) {
        String value = request.getParameter(name);
        return value == null ? "" : value.trim();
    }

    private boolean isPhone(String value) {
        int digits = value.replaceAll("\\D", "").length();
        return value.length() <= 20 && value.matches("\\+?[0-9\\s()-]+")
                && digits >= 9 && digits <= 15;
    }

    private boolean isPastDate(String value) {
        try {
            return !LocalDate.parse(value).isAfter(LocalDate.now());
        } catch (DateTimeParseException e) {
            return false;
        }
    }

    private void fail(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        JsonUtil.sendJson(response,
                "{\"success\":false,\"message\":" + JsonUtil.quote(message) + "}");
    }
}