/* Touch controls: an on-screen gamepad when the TV app is opened on a phone or tablet.
 * Written by omnepath (omnepath/karaoke-beat-arcade-modding, branch touch-gamepad); ported onto the COOLEST build v13.18.5.
 * Menus: D-pad + ✕ ○ □ △ + L1 R1 L2 R2, exactly like a controller (same handler as a real pad's buttons).
 * Beat mode: two thumb clusters. Full layout = left hand L1 + bass diamond, right hand drum diamond + R1 (the highway's own
 * symbols and colours); simple layout = the 4 lanes split two per thumb. Multi-touch, slide between buttons, holds.
 * Port changes: the pad stays off the song list, QR panel, HUD and the "#1" badge: on song select it folds to a small 🎮 key (opens the
 * pad for a few seconds), in a song the clusters are sized to sit below the HUD panels and the Pause / Hide keys live in the top-left corner.
 * It is off while a DJ set is up (body.dj-on / KBA_INPUT_OFF), on the START screen, in online duels and over the rank-up overlay.
 * Light on the CPU: no per-frame work; a 500 ms check that stops itself when the pad is not in use. Pointer Events with a touch/mouse fallback.
 * While the Beat pad is up, stray taps outside the buttons are ignored (a missed thumb never pauses the song).
 * Settings (Auto / On / Off, button size) live in the Controls panel (tv/keys.js); saved per browser.
 * ES5 (Tizen). Talks to app.js only through window.KaraokeTVInput. Load before keys.js (it needs to see every key press). */
