package com.unicare.patient;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.StringJoiner;

@WebServlet("/api/patient/overview")
public class PatientOverviewServlet extends HttpServlet {

    private final PatientOverviewDAO dao =
            new PatientOverviewDAO();

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        if (!SessionUtil.requireRole(request, response, "PATIENT")) {
            return;
        }

        Integer patientId = SessionUtil.getPatientId(request);

        if (patientId == null) {
            response.sendError(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Patient context unavailable."
            );
            return;
        }

        try {

            Map<String, Object> overview =
                    dao.getOverview(patientId);

            JsonUtil.sendJson(response, toJson(overview));

        } catch (SQLException e) {

            throw new ServletException(
                    "Could not retrieve patient overview.", e
            );
        }
    }

    private String toJson(Map<String, Object> overview) {

        String nextJson = appointmentToJson(
                overview.get("nextAppointment")
        );

        StringJoiner appointmentsJson =
                new StringJoiner(",", "[", "]");

        Object upcoming = overview.get("upcomingAppointments");

        if (upcoming instanceof List<?> appointments) {

            for (Object appointment : appointments) {
                appointmentsJson.add(
                        appointmentToJson(appointment)
                );
            }
        }

        return """
            {
              "upcomingCount": %s,
              "completedCount": %s,
              "recordsCount": %s,
              "nextAppointment": %s,
              "upcomingAppointments": %s
            }
            """.formatted(
                overview.get("upcomingCount"),
                overview.get("completedCount"),
                overview.get("recordsCount"),
                nextJson,
                appointmentsJson.toString()
            );
    }

    private String appointmentToJson(Object value) {

        if (!(value instanceof Map<?, ?> appointment)) {
            return "null";
        }

        return """
            {
              "appointmentId": %s,
              "doctorName": %s,
              "specialization": %s,
              "appointmentDatetime": %s,
              "reason": %s,
              "status": %s
            }
            """.formatted(
                appointment.get("appointmentId"),
                JsonUtil.quote((String) appointment.get("doctorName")),
                JsonUtil.quote((String) appointment.get("specialization")),
                JsonUtil.quote((String) appointment.get("appointmentDatetime")),
                JsonUtil.quote((String) appointment.get("reason")),
                JsonUtil.quote((String) appointment.get("status"))
            );
    }
}