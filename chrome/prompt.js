/* IMC Audio Router, Chrome / Edge: unobtrusive in-page prompt when visiting a site that has a saved preferred audio device
   but is not currently routed. Chrome requires clicking the toolbar icon to start tabCapture, so this reminds you and offers "Hide this forever". */
(function () {
  if (window.top !== window || !window.__imcGlyph) return;
  const send = (m) => chrome.runtime.sendMessage(Object.assign({ target: 'background' }, m));
  const glyph = window.__imcGlyph.create({ title: 'Audio Router reminder' });
  let dismissed = false, host = '';

  function hideForever() {
    dismissed = true;
    glyph.hide();
    if (host) send({ type: 'hidePrompt', host }).catch(() => {});
  }
  function closeForNow() {
    dismissed = true;
    glyph.hide();
  }

  function showPrompt(pref) {
    if (dismissed || !pref || !pref.label) return;
    glyph.setRouted(null);
    glyph.show();
    glyph.menu({
      title: 'AUDIO ROUTER',
      text: 'This site usually plays on: ' + pref.label + '. Click the Audio Router icon in your toolbar to route it.',
      items: [
        { label: 'Got it', ghost: true, run: closeForNow },
        { label: 'Hide this forever', danger: true, run: hideForever }
      ]
    });
  }

  // Re-open the reminder if the user clicks the floating button after clicking outside the bubble
  glyph.onClick(() => {
    if (glyph.isOpen()) return glyph.close();
    check();
  });

  async function check() {
    if (dismissed) return;
    try {
      const st = await send({ type: 'status' });
      if (!st || st.error) return;
      host = st.host || '';
      if (st.pref && !st.route && !st.promptHidden) showPrompt(st.pref);
      else glyph.hide();
    } catch (e) { /* extension reloaded or page closing */ }
  }

  // Brief non-blocking status pill shown when switching to a muted or non-default-routed tab
  let toastHost = null, toastBox = null, toastTimer = null;
  function showToast(muted, label) {
    if (!toastHost) {
      toastHost = document.createElement('div');
      toastHost.style.cssText = 'all:initial;position:fixed;top:28px;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none';
      const root = toastHost.attachShadow({ mode: 'closed' });
      const style = document.createElement('style');
      style.textContent = '.t{background:#141919;color:#F6F0DF;border:3px solid #F39120;border-left:10px solid #F39120;border-radius:10px;padding:18px 32px;font:700 24px/1.25 "Segoe UI",system-ui,sans-serif;letter-spacing:.6px;box-shadow:0 14px 42px rgba(0,0,0,.8),0 0 0 2px rgba(0,0,0,.45);max-width:min(760px,92vw);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0;transform:translateY(-14px);transition:opacity .15s ease,transform .15s ease}.t.show{opacity:1;transform:translateY(0)}.t.muted{border-color:#EC4624;border-left-color:#EC4624;background:#2a1210;color:#FFD5CC}';
      toastBox = document.createElement('div');
      toastBox.className = 't';
      root.appendChild(style);
      root.appendChild(toastBox);
    }
    const mount = document.fullscreenElement || document.body || document.documentElement;
    if (toastHost.parentNode !== mount) mount.appendChild(toastHost);
    toastBox.className = 't' + (muted ? ' muted' : '');
    toastBox.textContent = muted && label ? '🔇 MUTED · ' + label : muted ? '🔇 TAB MUTED' : '♪ AUDIO → ' + label;
    clearTimeout(toastTimer);
    void toastBox.offsetWidth;
    toastBox.classList.add('show');
    toastTimer = setTimeout(() => { toastBox.classList.remove('show'); }, 3000);
  }

  chrome.runtime.onMessage.addListener((m) => {
    if (!m) return;
    if (m.type === 'routed') { dismissed = true; glyph.hide(); }
    else if (m.type === 'toast') showToast(!!m.muted, m.label || '');
  });

  check();
})();