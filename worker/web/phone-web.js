/* coolest.co/kba phone: name gate, then mic; after a song, a shareable results card. */
(function () {
  'use strict';
  var BASE = '/kba';
  var FUN = ['Disco Llama', 'Captain Banana', 'Rockin Robin', 'Pop Star Pug', 'Mic Drop', 'Funky Monkey', 'Sparkle Shark', 'Groovy Grandma', 'DJ Pancake', 'Lil Taco', 'Banjo Bear', 'Jazz Hands', 'Super Nova', 'Bubble Pop', 'Elvis Penguin', 'Karaoke Kitty'];
  var saved = ''; try { saved = localStorage.getItem('karaoke.name') || ''; } catch (e) {}
  var mySlot = 0, myName = saved, lastCard = null, lastHs = null, ov = null;

  var NativeWS = window.WebSocket;
  function WS(u, p) {
    var ws = p ? new NativeWS(u, p) : new NativeWS(u);
    ws.addEventListener('message', function (ev) {
      if (typeof ev.data !== 'string') return;
      if (ev.data.indexOf('"type":"hello"') > 0 || ev.data.indexOf('"type":"state"') > 0 || ev.data.indexOf('"web-hs"') > 0 || ev.data.indexOf('"type":"online"') > 0) {
        try {
          var m = JSON.parse(ev.data);
          if (m.type === 'hello' && m.slot) mySlot = m.slot;
          else if (m.type === 'state') onState(m);
          else if (m.type === 'web-hs') onHs(m);
          else if (m.type === 'online') onOnline(m);
        } catch (e) {}
      }
    });
    return ws;
  }
  WS.prototype = NativeWS.prototype; WS.CONNECTING = 0; WS.OPEN = 1; WS.CLOSING = 2; WS.CLOSED = 3; window.WebSocket = WS;

  // online 1v1: you vs opponent strip at the top of the phone while the song plays
  var vs = null;
  function onOnline(m) {
    if (!m.on) { if (vs && vs.style.display !== 'none') { vs.style.display = 'none'; document.body.style.paddingTop = ''; } return; }
    if (!vs) { vs = document.createElement('div'); vs.id = 'kbaVs'; vs.style.cssText = 'position:fixed;left:10px;right:10px;top:8px;z-index:50;display:flex;flex-direction:column;gap:6px;font:700 14px system-ui,sans-serif;color:#fff;pointer-events:none'; document.body.appendChild(vs); }
    function row(p, c, you) { var s = Math.max(0, Math.min(100, +p.score || 0)); return '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:14px;background:rgba(18,7,44,.88);border:1px solid ' + c + '"><img src="' + BASE + '/tv/img/av' + ((p.av | 0) % 8) + '.webp" style="width:30px;height:30px;border-radius:50%;border:2px solid ' + c + '"><div style="flex:1;min-width:0"><div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (you ? 'You' : esc(p.name)) + '</div><div style="height:7px;border-radius:4px;background:#ffffff22;margin-top:3px"><div style="height:100%;width:' + s + '%;border-radius:4px;background:' + c + '"></div></div></div><b style="font-size:20px;color:' + c + '">' + s + '</b></div>'; }
    vs.innerHTML = row(m.me || {}, '#ff3fa4', true) + row(m.opp || {}, '#3ff2ff', false); vs.style.display = 'flex'; document.body.style.paddingTop = '112px';
  }
  function onState(m) {
    if (m.state === 'results') {
      var card = pickCard(m.cards);
      if (card) showCard(card, lastHs && lastHs.song === card.song ? lastHs : null);
    } else if (m.state === 'playing' || m.state === 'home' || m.state === 'tv-offline') {
      hideCard(); lastHs = null; lastCard = null;
    }
  }
  function pickCard(cards) {
    if (!cards || !cards.length) return null;
    var n = (myName || localStorage.getItem('karaoke.name') || '').toLowerCase();
    var hit = cards.filter(function (c) { return mySlot && c.slot === mySlot; })[0]
      || cards.filter(function (c) { return n && String(c.name || '').toLowerCase() === n; })[0];
    return hit || null;   // real scores only: don't show someone else's card
  }
  function onHs(m) {
    if (!m.ok || !m.results) return;
    lastHs = m;
    if (lastCard && lastCard.song === m.song) {
      var me = m.results.filter(function (x) { return String(x.name).toLowerCase() === String(lastCard.name).toLowerCase(); })[0];
      if (me) { lastCard._hs = me; renderCard(lastCard); }
    }
    var t = document.getElementById('turn');
    if (t && lastCard && lastCard._hs) {
      var r = lastCard._hs;
      t.textContent = r.songRecord ? '🏆 NEW WORLD #1! ' + r.score : r.personalBest ? '⭐ Personal best! ' + r.score + (r.pos ? ' · #' + r.pos + ' worldwide' : '') : (r.up ? '🎯 #' + r.up.rank + ' to beat: ' + r.up.score + ' pts' : r.pos === 1 ? '👑 You hold #1' : '');
    }
  }

  function showCard(card, hs) {
    lastCard = card;
    if (hs && hs.results) {
      var me = hs.results.filter(function (x) { return String(x.name).toLowerCase() === String(card.name).toLowerCase(); })[0];
      if (me) card._hs = me;
    }
    document.documentElement.classList.add('pr-on');
    document.body.classList.add('pr-on');
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'pr'; ov.setAttribute('role', 'dialog');
      ov.innerHTML = '<div class="pr-stage" id="prStage"></div><div class="pr-actions"><div class="pr-honors" id="prHonors"></div><div class="pr-url">coolest.co/kba</div></div>';
      document.body.appendChild(ov);
    }
    ov.style.display = 'flex';
    renderCard(card);
  }
  function hideCard() {
    document.documentElement.classList.remove('pr-on');
    document.body.classList.remove('pr-on');
    if (ov) ov.style.display = 'none';
  }
  function pct(v) { return v == null ? '—' : v + '%'; }
  function place(c) {
    if (c.won) return '<div class="pr-place win">👑 1st PLACE</div>';
    if (c.rank && (c.rank > 1 || (c.rank === 1 && !c.won))) return '<div class="pr-place">#' + c.rank + '</div>';
    return '';
  }
  function badge(c) {
    if (!c._hs) return '';
    if (c._hs.songRecord) return '<div class="pr-badge rec">🏆 NEW HIGH SCORE</div>';
    if (c._hs.personalBest) return '<div class="pr-badge pb">⭐ Personal best</div>';
    return '';
  }
  function avUrl(c) { return c.av ? (c.av.indexOf('/') === 0 ? c.av : BASE + '/tv/' + c.av) : BASE + '/tv/img/av0.webp'; }
  // Cover art must be same-origin on the phone. The TV pack often sends a LAN
  // http://192.168…/songs/…/art.webp URL, which mixed-content blocks on https://coolest.co.
  function artUrl(c) {
    if (c && c.song) return BASE + '/songs/' + c.song + '/art.webp';
    var art = c && c.art;
    if (!art) return '';
    if (art.charAt(0) === '/') return art;
    try { if (/^https?:/i.test(art) && new URL(art, location.href).origin === location.origin) return art; } catch (e) {}
    return '';
  }
  function hideArt(img) {
    img.onerror = null; img.classList.add('off');
    if (img.parentNode) img.parentNode.classList.add('no-art');
  }
  function renderCard(c) {
    lastCard = c;
    var stars = '';
    for (var i = 1; i <= 5; i++) stars += '<i class="' + (i <= c.stars ? 'on' : '') + '">★</i>';
    var art = artUrl(c);
    var artHtml = art
      ? '<img class="pr-art" src="' + art + '" alt="" onerror="window.KTV_HIDE_ART && KTV_HIDE_ART(this)">'
      : '';
    ov.querySelector('#prStage').innerHTML =
      '<img class="pr-logo" src="' + BASE + '/web/m/logo.webp" alt="COOLEST! Karaoke Beat Arcade">' +
      '<div class="pr-player"><img class="pr-av" src="' + avUrl(c) + '" alt=""><div class="pr-name">' + esc(c.name) + '</div></div>' +
      '<div class="pr-song' + (art ? '' : ' no-art') + '">' + artHtml + '<div><b>' + esc(c.title || '') + '</b><span>' + esc(c.artist || '') + '</span></div></div>' +
      '<div class="pr-score">' + c.score + '</div>' +
      '<div class="pr-grade-row"><div class="pr-stars">' + stars + '</div><div class="pr-grade g' + c.grade + '">' + c.grade + '</div></div>' +
      place(c) +
      '<div class="pr-stats"><div><small>Pitch</small><b>' + pct(c.pitch) + '</b></div><div><small>Rhythm</small><b>' + pct(c.rhythm) + '</b></div><div><small>Max combo</small><b>' + (c.combo != null ? c.combo + 'x' : '—') + '</b></div></div>';
    var honors = ov.querySelector('#prHonors');
    if (honors) honors.innerHTML = badge(c);
  }
  window.KTV_HIDE_ART = hideArt;
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }

  window.KTV_SHOW_CARD = showCard; // used by the live walkthrough to screenshot a finished song

  function go() {
    if (window.KTV_RESULTS_PREVIEW) return;
    var gate = document.createElement('div'); gate.className = 'kj';
    gate.innerHTML = '<img class="kj-logo" src="' + BASE + '/web/m/logo.webp" alt="COOLEST! Karaoke Beat Arcade"><div class="kj-q">What\u2019s your name?</div>' +
      '<input id="kjName" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" placeholder="Your name">' +
      '<button id="kjFun" class="kj-fun">🎲 Fun name</button><button id="kjGo" class="kj-go">I\u2019m ready! ▶</button><div id="kjMsg" class="kj-msg"></div>';
    document.body.appendChild(gate);
    var inp = gate.querySelector('#kjName'); inp.value = saved;
    gate.querySelector('#kjFun').onclick = function () { var n; do { n = FUN[Math.floor(Math.random() * FUN.length)]; } while (n === inp.value && FUN.length > 1); inp.value = n; };
    inp.addEventListener('keydown', function (e) { if (e.keyCode === 13) ready(); });
    gate.querySelector('#kjGo').onclick = ready;
    function ready() {
      var n = inp.value.replace(/[^\p{L}\p{N} ._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
      if (!n) { gate.querySelector('#kjMsg').textContent = '👆 Type a name or tap 🎲'; inp.focus(); return; }
      try { localStorage.setItem('karaoke.name', n); } catch (e) {}
      myName = n;
      var pn = document.getElementById('pName'); if (pn) pn.value = n;
      window.KTV_NAME_READY = true; if (window.KTV_PHONE_CONNECT) window.KTV_PHONE_CONNECT();
      document.body.classList.add('kj-done'); gate.remove();
      var mic = document.getElementById('mic'); if (mic) mic.click();
    }
    document.body.classList.add('ktv-simple');
    var bar = document.createElement('div'); bar.className = 'kj-bar';
    bar.innerHTML = '<button data-t="find">🔎 Find a song</button><button data-t="gear" aria-label="Settings">⚙️</button>';
    bar.onclick = function (e) { var t = e.target.getAttribute('data-t'); if (t) document.body.classList.toggle('show-' + t); };
    var main = document.querySelector('main'); if (main) main.insertBefore(bar, main.children[1] || null);
    var s = document.createElement('script'); s.src = BASE + '/phone/phone.js'; document.body.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
