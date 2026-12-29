/* My Appointments: one click opens the page and shows Book Appointment */
document.addEventListener('DOMContentLoaded', function () {
  var group = document.querySelector('.nav-group');
  if (!group) return;
  group.querySelector('summary').addEventListener('click', function (event) {
    event.preventDefault();          // stop the plain open/close toggle
    group.open = true;
    if (!/\/appointments\.html$/.test(location.pathname)) {
      location.href = 'appointments.html';
    }
  });
});
