/* The little speaker button shown in a web page that has sound (bottom-left corner), plus a small menu and message bubble.
   Drawn inside a closed shadow root so the page's own styles cannot touch it and it cannot touch the page. Used by the Chrome and Firefox content scripts. */
(function () {
  if (window.__imcGlyph) return;
  const CSS = [
    ':host{all:initial}',
    '.g{all:unset;box-sizing:border-box;width:34px;height:34px;border-radius:50%;background:#1A2020;border:2px solid #4FBBBC;cursor:pointer;display:grid;place-items:center;opacity:.5;transition:opacity .15s,transform .15s;position:relative;box-shadow:0 2px 8px rgba(0,0,0,.4)}',
    '.g:hover,.g:focus-visible{opacity:1;transform:scale(1.08)}.g:focus-visible{outline:2px solid #F39120;outline-offset:2px}',
    '.g svg{width:18px;height:18px}.g.on{border-color:#F39120;opacity:1}.g.on::after{content:"";position:absolute;right:-2px;top:-2px;width:10px;height:10px;border-radius:50%;background:#F39120;border:2px solid #1A2020}',
    '.g.muted{border-color:#EC4624;opacity:1}.g.muted::after{content:"";position:absolute;right:-2px;top:-2px;width:10px;height:10px;border-radius:50%;background:#EC4624;border:2px solid #1A2020}',
    '.pop{position:absolute;left:0;bottom:44px;min-width:230px;max-width:290px;background:#1A2020;color:#E2DAC2;border:2px solid #46504f;border-left:5px solid #F39120;padding:10px 12px;font:13px/1.4 "Segoe UI",system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.5)}',
    '.pop[hidden]{display:none}.pop b{display:block;letter-spacing:2px;font-size:11px;color:#4FBBBC;margin-bottom:6px}.pop p{margin:0 0 6px;color:#b5bdb9}',
    '.pop button{all:unset;box-sizing:border-box;display:block;width:100%;padding:7px 9px;margin-top:5px;background:#F39120;color:#1A2020;font-weight:700;font-size:12px;letter-spacing:.5px;cursor:pointer;text-align:left}',
    '.pop button:hover,.pop button:focus-visible{filter:brightness(1.15)}.pop button.ghost{background:transparent;color:#E2DAC2;outline:1px solid #46504f;outline-offset:-1px}.pop button.danger{background:#EC4624;color:#1A2020}'
  ].join('');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function makeSpeakerIcon(muted) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    const col = muted ? '#EC4624' : '#E2DAC2';
    svg.setAttribute('stroke', col);
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const cone = document.createElementNS(SVG_NS, 'path');
    cone.setAttribute('d', 'M4 9v6h4l5 4V5L8 9z');
    cone.setAttribute('fill', col);
    const wave = document.createElementNS(SVG_NS, 'path');
    wave.setAttribute('d', muted ? 'M16 9l5 6M21 9l-5 6' : 'M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12');
    svg.appendChild(cone);
    svg.appendChild(wave);
    return svg;
  }

  /** opts: { title } . Returns { show, hide, setRouted(label|null), setMuted(bool), say(text), menu({title,text,items:[{label,ghost,danger,run}]}), close, onClick(fn) } */
  function create(opts) {
    const host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;left:12px;bottom:12px;z-index:2147483647;display:none';
    const root = host.attachShadow({ mode: 'closed' });
    const styleEl = document.createElement('style');
    styleEl.textContent = CSS;
    const pop = document.createElement('div');
    pop.className = 'pop';
    pop.hidden = true;
    pop.setAttribute('role', 'dialog');
    const btn = document.createElement('button');
    btn.className = 'g';
    btn.type = 'button';
    const defaultTitle = (opts && opts.title) || 'Choose where this page plays its sound';
    btn.setAttribute('aria-label', defaultTitle);
    btn.title = defaultTitle;
    btn.appendChild(makeSpeakerIcon(false));
    root.appendChild(styleEl);
    root.appendChild(pop);
    root.appendChild(btn);
    let click = () => {}, timer = null, routedLabel = null, isMuted = false;
    const text = (el, t) => { el.textContent = t; return el; };
    const syncTitle = () => { btn.title = isMuted ? 'Muted' + (routedLabel ? ' (' + routedLabel + ')' : '') : routedLabel ? 'Sound goes to: ' + routedLabel : (opts && opts.title) || ''; };
    const api = {
      show() { if (!host.isConnected) (document.body || document.documentElement).appendChild(host); host.style.display = 'block'; },
      hide() { host.style.display = 'none'; pop.hidden = true; },
      setRouted(label) { routedLabel = label || null; btn.classList.toggle('on', !!routedLabel); syncTitle(); },
      setMuted(muted) { isMuted = !!muted; btn.classList.toggle('muted', isMuted); btn.textContent = ''; btn.appendChild(makeSpeakerIcon(isMuted)); syncTitle(); },
      close() { pop.hidden = true; },
      onClick(fn) { click = fn; },
      /** a short message bubble that goes away by itself */
      say(msg) { api.menu({ text: msg, items: [] }); clearTimeout(timer); timer = setTimeout(() => { timer = null; api.close(); }, 5000); },
      /** a bubble with a title, a line of text and buttons; every item is {label, ghost?, danger?, run} and the bubble closes when one is used */
      menu(m) {
        clearTimeout(timer); timer = null; pop.textContent = '';
        if (m.title) pop.appendChild(text(document.createElement('b'), m.title));
        if (m.text) pop.appendChild(text(document.createElement('p'), m.text));
        for (const it of m.items || []) { const b = text(document.createElement('button'), it.label); b.type = 'button'; if (it.danger) b.className = 'danger'; else if (it.ghost) b.className = 'ghost'; b.onclick = () => { pop.hidden = true; it.run && it.run(); }; pop.appendChild(b); }
        pop.hidden = false;
      },
      isOpen() { return !pop.hidden; }
    };
    btn.addEventListener('click', (e) => { e.stopPropagation(); click(e); });
    document.addEventListener('click', () => { if (!pop.hidden && !timer) pop.hidden = true; }, true);
    return api;
  }
  window.__imcGlyph = { create };
})();
