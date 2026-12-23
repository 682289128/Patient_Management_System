package com.unicare.util;

import java.io.IOException;
import java.util.Locale;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebFilter(urlPatterns = {
        "/patient/*", "/api/patient/*",
        "/doctor/*", "/api/doctor/*",
        "/admin/*", "/api/admin/*"
})
public class AuthFilter implements Filter {

    @Override
    public void doFilter(
            ServletRequest request,
            ServletResponse response,
            FilterChain chain) throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;
        String servletPath = httpRequest.getServletPath();
        boolean apiRequest = servletPath.startsWith("/api/");
        String roleSegment = apiRequest
                ? servletPath.split("/")[2]
                : servletPath.split("/")[1];
        String requiredRole = roleSegment.toUpperCase(Locale.ROOT);

        if (apiRequest) {
            if (SessionUtil.requireRole(httpRequest, httpResponse, requiredRole)) {
                chain.doFilter(request, response);
            }
            return;
        }

        HttpSession session = httpRequest.getSession(false);
        Object role = session == null ? null : session.getAttribute(SessionUtil.ROLE);
        if (!requiredRole.equals(role)) {
            if (role == null) {
                httpResponse.sendRedirect(httpRequest.getContextPath() + "/login.html");
            } else {
                httpResponse.sendError(HttpServletResponse.SC_FORBIDDEN);
            }
            return;
        }

        chain.doFilter(request, response);
    }
}
