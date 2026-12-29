package com.unicare.util;

import java.io.IOException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public class SessionUtil {

    public static final String USER_ID = "userId";
    public static final String PATIENT_ID = "patientId";
    public static final String DOCTOR_ID = "doctorId";
    public static final String ROLE = "role";
    public static final String FULL_NAME = "fullName";
    public static final String NEW_ACCOUNT = "newAccount";


    
    private SessionUtil() {
    }

    public static void startPatientSession(
            HttpServletRequest request, int userId, int patientId, String fullName) {
        startUserSession(request, userId, "PATIENT", patientId, null, fullName);
        // Marks this as the first visit after registering (used for the welcome message)
        request.getSession(false).setAttribute(NEW_ACCOUNT, Boolean.TRUE);
    }

    public static void startUserSession(
            HttpServletRequest request,
            int userId,
            String role,
            Integer patientId,
            Integer doctorId,
            String fullName) {
        HttpSession session = request.getSession(true);
        request.changeSessionId();
        session.setAttribute(USER_ID, userId);
        setNullableAttribute(session, PATIENT_ID, patientId);
        setNullableAttribute(session, DOCTOR_ID, doctorId);
        session.setAttribute(ROLE, role);
        session.setAttribute(FULL_NAME, fullName);
        session.removeAttribute(NEW_ACCOUNT);   // a normal login is never a "new account"
    }

    public static boolean requireRole(
            HttpServletRequest request, HttpServletResponse response, String requiredRole)
            throws IOException {
        HttpSession session = request.getSession(false);
        Object role = session == null ? null : session.getAttribute(ROLE);
        if (!requiredRole.equals(role)) {
            int status = role == null
                    ? HttpServletResponse.SC_UNAUTHORIZED
                    : HttpServletResponse.SC_FORBIDDEN;
            response.setStatus(status);
            JsonUtil.sendJson(response,
                    "{\"success\":false,\"message\":\"Authentication required.\"}");
            return false;
        }

        request.setAttribute(USER_ID, session.getAttribute(USER_ID));
        request.setAttribute(PATIENT_ID, session.getAttribute(PATIENT_ID));
        request.setAttribute(DOCTOR_ID, session.getAttribute(DOCTOR_ID));
        return true;
    }

    public static Integer getPatientId(HttpServletRequest request) {
        Object patientId = request.getAttribute(PATIENT_ID);
        return patientId instanceof Integer ? (Integer) patientId : null;
    }

    public static Integer getUserId(HttpServletRequest request) {
        Object userId = request.getAttribute(USER_ID);
        return userId instanceof Integer ? (Integer) userId : null;
    }

    public static String getFullName(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object name = session == null ? null : session.getAttribute(FULL_NAME);
        return name == null ? "" : name.toString();
    }

    /** Returns true only once: the first time it is asked after a new account registered. */
    public static boolean consumeNewAccountFlag(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute(NEW_ACCOUNT) == null) {
            return false;
        }
        session.removeAttribute(NEW_ACCOUNT);
        return true;
    }

    private static void setNullableAttribute(HttpSession session, String name, Integer value) {
        if (value == null) {
            session.removeAttribute(name);
        } else {
            session.setAttribute(name, value);
        }
    }

    public static void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }
}