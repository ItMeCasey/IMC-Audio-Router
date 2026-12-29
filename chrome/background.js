/* IMC Audio Router, Chrome / Edge: the coordinator. The popup (opened from the toolbar icon) asks it to send a tab's sound to an audio device;
   it gets a capture id for the tab and hands it to the offscreen page, which plays the captured sound through the chosen device.
   While a tab is captured Chrome stops playing it on the normal output, so the sound only comes out where we send it. */
importScripts('match.js');

const OFFSCREEN = 'offscreen.html';
const PREFS_KEY = 'prefs';
const HIDE_PROMPTS_KEY = 'hiddenPrompts';
const NOTE = '♪';   // the badge on the toolbar icon of a tab whose sound is being sent somewhere
const MUTED = 'M';  // the badge on the toolbar icon of a muted tab
const SAVED = '→';  // the badge on an unrouted tab that has a saved preferred device

function hostOf(url) {
  try { const u = new URL(url || ''); return /^https?:$/.test(u.protocol) ? u.hostname : ''; }
  catch (e) { return ''; }
}
async function getPrefs() {
  try { const s = await chrome.storage.local.get(PREFS_KEY); return s[PREFS_KEY] || {}; }
  catch (e) { return {}; }
}
async function getHiddenPrompts() {
  try { const s = await chrome.storage.local.get(HIDE_PROMPTS_KEY); return s[HIDE_PROMPTS_KEY] || {}; }
  catch (e) { return {}; }
}
async function hidePromptFor(host) {
  if (!host) return;
  const hidden = await getHiddenPrompts();
  hidden[host] = true;
  await chrome.storage.local.set({ [HIDE_PROMPTS_KEY]: hidden });
}
async function savePref(host, deviceId, label) {
  if (!host || !deviceId) return;
  const prefs = await getPrefs();
  prefs[host] = { deviceId, label };
  await chrome.storage.local.set({ [PREFS_KEY]: prefs });
}
async function removePref(host) {
  if (!host) return;
  const prefs = await getPrefs();
  if (!(host in prefs)) return;
  delete prefs[host];
  await chrome.storage.local.set({ [PREFS_KEY]: prefs });
}

// make sure the offscreen page exists (it has to be there for as long as any tab is being routed)
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({ url: OFFSCREEN, reasons: ['USER_MEDIA', 'AUDIO_PLAYBACK'], justification: 'Plays a tab\'s captured sound through the audio device the user picked' });
}
// ask the offscreen page to do something; its errors become ours
async function offscreen(msg) {
  await ensureOffscreen();
  const r = await chrome.runtime.sendMessage(Object.assign({ target: 'offscreen' }, msg));
  if (r && r.error) throw new Error(r.error);
  return r || {};
}
// which tabs are routed right now (the offscreen page knows; without it nothing is)
async function routes() {
  if (!(await chrome.offscreen.hasDocument())) return {};
  return (await offscreen({ type: 'routes' })).routes || {};
}
// the badge on the toolbar icon: M (rust) when muted, ♪ (heat) when routed, → (aqua) when unrouted with a saved device
function paint(tabId, route, muted, hasPref) {
  const text = muted ? MUTED : route ? NOTE : hasPref ? SAVED : '';
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
  if (text) chrome.action.setBadgeBackgroundColor({ tabId, color: muted ? '#EC4624' : route ? '#F39120' : '#4FBBBC' }).catch(() => {});
}
async function getTab(tabId) {
  try { return await chrome.tabs.get(tabId); } catch (e) { return null; }
}
async function isTabMuted(tabId) {
  const tab = await getTab(tabId);
  return !!(tab && tab.mutedInfo && tab.mutedInfo.muted);
}

