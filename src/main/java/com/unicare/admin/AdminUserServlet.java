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

@WebServlet("/api/admin/users")
public class AdminUserServlet extends HttpServlet {

    private final AdminUserDAO userDAO =
            new AdminUserDAO();

    // ===== Load users =====

    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response
    ) throws ServletException, IOException {

        if (!SessionUtil.requireRole(request, response, "ADMIN")) {
            return;
        }

        try {

            String users = userDAO.getUsers();

            JsonUtil.sendJson(response, users);

        } catch (SQLException exception) {

            getServletContext().log(
                    "Could not load users.", exception);

            response.setStatus(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR);

            JsonUtil.sendJson(response,
                    "{\"success\":false,"
                    + "\"message\":\"Could not load users.\"}");
        }
    }

    // ===== Remove / deactivate user =====

    @Override
    protected void doPost(
            HttpServletRequest request,
            HttpServletResponse response
    ) throws ServletException, IOException {

        if (!SessionUtil.requireRole(request, response, "ADMIN")) {
            return;
        }

        String id = request.getParameter("id");

        try {

            int userId = Integer.parseInt(id);

            boolean success = userDAO.removeUser(userId);

            if (success) {

                JsonUtil.sendJson(response,
                        "{\"success\":true,"
                        + "\"message\":\"User deactivated successfully.\"}");

            } else {

                response.setStatus(
                        HttpServletResponse.SC_BAD_REQUEST);

                JsonUtil.sendJson(response,
                        "{\"success\":false,"
                        + "\"message\":\"User not found or already inactive.\"}");
            }

        } catch (NumberFormatException exception) {

            response.setStatus(
                    HttpServletResponse.SC_BAD_REQUEST);

            JsonUtil.sendJson(response,
                    "{\"success\":false,"
                    + "\"message\":\"Invalid user ID.\"}");

        } catch (SQLException exception) {

            getServletContext().log(
                    "Could not deactivate user.", exception);

            response.setStatus(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR);

            JsonUtil.sendJson(response,
                    "{\"success\":false,"
                    + "\"message\":\"Database error.\"}");
        }
    }
}