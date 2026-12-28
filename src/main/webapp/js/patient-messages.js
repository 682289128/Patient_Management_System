/* Patient Messages, connected to PatientMessageServlet */
document.addEventListener('DOMContentLoaded', () => {
  UnicareChat({
    useDemo: false,
    api: '../api/patient/messages',
    showSub: true,
    filter: '<label for="spec">Specialization</label><select class="field" id="spec"><option value="">My doctors (with appointments)</option></select>',
    match: (c) => { const v = document.getElementById('spec').value; return v ? c.specialization === v : c.linked; },
    badge: (chats) => chats.reduce((n, c) => n + c.unread, 0),
    // Specializations come from the database, so they always match
    onData: (data) => {
      const select = document.getElementById('spec');
      const have = [...select.options].map((o) => o.value);
      [...new Set(data.chats.map((c) => c.specialization))].sort()
        .filter((s) => !have.includes(s))
        .forEach((s) => select.add(new Option(s, s)));
    }
  });
});
