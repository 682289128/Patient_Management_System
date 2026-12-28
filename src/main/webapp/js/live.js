/* Unicare - live updates helper
   Location: src/main/webapp/js/live.js */
window.Live = (function () {

  // Fetches JSON from the server. If the session has ended, goes to the login page.
  async function getJson(url, loginPage) {
    const response = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    });

    if (response.status === 401 || response.status === 403) {
      window.location.replace(loginPage);
      throw new Error('Session ended');
    }
    if (!response.ok) {
      throw new Error('Request failed: ' + response.status);
    }
    return response.json();
  }

  // Runs task now, then again every `ms` milliseconds while the tab is visible.
  function every(task, ms) {
    let timer = null;
    let busy = false;

    async function tick() {
      if (busy) return;                 // never start a new run while the last one is still going
      busy = true;
      try {
        await task();
      } catch (error) {
        console.error('Live update failed:', error);
      } finally {
        busy = false;
      }
    }

    function start() { if (!timer) timer = setInterval(tick, ms); }
    function stop() { clearInterval(timer); timer = null; }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stop();                         // save the server's work while the tab is in the background
      } else {
        tick();                         // catch up immediately when the user comes back
        start();
      }
    });

    tick();
    start();
  }

  return { getJson: getJson, every: every };
})();