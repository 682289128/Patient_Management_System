package com.unicare.doctor;

import java.io.IOException;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.util.List;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/doctor/profile")
public class DoctorProfileServlet extends HttpServlet {

    private static final List<String> SPECIALIZATIONS =
            List.of("General Practice", "Pediatrics", "Cardiology", "Dermatology");

    private final DoctorProfileDAO dao = new DoctorProfileDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!SessionUtil.requireRole(request, response, "DOCTOR")) {
            return;
        }
        int userId = (Integer) request.getAttribute(SessionUtil.USER_ID);

        try {
            String json = dao.findProfileJson(userId);
            if (json == null) {
                fail(response, 404, "Profile not found.");
                return;
            }
            JsonUtil.sendJson(response, json);
        } catch (SQLException e) {
            log("Could not load doctor profile", e);
            fail(response, 500, "Could not load your profile.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!SessionUtil.requireRole(request, response, "DOCTOR")) {
            return;
        }
        int userId = (Integer) request.getAttribute(SessionUtil.USER_ID);

        request.setCharacterEncoding("UTF-8");
        String field = request.getParameter("field");
        String value = request.getParameter("value");
        value = value == null ? "" : value.trim();

        String problem = validate(field, value);
        if (problem != null) {
            fail(response, 400, problem);
            return;
        }

        try {
            dao.updateField(userId, field, value);
            if ("fullName".equals(field)) {
                request.getSession().setAttribute(SessionUtil.FULL_NAME, value);
            }
            JsonUtil.sendJson(response, "{\"success\":true}");
        } catch (SQLIntegrityConstraintViolationException e) {
            fail(response, 409, "That email address is already used.");
        } catch (SQLException e) {
            log("Could not update doctor profile", e);
            fail(response, 500, "Could not save. Please try again.");
        }
    }

    private String validate(String field, String value) {
        if (field == null) {
            return "Missing field.";
        }
        switch (field) {
            case "fullName":
                return value.length() >= 3 && value.length() <= 100
                        ? null : "Please enter your full name.";
            case "email":
                return value.length() <= 150 && value.matches("\\S+@\\S+\\.\\S+")
                        ? null : "Please enter a valid email address.";
            case "phone":
                return value.matches("\\+?[0-9\\s-]{9,15}")
                        ? null : "Please enter a valid phone number.";
            case "specialization":
                return SPECIALIZATIONS.contains(value)
                        ? null : "Please select your specialization.";
            default:
                return "This field cannot be edited.";
        }
    }

    private void fail(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        JsonUtil.sendJson(response,
                "{\"success\":false,\"message\":" + JsonUtil.quote(message) + "}");
    }
}