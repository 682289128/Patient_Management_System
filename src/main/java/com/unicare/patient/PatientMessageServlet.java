package com.unicare.patient;

import com.unicare.util.JsonUtil;
import com.unicare.util.SessionUtil;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.Part;

/**
 * GET  /api/patient/messages            -> chats and messages
 * GET  /api/patient/messages?file=ID    -> one attachment
 * POST action=send (to, type, text, duration, replyTo, file) | read (to)
 *      | edit (id, text) | delete (id)
 */
@WebServlet("/api/patient/messages")
@MultipartConfig(maxFileSize = 10 * 1024 * 1024, maxRequestSize = 11 * 1024 * 1024)
public class PatientMessageServlet extends HttpServlet {

    // Uploads live outside the web app, so redeploying does not delete them
    private static final Path UPLOADS =
            Path.of(System.getProperty("user.home"), "unicare-uploads");

    private final PatientMessageDAO messageDAO = new PatientMessageDAO();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if (!SessionUtil.requireRole(request, response, "PATIENT")) {
            return;
        }
        Integer patientId = SessionUtil.getPatientId(request);
        if (patientId == null) {
            sendError(response, 403, "Your account profile is incomplete.");
            return;
        }
        response.setHeader("Cache-Control", "no-store");
        try {
            if (request.getParameter("file") != null) {
                sendFile(request, response, patientId);
            } else {
                sendChats(response, patientId);
            }
        } catch (SQLException exception) {
            throw new ServletException("Could not load the messages.", exception);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding(StandardCharsets.UTF_8.name());
        if (!SessionUtil.requireRole(request, response, "PATIENT")) {
            return;
        }
        Integer patientId = SessionUtil.getPatientId(request);
        if (patientId == null) {
            sendError(response, 403, "Your account profile is incomplete.");
            return;
        }
        try {
            switch (value(request, "action")) {
                case "send" -> send(request, response, patientId);
                case "read" -> {
                    messageDAO.markRead(patientId, number(request, "to"));
                    JsonUtil.sendJson(response, "{\"success\":true}");
                }
                case "edit" -> {
                    String text = value(request, "text");
                    if (text.isEmpty() || text.length() > 500
                            || !messageDAO.edit(patientId, number(request, "id"), text)) {
                        sendError(response, 409, "This message cannot be edited.");
                    } else {
                        JsonUtil.sendJson(response, "{\"success\":true}");
                    }
                }
                case "delete" -> {
                    if (messageDAO.delete(patientId, number(request, "id"))) {
                        JsonUtil.sendJson(response, "{\"success\":true}");
                    } else {
                        sendError(response, 404, "Message not found.");
                    }
                }
                default -> sendError(response, 400, "Unsupported action.");
            }
        } catch (SQLException exception) {
            throw new ServletException("Could not process the message request.", exception);
        } catch (IllegalStateException exception) {
            sendError(response, 413, "That file is over 10 MB.");
        }
    }

    private void send(HttpServletRequest request, HttpServletResponse response, int patientId)
            throws ServletException, IOException, SQLException {
        int doctorId = number(request, "to");
        if (!messageDAO.isApprovedDoctor(doctorId)) {
            sendError(response, 404, "This doctor is not available.");
            return;
        }

        int replyTo = number(request, "replyTo");
        if (replyTo > 0) {
            PatientMessageDAO.Message original = messageDAO.findMessage(patientId, replyTo);
            if (original == null || original.doctorId() != doctorId) {
                replyTo = 0;
            }
        }

        String type = value(request, "type");
        if ("text".equals(type)) {
            String text = value(request, "text");
            if (text.isEmpty() || text.length() > 500) {
                sendError(response, 400, "Write a message of up to 500 characters.");
                return;
            }
            int id = messageDAO.insert(patientId, doctorId, type, text,
                    null, null, null, 0, 0, replyTo);
            sent(response, id);
            return;
        }

        Part part = request.getPart("file");
        if (part == null || part.getSize() == 0) {
            sendError(response, 400, "No file was received.");
            return;
        }
        String name = Path.of(String.valueOf(part.getSubmittedFileName())).getFileName().toString();
        if (name.length() > 200) {
            name = name.substring(name.length() - 200);
        }
        String extension = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String mime = mimeFor(type, extension);
        if (mime == null) {
            sendError(response, 400, "That kind of file is not allowed.");
            return;
        }

        // The stored name is random: the user's file name is never used as a path
        Files.createDirectories(UPLOADS);
        String stored = UUID.randomUUID() + "." + extension;
        try (InputStream input = part.getInputStream()) {
            Files.copy(input, UPLOADS.resolve(stored));
        }
        int id = messageDAO.insert(patientId, doctorId, type, null, stored, name, mime,
                (int) part.getSize(), Math.max(0, number(request, "duration")), replyTo);
        sent(response, id);
    }

    private String mimeFor(String type, String extension) {
        return switch (type + "/" + extension) {
            case "image/jpg", "image/jpeg" -> "image/jpeg";
            case "image/png" -> "image/png";
            case "image/gif" -> "image/gif";
            case "image/webp" -> "image/webp";
            case "audio/webm" -> "audio/webm";
            case "audio/ogg" -> "audio/ogg";
            case "audio/mp4" -> "audio/mp4";
            case "video/webm" -> "video/webm";
            case "video/mp4" -> "video/mp4";
            case "file/pdf" -> "application/pdf";
            case "file/doc" -> "application/msword";
            case "file/docx" ->
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            default -> null;
        };
    }

