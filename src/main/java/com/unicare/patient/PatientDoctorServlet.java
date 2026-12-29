package com.unicare.patient;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.List;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * GET /api/patient/doctors?specialization=Cardiology
 *     -> the approved doctors (specialization is optional)
 * GET /api/patient/doctors?doctorId=3&date=2026-12-28
 *     -> the times still free for that doctor on that date
 */
@WebServlet("/api/patient/doctors")
public class PatientDoctorServlet extends HttpServlet {

    private final PatientDoctorDAO doctorDAO = new PatientDoctorDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        if (!SessionUtil.requireRole(request, response, "PATIENT")) {
            return;
        }

        // Never cache: the page asks again every few seconds for live times
        response.setHeader("Cache-Control", "no-store");

        try {
            String doctorId = value(request, "doctorId");

            if (doctorId.isEmpty()) {
                sendDoctors(request, response);
            } else {
                sendFreeSlots(request, response, doctorId);
            }
        } catch (SQLException exception) {
            throw new ServletException("Could not load the doctors.", exception);
        }
    }

    private void sendDoctors(HttpServletRequest request, HttpServletResponse response)
            throws IOException, SQLException {

        List<PatientDoctorDAO.DoctorOption> doctors =
                doctorDAO.findApprovedDoctors(value(request, "specialization"));

        StringBuilder json = new StringBuilder("{\"success\":true,\"doctors\":[");
        for (int i = 0; i < doctors.size(); i++) {
            PatientDoctorDAO.DoctorOption doctor = doctors.get(i);
            if (i > 0) {
                json.append(',');
            }
            json.append("{\"id\":").append(doctor.id())
                .append(",\"name\":").append(JsonUtil.quote(doctor.name()))
                .append(",\"specialization\":").append(JsonUtil.quote(doctor.specialization()))
                .append('}');
        }
        json.append("]}");

        response.setStatus(HttpServletResponse.SC_OK);
        JsonUtil.sendJson(response, json.toString());
    }

    private void sendFreeSlots(
            HttpServletRequest request, HttpServletResponse response, String doctorIdText)
            throws IOException, SQLException {

        int doctorId;
        try {
            doctorId = Integer.parseInt(doctorIdText);
        } catch (NumberFormatException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Please choose a doctor.");
            return;
        }

        LocalDate date;
        try {
            date = LocalDate.parse(value(request, "date"));
        } catch (DateTimeParseException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Please choose a valid date.");
            return;
        }

        if (date.isBefore(LocalDate.now())) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "Please choose today or a later date.");
            return;
        }

        if (!doctorDAO.isApprovedDoctor(doctorId)) {
            sendError(response, HttpServletResponse.SC_NOT_FOUND, "Doctor not found.");
            return;
        }

        List<LocalTime> slots = doctorDAO.findFreeSlots(doctorId, date);

        StringBuilder json = new StringBuilder("{\"success\":true,\"doctorId\":")
                .append(doctorId)
                .append(",\"date\":").append(JsonUtil.quote(date.toString()))
                .append(",\"slots\":[");
        for (int i = 0; i < slots.size(); i++) {
            if (i > 0) {
                json.append(',');
            }
            json.append(JsonUtil.quote(slots.get(i).toString()));   // "10:30"
        }
        json.append("]}");

        response.setStatus(HttpServletResponse.SC_OK);
        JsonUtil.sendJson(response, json.toString());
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
