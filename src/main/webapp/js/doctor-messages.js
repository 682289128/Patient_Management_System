/* Doctor Messages. Set USE_DEMO to false when DoctorMessageServlet is ready. */
document.addEventListener('DOMContentLoaded', () => {
  const chat = (id, name, unread, messages) => ({ id, name, sub: 'Patient', unread, messages });
  const one = (id, mine, days, time, text) => [demoMsg(id, mine, days, time, { text })];
  UnicareChat({
    useDemo: true,                      // USE_DEMO
    api: '../api/doctor/messages',
    showSub: false,
    filter: '<input class="field" id="search" type="search" placeholder="Search patients" aria-label="Search patients">',
    match: (c) => c.name.toLowerCase().includes(document.getElementById('search').value.trim().toLowerCase()),
    badge: (chats) => chats.filter((c) => c.unread).length,
    demo: [
      chat(1, 'Grace Okafor', 2, [
        demoMsg(1, false, 0, '09:12', { type: 'audio', duration: 24 }),
        demoMsg(2, true, 0, '09:20', { text: 'Thank you, Grace. Could you send a short video showing the rash?' }),
        demoMsg(3, false, 0, '09:25', { type: 'video', duration: 18 }),
        demoMsg(4, true, 0, '09:41', { type: 'file', name: 'care-instructions.pdf', size: 184320 }),
        demoMsg(5, false, 0, '09:48', { text: 'Thank you, doctor. I will come on 18 Dec.' }),
        demoMsg(6, false, 0, '09:51', { text: 'Okay, thank you.' })]),
      chat(2, 'John Kamau', 1, [demoMsg(7, false, 0, '08:30', { type: 'video', duration: 20 })]),
      chat(3, 'Mary Adeyemi', 0, one(8, false, 1, '15:00', 'Thank you, doctor.')),
      chat(4, 'David Mwangi', 0, one(9, false, 4, '10:00', 'I have sent the X-ray.')),
      chat(5, 'Linda Achieng', 0, one(10, false, 5, '12:00', 'Okay, I will do that.'))
    ]
  });
});
