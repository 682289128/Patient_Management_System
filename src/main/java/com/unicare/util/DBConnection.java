package com.unicare.util;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DBConnection {

private static final String URL =
        "jdbc:mysql://localhost:3306/Patient_Management_System";

    private static final String USER =
            "root";

    private static final String PASSWORD =
            "adams";

    public static Connection getConnection() throws SQLException {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException exception) {
            throw new SQLException("MySQL JDBC driver is missing from the application.", exception);
        }
        return DriverManager.getConnection(URL, USER, PASSWORD);
    }

    public static void main(String[] args) {
    try (Connection connection = getConnection()) {

        System.out.println("Database connected successfully!");

    } catch (SQLException e) {

        System.out.println("Database connection failed.");
        System.out.println(e.getMessage());
    }
}
}