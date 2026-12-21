/* =========================================================
   Unicare - Patient Overview
   Location: src/main/webapp/js/patient-overview.js
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

  /* ===== Demo patient data ===== */
  const patient = {
    fullName: "Grace Okafor",
    medicalRecords: 3,

    appointments: [
      {
        doctor: "Dr. Amina Bello",
        date: "2026-12-18",
        time: "10:30",
        status: "Confirmed",
        reason: "General consultation"
      },
      {
        doctor: "Dr. Samuel Mensah",
        date: "2026-12-22",
        time: "14:00",
        status: "Pending",
        reason: "Follow-up consultation"
      },
      {
        doctor: "Dr. Amina Bello",
        date: "2026-12-02",
        time: "09:00",
        status: "Completed",
        reason: "General consultation"
      },
      {
        doctor: "Dr. Peter Njoroge",
        date: "2026-11-25",
        time: "11:15",
        status: "Cancelled",
        reason: "General consultation"
      },
      {
        doctor: "Dr. Amina Bello",
        date: "2026-11-10",
        time: "09:30",
        status: "Completed",
        reason: "General consultation"
      },
      {
        doctor: "Dr. Samuel Mensah",
        date: "2026-10-20",
        time: "11:00",
        status: "Completed",
        reason: "Follow-up consultation"
      },
      {
        doctor: "Dr. Amina Bello",
        date: "2026-09-15",
        time: "10:00",
        status: "Completed",
        reason: "General consultation"
      },
      {
        doctor: "Dr. Peter Njoroge",
        date: "2026-08-12",
        time: "14:30",
        status: "Completed",
        reason: "General consultation"
      }
    ]
  };

  // Fixed date for the sample design.
  const demoToday = "2026-12-18";

  /* ===== Page elements ===== */
  const welcomeTitle = document.getElementById("welcomeTitle");
  const patientName = document.getElementById("patientName");
  const patientInitials = document.getElementById("patientInitials");

  const upcomingCount = document.getElementById("upcomingCount");
  const completedCount = document.getElementById("completedCount");
  const recordsCount = document.getElementById("recordsCount");

  const appointmentsBody = document.getElementById("appointmentsBody");

  const nextDoctor = document.getElementById("nextDoctor");
  const nextDate = document.getElementById("nextDate");
  const nextReason = document.getElementById("nextReason");

  /* ===== Date formatting ===== */
  function formatDate(dateString) {
    const date = new Date(dateString + "T12:00:00");

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  /* ===== Time formatting ===== */
  function formatTime(timeString) {
    const parts = timeString.split(":");

    const hours = Number(parts[0]);
    const minutes = parts[1];

    const period = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;

    return displayHours + ":" + minutes + " " + period;
  }

  /* ===== Patient initials ===== */
  function getInitials(fullName) {
    return fullName
      .trim()
      .split(/\s+/)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .slice(0, 2)
      .join("");
  }

  /* ===== Update patient header ===== */
  function renderPatientHeader() {
    const firstName = patient.fullName.trim().split(/\s+/)[0];

    welcomeTitle.textContent = "Welcome back, " + firstName;
    patientName.textContent = patient.fullName;
    patientInitials.textContent = getInitials(patient.fullName);
  }

  /* ===== Upcoming appointments ===== */
  function getUpcomingAppointments() {
    return patient.appointments
      .filter(function (appointment) {
        const isUpcomingStatus =
          appointment.status === "Confirmed" ||
          appointment.status === "Pending";

        return isUpcomingStatus && appointment.date >= demoToday;
      })
      .sort(function (a, b) {
        const first = a.date + "T" + a.time;
        const second = b.date + "T" + b.time;

        return first.localeCompare(second);
      });
  }

  /* ===== Dashboard summary ===== */
  function renderSummary() {
    const upcoming = getUpcomingAppointments();

    const completed = patient.appointments.filter(function (appointment) {
      return appointment.status === "Completed";
    });

    upcomingCount.textContent = upcoming.length;
    completedCount.textContent = completed.length;
    recordsCount.textContent = patient.medicalRecords;
  }

  /* ===== Appointment table ===== */
  function renderAppointments() {
    appointmentsBody.replaceChildren();

    // Show the four appointments used in the dashboard design.
    const recentAppointments = patient.appointments.slice(0, 4);

    if (recentAppointments.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 4;
      cell.className = "empty-message";
      cell.textContent = "No appointments yet.";

      row.appendChild(cell);
      appointmentsBody.appendChild(row);

      return;
    }

    recentAppointments.forEach(function (appointment) {
      const row = document.createElement("tr");

      const doctorCell = document.createElement("td");
      doctorCell.textContent = appointment.doctor;

      const dateCell = document.createElement("td");
      dateCell.textContent = formatDate(appointment.date);

      const timeCell = document.createElement("td");
      timeCell.textContent = formatTime(appointment.time);

      const statusCell = document.createElement("td");
      const badge = document.createElement("span");

      badge.className = "status";

      const statusClasses = {
        Confirmed: "confirmed",
        Pending: "pending",
        Completed: "completed",
        Cancelled: "cancelled"
      };

      if (Object.prototype.hasOwnProperty.call(statusClasses, appointment.status)) {
        badge.classList.add(statusClasses[appointment.status]);
      }

      badge.textContent = appointment.status;

      statusCell.appendChild(badge);

      row.appendChild(doctorCell);
      row.appendChild(dateCell);
      row.appendChild(timeCell);
      row.appendChild(statusCell);

      appointmentsBody.appendChild(row);
    });
  }

  /* ===== Next appointment ===== */
  function renderNextAppointment() {
    const upcoming = getUpcomingAppointments();

    if (upcoming.length === 0) {
      nextDoctor.textContent = "No upcoming appointment";
      nextDate.textContent = "Book an appointment to get started.";
      nextReason.textContent = "";

      return;
    }

    const appointment = upcoming[0];

    const date = new Date(appointment.date + "T12:00:00");

    const weekday = date.toLocaleDateString("en-GB", {
      weekday: "long"
    });

    nextDoctor.textContent = appointment.doctor;

    nextDate.textContent =
      weekday + ", " +
      formatDate(appointment.date) +
      " at " +
      formatTime(appointment.time);

    nextReason.textContent = appointment.reason;
  }

  /* ===== Logout confirmation ===== */
  const logoutBtn = document.getElementById("logoutBtn");
  const logoutDialog = document.getElementById("logoutDialog");
  const cancelLogout = document.getElementById("cancelLogout");
  const confirmLogout = document.getElementById("confirmLogout");

  logoutBtn.addEventListener("click", function () {
    logoutDialog.showModal();
  });

  cancelLogout.addEventListener("click", function () {
    logoutDialog.close();
  });

  confirmLogout.addEventListener("click", function () {
    // Preview navigation. Connect to the backend logout endpoint
    // when the login and session workflow is implemented.
    window.location.href = "../login.html";
  });

  /* ===== Initialize dashboard ===== */
  renderPatientHeader();
  renderSummary();
  renderAppointments();
  renderNextAppointment();

});