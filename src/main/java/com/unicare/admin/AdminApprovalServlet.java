package com.unicare.admin;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;
import java.sql.SQLException;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/admin/approvals")
public class AdminApprovalServlet extends HttpServlet {

    private final AdminApprovalDAO doctorsDAO =
            new AdminApprovalDAO();

    @Override
    protected void doPost(
            HttpServletRequest request,
            HttpServletResponse response
    ) throws ServletException, IOException {

        if (!SessionUtil.requireRole(request, response, "ADMIN")) {
            return;
        }

        String id = request.getParameter("id");
        String action = request.getParameter("action");

        try {

            int doctorId = Integer.parseInt(id);

            boolean success =
                    doctorsDAO.reviewDoctor(doctorId, action);

            if (success) {

                JsonUtil.sendJson(response,
                        "{\"success\":true,"
                        + "\"message\":\"Doctor reviewed successfully.\"}");

            } else {

                response.setStatus(
                        HttpServletResponse.SC_BAD_REQUEST);

                JsonUtil.sendJson(response,
                        "{\"success\":false,"
                        + "\"message\":\"Doctor could not be reviewed.\"}");
            }

        } catch (NumberFormatException exception) {

            response.setStatus(
                    HttpServletResponse.SC_BAD_REQUEST);

            JsonUtil.sendJson(response,
                    "{\"success\":false,"
                    + "\"message\":\"Invalid doctor ID.\"}");

        } catch (SQLException exception) {

            getServletContext().log(
                    "Doctor review failed", exception);

            response.setStatus(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR);

            JsonUtil.sendJson(response,
                    "{\"success\":false,"
                    + "\"message\":\"Database error.\"}");
        }
    }
        @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response
    ) throws ServletException, IOException {

        if (!SessionUtil.requireRole(request, response, "ADMIN")) {
            return;
        }

        String status = request.getParameter("status");

        if ("APPROVED".equals(status)) {
            status = "ACTIVE";
        }

        if (!"ALL".equals(status)
                && !"PENDING".equals(status)
                && !"ACTIVE".equals(status)
                && !"REJECTED".equals(status)) {

            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            JsonUtil.sendJson(response,
                    "{\"success\":false,\"message\":\"Invalid status.\"}");
            return;
        }

        try {
            JsonUtil.sendJson(response, doctorsDAO.getDoctors(status));

        } catch (SQLException exception) {
            throw new ServletException(
                    "Could not load doctor registrations.", exception);
        }
    }
}