package com.unicare.admin;

import com.unicare.util.SessionUtil;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;

import java.io.IOException;
import java.nio.file.*;
import java.sql.SQLException;

@WebServlet("/api/admin/user-photo")
public class AdminUserPhotoServlet extends HttpServlet {

    private final AdminUserDAO dao = new AdminUserDAO();

    private final Path uploadDirectory = Paths.get(
            System.getProperty("user.home"),
            "UniCareUploads", "profiles"
    ).toAbsolutePath().normalize();

    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        if (!SessionUtil.requireRole(
                request, response, "ADMIN")) {
            return;
        }

        response.setHeader("Cache-Control", "no-store");

        try {

            int userId = Integer.parseInt(
                    request.getParameter("id"));

            String filename = dao.getUserPhoto(userId);

System.out.println("===== PROFILE PHOTO DEBUG =====");
System.out.println("User ID: " + userId);
System.out.println("Filename: " + filename);
System.out.println("Upload directory: " + uploadDirectory);

            if (filename == null || filename.isBlank()) {
                response.sendError(404);
                return;
            }

            Path file = uploadDirectory.resolve(filename)
                    .normalize();
                    System.out.println("Full file path: " + file);
System.out.println("File exists: " + Files.isRegularFile(file));

            if (!file.getParent().equals(uploadDirectory)
                    || !Files.isRegularFile(file)) {

                response.sendError(404);
                return;
            }

            response.setContentType(
                    filename.toLowerCase().endsWith(".png")
                            ? "image/png"
                            : "image/jpeg"
            );

            Files.copy(file, response.getOutputStream());

        } catch (NumberFormatException e) {

            response.sendError(400);

        } catch (SQLException e) {

            throw new IOException(
                    "Unable to load user picture.", e);
        }
    }
}