// Phones and tablets: taps in place of hovering, settings that fold away, a list of all views, and a chat that stays above the keyboard.
// Loaded before app.js. PHONE.touch: the last pointer was a finger. PHONE.ios: iPhone or iPad, whose browsers all limit the size of a canvas and save files through the share sheet.
const PHONE = { touch: matchMedia('(hover:none)').matches, ios: /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 };
// pixels per point for a canvas of this size. An iPhone draws nothing at all above about 16.7 million pixels
PHONE.scale = (w, h, want) => PHONE.ios ? Math.max(.5, Math.min(want, Math.sqrt(1.6e7 / Math.max(1, w * h)))) : want;
{ const $ = i => document.getElementById(i), tip = () => { $('tip').hidden = true; }, slim = () => $('page').clientWidth <= 860;
  // a tap on a figure shows what hovering shows. Where a click opens something (data-twice), a second tap on the same spot does it
  let from = null, last = '';
  addEventListener('pointerover', e => { PHONE.touch = e.pointerType !== 'mouse'; }, true);
  addEventListener('pointerdown', e => { PHONE.touch = e.pointerType !== 'mouse'; from = PHONE.touch ? [e.clientX, e.clientY, e.timeStamp] : null; }, true);
  addEventListener('pointercancel', () => { from = null; }, true);
  addEventListener('pointerup', e => { const f = from; from = null; if (!PHONE.touch || !f || Math.hypot(e.clientX - f[0], e.clientY - f[1]) > 10 || e.timeStamp - f[2] > 700) return; let el = e.target; while (el && !el.onmousemove) el = el.parentElement; if (!el) { tip(); last = ''; return; }
    const two = el.dataset.twice, z = { type: 'tap', clientX: e.clientX, clientY: e.clientY, target: e.target, hint: two && (el.tagName === 'CANVAS' || e.target.dataset?.g) ? two : '' }; el.onmousemove(z); const now = $('tip').hidden ? '' : $('tip').innerHTML; if (z.hint && now && now === last) { last = ''; tip(); el.onclick?.(z); } else last = z.hint ? now : ''; }, true);
  addEventListener('click', e => { if (PHONE.touch && e.isTrusted && e.target.closest?.('[data-twice]')) e.stopImmediatePropagation(); }, true);
  addEventListener('scroll', () => { if (PHONE.touch) { tip(); last = ''; } }, { capture: true, passive: true });
  if (PHONE.touch) { const w = document.createTreeWalker($('page'), NodeFilter.SHOW_TEXT); for (let n; n = w.nextNode();) if (/Hover for|Click a/.test(n.data)) n.data = n.data.replace('Hover for values. Click a gene to open its box plot.', 'Tap a gene for its values. Tap it again to open its box plot.').replace(/Hover for/g, 'Tap for').replace(/Click a/g, 'Tap a'); }
  // the settings fold away on a narrow page, so that the results come first
  const side = document.querySelector('aside'), fold = on => { side.classList.toggle('open', on); $('setb').setAttribute('aria-expanded', on); }; $('setb').onclick = () => fold(!side.classList.contains('open')); for (const d of side.querySelectorAll('details')) d.addEventListener('toggle', () => { if (d.open) fold(true); });
  // all views in one list, beside the row of tabs
  const tabs = () => { const now = document.querySelector('nav a[aria-current]')?.hash; $('navs').replaceChildren(...[...document.querySelectorAll('nav a')].map(a => new Option(a.firstChild.textContent + (a.classList.contains('off') ? ' (not for these data)' : ''), a.hash, false, a.hash === now))); };
  tabs(); $('navs').onchange = () => { location.hash = $('navs').value; }; new MutationObserver(tabs).observe(document.querySelector('nav'), { subtree: true, attributes: true, attributeFilter: ['class'] }); addEventListener('easy-tab', () => { tabs(); const t = $('tabs').parentElement.getBoundingClientRect().top; if (slim() && t < 0) scrollTo(0, scrollY + t); const a = document.querySelector('nav a[aria-current]'), n = a?.parentElement; if (n && slim()) n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - (n.clientWidth - a.offsetWidth) / 2; });
  // iPhones offer only files whose ending they know; the page checks the content itself
  if (PHONE.ios) for (const f of document.querySelectorAll('input[type=file]')) f.removeAttribute('accept');
  // keep the chat above the keyboard, which covers the page without making it smaller
  const v = window.visualViewport; if (v) { const r = document.documentElement, fit = () => { const all = r.clientHeight, on = PHONE.touch && v.scale < 1.05 && all - v.height > 120; r.classList.toggle('kb', on); if (on) { r.style.setProperty('--kb', Math.max(0, all - v.height - v.offsetTop) + 'px'); r.style.setProperty('--vh', v.height + 'px'); } }; v.addEventListener('resize', fit); v.addEventListener('scroll', fit); } }
