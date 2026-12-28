/* Shared chat engine. Needs live.js. Used by both *-messages.js files.
   Backend contract:
   GET  api -> { me:{fullName,title}, chats:[{ id,name,sub,specialization,unread,linked,
                 messages:[{ id,mine,type:'text'|'audio'|'video'|'image'|'file',
                 text,url,name,size,duration,at,status:'sent'|'delivered'|'read' }] }] }
   POST api (multipart): action=send, to, type, text, duration, file -> { success, id }
   POST api: action=read|delete|edit, to, id, text. send also takes replyTo.
   Messages may also carry edited:true and replyTo:{id,who,text}.
                                                       */
function UnicareChat(cfg) {
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICON = {
    clip: svg('<path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9 17a1.7 1.7 0 0 1-2.4-2.4L14 7"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    cam: svg('<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>'),
    send: svg('<path d="M21 3 3 10l7 3 3 7zM10 13l11-10"/>'),
    play: svg('<path d="M8 5v14l11-7z" fill="currentColor"/>'),
    pause: svg('<path d="M8 5v14M16 5v14"/>'),
    x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    grow: svg('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>'),
    shrink: svg('<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>')
  };
  const MAX = 10 * 1024 * 1024, LOGIN = '../login.html';
  const initials = (n) => n.replace(/^Dr\.\s*/, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const hhmm = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const dayName = (d) => new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
  const listTime = (d) => {
    const days = Math.round((new Date().setHours(0,0,0,0) - new Date(d).setHours(0,0,0,0)) / 864e5);
    return days === 0 ? hhmm(d) : days === 1 ? 'Yesterday' : days < 7 ? new Date(d).toLocaleDateString('en-GB', { weekday: 'short' }) : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };
  let chats = cfg.demo || [], current = chats[0] ? chats[0].id : null, snapshot = '', stopAudio = null, recorder = null;
  const seen = new Set();
  let replying = null, editing = null;
  const active = () => chats.find((c) => c.id === current);

  /* ----- layout ----- */
  $('#chat').innerHTML = `
    <div class="chat-side"><div class="side-top"><h2>Chats</h2>${cfg.filter}</div><div class="chat-list"></div></div>
    <div class="chat-main"><div class="chat-head"></div><div class="stream" aria-live="polite"></div>
      <div class="composer"><div class="context" id="context" hidden><div><strong></strong><span></span></div><button type="button" title="Cancel">${ICON.x}</button></div>
        <div class="bar" id="typing">
          <button type="button" class="round" id="attach" title="Attach file">${ICON.clip}</button>
          <input type="file" id="file" hidden accept="image/*,.pdf,.doc,.docx">
          <input class="field" id="text" placeholder="Type a message" maxlength="500" autocomplete="off">
          <button type="button" class="round" id="mic" title="Record voice message">${ICON.mic}</button>
          <button type="button" class="round" id="cam" title="Record video message">${ICON.cam}</button>
          <button type="button" class="round solid" id="send" title="Send">${ICON.send}</button>
        </div>
        <div class="bar" id="recording" hidden><button type="button" class="round" id="recCancel" title="Discard">${ICON.x}</button>
          <span class="rec" id="recTime">0:00</span><button type="button" class="round solid" id="recSend" title="Send">${ICON.send}</button></div>
        <p class="hint" id="hint"></p></div></div>`;
  const HINT = 'Attach images, PDF or Word files, or record a voice or video message. Maximum 10 MB each.';
  const note = (t) => { $('#hint').textContent = t || HINT; };
  note();
  const cam = el('dialog', 'page-dialog cam');
  cam.innerHTML = '<h2>Video message</h2><video autoplay muted playsinline></video><div class="dialog-actions"><span class="rec" id="camTime">0:00</span><button type="button" class="secondary-btn" id="camCancel">Cancel</button><button type="button" class="primary-btn" id="camSend">Stop and send</button></div>';
  document.body.appendChild(cam);

  /* ----- popups: image preview, delete confirm, message menu ----- */
  const viewer = el('dialog', 'viewer');
  viewer.innerHTML = `<div class="viewer-bar"><span></span><a class="primary-btn">Download</a><button type="button" class="secondary-btn">Close</button></div><img alt="Image preview">`;
  const confirmBox = el('dialog', 'page-dialog');
  confirmBox.innerHTML = '<h2>Delete message</h2><p>Delete this message? This cannot be undone.</p><form method="dialog" class="dialog-actions"><button class="secondary-btn" value="no">Cancel</button><button class="danger-btn" value="yes">Delete</button></form>';
  const menu = el('div', 'menu'); menu.hidden = true;
  document.body.append(viewer, confirmBox, menu);
  viewer.querySelector('button').onclick = () => viewer.close();
  viewer.onclick = (e) => { if (e.target === viewer) viewer.close(); };
  function preview_(m) {
    viewer.querySelector('img').src = m.url;
    viewer.querySelector('span').textContent = m.name || 'Image';
    const a = viewer.querySelector('a'); a.href = m.url; a.download = m.name || 'image';
    viewer.showModal();
  }
  const sync = (action, c, m, extra) => { if (!cfg.useDemo && !String(m.id).startsWith('local-')) post(new URLSearchParams(Object.assign({ action, to: c.id, id: m.id }, extra))).catch(() => { snapshot = ''; note('Could not save that change. Please try again.'); }); };
  function setContext(mode, m) {
    const wasEditing = editing;
    replying = mode === 'reply' ? m : null; editing = mode === 'edit' ? m : null;
    $('#context').hidden = !mode;
    if (editing) $('#text').value = m.text; else if (wasEditing) $('#text').value = '';
    if (!mode) return;
    $('#context strong').textContent = mode === 'edit' ? 'Editing message' : 'Replying to ' + active().name;
    $('#context span').textContent = preview(m);
    $('#text').focus();
  }
  $('#context button').onclick = () => setContext(null);
  function openMenu(x, y, c, m) {
    const items = [];
    if (!m.mine) items.push(['Reply', () => setContext('reply', m)]);
    if (m.mine && m.type === 'text') items.push(['Edit', () => setContext('edit', m)]);
    if (m.type === 'text') items.push(['Copy', () => navigator.clipboard.writeText(m.text).then(() => note('Message copied.'), () => note('Could not copy the message.'))]);
    items.push(['Delete', () => {
      confirmBox.returnValue = '';
      confirmBox.onclose = () => {
        if (confirmBox.returnValue !== 'yes') return;
        if (editing === m || replying === m) setContext(null);
        c.messages.splice(c.messages.indexOf(m), 1); sync('delete', c, m); render();
      };
      confirmBox.showModal();
    }]);
    menu.replaceChildren(...items.map(([label, run]) => {
      const b = el('button', label === 'Delete' ? 'danger' : '', label); b.type = 'button';
      b.onclick = () => { menu.hidden = true; run(); };
      return b;
    }));
    menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px';
  }
  document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target)) menu.hidden = true; });
  $('.stream').addEventListener('scroll', () => { menu.hidden = true; });

  /* ----- full screen ----- */
  function setFull(on) {
    $('#chat').classList.toggle('full', on);
    const b = $('.grow'); if (!b) return;
    b.innerHTML = on ? ICON.shrink : ICON.grow;
    b.title = on ? 'Exit full screen' : 'Full screen';
    b.setAttribute('aria-label', b.title);
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (!menu.hidden) menu.hidden = true; else setFull(false);
  });

  /* ----- chat list ----- */
  const preview = (m) => !m ? 'No messages yet' : m.type === 'text' ? m.text : m.type === 'audio' ? `Voice message (${clock(m.duration)})` : m.type === 'video' ? `Video message (${clock(m.duration)})` : m.name;
  function renderList() {
    const list = $('.chat-list');
    const shown = chats.filter(cfg.match);
    list.replaceChildren(...shown.map((c) => {
      const last = c.messages[c.messages.length - 1];
      const b = el('button', 'chat-item' + (c.id === current ? ' active' : ''));
      const who = el('div', 'who');
      who.append(el('strong', '', c.name));
      if (cfg.showSub) who.append(el('small', '', c.sub));
      who.append(el('span', '', preview(last)));
      const meta = el('div', 'meta', last ? listTime(last.at) : '');
      if (c.unread) meta.append(el('b', 'count', c.unread));
      b.append(el('div', 'avatar', initials(c.name)), who, meta);
      b.onclick = () => open(c.id);
      return b;
    }));
    if (!shown.length) list.append(el('p', 'empty', 'No matches.'));
    const n = cfg.badge(chats);
    $('#navBadge').textContent = n; $('#navBadge').hidden = !n;
  }

  /* ----- messages ----- */
  function voice(m) {
    const box = el('div', 'voice'), play = el('button', 'play'), wave = el('div', 'wave'), time = el('span', '', clock(m.duration));
    play.type = 'button'; play.innerHTML = ICON.play; play.setAttribute('aria-label', 'Play voice message');
    for (let i = 0; i < 30; i++) { const bar = el('i'); bar.style.height = 25 + Math.abs(Math.sin(i * 1.7 + String(m.id).length)) * 75 + '%'; wave.append(bar); }
    let audio, timer, at = 0;
    const stop = () => { clearInterval(timer); if (audio) audio.pause(); play.innerHTML = ICON.play; stopAudio = null; };
    play.onclick = () => {
      if (stopAudio === stop) return stop();
      if (stopAudio) stopAudio();
      stopAudio = stop; play.innerHTML = ICON.pause;
      if (m.url) { audio = audio || new Audio(m.url); audio.play().catch(() => note('This recording cannot be played.')); }
      timer = setInterval(() => {            // demo messages have no sound file
        at = audio ? audio.currentTime : at + 0.1;
        [...wave.children].forEach((b, i) => b.classList.toggle('on', i / 30 < at / m.duration));
        time.textContent = clock(at);
        if (audio ? audio.ended : at >= m.duration) { at = 0; if (audio) audio.currentTime = 0; stop(); time.textContent = clock(m.duration); }
      }, 100);
    };
    box.append(play, wave, time); return box;
  }
  function body(m) {
    if (m.type === 'text') return el('div', '', m.text);
    if (m.type === 'audio') return voice(m);
    if ((m.type === 'video' || m.type === 'image') && m.url) {
      const n = el(m.type === 'video' ? 'video' : 'img', 'media'); n.src = m.url;
      if (m.type === 'video') { n.controls = true; n.playsInline = true; }
      else { n.alt = m.name || 'Attached image'; n.title = 'Click to preview'; n.onclick = () => preview_(m); }
      return n;
    }
    const a = el('a', 'file'), info = el('div');
    if (m.url) { a.href = m.url; a.download = m.name; }
    info.append(el('strong', '', m.name || 'Video message'), el('small', '', m.type === 'video' ? clock(m.duration) + ' (demo, no video file)' : Math.ceil(m.size / 1024) + ' KB'));
    a.append(el('b', '', m.type === 'video' ? 'VIDEO' : (m.name || '').split('.').pop().toUpperCase()), info);
    return a;
  }
  function renderStream() {
    const c = active(), stream = $('.stream'), head = $('.chat-head');
    if (stopAudio) stopAudio();
    const keepAt = stream.scrollTop, hasNew = c && c.messages.some((m) => !seen.has(m.id));
    menu.hidden = true;
    head.replaceChildren(); stream.replaceChildren();
    $('.composer').hidden = !c;
    if (!c) return stream.append(el('p', 'empty', 'Choose a chat to start messaging.'));
    const who = el('div', 'who'); who.append(el('strong', '', c.name), el('small', '', c.sub));
    const grow = el('button', 'grow'); grow.type = 'button'; grow.onclick = () => setFull(!$('#chat').classList.contains('full'));
    head.append(el('div', 'avatar', initials(c.name)), who, grow);
    setFull($('#chat').classList.contains('full'));
    let day = '';
    c.messages.forEach((m) => {
      if (dayName(m.at) !== day) { day = dayName(m.at); stream.append(el('div', 'day', day)); }
      const bubble = el('div', 'msg' + (m.mine ? ' mine' : '') + (seen.has(m.id) ? '' : ' new'));
      seen.add(m.id);
      const stamp = el('div', 'stamp', hhmm(m.at));
      if (m.mine && m.status === 'failed') {
        const r = el('button', 'retry', 'Not sent. Retry'); r.onclick = () => deliver(c, m); stamp.append(r);
      } else if (m.mine) {
        const d = el('span', 'dots ' + m.status); d.title = m.status; d.setAttribute('aria-label', m.status);
        d.append(el('i')); if (m.status === 'delivered' || m.status === 'read') d.append(el('i'));
        stamp.append(d);
      }
      bubble.dataset.id = m.id; bubble.tabIndex = 0;
      if (m.replyTo) {
        const q = el('button', 'quote'); q.type = 'button';
        q.append(el('strong', '', m.replyTo.who), el('span', '', m.replyTo.text));
        q.onclick = () => { const t = [...stream.children].find((n) => n.dataset.id === String(m.replyTo.id)); if (t) t.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
        bubble.append(q);
      }
      if (m.edited) stamp.prepend(el('em', '', 'edited'));
      bubble.oncontextmenu = (e) => {
        e.preventDefault();
        const r = bubble.getBoundingClientRect();
        openMenu(e.clientX || r.left, e.clientY || r.bottom, c, m);
      };
      let hold;
      bubble.onpointerdown = (e) => { if (e.pointerType === 'touch') hold = setTimeout(() => openMenu(e.clientX, e.clientY, c, m), 550); };
      bubble.onpointerup = bubble.onpointercancel = bubble.onpointermove = () => clearTimeout(hold);
      bubble.append(body(m), stamp); stream.append(bubble);
    });
    if (!c.messages.length) stream.append(el('p', 'empty', 'No messages yet. Say hello.'));
    stream.scrollTop = hasNew ? stream.scrollHeight : keepAt;
  }
  const render = () => { renderList(); renderStream(); };
  const post = (data) => fetch(cfg.api, { method: 'POST', credentials: 'same-origin', body: data })
    .then((r) => { if (r.status === 401) location.replace(LOGIN); if (!r.ok) throw new Error(); return r.json(); });
  function open(id) {
    if (recorder) finish(false);
    if (id !== current) { setContext(null); $('.stream').scrollTop = 0; }
    const switched = id !== current;
    current = id;
    const c = active();
    if (c.unread && !cfg.useDemo) post(new URLSearchParams({ action: 'read', to: id })).catch(() => {});
    c.unread = 0; render();
    if (switched) $('.stream').scrollTop = $('.stream').scrollHeight;
  }

  /* ----- sending ----- */
  function deliver(c, m) {
    m.status = 'sending'; render();
    if (cfg.useDemo) {
      ['sent', 'delivered', 'read'].forEach((s, i) => setTimeout(() => { m.status = s; render(); }, 500 + i * 1000));
      return;
    }
    const data = new FormData();
    Object.entries({ action: 'send', to: c.id, type: m.type, text: m.text || '', duration: m.duration || 0, replyTo: m.replyTo ? m.replyTo.id : '' }).forEach(([k, v]) => data.append(k, v));
    if (m.blob) data.append('file', m.blob, m.name);
    post(data).then((r) => { m.id = r.id; seen.add(r.id); m.status = 'sent'; })
      .catch(() => { m.status = 'failed'; }).then(render);
  }
  function send(part, c = active()) {
    if (!c) return;
    if (part.blob && part.blob.size > MAX) return note('That file is over 10 MB. Choose a smaller one.');
    note();
    const m = Object.assign({ id: 'local-' + Date.now(), mine: true, at: new Date().toISOString() }, part);
    if (m.blob) { m.url = URL.createObjectURL(m.blob); m.size = m.blob.size; }
    if (replying && c.id === current) { m.replyTo = { id: replying.id, who: c.name, text: preview(replying) }; setContext(null); }
    c.messages.push(m); deliver(c, m);
  }
  const sendText = () => { const t = $('#text').value.trim();
    if (t && editing) {
      const c = active(), m = editing;
      if (t !== m.text) { m.text = t; m.edited = true; sync('edit', c, m, { text: t }); }
      setContext(null); render(); return;
    }
    if (t) { $('#text').value = ''; send({ type: 'text', text: t }); } };
  $('#send').onclick = sendText;
  $('#text').onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) sendText(); };
  $('#attach').onclick = () => $('#file').click();
  $('#file').onchange = (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type) && !/\.(pdf|docx?)$/i.test(f.name)) return note('Only images, PDF or Word files can be attached.');
    send({ type: /^image\//.test(f.type) ? 'image' : 'file', blob: f, name: f.name });
  };

  /* ----- voice and video recording ----- */
  let ticker, seconds = 0, keep = false, starting = false;
  async function record(video) {
    if (starting || recorder) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) return note('Recording needs a modern browser on localhost or HTTPS.');
    starting = true;
    const chat = active();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { width: 480, height: 360 } : false });
      const chunks = [];
      recorder = new MediaRecorder(stream, { audioBitsPerSecond: 64000, videoBitsPerSecond: 600000 });
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = recorder.mimeType, ext = type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm';
        recorder = null;
        if (keep) send({ type: video ? 'video' : 'audio', blob: new Blob(chunks, { type }), name: (video ? 'video.' : 'voice.') + ext, duration: Math.max(1, seconds) }, chat);
      };
      recorder.start(); seconds = 0; note();
      if (video) { cam.querySelector('video').srcObject = stream; cam.showModal(); }
      else { $('#typing').hidden = true; $('#recording').hidden = false; }
      const show = () => { $(video ? '#camTime' : '#recTime').textContent = clock(seconds); };
      show();
      ticker = setInterval(() => { seconds++; show(); if (seconds >= 120) finish(true); }, 1000);
    } catch (e) {
      note('Allow microphone' + (video ? ' and camera' : '') + ' access in your browser, then try again.');
    }
    starting = false;
  }
  function finish(shouldSend) {
    if (!recorder || recorder.state === 'inactive') return;
    keep = shouldSend; clearInterval(ticker); recorder.stop();
    if (cam.open) cam.close();
    $('#typing').hidden = false; $('#recording').hidden = true;
  }
  $('#mic').onclick = () => record(false);
  $('#cam').onclick = () => record(true);
  $('#recCancel').onclick = $('#camCancel').onclick = () => finish(false);
  $('#recSend').onclick = $('#camSend').onclick = () => finish(true);
  cam.oncancel = () => finish(false);

  /* ----- header, filter, logout, server ----- */
  function showMe(name) {
    document.querySelectorAll('[data-name]').forEach((n) => { n.textContent = name; });
    document.querySelectorAll('[data-initials]').forEach((n) => { n.textContent = initials(name); });
  }
  $('.side-top .field').oninput = renderList;
  $('#logoutBtn').onclick = () => $('#logoutDialog').showModal();
  $('#logoutDialog').onclose = function () {
    if (this.returnValue !== 'yes') return;
    fetch('../api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {}).then(() => location.replace(LOGIN));
  };
  render();
  if (!cfg.useDemo) Live.every(() => Live.getJson(cfg.api, LOGIN).then((data) => {
    const next = JSON.stringify(data.chats);
    if (next === snapshot || recorder || stopAudio || [...document.querySelectorAll('.stream video')].some((v) => !v.paused) || chats.some((c) => c.messages.some((m) => m.status === 'sending'))) return;
    data.chats.forEach((c) => {      // keep unsent messages so they can be retried
      const old = chats.find((o) => o.id === c.id);
      if (old) c.messages.push(...old.messages.filter((m) => m.status === 'failed'));
    });
    snapshot = next; chats = data.chats;
    if (cfg.onData) cfg.onData(data);
    if (current === null) { const first = chats.find(cfg.match); if (first) current = first.id; }
    const c = active();
    if (c && c.unread && !document.hidden) { c.unread = 0; post(new URLSearchParams({ action: 'read', to: c.id })).catch(() => {}); }
    showMe(data.me.fullName);
    if ($('#myTitle')) $('#myTitle').textContent = data.me.title;
    render();
  }), 5000);
}

/* Demo helper: a message sent `days` ago at hh:mm */
function demoMsg(id, mine, days, time, extra) {
  const d = new Date(); d.setDate(d.getDate() - days);
  d.setHours(...time.split(':').map(Number), 0, 0);
  return Object.assign({ id, mine, at: d.toISOString(), type: 'text', status: 'read' }, extra);
}
