/* IMC Audio Router, Chrome / Edge: compact popup for the active tab (mute, reroute, per-domain saved device)
   plus a list of all tabs' routes with a Hide default switch. */
const $ = (id) => document.getElementById(id);
const send = (m) => chrome.runtime.sendMessage(Object.assign({ target: 'background' }, m));
const HIDE_KEY = 'hideDefault';
let tabId = null, host = '', devices = [], route = null, muted = false, pref = null, allTabs = [], hideDefault = true;

function say(t, ok) { $('msg').textContent = t || ''; $('msg').className = ok ? 'ok' : ''; }
async function ask(m) { const r = await send(m); if (r && r.error) throw new Error(r.error); return r; }

function findDevice(p) {
  if (!p) return null;
  return devices.find((d) => d.deviceId === p.deviceId) || (p.label ? devices.find((d) => d.label === p.label) : null) || null;
}

function drawActive() {
  const where = route ? route.label : 'Normal output';
  $('state').className = muted ? 'muted' : route ? 'on' : '';
  $('state').textContent = muted ? 'Muted · ' + where : where;
  $('state').title = $('state').textContent;
  $('mute').textContent = muted ? 'Unmute' : 'Mute';
  $('mute').className = muted ? 'muted' : 'ghost';
  $('dev').value = route ? route.deviceId : '';

  const showPref = !!(host && pref && !route);
  $('prefBar').hidden = !showPref;
  if (showPref) {
    const matched = findDevice(pref);
    $('prefTxt').textContent = '';
    $('prefTxt').append('Saved: ');
    const b = document.createElement('b');
    b.textContent = (matched ? matched.label : pref.label) || 'Unknown device';
    $('prefTxt').append(b);
    $('prefApply').disabled = !matched || $('dev').disabled;
  }
}

function drawTabs() {
  const listEl = $('list');
  listEl.textContent = '';
  const routedCount = allTabs.filter((t) => t.route).length;
  $('count').textContent = routedCount ? routedCount + ' routed' : '';
  $('count').className = routedCount ? 'badge on' : 'badge';

  const visible = hideDefault ? allTabs.filter((t) => t.route || t.muted || t.audible || (t.pref && t.host)) : allTabs;
  if (!visible.length) {
    const e = document.createElement('div');
    e.className = 'empty';
    e.textContent = hideDefault ? 'No routed, muted, or playing tabs.' : 'No open tabs.';
    listEl.appendChild(e);
    return;
  }

  // Sort: routed first, then muted/audible, then saved-pref, then the rest
  visible.sort((a, b) => {
    const score = (t) => (t.route ? 0 : t.muted ? 1 : t.audible ? 2 : t.pref ? 3 : 4);
    return score(a) - score(b);
  });

  for (const t of visible) {
    const row = document.createElement('div');
    row.className = 'tab' + (t.muted ? ' muted' : t.route ? ' routed' : '');

    const info = document.createElement('div');
    info.className = 'info';
    info.title = 'Switch to tab';
    info.onclick = async () => { await ask({ type: 'focus', tabId: t.id }); window.close(); };

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = (t.audible && !t.muted ? '♪ ' : '') + t.title;
    info.appendChild(title);

    const sub = document.createElement('div');
    if (t.muted && t.route) { sub.className = 'sub muted'; sub.textContent = 'Muted · ' + t.route.label; }
    else if (t.muted) { sub.className = 'sub muted'; sub.textContent = 'Muted'; }
    else if (t.route) { sub.className = 'sub routed'; sub.textContent = t.route.label; }
    else if (t.pref) { sub.className = 'sub pref'; sub.textContent = 'Saved: ' + t.pref.label; }
    else { sub.className = 'sub'; sub.textContent = t.host || 'Normal output'; }
    info.appendChild(sub);
    row.appendChild(info);

    const acts = document.createElement('div');
    acts.className = 'acts';

    const mBtn = document.createElement('button');
    mBtn.type = 'button';
    mBtn.className = 'mini ' + (t.muted ? 'muted' : 'ghost');
    mBtn.textContent = t.muted ? 'Unmute' : 'Mute';
    mBtn.onclick = async () => {
      mBtn.disabled = true;
      try {
        await ask({ type: 'mute', tabId: t.id, muted: !t.muted });
        if (t.id === tabId) muted = !t.muted;
        await refreshTabs();
        drawActive();
      } catch (e) { say(e.message); mBtn.disabled = false; }
    };
    acts.appendChild(mBtn);

    if (t.route) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = 'mini ghost';
      sBtn.textContent = '×';
      sBtn.title = 'Stop routing this tab (keeps saved site preference)';
      sBtn.onclick = async () => {
        sBtn.disabled = true;
        try {
          await ask({ type: 'stop', tabId: t.id, clearPref: false });
          if (t.id === tabId) route = null;
          await refreshTabs();
          drawActive();
        } catch (e) { say(e.message); sBtn.disabled = false; }
      };
      acts.appendChild(sBtn);
    }

    row.appendChild(acts);
    listEl.appendChild(row);
  }
}