const actions = {
  // where this tab's sound goes now, whether it is muted, and any saved preferred device for its domain
  async status({ tabId }) {
    const [all, tab, prefs, hidden] = await Promise.all([routes(), getTab(tabId), getPrefs(), getHiddenPrompts()]);
    const route = all[tabId] || null;
    const tabMuted = !!(tab && tab.mutedInfo && tab.mutedInfo.muted);
    const host = tab ? hostOf(tab.url) : '';
    const muted = route ? (route.muted || tabMuted) : tabMuted;
    const pref = host ? (prefs[host] || null) : null;
    return { route, muted, host, pref, promptHidden: !!(host && hidden[host]) };
  },
  // all open tabs merged with active route, mute state, and per-domain preferred device
  async tabs() {
    const [all, list, prefs] = await Promise.all([routes(), chrome.tabs.query({}), getPrefs()]);
    return {
      tabs: list.map((t) => {
        const route = all[t.id] || null;
        const tabMuted = !!(t.mutedInfo && t.mutedInfo.muted);
        const host = hostOf(t.url);
        return {
          id: t.id,
          windowId: t.windowId,
          title: t.title || host || 'Untitled tab',
          host,
          active: !!t.active,
          audible: !!t.audible,
          muted: route ? (route.muted || tabMuted) : tabMuted,
          route,
          pref: host ? (prefs[host] || null) : null,
          canCapture: /^https?:|^file:/.test(t.url || '')
        };
      })
    };
  },
  // the audio outputs the browser knows; names are blank until the user has allowed it once (see grant.html)
  async devices() { const r = await offscreen({ type: 'devices' }); return { devices: IMCMatch.usable(r.devices), hasLabels: r.hasLabels }; },
  // start routing (or change the device of an already routed tab) and save it as the domain's preferred device
  async route({ tabId, deviceId, label }) {
    const [all, tab] = await Promise.all([routes(), getTab(tabId)]);
    const muted = !!(tab && tab.mutedInfo && tab.mutedInfo.muted);
    if (all[tabId]) await offscreen({ type: 'sink', tabId, deviceId, label });
    else {
      const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
      await offscreen({ type: 'start', tabId, streamId, deviceId, label, muted });
    }
    const host = tab ? hostOf(tab.url) : '';
    if (host) await savePref(host, deviceId, label);
    chrome.tabs.sendMessage(tabId, { type: 'routed' }).catch(() => {});
    paint(tabId, { deviceId, label }, muted, false); return { ok: true, muted };
  },
  // mute or unmute this tab (updates both Chrome's tab mute and the offscreen audio element if routed)
  async mute({ tabId, muted }) {
    const on = !!muted;
    const all = await routes();
    if (all[tabId]) await offscreen({ type: 'mute', tabId, muted: on });
    await chrome.tabs.update(tabId, { muted: on });
    paint(tabId, all[tabId] || null, on, false);
    return { ok: true, muted: on };
  },
  // back to normal: stop the capture and optionally forget the domain's preferred device
  async stop({ tabId, clearPref }) {
    await offscreen({ type: 'stop', tabId });
    const [tab, prefs, hidden] = await Promise.all([getTab(tabId), getPrefs(), getHiddenPrompts()]);
    const host = tab ? hostOf(tab.url) : '';
    if (clearPref && host) await removePref(host);
    const hasPref = !clearPref && !!(host && prefs[host] && !hidden[host]);
    paint(tabId, null, !!(tab && tab.mutedInfo && tab.mutedInfo.muted), hasPref);
    return { ok: true };
  },
  // forget a domain's saved preferred device
  async clearPref({ host }) { await removePref(host); return { ok: true }; },
  // hide the in-page routing reminder permanently for a domain
  async hidePrompt({ host }) { await hidePromptFor(host); return { ok: true }; },
  // bring a tab and its window to the front
  async focus({ tabId }) {
    const tab = await getTab(tabId);
    if (!tab) return { ok: false };
    await chrome.windows.update(tab.windowId, { focused: true });
    await chrome.tabs.update(tabId, { active: true });
    return { ok: true };
  },
  // the offscreen page tells us a captured tab ended by itself (closed, or capture stopped)
  async ended({ tabId }) { paint(tabId, null, await isTabMuted(tabId), false); return { ok: true }; }
};

chrome.runtime.onMessage.addListener((m, sender, send) => {
  if (!m || m.target !== 'background' || !actions[m.type]) return false;
  if (m.tabId == null && sender.tab) m.tabId = sender.tab.id;   // messages from the glyph are about the tab they came from
  actions[m.type](m, sender).then(send, (e) => send({ error: e.message || String(e) }));
  return true;
});

// a closed tab: stop its capture. Keep badge and offscreen mute in sync on navigation or external mute changes.
chrome.tabs.onRemoved.addListener((tabId) => { routes().then((r) => { if (r[tabId]) offscreen({ type: 'stop', tabId }).catch(() => {}); }).catch(() => {}); });
chrome.tabs.onActivated.addListener(({ tabId }) => {
  Promise.all([routes(), getTab(tabId)]).then(([r, tab]) => {
    const route = r[tabId] || null;
    const tabMuted = !!(tab && tab.mutedInfo && tab.mutedInfo.muted);
    const muted = route ? (route.muted || tabMuted) : tabMuted;
    const nonDefault = !!(route && route.deviceId && route.deviceId !== 'default');
    if (muted || nonDefault) {
      chrome.tabs.sendMessage(tabId, { type: 'toast', muted, label: nonDefault ? route.label : '' }).catch(() => {});
    }
  }).catch(() => {});
});
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.mutedInfo) {
    const muted = !!info.mutedInfo.muted;
    routes().then((r) => {
      if (r[tabId]) offscreen({ type: 'mute', tabId, muted }).catch(() => {});
      paint(tabId, r[tabId] || null, muted, false);
    }).catch(() => {});
  } else if (info.status === 'complete') {
    Promise.all([routes(), getTab(tabId), getPrefs(), getHiddenPrompts()]).then(([r, tab, prefs, hidden]) => {
      const host = tab ? hostOf(tab.url) : '';
      const muted = !!(tab && tab.mutedInfo && tab.mutedInfo.muted);
      const hasPref = !!(host && prefs[host] && !hidden[host] && !r[tabId]);
      if (r[tabId] || muted || hasPref) paint(tabId, r[tabId] || null, muted, hasPref);
    }).catch(() => {});
  }
});
