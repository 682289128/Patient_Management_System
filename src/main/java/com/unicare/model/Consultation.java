package com.unicare.model;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class Consultation {

    private int consultationId;
    private Integer appointmentId;
    private int patientId;
    private int doctorId;
    private LocalDate visitDate;
    private String diagnosis;
    private String notes;
    private String nextSteps;
    private LocalDate followUpDate;
    private LocalDateTime createdAt;

    public Consultation() {
    }

    public Consultation(int consultationId, Integer appointmentId,
                        int patientId, int doctorId,
                        LocalDate visitDate, String diagnosis,
                        String notes, String nextSteps,
                        LocalDate followUpDate,
                        LocalDateTime createdAt) {

        this.consultationId = consultationId;
        this.appointmentId = appointmentId;
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.visitDate = visitDate;
        this.diagnosis = diagnosis;
        this.notes = notes;
        this.nextSteps = nextSteps;
        this.followUpDate = followUpDate;
        this.createdAt = createdAt;
    }

    public int getConsultationId() {
        return consultationId;
    }

    public void setConsultationId(int consultationId) {
        this.consultationId = consultationId;
    }

    public Integer getAppointmentId() {
        return appointmentId;
    }

    public void setAppointmentId(Integer appointmentId) {
        this.appointmentId = appointmentId;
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

    public LocalDate getVisitDate() {
        return visitDate;
    }

    public void setVisitDate(LocalDate visitDate) {
        this.visitDate = visitDate;
    }

    public String getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(String diagnosis) {
        this.diagnosis = diagnosis;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public String getNextSteps() {
        return nextSteps;
    }

    public void setNextSteps(String nextSteps) {
        this.nextSteps = nextSteps;
    }

    public LocalDate getFollowUpDate() {
        return followUpDate;
    }

    public void setFollowUpDate(LocalDate followUpDate) {
        this.followUpDate = followUpDate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}