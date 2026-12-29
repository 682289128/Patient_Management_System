package com.unicare.auth;

import com.unicare.util.SessionUtil;

import java.io.IOException;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebFilter(urlPatterns = {"/admin/*", "/doctor/*", "/patient/*"})
public class AuthFilter implements Filter {

    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse,
                         FilterChain chain) throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) servletRequest;
        HttpServletResponse response = (HttpServletResponse) servletResponse;

        // The browser must never keep a copy of a protected page
        response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        response.setHeader("Pragma", "no-cache");
        response.setDateHeader("Expires", 0);

        HttpSession session = request.getSession(false);
        Object role = session == null ? null : session.getAttribute(SessionUtil.ROLE);

        String path = request.getRequestURI().substring(request.getContextPath().length());
        String requiredRole = path.startsWith("/admin/") ? "ADMIN"
                : path.startsWith("/doctor/") ? "DOCTOR" : "PATIENT";

        if (!requiredRole.equals(role)) {
            response.sendRedirect(request.getContextPath() + "/login.html");
            return;
        }
        chain.doFilter(servletRequest, servletResponse);
    }
}