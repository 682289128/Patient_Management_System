package com.unicare.model;

import java.time.LocalDateTime;

public class PatientNote {

    private int noteId;
    private int patientId;
    private int doctorId;
    private String message;
    private boolean read;
    private LocalDateTime createdAt;

    public PatientNote() {
    }

    public PatientNote(int noteId, int patientId,
                       int doctorId, String message,
                       boolean read, LocalDateTime createdAt) {

        this.noteId = noteId;
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.message = message;
        this.read = read;
        this.createdAt = createdAt;
    }

    public int getNoteId() {
        return noteId;
    }

    public void setNoteId(int noteId) {
        this.noteId = noteId;
    }

    public int getPatientId() {
        return patientId;
    }

    public void setPatientId(int patientId) {
        this.patientId = patientId;
    }

    public int getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(int doctorId) {
        this.doctorId = doctorId;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public boolean isRead() {
        return read;
    }

    public void setRead(boolean read) {
        this.read = read;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}