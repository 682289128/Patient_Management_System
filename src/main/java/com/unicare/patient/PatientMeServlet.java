package com.unicare.patient;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/patient/me")
public class PatientMeServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!SessionUtil.requireRole(request, response, "PATIENT")) {
            return;
        }
        response.setHeader("Cache-Control", "no-store");

        String fullName = SessionUtil.getFullName(request);
        boolean isNewAccount = SessionUtil.consumeNewAccountFlag(request);

        response.setStatus(HttpServletResponse.SC_OK);
        JsonUtil.sendJson(response,
                "{\"fullName\":" + JsonUtil.quote(fullName)
                        + ",\"isNewAccount\":" + isNewAccount + "}");
    }
}