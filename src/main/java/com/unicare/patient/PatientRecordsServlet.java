package com.unicare.patient;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;

import java.io.IOException;
import java.sql.SQLException;

@WebServlet("/api/patient/records")
public class PatientRecordsServlet extends HttpServlet {

    private final PatientRecordsDAO dao =
            new PatientRecordsDAO();

    // ===== LOAD MEDICAL RECORDS =====

    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        // Only logged-in patients can access records.

        if (!SessionUtil.requireRole(
                request, response, "PATIENT")) {
            return;
        }

        Integer patientId =
                SessionUtil.getPatientId(request);

        if (patientId == null) {

            response.setStatus(401);

            JsonUtil.sendJson(response,
                "{\"success\":false,"
                + "\"message\":\"Patient session not found.\"}");

            return;
        }

        response.setHeader("Cache-Control", "no-store");

        try {

            String fullName =
                    dao.getPatientName(patientId);

            String records =
                    dao.getRecords(patientId);

            String json = """
                {
                    "success": true,
                    "patient": {
                        "id": %d,
                        "fullName": %s
                    },
                    "records": %s
                }
                """.formatted(
                    patientId,
                    JsonUtil.quote(fullName),
                    records
                );

            JsonUtil.sendJson(response, json);

        } catch (SQLException e) {

            log("Unable to load medical records.", e);

            response.setStatus(500);

            JsonUtil.sendJson(response,
                "{\"success\":false,"
                + "\"message\":\"Unable to load medical records.\"}");
        }
    }
}