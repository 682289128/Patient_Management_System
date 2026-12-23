package com.unicare.model;

import java.time.LocalDateTime;

public class AccessLog {

    private int logId;
    private int doctorId;
    private int patientId;
    private String action;
    private LocalDateTime accessedAt;

    public AccessLog() {
    }

    public AccessLog(int logId, int doctorId,
                     int patientId, String action,
                     LocalDateTime accessedAt) {

        this.logId = logId;
        this.doctorId = doctorId;
        this.patientId = patientId;
        this.action = action;
        this.accessedAt = accessedAt;
    }

    public int getLogId() {
        return logId;
    }

    public void setLogId(int logId) {
        this.logId = logId;
    }

    public int getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(int doctorId) {
        this.doctorId = doctorId;
    }

    public int getPatientId() {
        return patientId;
    }

    public void setPatientId(int patientId) {
        this.patientId = patientId;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public LocalDateTime getAccessedAt() {
        return accessedAt;
    }

    public void setAccessedAt(LocalDateTime accessedAt) {
        this.accessedAt = accessedAt;
    }
}