async function refreshTabs() {
  const res = await ask({ type: 'tabs' });
  allTabs = res.tabs || [];
  drawTabs();
}

async function init() {
  try {
    const s = await chrome.storage.local.get(HIDE_KEY);
    hideDefault = s[HIDE_KEY] !== false;
  } catch (e) { hideDefault = true; }
  $('hideDefault').checked = hideDefault;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabId = tab && tab.id;
  const canCapture = tabId != null && /^https?:|^file:/.test(tab.url || '');

  try {
    const dv = await ask({ type: 'devices' });
    devices = dv.devices;
    $('names').hidden = !!dv.hasLabels || !devices.length;
    $('dev').innerHTML = '';
    for (const d of [{ deviceId: '', label: 'Normal output (not rerouted)' }].concat(devices)) {
      const o = document.createElement('option');
      o.value = d.deviceId;
      o.textContent = d.label;
      $('dev').appendChild(o);
    }
    if (!canCapture) {
      $('state').textContent = 'Page cannot be captured';
      $('dev').disabled = true;
      $('mute').disabled = true;
    } else {
      const st = await ask({ type: 'status', tabId });
      route = st.route;
      muted = !!st.muted;
      host = st.host || '';
      pref = st.pref || null;
      $('mute').disabled = false;
      $('dev').disabled = false;
      drawActive();
      if (!devices.length) say('No audio outputs found.');
    }
    await refreshTabs();
  } catch (e) { say(e.message); }
}

async function applyDevice(deviceId, label) {
  say(''); $('dev').disabled = true; $('prefApply').disabled = true;
  try {
    if (!deviceId) {
      await ask({ type: 'stop', tabId, clearPref: true });
      route = null;
      pref = null;
      say('Back on normal output (saved device cleared).', true);
    } else {
      await ask({ type: 'route', tabId, deviceId, label });
      route = { deviceId, label };
      if (host) pref = { deviceId, label };
      say('Routed to ' + label + '.', true);
    }
  } catch (e) {
    say(/Cannot capture|active stream/i.test(e.message) ? 'Already being captured by this or another extension.' : e.message);
  }
  $('dev').disabled = false;
  drawActive();
  await refreshTabs();
}

$('dev').onchange = async () => {
  const id = $('dev').value;
  const d = devices.find((x) => x.deviceId === id);
  await applyDevice(id, d ? d.label : '');
};

$('prefApply').onclick = async () => {
  const matched = findDevice(pref);
  if (matched) await applyDevice(matched.deviceId, matched.label);
};

$('prefClear').onclick = async () => {
  if (!host) return;
  await ask({ type: 'clearPref', host });
  pref = null;
  drawActive();
  await refreshTabs();
  say('Saved device cleared.', true);
};

$('mute').onclick = async () => {
  if (tabId == null) return;
  say(''); $('mute').disabled = true;
  try {
    const r = await ask({ type: 'mute', tabId, muted: !muted });
    muted = !!r.muted;
    drawActive();
    await refreshTabs();
  } catch (e) { say(e.message); }
  $('mute').disabled = false;
};

$('hideDefault').onchange = async () => {
  hideDefault = $('hideDefault').checked;
  await chrome.storage.local.set({ [HIDE_KEY]: hideDefault }).catch(() => {});
  drawTabs();
};

$('grant').onclick = () => { chrome.tabs.create({ url: chrome.runtime.getURL('grant.html') }); window.close(); };

init();