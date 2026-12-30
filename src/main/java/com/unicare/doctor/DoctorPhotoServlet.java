package com.unicare.doctor;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.SQLException;
import java.util.Iterator;
import java.util.UUID;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.Part;

@WebServlet("/api/doctor/photo")
@MultipartConfig(maxFileSize = 5242880, maxRequestSize = 6291456)
public class DoctorPhotoServlet extends HttpServlet {

    private final DoctorPhotoDAO dao = new DoctorPhotoDAO();

    private final Path uploadDirectory = Paths.get(
            System.getProperty("user.home"), "UniCareUploads", "profiles");

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!SessionUtil.requireRole(request, response, "DOCTOR")) {
            return;
        }
        int userId = (Integer) request.getAttribute(SessionUtil.USER_ID);

        try {
            String filename = dao.getPhoto(userId);
            if (filename == null || !Files.isRegularFile(uploadDirectory.resolve(filename))) {
                response.sendError(404);
                return;
            }
            response.setContentType(filename.endsWith(".png") ? "image/png" : "image/jpeg");
            response.setHeader("Cache-Control", "no-store");
            Files.copy(uploadDirectory.resolve(filename), response.getOutputStream());
        } catch (SQLException e) {
            log("Could not load photo", e);
            response.sendError(500);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws IOException, ServletException {
        if (!SessionUtil.requireRole(request, response, "DOCTOR")) {
            return;
        }
        int userId = (Integer) request.getAttribute(SessionUtil.USER_ID);

        try {
            if ("remove".equals(request.getParameter("action"))) {
                String old = dao.getPhoto(userId);
                dao.updatePhoto(userId, null);
                deleteFile(old);
                JsonUtil.sendJson(response, "{\"success\":true}");
                return;
            }

            Part photo = request.getPart("photo");
            String extension = photo == null ? null : imageExtension(photo);
            if (extension == null) {
                fail(response, 400, "Please choose a JPG or PNG picture.");
                return;
            }

            Files.createDirectories(uploadDirectory);
            String filename = UUID.randomUUID() + extension;
            try (InputStream input = photo.getInputStream()) {
                Files.copy(input, uploadDirectory.resolve(filename));
            }

            String old = dao.getPhoto(userId);
            dao.updatePhoto(userId, filename);
            deleteFile(old);

            JsonUtil.sendJson(response,
                    "{\"success\":true,\"photoUrl\":\"../api/doctor/photo\"}");
        } catch (IllegalStateException e) {
            fail(response, 400, "The picture is too large (5 MB at most).");
        } catch (SQLException e) {
            log("Could not save photo", e);
            fail(response, 500, "Could not save the photo.");
        }
    }

    /** Looks at the file contents, not its name. */
    private String imageExtension(Part photo) throws IOException {
        try (InputStream input = photo.getInputStream();
             ImageInputStream image = ImageIO.createImageInputStream(input)) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(image);
            if (!readers.hasNext()) {
                return null;
            }
            String format = readers.next().getFormatName();
            if ("JPEG".equalsIgnoreCase(format)) {
                return ".jpg";
            }
            return "png".equalsIgnoreCase(format) ? ".png" : null;
        }
    }

    private void deleteFile(String filename) throws IOException {
        if (filename != null && !filename.isBlank()) {
            Files.deleteIfExists(uploadDirectory.resolve(filename));
        }
    }

    private void fail(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        JsonUtil.sendJson(response,
                "{\"success\":false,\"message\":" + JsonUtil.quote(message) + "}");
    }
}