(function (win) {
  'use strict';
  var doc = win.document, STORE = 'karaoke.touch';
  var SIZES = { s: 52, m: 62, l: 74 }, SIZE_NAME = { s: 'Small', m: 'Medium', l: 'Large' }, SHOW_NAME = { auto: 'Auto', on: 'On', off: 'Off' };
  var MENU_IDLE = 6000;   // ms: the song-select pad folds back to the 🎮 key after this long without a press
  var PHONE = !!win.KTV_PHONE;   // v13.18.6 phone play (html.ktv-phone): no pad in the pause menu (its rows are tapped), Pause key always up in a song, safe-area insets
  var cfg = load();
  var touchSeen = false, hiddenBy = '';   // hiddenBy: 'key' | 'pad' when a keyboard / controller took over (until the next touch)
  var menuOpen = false, lastAct = 0;      // song select: the full pad is only up on request
  try { touchSeen = win.matchMedia('(pointer: coarse)').matches || ((win.navigator.maxTouchPoints || 0) > 0 && win.matchMedia('(hover: none)').matches); } catch (e) {}

  function load() {
    var d = { show: 'auto', size: 'm', collapsed: false };
    try { var s = JSON.parse(win.localStorage.getItem(STORE) || 'null'); if (s) { if (SHOW_NAME[s.show]) d.show = s.show; if (SIZES[s.size]) d.size = s.size; d.collapsed = !!s.collapsed; } } catch (e) {}
    return d;
  }
  function save() { try { win.localStorage.setItem(STORE, JSON.stringify(cfg)); } catch (e) {} }
  function I() { return win.KaraokeTVInput; }
  function ic(n) { return win.KIcon ? win.KIcon.svg(n) : ''; }   // tv/icons.js: neon line icons (the same on iOS, desktop and Tizen)
  function lanes() { return (win.KaraokeBeat && win.KaraokeBeat.LANES) || []; }
  function now() { return win.performance && win.performance.now ? win.performance.now() : Date.now(); }
  function upTo(el, cls, stop) { while (el && el !== stop && el.nodeType === 1) { if (el.classList && el.classList.contains(cls)) return el; el = el.parentNode; } return null; }

  // ---------- what to show ----------
  function visible() { return cfg.show === 'on' || (cfg.show === 'auto' && touchSeen && !hiddenBy); }
  function startScreenUp() { var s = doc.querySelector('.ktv-start'); return !!(s && !s.classList.contains('gone') && s.style.display !== 'none'); }   // hosted site's START screen
  // Things that own the screen: a DJ set, the host page's switch, online duels, the rank-up overlay.
  function suspended() {
    if (win.KBA_INPUT_OFF === true || (doc.body && doc.body.classList.contains('dj-on'))) return true;
    if (win.KBA_ON && win.KBA_ON.active) return true;
    return !!doc.getElementById('kbaRk');
  }
  function mode() {
    var In = I(); if (!In || !visible()) return 'off';
    if (startScreenUp() || suspended() || (win.KaraokeKeys && win.KaraokeKeys.isOpen())) return 'off';
    if (cfg.collapsed && In.screen() === 'game') return 'collapsed';
    if (In.playing()) return cfg.collapsed ? 'collapsed' : In.full() ? 'full' : 'simple';
    var g = doc.getElementById('game'), paused = !!(g && g.classList.contains('paused'));
    if (PHONE && In.screen() === 'game' && paused) return 'bare';  // phone: the pause menu is tapped directly, no D-pad over it
    if (In.screen() === 'game' && !paused) return 'bare';          // singing: nothing to press but Pause
    if (In.screen() === 'home' && In.typing()) return 'bare';      // search box + on-screen keyboard
    if (In.screen() === 'home' && !menuOpen) return 'fab';         // song select: just the 🎮 key, so the list / QR / badge stay clear
    return 'menu';
  }

  // ---------- DOM ----------
  var root = doc.createElement('div'); root.id = 'touchPad';
  var corner = doc.createElement('div'); corner.className = 'tp-corner';
  var pauseBtn = doc.createElement('div'); pauseBtn.className = 'tp-cbtn tp-pause'; pauseBtn.setAttribute('data-c', 'pause'); pauseBtn.innerHTML = (ic('pause') || '\u2161') + '<span class="tp-pl">Pause</span>'; pauseBtn.title = 'Pause'; pauseBtn.setAttribute('aria-label', 'Pause');
  var foldBtn = doc.createElement('div'); foldBtn.className = 'tp-cbtn tp-fold'; foldBtn.setAttribute('data-c', 'fold');
  var pauseKey = doc.createElement('div'); pauseKey.className = 'tp-kkc'; pauseKey.style.display = 'none';
  corner.appendChild(pauseBtn); corner.appendChild(pauseKey); corner.appendChild(foldBtn);
  var leftC = doc.createElement('div'); leftC.className = 'tp-cluster tp-left';
  var rightC = doc.createElement('div'); rightC.className = 'tp-cluster tp-right';
  var rotate = doc.createElement('div'); rotate.className = 'tp-rotate'; rotate.textContent = '↻ Turn your device sideways to play';
  root.appendChild(leftC); root.appendChild(rightC); root.appendChild(corner); root.appendChild(rotate);

  // A button: kind 'btn' (controller button i), 'lane' (Beat lane), 'dir' (D-pad: controller button with auto-repeat).
  function mk(parent, kind, id, label, x, y, w, h, col, extra) {
    var b = doc.createElement('div'); b.className = 'tp-b' + (extra ? ' ' + extra : ''); b.setAttribute('data-k', kind); b.setAttribute('data-id', id);
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px';
    b.style.fontSize = Math.round(h * (String(label).length > 2 ? 0.3 : 0.42)) + 'px';
    if (col) { b.style.borderColor = col; b.style.color = col; b.style.boxShadow = '0 0 ' + Math.round(h * 0.25) + 'px ' + col + '66'; }
    var sy = win.KIcon && String(label).length === 1 ? win.KIcon.sym(label) : '';
    if (sy) { b.innerHTML = win.KIcon.svg(sy); b.style.fontSize = Math.round(h * 0.5) + 'px'; b.classList.add('sym'); } else b.textContent = label;
    parent.appendChild(b); return b;
  }
  // diamond of 4 around a centre: [top, left, right, bottom]
  function diamond(parent, B, cx, cy, items) {
    var D = Math.round(B * 0.94), pos = [[0, -D], [-D, 0], [D, 0], [0, D]];
    items.forEach(function (it, i) { if (it) mk(parent, it[0], it[1], it[2], cx + pos[i][0] - B / 2, cy + pos[i][1] - B / 2, B, B, it[3], it[4]); });
  }
  // Bottom of the in-song HUD panels (score / combo / accuracy), in px: the clusters must not climb into them.
  function hudBottom() {
    var el = doc.querySelector('#game .g-panels'), r;
    if (!el || !el.getBoundingClientRect) return 0;
    r = el.getBoundingClientRect(); return r.width > 0 ? r.bottom : 0;
  }
  function buttonSize(m, u) {
    var B = Math.round(SIZES[cfg.size] * (m === 'menu' ? 0.85 : 1) * u);
    if (m === 'full') { var avail = (win.innerHeight - 14 * u) - hudBottom(); if (avail > 0) B = Math.max(Math.round(34 * u), Math.min(B, Math.floor(avail / 2.9))); }   // diamond = 2.88 B tall
    return B;
  }
  // Key hints (v13.18.8): a tiny keycap label under each symbol, read live from KaraokeKeys (tv/keys.js: the bound keys, 4 / 10-lane layout, the song-select
  // shortcuts). Only where a keyboard is likely (desktop / fine pointer, or after a keydown) - never on a phone, a touch-only device or a TV.
  function KK() { var k = win.KaraokeKeys; return k && k.hint && k.keysLikely && k.keysLikely() ? k : null; }
  function hintSig() { var k = KK(); return k ? k.hintSig() : ''; }
  function hintAll(m) {
    var k = KK(), els = root.querySelectorAll('.tp-b'), i, b, h, e;
    for (i = 0; i < els.length; i++) {
      b = els[i]; e = b.querySelector('.tp-kk'); if (e) b.removeChild(e); b.classList.remove('kk');
      if (!k) continue;
      var kind = b.getAttribute('data-k'), id = +b.getAttribute('data-id');
      h = k.hint(kind, id, m); if (!h) continue;
      e = doc.createElement('i'); e.className = 'tp-kk'; e.textContent = h; b.appendChild(e); b.classList.add('kk');
    }
  }
  var built = '';
  function build(m) {
    var u = unit(), B = buttonSize(m, u), key = m + ':' + B + ':' + u.toFixed(3) + ':' + hintSig(); if (key === built) return; built = key;
    releaseAll(); leftC.innerHTML = ''; rightC.innerHTML = '';
    // A diamond fills a (2D+B) square; its four corners are empty, so the shoulder buttons sit there instead of above it.
    var D = Math.round(B * 0.94), W = 2 * D + B, sw = Math.round(B * 0.9), sh = Math.round(B * 0.6), gap = Math.round(B * 0.3);
    var Hd = W, L = lanes();
    function lane(l) { var x = L[l] || { sym: '?', col: '#fff' }; return ['lane', l, x.sym, x.col]; }
    leftC.style.width = rightC.style.width = W + 'px'; leftC.style.height = rightC.style.height = Hd + 'px';
    var cy = W / 2, cx = W / 2;
    if (m === 'menu') {
      mk(leftC, 'btn', 4, 'L1', 0, 0, sw, sh, null, 'sh'); mk(leftC, 'btn', 6, 'L2', W - sw, 0, sw, sh, null, 'sh');
      diamond(leftC, B, cx, cy, [['dir', 12, '▲'], ['dir', 14, '◀'], ['dir', 15, '▶'], ['dir', 13, '▼']]);
      mk(rightC, 'btn', 7, 'R2', 0, 0, sw, sh, null, 'sh'); mk(rightC, 'btn', 5, 'R1', W - sw, 0, sw, sh, null, 'sh');
      diamond(rightC, B, cx, cy, [['btn', 3, '△', '#2fe6c8'], ['btn', 2, '□', '#a66bff'], ['btn', 1, '○', '#ff4fa8'], ['btn', 0, '✕', '#4f9dff']]);
    } else if (m === 'full') {   // L1 on the outer top corner of the left hand, R1 on the outer top corner of the right hand
      var l8 = lane(8), l9 = lane(9);
      mk(leftC, 'lane', 8, l8[2], 0, 0, sw, sh, l8[3], 'sh');
      diamond(leftC, B, cx, cy, [lane(4), lane(6), lane(7), lane(5)]);
      mk(rightC, 'lane', 9, l9[2], W - sw, 0, sw, sh, l9[3], 'sh');
      diamond(rightC, B, cx, cy, [lane(3), lane(2), lane(1), lane(0)]);
    } else if (m === 'simple') {   // the highway's column order, left to right: hi-hat, crash | kick, snare
      var Bs = Math.round(B * 1.25), y = Hd - Bs - gap, h2 = lane(2), c3 = lane(3), k0 = lane(0), s1 = lane(1);
      mk(leftC, 'lane', 2, h2[2], cx - Bs - gap / 2, y, Bs, Bs, h2[3]); mk(leftC, 'lane', 3, c3[2], cx + gap / 2, y - Bs * 0.45, Bs, Bs, c3[3]);
      mk(rightC, 'lane', 0, k0[2], cx - Bs - gap / 2, y - Bs * 0.45, Bs, Bs, k0[3]); mk(rightC, 'lane', 1, s1[2], cx + gap / 2, y, Bs, Bs, s1[3]);
    }
    hintAll(m);
  }
  // One CSS px in real device px: the page asks for a 1920-wide viewport, so on a phone a CSS px is much smaller than a finger thinks.
  function unit() {
    var sw = (win.screen && win.screen.width) || win.innerWidth, sh = (win.screen && win.screen.height) || win.innerHeight;
    var land = win.innerWidth >= win.innerHeight, devW = land ? Math.max(sw, sh) : Math.min(sw, sh);
    return Math.max(1, Math.min(4, win.innerWidth / (devW || win.innerWidth)));
  }
  var timer = 0, sig = '';
  function ensureTimer() { if (!timer) timer = win.setInterval(tick, 500); }
  function stopTimer() { if (timer) { win.clearInterval(timer); timer = 0; } }
  function tick() {
    if (doc.hidden) return;
    if (menuOpen && now() - lastAct > MENU_IDLE) menuOpen = false;
    paint();
  }
  function paint(force) {
    var m = mode(), u = unit(), portrait = win.innerHeight > win.innerWidth, In = I();
    var gm_ = doc.getElementById('game'), isPaused = !!(gm_ && gm_.classList.contains('paused'));
    var inSong = !!(In && In.screen() === 'game' && m !== 'menu' && m !== 'fab' && m !== 'off' && !(PHONE && isPaused));
    var s = [m, portrait ? 'p' : 'l', u.toFixed(3), cfg.size, inSong ? 1 : 0, m === 'full' ? Math.round(hudBottom()) : 0, win.innerHeight].join('|') + (isPaused ? '|P' : '') + '|' + hintSig();
    if (!force && s === sig) return; sig = s;
    root.className = 'tp-' + m + (portrait ? ' tp-port' : '');   // portrait: the clusters would collide, show only the rotate prompt
    root.style.setProperty('--u', u + 'px');
    if (m === 'off') { releaseAll(); menuOpen = false; if (!visible()) stopTimer(); return; }
    ensureTimer();
    pauseBtn.style.display = inSong && (m !== 'collapsed' || PHONE) ? '' : 'none';   // phone: collapsed pad still keeps an explicit Pause key (tapping the stage never pauses)
    var pk = KK(); pauseKey.style.display = pk && pauseBtn.style.display !== 'none' ? '' : 'none'; if (pk) pauseKey.textContent = pk.hint('pause');
    foldBtn.style.display = m === 'bare' || (PHONE && isPaused) ? 'none' : '';
    foldBtn.innerHTML = m === 'collapsed' || m === 'fab' ? (ic('gamepad') || 'Pad') : m === 'menu' ? (ic('close') + ' Close') : (ic('chevdown') + ' Hide');
    foldBtn.title = m === 'collapsed' || m === 'fab' ? 'Show controls' : 'Hide controls';
    rotate.style.display = portrait && (m === 'full' || m === 'simple' || m === 'menu') ? '' : 'none';
    if (m === 'menu' || m === 'full' || m === 'simple') build(m); else { if (built) { releaseAll(); leftC.innerHTML = ''; rightC.innerHTML = ''; built = ''; } }
  }

  // ---------- pressing ----------
  var ptrs = {};   // pointer / finger id -> button element
  function down(b) {
    var In = I(); if (!In || !b) return; b.classList.add('on'); lastAct = now();
    var k = b.getAttribute('data-k'), id = +b.getAttribute('data-id');
    if (k === 'lane') { In.press(id); try { if (win.navigator.vibrate) win.navigator.vibrate(8); } catch (e) {} }
    else if (k === 'btn') In.button(id);
    else if (k === 'dir') { In.button(id); b._rep = setTimeout(function rep() { In.button(id); b._rep = setTimeout(rep, 150); }, 420); }   // 150 ms repeat > the app's 110 ms menu debounce
  }
  function up(b) {
    if (!b) return; b.classList.remove('on');
    if (b._rep) { clearTimeout(b._rep); b._rep = null; }
    if (b.getAttribute('data-k') === 'lane' && I()) I().release(+b.getAttribute('data-id'));
  }
  function held(b) { for (var p in ptrs) if (ptrs[p] === b) return true; return false; }
  function releaseAll() { for (var p in ptrs) { var b = ptrs[p]; delete ptrs[p]; if (!held(b)) up(b); } }
  function hit(x, y) { var e = doc.elementFromPoint(x, y), b = upTo(e, 'tp-b', root); return b && root.contains(b) ? b : null; }
  function corner_(c) {
    if (c === 'fold') {
      var m = mode();
      if (m === 'fab') { menuOpen = true; lastAct = now(); }
      else if (m === 'menu') menuOpen = false;
      else { cfg.collapsed = !cfg.collapsed; save(); }
      paint(true);
    } else if (c === 'pause' && I()) { I().key(10252); if (PHONE) win.setTimeout(function () { paint(); }, 80); }
  }
  // pointer-agnostic handlers: Pointer Events where the browser has them, touch + mouse events otherwise
  function pDown(id, x, y, target) {
    var c = upTo(target, 'tp-cbtn', root); if (c) { corner_(c.getAttribute('data-c')); return true; }
    var b = hit(x, y); if (!b) return false;   // Beat pad: a tap between buttons does nothing
    var was = held(b); ptrs[id] = b; if (!was) down(b); return true;
  }
  function pMove(id, x, y) {
    if (!(id in ptrs)) return;
    var b = hit(x, y), old = ptrs[id]; if (b === old) return;
    delete ptrs[id]; if (!held(old)) up(old);                    // slide off a button releases it ...
    if (b) { var was = held(b); ptrs[id] = b; if (!was) down(b); }   // ... and onto another presses that one
  }
  function pLift(id) { var b = ptrs[id]; if (!b) return; delete ptrs[id]; if (!held(b)) up(b); }

  var hasPE = !!win.PointerEvent;
  if (hasPE) {
    root.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!upTo(e.target, 'tp-cbtn', root) && !hit(e.clientX, e.clientY)) return;
      try { root.setPointerCapture(e.pointerId); } catch (er) {}
      pDown(e.pointerId, e.clientX, e.clientY, e.target);
    });
    root.addEventListener('pointermove', function (e) { pMove(e.pointerId, e.clientX, e.clientY); });
    var lift = function (e) { pLift(e.pointerId); };
    root.addEventListener('pointerup', lift); root.addEventListener('pointercancel', lift); root.addEventListener('lostpointercapture', lift);
    // touches on the pad must never turn into the clicks/mouse events the app reads as "tap the screen" (pause, pick a card)
    root.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
  } else {
    // Older browsers (no Pointer Events): the same thing with touch events (one id per finger) and, for a mouse, mouse events.
    var tpts = function (e, f) { e.preventDefault(); e.stopPropagation(); for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; f('t' + t.identifier, t.clientX, t.clientY, e.target); } };
    root.addEventListener('touchstart', function (e) { tpts(e, pDown); }, { passive: false });
    root.addEventListener('touchmove', function (e) { tpts(e, pMove); }, { passive: false });
    root.addEventListener('touchend', function (e) { tpts(e, function (id) { pLift(id); }); }, { passive: false });
    root.addEventListener('touchcancel', function (e) { tpts(e, function (id) { pLift(id); }); }, { passive: false });
  }
  var mouseDown = false;
  function mouseFallback(e) {   // only used without Pointer Events
    if (e.type === 'mousedown') { if (e.button === 0) mouseDown = pDown('m', e.clientX, e.clientY, e.target); }
    else if (e.type === 'mousemove') { if (mouseDown) pMove('m', e.clientX, e.clientY); }
    else if (e.type === 'mouseup') { if (mouseDown) { mouseDown = false; pLift('m'); } }
  }
  ['click', 'mousedown', 'mouseup', 'mousemove', 'dblclick', 'contextmenu'].forEach(function (t) {
    win.addEventListener(t, function (e) {
      var onPad = root.contains(e.target) && e.target !== root;
      if (!hasPE && (onPad || mouseDown)) mouseFallback(e);
      if (onPad) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  });
  win.addEventListener('blur', function () { releaseAll(); mouseDown = false; });

  // ---------- who is playing: touch, keyboard or a controller ----------
  function touched() { var was = visible(); touchSeen = true; hiddenBy = ''; if (!was) paint(true); }
  if (hasPE) win.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') touched(); }, true);
  else win.addEventListener('touchstart', function () { touched(); }, true);
  win.addEventListener('keydown', function () { if (cfg.show === 'auto' && touchSeen && !hiddenBy) { hiddenBy = 'key'; paint(true); } }, true);
  win.addEventListener('gamepadconnected', function () { if (cfg.show === 'auto') { hiddenBy = 'pad'; paint(true); } });

  var css = doc.createElement('style');
  css.textContent =
    '#touchPad{position:fixed;inset:0;z-index:95;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;font-family:inherit}' +
    '#touchPad.tp-off{display:none} #touchPad.tp-port .tp-cluster{display:none}' +
    '#touchPad.tp-full,#touchPad.tp-simple{pointer-events:auto}' +   /* Beat pad: catch stray taps */
    '#touchPad .tp-cluster{position:absolute;bottom:calc(var(--u)*14);touch-action:none}' +
    '#touchPad .tp-left{left:calc(var(--u)*18)} #touchPad .tp-right{right:calc(var(--u)*18)}' +
    '#touchPad .tp-b{position:absolute;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-radius:50%;border:calc(var(--u)*2.5) solid rgba(255,255,255,.55);' +
      'background:rgba(20,10,48,.42);color:#fff;font-weight:800;pointer-events:auto;touch-action:none;transition:transform .05s,background .05s}' +
    '#touchPad .tp-b.sh{border-radius:calc(var(--u)*14)}' +
    '#touchPad .tp-b.on{background:rgba(255,255,255,.35);transform:scale(.92)}' +
    /* key hints: a tiny keycap under the symbol (inside the circle: the diamond's buttons touch, so there is no room below them) */
    '#touchPad .tp-b.kk{flex-direction:column;line-height:1}' +
    '#touchPad .tp-kk{display:block;font-style:normal;font-weight:700;font-size:calc(var(--u)*12);line-height:1;letter-spacing:.3px;margin-top:calc(var(--u)*2);padding:calc(var(--u)*1) calc(var(--u)*5);border-radius:calc(var(--u)*4);color:rgba(255,255,255,.78);background:rgba(255,255,255,.1);border:calc(var(--u)*1) solid rgba(255,255,255,.22);text-shadow:none;pointer-events:none}' +
    '#touchPad .tp-kkc{font-size:calc(var(--u)*11);font-weight:700;line-height:1;color:rgba(255,255,255,.78);padding:calc(var(--u)*1) calc(var(--u)*5);border-radius:calc(var(--u)*4);background:rgba(255,255,255,.1);border:calc(var(--u)*1) solid rgba(255,255,255,.22);margin:calc(var(--u)*-2) 0 0 calc(var(--u)*14);pointer-events:none}' +
    '#touchPad .tp-b.sym svg{display:block;width:1em;height:1em}' +
    '#touchPad svg.ic{-webkit-filter:drop-shadow(0 0 calc(var(--u)*3) currentColor);filter:drop-shadow(0 0 calc(var(--u)*3) currentColor)}' +
    '#touchPad .tp-cbtn svg.ic{width:1.25em;height:1.25em;vertical-align:-.25em;margin-right:calc(var(--u)*4)}' +
    '#touchPad .tp-fold svg.ic:only-child{margin-right:0}' +
    /* Pause key: an outlined neon key (icon over a PAUSE label) in the top corner, so it is easy to find mid-song */
    '#touchPad .tp-pause{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*2);min-width:calc(var(--u)*52);padding:calc(var(--u)*5) calc(var(--u)*8);border:calc(var(--u)*2) solid #3ff2ff;color:#3ff2ff;background:rgba(10,4,30,.82);border-radius:calc(var(--u)*12);box-shadow:0 0 calc(var(--u)*10) rgba(63,242,255,.5),inset 0 0 calc(var(--u)*6) rgba(63,242,255,.18)}' +
    '#touchPad .tp-pause svg.ic{width:calc(var(--u)*22);height:calc(var(--u)*22);margin:0;vertical-align:baseline}' +
    '#touchPad .tp-pause .tp-pl{font-size:calc(var(--u)*10);font-weight:800;letter-spacing:calc(var(--u)*1.2);text-transform:uppercase;line-height:1;color:#d8fcff}' +
    /* Pause / Hide keys: a column in the top-left corner (the HUD panels, player pill and the #1 badge are on the right / centre) */
    '#touchPad .tp-corner{position:absolute;top:calc(var(--u)*6);left:calc(var(--u)*6);display:flex;flex-direction:column;align-items:flex-start;gap:calc(var(--u)*6);pointer-events:auto}' +
    '#touchPad .tp-pause{font-size:calc(var(--u)*14);padding:calc(var(--u)*5) calc(var(--u)*12)}' +
    '#touchPad .tp-cbtn{font-size:calc(var(--u)*12);font-weight:700;color:#fff;padding:calc(var(--u)*6) calc(var(--u)*11);border-radius:calc(var(--u)*18);line-height:1.2;' +
      'background:rgba(20,10,48,.72);border:calc(var(--u)*2) solid rgba(255,255,255,.5);white-space:nowrap;cursor:pointer}' +
    '#touchPad .tp-fold{border-color:var(--cyan,#3ff2ff)}' +
    '#touchPad.tp-collapsed .tp-fold,#touchPad.tp-fab .tp-fold{background:rgba(63,242,255,.22);font-size:calc(var(--u)*15)}' +
    '#touchPad .tp-rotate{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);font-size:calc(var(--u)*22);font-weight:800;color:#fff;background:rgba(10,4,30,.85);' +
      'padding:calc(var(--u)*16) calc(var(--u)*22);border-radius:calc(var(--u)*18);pointer-events:none;text-align:center}' +
    /* phone play: keep the pad and the Pause key out of the notch / home-indicator areas, make the Pause key a real 44 px target */
    'html.ktv-phone #touchPad .tp-left{left:calc(var(--u)*18 + env(safe-area-inset-left,0px))} html.ktv-phone #touchPad .tp-right{right:calc(var(--u)*18 + env(safe-area-inset-right,0px))}' +
    'html.ktv-phone #touchPad .tp-cluster{bottom:calc(var(--u)*14 + env(safe-area-inset-bottom,0px))}' +
    'html.ktv-phone #touchPad .tp-corner{top:calc(var(--u)*6 + env(safe-area-inset-top,0px));left:calc(var(--u)*6 + env(safe-area-inset-left,0px))}' +
    'html.ktv-phone #touchPad .tp-pause{min-width:calc(var(--u)*44);min-height:calc(var(--u)*44);box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:0 calc(var(--u)*12)}' +
    'html.ktv-phone #touchPad .tp-fold{min-height:calc(var(--u)*34)}';
  (doc.head || doc.documentElement).appendChild(css);

  function watchPause() {   // phone: repaint the moment the pause menu opens / closes (the pad and the Pause key swap places), not on the next 500 ms tick
    var g = doc.getElementById('game'); if (!PHONE || !g || !win.MutationObserver) return;
    new win.MutationObserver(function () { paint(); }).observe(g, { attributes: true, attributeFilter: ['class'] });
  }
  function mount() { doc.body.appendChild(root); watchPause(); paint(true); if (visible()) ensureTimer(); win.addEventListener('resize', function () { built = ''; paint(true); }); win.addEventListener('orientationchange', function () { built = ''; paint(true); }); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount); else mount();

  win.KaraokeTouch = {
    active: function () { var m = mode(); return m !== 'off' && m !== 'collapsed'; },   // the gamepad is on screen (highway shows controller symbols)
    visible: visible, mode: mode,
    config: function () { return { show: cfg.show, size: cfg.size, collapsed: cfg.collapsed }; },
    set: function (c) { if (c && SHOW_NAME[c.show]) cfg.show = c.show; if (c && SIZES[c.size]) cfg.size = c.size; if (c && 'collapsed' in c) cfg.collapsed = !!c.collapsed; if (cfg.show !== 'auto') hiddenBy = ''; save(); built = ''; paint(true); return this.config(); },
    cycleShow: function () { var o = ['auto', 'on', 'off']; return this.set({ show: o[(o.indexOf(cfg.show) + 1) % 3] }); },
    cycleSize: function () { var o = ['s', 'm', 'l']; return this.set({ size: o[(o.indexOf(cfg.size) + 1) % 3] }); },
    SHOW_NAME: SHOW_NAME, SIZE_NAME: SIZE_NAME
  };
})(window);
