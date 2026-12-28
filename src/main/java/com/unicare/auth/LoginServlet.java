package com.unicare.auth;

import com.unicare.util.JsonUtil;
import com.unicare.util.PasswordUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.Locale;
import java.util.regex.Pattern;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/auth/login")
public class LoginServlet extends HttpServlet {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private final AuthDAO authDAO = new AuthDAO();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding(StandardCharsets.UTF_8.name());

        String email = request.getParameter("email");
        String password = request.getParameter("password");
        email = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);

        if (!EMAIL_PATTERN.matcher(email).matches()) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "email", "Enter a valid email address.");
            return;
        }
        if (password == null || password.isEmpty()) {
            sendError(response, HttpServletResponse.SC_BAD_REQUEST,
                    "password", "Enter your password.");
            return;
        }

        try {
            AuthDAO.LoginAccount account = authDAO.findLoginAccount(email);
            if (account == null) {
                sendError(response, HttpServletResponse.SC_UNAUTHORIZED,
                        "email", "No account was found with this email address.");
                return;
            }
            if (!PasswordUtil.checkPassword(password, account.passwordHash())) {
                sendError(response, HttpServletResponse.SC_UNAUTHORIZED,
                        "password", "Incorrect password.");
                return;
            }

            if (!"ACTIVE".equals(account.status())) {
                sendError(response, HttpServletResponse.SC_FORBIDDEN,
                        null, statusMessage(account.status(), account.role()));
                return;
            }

            if (("PATIENT".equals(account.role()) && account.patientId() == null)
                    || ("DOCTOR".equals(account.role()) && account.doctorId() == null)) {
                sendError(response, HttpServletResponse.SC_FORBIDDEN, null,
                        "Your account profile is incomplete. Please contact an administrator.");
                return;
            }

            SessionUtil.startUserSession(
                    request, account.userId(), account.role(),
                    account.patientId(), account.doctorId(), account.fullName());

            response.setStatus(HttpServletResponse.SC_OK);
            JsonUtil.sendJson(response,
                    "{\"success\":true,\"role\":" + JsonUtil.quote(account.role())
                            + ",\"redirect\":" + JsonUtil.quote(redirectFor(account.role())) + "}");
        } catch (SQLException exception) {
            throw new ServletException("Could not authenticate the account.", exception);
        }
    }

    private String statusMessage(String status, String role) {
        if ("PENDING".equals(status) && "DOCTOR".equals(role)) {
            return "Your doctor account is awaiting administrator approval.";
        }
        if ("REJECTED".equals(status)) {
            return "This account was not approved. Please contact an administrator.";
        }
        if ("PENDING".equals(status)) {
            return "This account is awaiting approval.";
        }
        return "This account is inactive. Please contact an administrator.";
    }

    private String redirectFor(String role) {
        return switch (role) {
            case "PATIENT" -> "patient/overview.html";
            case "DOCTOR" -> "doctor/overview.html";
            case "ADMIN" -> "admin/overview.html";
            default -> throw new IllegalStateException("Unsupported account role.");
        };
    }

    private void sendError(HttpServletResponse response, int status, String field, String message)
            throws IOException {
        response.setStatus(status);
        String fieldJson = field == null ? "" : ",\"field\":" + JsonUtil.quote(field);
        JsonUtil.sendJson(response,
                "{\"success\":false" + fieldJson + ",\"message\":" + JsonUtil.quote(message) + "}");
    }
}
