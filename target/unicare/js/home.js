/* Home page behaviour - src/main/webapp/js/home.js
   - Clicking a role card selects it.
   - The main button changes to "Register as Patient" or "Register as Doctor"
     and links to the matching registration page.
   - The "Login" link under the button always goes to login.html.
   - Coming Soon cards are disabled in the HTML, so they do nothing.
   - About, Features and Contact open a "Coming Soon" card. */
document.addEventListener('DOMContentLoaded', function () {

  /* ===== Role cards ===== */
  const cards = document.querySelectorAll('.role-card:not(:disabled)');
  const mainBtn = document.getElementById('mainBtn');

  const registerTargets = {
    Patient: { text: 'Register as Patient', href: 'register-patient.html' },
    Doctor:  { text: 'Register as Doctor',  href: 'register-doctor.html' }
  };

  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      cards.forEach(function (c) {
        c.classList.remove('selected');
        c.setAttribute('aria-pressed', 'false');
      });
      card.classList.add('selected');
      card.setAttribute('aria-pressed', 'true');

      const target = registerTargets[card.dataset.role];
      mainBtn.textContent = target.text;
      mainBtn.setAttribute('href', target.href);
    });
  });

  /* ===== "Coming soon" card for About, Features and Contact ===== */
  const soonLinks = document.querySelectorAll('.soon-link');
  const soonModal = document.getElementById('soonModal');
  const soonText = document.getElementById('soonText');

  soonLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();             // stay on the page
      soonText.textContent = 'The ' + link.dataset.text + ' page is coming soon. Please check back later.';
      soonModal.hidden = false;
    });
  });

  document.getElementById('soonClose').addEventListener('click', function () {
    soonModal.hidden = true;
  });

  soonModal.addEventListener('click', function (event) {
    if (event.target === soonModal) soonModal.hidden = true;    // click outside closes it
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') soonModal.hidden = true;
  });
});