    private void sendFile(HttpServletRequest request, HttpServletResponse response, int patientId)
            throws IOException, SQLException {
        PatientMessageDAO.Message m = messageDAO.findMessage(patientId, number(request, "file"));
        if (m == null || m.filePath() == null || !Files.exists(UPLOADS.resolve(m.filePath()))) {
            sendError(response, 404, "File not found.");
            return;
        }
        response.setContentType(m.mimeType());
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setContentLength(m.size());
        if ("file".equals(m.type())) {
            response.setHeader("Content-Disposition", "attachment");
        }
        Files.copy(UPLOADS.resolve(m.filePath()), response.getOutputStream());
    }

    private void sendChats(HttpServletResponse response, int patientId)
            throws IOException, SQLException {
        Map<Integer, PatientMessageDAO.Message> all = messageDAO.findMessages(patientId);
        List<PatientMessageDAO.Doctor> doctors =
                new ArrayList<>(messageDAO.findDoctors(patientId));
        // Chats with the newest messages come first, then doctors with appointments
        doctors.sort(Comparator
                .comparingInt((PatientMessageDAO.Doctor d) -> all.values().stream()
                        .filter(m -> m.doctorId() == d.id() && !m.hidden())
                        .mapToInt(PatientMessageDAO.Message::id).max().orElse(0))
                .thenComparing(PatientMessageDAO.Doctor::hasAppointment)
                .reversed());

        List<String> chats = new ArrayList<>();
        for (PatientMessageDAO.Doctor d : doctors) {
            List<String> messages = new ArrayList<>();
            int unread = 0;
            for (PatientMessageDAO.Message m : all.values()) {
                if (m.doctorId() != d.id() || m.hidden()) {
                    continue;
                }
                boolean mine = "PATIENT".equals(m.senderRole());
                if (!mine && !"read".equals(m.status())) {
                    unread++;
                }
                messages.add(toJson(m, mine, all.get(m.replyTo()), d.name()));
            }
            chats.add("{\"id\":" + d.id()
                    + ",\"name\":" + JsonUtil.quote(d.name())
                    + ",\"sub\":" + JsonUtil.quote(d.specialization())
                    + ",\"specialization\":" + JsonUtil.quote(d.specialization())
                    + ",\"linked\":" + (d.hasAppointment() || !messages.isEmpty())
                    + ",\"unread\":" + unread
                    + ",\"messages\":[" + String.join(",", messages) + "]}");
        }
        JsonUtil.sendJson(response, "{\"success\":true,\"me\":{\"fullName\":"
                + JsonUtil.quote(messageDAO.findPatientName(patientId))
                + "},\"chats\":[" + String.join(",", chats) + "]}");
    }

    private String toJson(PatientMessageDAO.Message m, boolean mine,
                          PatientMessageDAO.Message original, String doctorName) {
        StringBuilder json = new StringBuilder("{\"id\":").append(m.id())
                .append(",\"mine\":").append(mine)
                .append(",\"type\":").append(JsonUtil.quote(m.type()))
                .append(",\"text\":").append(JsonUtil.quote(m.body()))
                .append(",\"name\":").append(JsonUtil.quote(m.fileName()))
                .append(",\"size\":").append(m.size())
                .append(",\"duration\":").append(m.duration())
                .append(",\"edited\":").append(m.edited())
                .append(",\"status\":").append(JsonUtil.quote(m.status()))
                .append(",\"at\":").append(JsonUtil.quote(m.when().toString()));
        if (m.filePath() != null) {
            json.append(",\"url\":")
                .append(JsonUtil.quote("../api/patient/messages?file=" + m.id()));
        }
        if (original != null) {
            String text = original.hidden() ? "Message deleted"
                    : original.body() != null ? original.body() : original.fileName();
            json.append(",\"replyTo\":{\"id\":").append(original.id())
                .append(",\"who\":").append(JsonUtil.quote(
                        "PATIENT".equals(original.senderRole()) ? "You" : doctorName))
                .append(",\"text\":").append(JsonUtil.quote(text))
                .append('}');
        }
        return json.append('}').toString();
    }

    private void sent(HttpServletResponse response, int id) throws IOException {
        response.setStatus(HttpServletResponse.SC_CREATED);
        JsonUtil.sendJson(response, "{\"success\":true,\"id\":" + id + "}");
    }

    private String value(HttpServletRequest request, String name) {
        String value = request.getParameter(name);
        return value == null ? "" : value.trim();
    }

    private int number(HttpServletRequest request, String name) {
        try {
            return Integer.parseInt(value(request, name));
        } catch (NumberFormatException exception) {
            return 0;
        }
    }

    private void sendError(HttpServletResponse response, int status, String message)
            throws IOException {
        response.setStatus(status);
        JsonUtil.sendJson(response,
                "{\"success\":false,\"message\":" + JsonUtil.quote(message) + "}");
    }
}
