package com.unicare.admin;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/admin/overview")
public class AdminOverviewServlet extends HttpServlet {

    private final AdminOverviewDAO overviewDAO = new AdminOverviewDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!SessionUtil.requireRole(request, response, "ADMIN")) {
            return;
        }
        response.setHeader("Cache-Control", "no-store");

        try {
            AdminOverviewDAO.Overview overview = overviewDAO.getOverview();
            List<AdminOverviewDAO.PendingDoctor> doctors = overview.pendingDoctors();

            StringBuilder json = new StringBuilder();
            json.append("{\"totalPatients\":").append(overview.totalPatients())
                .append(",\"approvedDoctors\":").append(overview.approvedDoctors())
                .append(",\"pendingApprovals\":").append(overview.pendingApprovals())
                .append(",\"pendingDoctors\":[");
            for (int i = 0; i < doctors.size(); i++) {
                AdminOverviewDAO.PendingDoctor d = doctors.get(i);
                if (i > 0) json.append(',');
                json.append("{\"id\":").append(d.id())
                    .append(",\"name\":").append(JsonUtil.quote(d.name()))
                    .append(",\"specialization\":").append(JsonUtil.quote(d.specialization()))
                    .append(",\"license\":").append(JsonUtil.quote(d.license()))
                    .append(",\"registered\":").append(JsonUtil.quote(d.registered()))
                    .append('}');
            }
            json.append("]}");

            response.setStatus(HttpServletResponse.SC_OK);
            JsonUtil.sendJson(response, json.toString());
        } catch (SQLException exception) {
            throw new ServletException("Could not load the admin overview.", exception);
        }
    }
}