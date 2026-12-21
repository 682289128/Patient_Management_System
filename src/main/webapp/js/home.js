/* Home page behaviour - src/main/webapp/js/home.js
   - Clicking a role card selects it.
   - The "Create an account" link follows the selected role.
   - Coming Soon cards are disabled in the HTML, so they do nothing. */
document.addEventListener('DOMContentLoaded', function () {
  const cards = document.querySelectorAll('.role-card:not(:disabled)');
  const prompt = document.getElementById('registerPrompt');
  const link = document.getElementById('registerLink');

  const registerTargets = {
    Patient: { text: 'New patient?', href: 'register-patient.html' },
    Doctor:  { text: 'New doctor?',  href: 'register-doctor.html' }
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
      prompt.textContent = target.text + ' ';
      link.setAttribute('href', target.href);
    });
  });
});