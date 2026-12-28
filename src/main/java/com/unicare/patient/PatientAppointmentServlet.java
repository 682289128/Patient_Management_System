package com.unicare.patient;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * GET  /api/patient/appointments
 *      -> this patient's own appointments
 * POST /api/patient/appointments   (action omitted or action=book)
 *      doctorId, date (2026-12-28), time (10:30), reason
 *      -> saves a PENDING appointment
 * POST /api/patient/appointments   action=cancel, id
 *      -> cancels one of this patient's own PENDING or CONFIRMED appointments
 */
@WebServlet("/api/patient/appointments")
public class PatientAppointmentServlet extends HttpServlet {

    private final PatientAppointmentDAO appointmentDAO = new PatientAppointmentDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        if (!SessionUtil.requireRole(request, response, "PATIENT")) {
            return;
        }
        Integer patientId = SessionUtil.getPatientId(request);
        if (patientId == null) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN,
                    "Your account profile is incomplete.");
            return;
        }

        response.setHeader("Cache-Control", "no-store");

        try {
            List<PatientAppointmentDAO.PatientAppointment> appointments =
                    appointmentDAO.findByPatient(patientId);

            StringBuilder json = new StringBuilder("{\"success\":true,\"appointments\":[");
            for (int i = 0; i < appointments.size(); i++) {
                PatientAppointmentDAO.PatientAppointment item = appointments.get(i);
                if (i > 0) {
                    json.append(',');
                }
                json.append("{\"id\":").append(item.id())
                    .append(",\"doctor\":").append(JsonUtil.quote(item.doctorName()))
                    .append(",\"specialization\":").append(JsonUtil.quote(item.specialization()))
                    .append(",\"date\":").append(JsonUtil.quote(item.when().toLocalDate().toString()))
                    .append(",\"time\":").append(JsonUtil.quote(item.when().toLocalTime().toString()))
                    .append(",\"reason\":").append(JsonUtil.quote(item.reason()))
                    .append(",\"status\":").append(JsonUtil.quote(titleCase(item.status())))
                    .append('}');
            }
            json.append("]}");

            response.setStatus(HttpServletResponse.SC_OK);
            JsonUtil.sendJson(response, json.toString());
        } catch (SQLException exception) {
            throw new ServletException("Could not load the appointments.", exception);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding(StandardCharsets.UTF_8.name());

        if (!SessionUtil.requireRole(request, response, "PATIENT")) {
            return;
        }
        // The patient always comes from the session, never from the request
        Integer patientId = SessionUtil.getPatientId(request);
        Integer userId = SessionUtil.getUserId(request);
        if (patientId == null || userId == null) {
            sendError(response, HttpServletResponse.SC_FORBIDDEN,
                    "Your account profile is incomplete.");
            return;
        }

        String action = value(request, "action").toLowerCase(Locale.ROOT);

        try {
            if (action.isEmpty() || action.equals("book")) {
                book(request, response, patientId, userId);
            } else if (action.equals("cancel")) {
                cancel(request, response, patientId);
            } else {
                sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Unsupported action.");
            }
        } catch (SQLException exception) {
            throw new ServletException("Could not process the appointment request.", exception);
        }
    }

    private void book(
            HttpServletRequest request,
            HttpServletResponse response,
            int patientId,
            int userId) throws IOException, SQLException {

        int doctorId;
        try {
            doctorId = Integer.parseInt(value(request, "doctorId"));
        } catch (NumberFormatException exception) {
            doctorId = 0;
        }
        if (doctorId <= 0) {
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

        LocalTime time;
        try {
            time = LocalTime.parse(value(request, "time"));
        } catch (DateTimeParseException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Please choose a valid time.");
            return;
        }

        String reason = value(request, "reason");
        if (reason.isEmpty()) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "Please describe the reason for your visit.");
            return;
        }
        if (reason.length() > 255) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "The reason must be 255 characters or fewer.");
            return;
        }

        if (!PatientDoctorDAO.isValidSlotTime(time)) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "Please choose one of the available times.");
            return;
        }

        LocalDateTime when = LocalDateTime.of(date, time);
        if (!when.isAfter(LocalDateTime.now())) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "Please choose a time in the future.");
            return;
        }

        PatientAppointmentDAO.BookingResult result =
                appointmentDAO.bookAppointment(patientId, userId, doctorId, when, reason);

        switch (result.outcome()) {
            case BOOKED -> {
                response.setStatus(HttpServletResponse.SC_CREATED);
                JsonUtil.sendJson(response,
                        "{\"success\":true,\"appointmentId\":" + result.appointmentId()
                                + ",\"message\":" + JsonUtil.quote(
                                "Appointment requested. It stays Pending until the doctor confirms.")
                                + "}");
            }
            case SLOT_TAKEN -> sendError(response, HttpServletResponse.SC_CONFLICT,
                    "That time was just booked by someone else. Please choose another time.");
            case DOCTOR_UNAVAILABLE -> sendError(response, HttpServletResponse.SC_NOT_FOUND,
                    "This doctor is not available for booking.");
            case PATIENT_INACTIVE -> sendError(response, HttpServletResponse.SC_FORBIDDEN,
                    "Your account cannot book appointments. Please contact an administrator.");
        }
    }

    private void cancel(
            HttpServletRequest request,
            HttpServletResponse response,
            int patientId) throws IOException, SQLException {

        int appointmentId;
        try {
            appointmentId = Integer.parseInt(value(request, "id"));
        } catch (NumberFormatException exception) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST, "Unknown appointment.");
            return;
        }

        if (appointmentDAO.cancelAppointment(patientId, appointmentId)) {
            response.setStatus(HttpServletResponse.SC_OK);
            JsonUtil.sendJson(response,
                    "{\"success\":true,\"message\":\"Appointment cancelled.\"}");
        } else {
            sendError(response, HttpServletResponse.SC_CONFLICT,
                    "This appointment cannot be cancelled.");
        }
    }

    // "PENDING" -> "Pending" (the pages show and filter by this form)
    private String titleCase(String status) {
        return status.charAt(0) + status.substring(1).toLowerCase(Locale.ROOT);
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
