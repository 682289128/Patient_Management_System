package com.unicare.doctor;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

import com.unicare.util.DBConnection;

public class DoctorPhotoDAO {

    public String getPhoto(int userId) throws SQLException {
        String sql = "SELECT photo_path FROM users WHERE user_id = ?";
        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString("photo_path") : null;
            }
        }
    }

    public void updatePhoto(int userId, String filename) throws SQLException {
        String sql = "UPDATE users SET photo_path = ? WHERE user_id = ?";
        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, filename);
            ps.setInt(2, userId);
            ps.executeUpdate();
        }
    }
}