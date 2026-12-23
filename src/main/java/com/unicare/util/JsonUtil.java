package com.unicare.util;

import java.io.IOException;

import jakarta.servlet.http.HttpServletResponse;

public class JsonUtil {

    private JsonUtil() {
    }

    public static void sendJson(
            HttpServletResponse response,
            String json) throws IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        response.getWriter().write(json);
    }

    public static String quote(String value) {

        if (value == null) {
            return "null";
        }

        StringBuilder result = new StringBuilder("\"");

        for (int i = 0; i < value.length(); i++) {

            char ch = value.charAt(i);

            switch (ch) {

                case '"':
                    result.append("\\\"");
                    break;

                case '\\':
                    result.append("\\\\");
                    break;

                case '\n':
                    result.append("\\n");
                    break;

                case '\r':
                    result.append("\\r");
                    break;

                case '\t':
                    result.append("\\t");
                    break;

                case '\b':
                    result.append("\\b");
                    break;

                case '\f':
                    result.append("\\f");
                    break;

                default:
                    if (ch < 0x20) {
                        result.append(
                            String.format("\\u%04x", (int) ch)
                        );
                    } else {
                        result.append(ch);
                    }
            }
        }

        result.append('"');

        return result.toString();
    }
}