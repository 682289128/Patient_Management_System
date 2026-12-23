package com.unicare.model;

import java.time.LocalDateTime;

public class Doctor {

    private int doctorId;
    private int userId;
    private String specialization;
    private String licenseNumber;
    private String phone;
    private Integer reviewedBy;
    private LocalDateTime reviewedAt;

    public Doctor() {
    }

    public Doctor(int doctorId, int userId,
                  String specialization, String licenseNumber,
                  String phone, Integer reviewedBy,
                  LocalDateTime reviewedAt) {

        this.doctorId = doctorId;
        this.userId = userId;
        this.specialization = specialization;
        this.licenseNumber = licenseNumber;
        this.phone = phone;
        this.reviewedBy = reviewedBy;
        this.reviewedAt = reviewedAt;
    }

    public int getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(int doctorId) {
        this.doctorId = doctorId;
    }

    public int getUserId() {
        return userId;
    }

    public void setUserId(int userId) {
        this.userId = userId;
    }

    public String getSpecialization() {
        return specialization;
    }

    public void setSpecialization(String specialization) {
        this.specialization = specialization;
    }

    public String getLicenseNumber() {
        return licenseNumber;
    }

    public void setLicenseNumber(String licenseNumber) {
        this.licenseNumber = licenseNumber;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public Integer getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(Integer reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }
}