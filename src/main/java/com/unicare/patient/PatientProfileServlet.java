package com.unicare.patient;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.http.*;

import java.io.*;
import java.nio.file.*;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.UUID;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;

@WebServlet("/api/patient/profile")
@MultipartConfig(
    maxFileSize = 5242880,
    maxRequestSize = 6291456
)
public class PatientProfileServlet extends HttpServlet {

    private final PatientProfileDAO dao =
            new PatientProfileDAO();

    private final Path uploadDirectory = Paths.get(
            System.getProperty("user.home"),
            "UniCareUploads", "profiles"
    );

    // ===== LOAD PROFILE / PHOTO =====
    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        if (!SessionUtil.requireRole(
                request, response, "PATIENT")) {
            return;
        }

        Integer patientId = SessionUtil.getPatientId(request);

        if (patientId == null) {
            response.sendError(401);
            return;
        }

        response.setHeader("Cache-Control", "no-store");

        try {

            if ("photo".equals(request.getParameter("action"))) {

                String filename = dao.getPhoto(patientId);

                if (filename == null || filename.isBlank()) {
                    response.sendError(404);
                    return;
                }

                Path file = uploadDirectory.resolve(filename).normalize();

                if (!file.startsWith(uploadDirectory)
                        || !Files.isRegularFile(file)) {
                    response.sendError(404);
                    return;
                }

                response.setContentType(
                        filename.endsWith(".png")
                        ? "image/png" : "image/jpeg"
                );

                Files.copy(file, response.getOutputStream());
                return;
            }

            String profile = dao.getProfile(patientId);

            if (profile == null) {
                response.setStatus(404);
                JsonUtil.sendJson(response,
                    "{\"success\":false,\"message\":\"Patient not found.\"}");
                return;
            }

            JsonUtil.sendJson(response,
                    "{\"success\":true,\"patient\":" + profile + "}");

        } catch (SQLException e) {
            throw new IOException("Unable to load profile.", e);
        }
    }

    // ===== UPDATE PROFILE / PHOTO =====
    @Override
    protected void doPost(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException, ServletException {

        request.setCharacterEncoding("UTF-8");

        if (!SessionUtil.requireRole(
                request, response, "PATIENT")) {
            return;
        }

        Integer patientId = SessionUtil.getPatientId(request);

        if (patientId == null) {
            response.sendError(401);
            return;
        }

        try {

            String action = request.getParameter("action");
            if ("logout".equals(action)) {

    SessionUtil.logout(request);

    JsonUtil.sendJson(response,
        "{\"success\":true,\"message\":\"Logged out successfully.\"}");

    return;
}

            if ("uploadPhoto".equals(action)) {

                uploadPhoto(request, patientId);

            } else if ("removePhoto".equals(action)) {

                String oldPhoto = dao.getPhoto(patientId);
                dao.updatePhoto(patientId, null);
                deletePhoto(oldPhoto);

            } else if ("update".equals(action)) {

                String name = field(request, "fullName");
                String email = field(request, "email");
                String phone = field(request, "phone");
                String dob = field(request, "dob");
                String gender = field(request, "gender");
                String address = field(request, "address");
                String emergencyName = field(request, "emergencyName");
                String emergencyPhone = field(request, "emergencyPhone");

                if (name.isBlank() || name.length() > 100
                        || email.isBlank() || email.length() > 150
                        || !email.contains("@")
                        || phone.isBlank() || phone.length() > 20
                        || address.length() > 255
                        || emergencyName.length() > 100
                        || emergencyPhone.length() > 20
                        || !gender.matches("Female|Male|Other")) {

                    throw new IllegalArgumentException(
                            "Please check your profile information.");
                }

                LocalDate birthDate = LocalDate.parse(dob);

                if (birthDate.isAfter(LocalDate.now())) {
                    throw new IllegalArgumentException(
                            "Invalid date of birth.");
                }

                dao.updateProfile(
                        patientId, name, email, phone, dob,
                        gender, address, emergencyName, emergencyPhone
                );

                request.getSession(false).setAttribute(
                        SessionUtil.FULL_NAME, name
                );

            } else {
                throw new IllegalArgumentException("Invalid action.");
            }

            JsonUtil.sendJson(response,
                    "{\"success\":true,\"message\":\"Profile updated successfully.\"}");

        } catch (IllegalArgumentException e) {

            response.setStatus(400);
            JsonUtil.sendJson(response,
                    "{\"success\":false,\"message\":"
                    + JsonUtil.quote(e.getMessage()) + "}");

        } catch (SQLException e) {

            response.setStatus(500);
            JsonUtil.sendJson(response,
                    "{\"success\":false,\"message\":\"Unable to save profile. Check for duplicate email.\"}");
        }
    }

    // ===== UPLOAD PHOTO =====
    private void uploadPhoto(
            HttpServletRequest request,
            int patientId)
            throws IOException, ServletException, SQLException {

        Part photo = request.getPart("photo");

        if (photo == null || photo.getSize() == 0) {
            throw new IllegalArgumentException("Select a picture first.");
        }

        String type = photo.getContentType();

        if (!"image/jpeg".equals(type) && !"image/png".equals(type)) {
            throw new IllegalArgumentException(
                    "Only JPG and PNG pictures are allowed.");
        }

        BufferedImage image;

        try (InputStream input = photo.getInputStream()) {
            image = ImageIO.read(input);
        }

        if (image == null || image.getWidth() > 5000
                || image.getHeight() > 5000) {
            throw new IllegalArgumentException("Invalid image.");
        }

        Files.createDirectories(uploadDirectory);

        String extension = "image/png".equals(type) ? ".png" : ".jpg";
        String filename = UUID.randomUUID() + extension;

        Path destination = uploadDirectory.resolve(filename);
        String oldPhoto = dao.getPhoto(patientId);

        try {

            try (InputStream input = photo.getInputStream()) {
                Files.copy(input, destination);
            }

            dao.updatePhoto(patientId, filename);

        } catch (IOException | SQLException e) {
            Files.deleteIfExists(destination);
            throw e;
        }

        deletePhoto(oldPhoto);
    }

    // ===== DELETE OLD PHOTO =====
    private void deletePhoto(String filename) {

        if (filename == null || filename.isBlank()) {
            return;
        }

        try {

            Path file = uploadDirectory.resolve(filename).normalize();

            if (file.startsWith(uploadDirectory)) {
                Files.deleteIfExists(file);
            }

        } catch (IOException e) {
            log("Could not delete old profile picture.", e);
        }
    }

    private String field(
            HttpServletRequest request, String name) {

        String value = request.getParameter(name);

        return value == null ? "" : value.trim();
    }
}