/* coolest.co/kba web shell for the TV app: START overlay (Design B: Start, phone-mic QR, leaderboard link), high-score moments. */
(function () {
  'use strict';
  var BASE = '/kba', ROOM = window.KTV_ROOM;
  var players = [], hsData = null, started = false;
  // --- see the TV socket's messages (player list + leaderboard results) without touching app.js ---
  var NativeWS = window.WebSocket;
  function WS(u, p) {
    var ws = p ? new NativeWS(u, p) : new NativeWS(u);
    if (/[?&]role=tv/.test(String(u))) window.KBA_TVWS = ws;   // online 1v1 sends the head-to-head strip to the phones through this socket
    ws.addEventListener('message', function (ev) {
      if (typeof ev.data !== 'string') return;
      if (ev.data.indexOf('"type":"phone"') > 0 || ev.data.indexOf('"type":"web-hs"') > 0) {
        try { var m = JSON.parse(ev.data); if (m.type === 'phone') { players = m.players || []; renderPlayers(); } else if (m.type === 'web-hs') showHs(m); } catch (e) {}
      }
    });
    return ws;
  }
  WS.prototype = NativeWS.prototype; WS.CONNECTING = 0; WS.OPEN = 1; WS.CLOSING = 2; WS.CLOSED = 3;
  window.WebSocket = WS;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var ov, qrBox, startBtn, lbBtn, phBtn, pl, focusIdx = 0, dev = 'desktop';
  // Layout follows html[data-device]: phone (the on-device game), desktop, tv. Same rules as the entry pages; ?device=phone|desktop|tv forces one (QA).
  function detect() {
    var de = document.documentElement, ua = navigator.userAgent || '', fm = /[?&]device=(phone|desktop|tv)\b/.exec(location.search);
    var tv = !!window.tizen || /Tizen|SMART-TV|SmartTV|WebOS|Web0S|NetCast|Tesla|CrKey|AppleTV|AFT[MST]|BRAVIA|VIZIO/i.test(ua);
    dev = fm ? fm[1] : tv ? 'tv' : de.classList.contains('ktv-phone') ? 'phone' : 'desktop';
    de.setAttribute('data-device', dev);
  }
  var SP = function (n, f) { return '<svg class="sp-i' + (f ? ' f' : '') + '" aria-hidden="true"><use href="#si-' + n + '"/></svg>'; };
  var SYMS = { play: '<path d="M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11.6-7.2a.8.8 0 0 0 0-1.4L8.7 4.1a.8.8 0 0 0-1.2.7z"/>', phone: '<rect x="6.5" y="2" width="11" height="20" rx="3"/><path d="M10.5 18.5h3"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8.5 22h7"/>', bars: '<path d="M5 21V11M12 21V4M19 21v-7"/>', beat: '<path d="M4.5 14v5M9.5 6v13M14.5 10v9M19.5 3.5v15.5" stroke-width="2.6"/>',
    duet: '<circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6"/>', note: '<path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
  function sprite() { var h = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'; for (var k in SYMS) h += '<symbol id="si-' + k + '" viewBox="0 0 24 24">' + SYMS[k] + '</symbol>'; return h + '</defs></svg>'; }
  function wave() { var h = '', n = 56; for (var i = 0; i < n; i++) { var e = Math.sin(Math.PI * (i + .5) / n); h += '<i style="--i:' + i + ';--h:' + (0.12 + 0.88 * Math.pow(e, 1.6) * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.7)))).toFixed(3) + '"></i>'; } return h; }
  function build() {
    detect();
    ov = el('div', 'sp ktv-start'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'COOLEST! Karaoke Beat Arcade');
    ov.innerHTML = sprite() +
      '<div class="sp-bg" aria-hidden="true"><div class="sp-floor"><i></i></div><div class="sp-sun"></div><div class="sp-wave">' + wave() + '</div><div class="sp-vig"></div></div>' +
      '<main class="sp-main"><div class="sp-row"><div class="sp-hero"><div class="sp-top">' +
      '<img class="sp-logo" src="' + BASE + '/web/m/logo.webp?v=coolest" width="720" height="331" alt="COOLEST! Karaoke Beat Arcade"><div class="sp-tag">Sing it. Hit it. Score it.</div>' +
      '<div class="sp-modes" role="radiogroup" aria-label="Play style">' +
      '<button type="button" role="radio" data-k="sing" class="on" aria-checked="true">' + SP('mic') + 'Sing</button>' +
      '<button type="button" role="radio" data-k="beat" aria-checked="false">' + SP('beat') + 'Beat</button>' +
      '<button type="button" role="radio" data-k="duet" aria-checked="false">' + SP('duet') + 'Duet</button>' +
      '<button type="button" role="radio" data-k="jam" aria-checked="false">' + SP('note') + 'Jam</button></div></div>' +
      '<div class="sp-panel"><div class="sp-acts"><button class="k-cta" id="ksGo" type="button">' + SP('play', 1) + '<span>' + (dev === 'phone' ? 'Play on this phone' : dev === 'tv' ? 'Start' : 'Start playing') + '</span></button>' +
      '<button class="k-btn" id="ksOn" type="button" style="display:none">' + SP('globe') + 'Play online 1v1</button>' +
      '<button class="k-btn" id="ksPh" type="button">' + SP('phone') + 'Use phone as mic / controller</button></div>' +
      '<p class="sp-hint ks-tip">Use the <span class="k-kbd">arrow keys</span> and <span class="k-kbd">OK</span></p></div></div>' +
      '<div class="ks-ov" id="ksOv"><div class="ks-card"><button class="k-btn ks-x" id="ksX" type="button" aria-label="Close">' + SP('x') + '</button><span class="k-label">Phone mic &amp; controller</span>' +
      '<div class="ks-qr" id="ksQr"><div class="ks-wait">Loading code\u2026</div></div><div class="ks-scan">Scan with your phone camera</div><div class="ks-players" id="ksPl"></div></div></div></div>' +
      '<footer class="sp-foot"><nav class="sp-links"><a class="k-link" id="ksLb" href="' + BASE + '/leaderboard">' + SP('bars') + 'Leaderboard</a><a class="k-link" id="ksLegal" href="' + BASE + '/about">Disclaimer</a></nav>' +
      '<p class="sp-legal">A private, non-commercial fan project for family and friends. Not for sale, no ads or fees.</p></footer></main>';
    document.body.appendChild(ov);
    qrBox = ov.querySelector('#ksQr'); startBtn = ov.querySelector('#ksGo'); lbBtn = ov.querySelector('#ksLb'); legal = ov.querySelector('#ksLegal'); pl = ov.querySelector('#ksPl'); phBtn = ov.querySelector('#ksPh');
    if (dev !== 'desktop') phBtn.style.display = 'none';   // TV shows the QR card inline; the phone is the screen itself
    if (dev === 'tv') ov.querySelector('.ks-tip').style.display = '';
    else ov.querySelector('.ks-tip').style.display = 'none';
    startBtn.onclick = start;
    phBtn.onclick = function () { qrOpen(true); };
    ov.querySelector('#ksX').onclick = function () { qrOpen(false); };
    onBtn = ov.querySelector('#ksOn'); onBtn.onclick = function () { start(); if (window.KBA_ON) KBA_ON.open(); };
    window.KBA_ONLINE_READY = function (on) { onBtn.style.display = on ? '' : 'none'; };
    if (window.KBA_ON && KBA_ON.enabled()) onBtn.style.display = '';
    bindModes();
    window.KBA_START_SHOW = function () { started = false; qrOpen(false); ov.style.display = ''; ov.classList.remove('gone'); startBtn.classList.remove('ready'); paintModes(); renderPlayers(); setFocus(0); };
    setFocus(0); if (dev !== 'phone') loadQr(); renderPlayers();
  }
  var legal, onBtn, qrIsOpen = false, modeBtns = [];
  var KINDS = ['sing', 'beat', 'duet', 'jam'];
  function kindOf() { var v = ''; try { v = localStorage.getItem('karaoke.play') || ''; } catch (e) {} if (v === 'both') v = 'duet-normal'; v = (v.split('-')[0] || 'sing'); return KINDS.indexOf(v) >= 0 ? v : 'sing'; }
  function diffOf() { var v = ''; try { v = localStorage.getItem('karaoke.play') || ''; } catch (e) {} var d = v.indexOf('-') > 0 ? v.split('-')[1] : 'normal'; return (d === 'easy' || d === 'hard') ? d : 'normal'; }
  function paintModes() {
    var k = kindOf();
    for (var i = 0; i < modeBtns.length; i++) { var on = modeBtns[i].getAttribute('data-k') === k; modeBtns[i].className = on ? 'on' : ''; modeBtns[i].setAttribute('aria-checked', on ? 'true' : 'false'); }
  }
  function setMode(kk) {
    if (KINDS.indexOf(kk) < 0) return;
    var v = (kk === 'beat' || kk === 'duet') ? kk + '-' + diffOf() : kk;
    try { localStorage.setItem('karaoke.play', v); } catch (e) {}
    if (window.KaraokeTVDebug && KaraokeTVDebug.play) try { KaraokeTVDebug.play(v); } catch (e) {}
    paintModes();
  }
  function bindModes() {
    var root = ov.querySelector('.sp-modes');
    modeBtns = root ? [].slice.call(root.querySelectorAll('[data-k]')) : [];
    if (root) root.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-k]') : null; if (b) { setMode(b.getAttribute('data-k')); if (b.focus) b.focus(); } });
    paintModes();
  }
  function modeShown() { return modeBtns.filter(shown); }
  function qrOpen(on) {
    qrIsOpen = !!on; var o = ov.querySelector('#ksOv'); o.classList.toggle('on', qrIsOpen);
    if (qrIsOpen) { var x = ov.querySelector('#ksX'); x.focus(); } else setFocus(focusEls().indexOf(phBtn) >= 0 ? focusEls().indexOf(phBtn) : 0);
  }
  function shown(e) { return e && e.style.display !== 'none' && e.getClientRects().length > 0; }
  function focusEls() { return [startBtn, onBtn, phBtn, lbBtn, legal].filter(shown); }
  function setFocus(i) { var els = focusEls(); if (!els.length) return; focusIdx = (i + els.length) % els.length; (els[focusIdx] || startBtn).focus(); }
  // The room relay can be unavailable (daily Durable Objects limit): say so under the QR instead of showing a code that cannot connect, and re-check every minute.
  var relayTimer = 0;
  function relayNote(state) {
    var sc = ov && ov.querySelector('.ks-scan'); if (!sc) return;
    if (!sc.getAttribute('data-orig')) sc.setAttribute('data-orig', sc.innerHTML);
    clearTimeout(relayTimer);
    if (state === 'quota' || state === 'down') {
      sc.innerHTML = state === 'quota' ? 'Phone join is full for today.<br>Back at 4 PM Pacific.' : 'Phone join is unavailable right now.';
      relayTimer = setTimeout(loadQr, 60000);
    } else sc.innerHTML = sc.getAttribute('data-orig');
  }
  function loadQr() {
    var x = new XMLHttpRequest(); x.open('GET', BASE + '/api/session?s=' + ROOM);
    x.onload = function () { try { var s = JSON.parse(x.responseText); qrBox.innerHTML = s.qrSvg; relayNote(s.relay); } catch (e) { qrBox.innerHTML = '<div class="ks-wait">Could not load the code.<br>Ask to try again.</div>'; } };
    x.onerror = function () { qrBox.innerHTML = '<div class="ks-wait">No internet?<br>Ask to try again.</div>'; setTimeout(loadQr, 4000); };
    x.send();
  }
  function renderPlayers() {
    if (!pl) return;
    pl.innerHTML = players.length ? players.map(function (p) { var c = /^#[0-9a-f]{3,8}$/i.test(String(p.color)) ? p.color : '#8b5cff'; return '<span class="k-chip" style="--c:' + c + '">' + SP(p.mic === 'live' ? 'mic' : 'phone') + esc(p.name) + '</span>'; }).join('') : '';
    if (started) return;
    startBtn.classList.toggle('ready', players.length > 0);
  }
  function start() {
    if (started) return; started = true;
    try { var AC = window.AudioContext || window.webkitAudioContext; if (AC) { var c = new AC(); c.resume(); var o = c.createOscillator(), g = c.createGain(); g.gain.value = 0; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.05); } } catch (e) {}
    try { var d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || function () {}).call(d); } catch (e) {}
    ov.classList.add('gone'); setTimeout(function () { ov.style.display = 'none'; }, 400);
    try { document.activeElement && document.activeElement.blur(); } catch (e) {}
  }
  // keys go to the START screen while it is up (capture phase, before app.js). Remote: arrows move, OK/Enter/Space press, Back closes the phone-QR card.
  window.addEventListener('keydown', function (e) {
    if (started) return;
    var k = e.keyCode;
    if (qrIsOpen) { if (k === 27 || k === 8 || k === 10009 || k === 461 || k === 13 || k === 32) qrOpen(false); e.preventDefault(); e.stopImmediatePropagation(); return; }
    var act = document.activeElement, modes = modeShown(), mi = modes.indexOf(act);
    if (mi >= 0) {
      if (k === 37 || k === 39) { var n = mi + (k === 39 ? 1 : -1); if (n >= 0 && n < modes.length) modes[n].focus(); }
      else if (k === 40) setFocus(0);
      else if (k === 13 || k === 32) setMode(act.getAttribute('data-k'));
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if ((k === 38 || k === 37) && (focusEls()[focusIdx] || startBtn) === startBtn && modes.length) {
      var on = ov.querySelector('.sp-modes [data-k].on') || modes[0]; if (on) on.focus();
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (k === 37 || k === 38) { setFocus(focusIdx - 1); } else if (k === 39 || k === 40) { setFocus(focusIdx + 1); }
    else if (k === 13 || k === 32) { (focusEls()[focusIdx] || startBtn).click(); }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  // --- high-score moment on the results screen ---
  var hs;
  function showHs(m) {
    if (window.KBA_RANK) return;   // v13.16: tv/rank.js shows the rank-up animation / nudge instead of this side card (it listens to the same message)
    if (!m.ok || !m.results) return;
    if (!hs) { hs = el('div', 'ktv-hs'); document.body.appendChild(hs); }
    var best = m.results.filter(function (r) { return r.songRecord; })[0], pb = m.results.filter(function (r) { return r.personalBest && !r.songRecord; })[0];
    var icon = { sing: '🎤', beat: '🥁', duet: '🎤🥁' }[m.kind] || '🎤';
    var head = best ? '<div class="hs-burst">🏆 NEW HIGH SCORE!</div><div class="hs-who">' + esc(best.name) + ' · ' + best.score + '</div>'
      : pb ? '<div class="hs-burst pb">⭐ Personal best!</div><div class="hs-who">' + esc(pb.name) + ' · ' + pb.score + '</div>'
      : '<div class="hs-burst small">' + icon + ' Top scores</div>';
    var rows = (m.top || []).map(function (t, i) { var me = m.results.some(function (r) { return r.name.toLowerCase() === String(t.name).toLowerCase(); }); return '<li class="' + (me ? 'me' : '') + '"><b>' + (i + 1) + '</b><span>' + esc(t.name) + '</span><i>' + t.score + '</i></li>'; }).join('');
    hs.innerHTML = head + '<div class="hs-song">' + icon + ' ' + esc(m.title || '') + '</div><ol>' + rows + '</ol>';
    hs.className = 'ktv-hs on' + (best ? ' record' : '');
    if (best || pb) { try { var u = new SpeechSynthesisUtterance(best ? 'New high score!' : 'Personal best!'); speechSynthesis.speak(u); } catch (e) {} }
  }
  setInterval(function () { var r = document.getElementById('results'); if (hs && r && !r.classList.contains('active')) hs.className = 'ktv-hs'; }, 500);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
