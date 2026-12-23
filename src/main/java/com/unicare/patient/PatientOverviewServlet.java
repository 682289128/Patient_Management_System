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
import java.util.Map;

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

        Object next = overview.get("nextAppointment");

        String nextJson = "null";

        if (next instanceof Map<?, ?> appointment) {

            nextJson = """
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

        return """
            {
              "upcomingCount": %s,
              "completedCount": %s,
              "recordsCount": %s,
              "nextAppointment": %s
            }
            """.formatted(
                overview.get("upcomingCount"),
                overview.get("completedCount"),
                overview.get("recordsCount"),
                nextJson
            );
    }}
