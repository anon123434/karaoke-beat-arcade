/* v13.18.7 PHONE MIC -- phone play only (html.ktv-phone). Loaded by app.js when window.KTV_PHONE; TVs and computers never request it.
 *
 * "Enable mic" on a phone with no TV or computer: getUserMedia on a user tap (iOS Safari needs the gesture; the AudioContext is resumed in the same tap),
 * then the SAME pitch pipeline the separate phone-mic page uses (band-pass -> decimate x2 -> YIN, shared/yin.js) runs in this page and feeds the SAME
 * scorer the TV uses (app.js onPitch -> KaraokeScoring.LiveScorer), so score / combo / accuracy / lane trace behave as on the TV.
 *
 * Playing out of the phone's own speaker (what we do about it):
 *   - echoCancellation ON (speaker mode), noiseSuppression OFF and autoGainControl OFF (both flatten sustained, pitched singing);
 *   - the backing track is ducked to 50 % and the guide vocal is muted while the mic is live (app.js applyMicMix; the saved Guide choice is untouched);
 *   - a bleed gate: a "speaker check" blip at enable-time measures how loudly the phone's speaker leaks into its mic (after echo cancellation), and during the
 *     song a pitch frame only counts when the mic is clearly louder than that leak of what is playing right now (analyser on the engine's master output);
 *   - headphones mode (toggle; auto-suggested when the mic/output label looks like AirPods / a headset) turns the duck and the gate off.
 * Room phones keep working untouched: when a room phone's mic is live, this mic stands down (app.js onLocalPitch).
 */
(function () {
  'use strict';
  var H = window.KTVMicHost; if (!H || !window.KTV_PHONE || window.KTVMic) return;
  var doc = document, $ = function (id) { return doc.getElementById(id); };
  var HP_KEY = 'karaoke.phoneMic.hp';
  var S = { state: 'off', hp: false, hpAuto: false, why: '', level: 0, hz: 0, midi: null, cal: 'idle', leak: 0.15, bleed: 0, scored: 0, frames: 0, sr: 0, aec: null, label: '', err: '' };
  var ctx = null, ownCtx = false, tapIn = null, stream = null, track = null, nodes = [], proc = null, an = null, pbBuf = null, pbHist = [], uiT = 0, calc = null, tipShown = false;
  var NAMES = ['C', 'C\u266f', 'D', 'D\u266f', 'E', 'F', 'F\u266f', 'G', 'G\u266f', 'A', 'A\u266f', 'B'];

  // ---------- words the player sees ----------
  var WORDS = {   // state -> [button title, button sub, chip title, chip sub]
    off:         ['Enable mic', 'sing & get scored', 'Enable mic', 'tap to be scored'],
    requesting:  ['Allow the mic\u2026', 'tap Allow in the prompt', 'Allow the mic\u2026', 'tap Allow in the prompt'],
    live:        ['Mic on', 'tap to turn off', 'Mic on', ''],
    denied:      ['Mic blocked', 'tap for how to fix it', 'Mic blocked', 'tap for how to fix it'],
    insecure:    ['Needs https', 'open coolest.co/kba', 'Needs https', 'open coolest.co/kba'],
    unavailable: ['No mic here', 'try Safari or Chrome', 'No mic here', 'try Safari or Chrome'],
    busy:        ['Mic in use', 'close the other app', 'Mic in use', 'close the other app'],
    nodevice:    ['No mic found', 'check the phone\u2019s mic', 'No mic found', 'check the phone\u2019s mic'],
    error:       ['Mic error', 'tap to try again', 'Mic error', 'tap to try again']
  };
  var HELP = {
    denied: 'The microphone is blocked for this page. iPhone: tap \u201caA\u201d in the address bar \u2192 Website Settings \u2192 Microphone \u2192 Allow, then tap Enable mic again. Android: tap the lock icon \u2192 Permissions \u2192 Microphone \u2192 Allow.',
    insecure: 'The microphone only works on a secure page (https). Open coolest.co/kba in Safari or Chrome (not an in-app browser or a plain http link).',
    unavailable: 'This browser can\u2019t use the microphone (some in-app browsers block it). Open coolest.co/kba in Safari (iPhone) or Chrome (Android).',
    busy: 'Another app is using the microphone. Close it (a call, a recorder, another browser tab) and tap Enable mic again.',
    nodevice: 'No microphone was found on this phone. Check that nothing is blocking it, then tap Enable mic again.',
    error: 'The microphone couldn\u2019t start. Tap Enable mic to try again.'
  };
  var FAIL = { denied: 1, insecure: 1, unavailable: 1, busy: 1, nodevice: 1, error: 1 };
  var TIP = 'Headphones recommended';

  function hpPref() { try { var v = localStorage.getItem(HP_KEY); return v === '1' ? true : v === '0' ? false : null; } catch (e) { return null; } }
  function setState(st, why) { S.state = st; S.why = why || ''; render(); }

  // ---------- UI (built here so TVs and computers never get these elements) ----------
  function ic(n) { return window.KIcon ? KIcon.svg(n) : ''; }
  function build() {
    var row = $('homeRow');
    if (row && !$('micBtn')) {
      var b = doc.createElement('div'); b.id = 'micBtn'; b.className = 'hbtn mic-btn off'; b.setAttribute('data-act', 'mic');
      b.innerHTML = '<span class="mic-ico">' + ic('mic') + '</span><span class="hb-txt"><b id="micBtnT"></b><small id="micBtnS"></small></span>';
      row.insertBefore(b, row.firstChild);
    }
    var pm = $('pauseMenu') && $('pauseMenu').querySelector('.pm-box');
    if (pm && !$('pmMic')) {
      var g = pm.querySelector('.pm-item[data-act="guide"]'), a = doc.createElement('div'), c = doc.createElement('div');
      a.className = 'pm-item'; a.setAttribute('data-act', 'mic'); a.innerHTML = ic('mic') + ' Mic: <span id="pmMic">Off</span>';
      c.className = 'pm-item'; c.setAttribute('data-act', 'hp'); c.innerHTML = ic('headphones') + ' Headphones: <span id="pmHp">Off</span>';
      pm.insertBefore(a, g ? g.nextSibling : null); pm.insertBefore(c, a.nextSibling); pm.classList.add('has-mic');
    }
    var game = $('game');
    if (game && !$('micChip')) {
      var ch = doc.createElement('div'); ch.id = 'micChip'; ch.className = 'mic-chip off'; ch.setAttribute('role', 'button'); ch.setAttribute('aria-label', 'Phone microphone');
      ch.innerHTML = '<div class="mc-row"><span class="mc-ico">' + ic('mic') + '</span><span class="mc-txt"><b id="mcT"></b><small id="mcS"></small></span><span class="mc-lvl" id="mcLvlBox"><i id="mcLvl"></i></span><span class="mc-note" id="mcNote">\u2013</span></div><div class="mc-tip" id="mcTip"></div>';
      game.appendChild(ch);
    }
    render();
  }
  var last = {};
  function put(id, prop, v) { var k = id + prop; if (last[k] === v) return; last[k] = v; var e = $(id); if (!e) return; if (prop === 'text') e.textContent = v; else if (prop === 'cls') e.className = v; else e.style[prop] = v; }
  function cls(base, st) { return base + (st === 'live' ? ' live' : FAIL[st] ? ' bad' : st === 'requesting' ? ' req' : ' off'); }
  function render() {
    var w = WORDS[S.state] || WORDS.error, live = S.state === 'live';
    var sub = w[1];
    if (live) sub = S.cal === 'running' ? 'checking the speaker\u2026' : S.hp ? 'headphones \u00b7 tap to turn off' : 'speaker mode \u00b7 tap to turn off';
    put('micBtn', 'cls', cls('hbtn mic-btn', S.state)); put('micBtnT', 'text', w[0]); put('micBtnS', 'text', sub);
    put('micChip', 'cls', cls('mic-chip', S.state)); put('mcT', 'text', w[2]); put('mcS', 'text', live ? '' : w[3]);
    put('mcTip', 'text', live && !S.hp ? TIP : FAIL[S.state] && HELP[S.state] ? HELP[S.state].split('. ')[0] + '.' : '');
    put('pmMic', 'text', live ? (S.hp ? 'On \u00b7 headphones' : 'On \u00b7 speaker') : S.state === 'requesting' ? 'Allowing\u2026' : FAIL[S.state] ? 'Blocked \u2014 tap to retry' : 'Off');
    put('pmHp', 'text', S.hp ? 'On' : 'Off');
    hud();
  }
  function hud() {
    var h = $('hudPhone'); if (!h || H.remoteLive() || (S.state === 'off' && H.roomPhone())) return;
    var t, c;
    if (S.state === 'live') { t = 'Phone mic live \u00b7 ' + (S.hp ? 'headphones' : 'speaker mode'); c = 'hud-sub ok'; }
    else if (S.state === 'requesting') { t = 'Allow the mic\u2026'; c = 'hud-sub'; }
    else if (FAIL[S.state]) { t = (WORDS[S.state] || WORDS.error)[2] + ' \u2014 tap the mic to fix'; c = 'hud-sub bad'; }
    else { t = 'Mic off \u2014 tap Enable mic to be scored'; c = 'hud-sub bad'; }
    if (h.textContent !== t) h.textContent = t; if (h.className !== c) h.className = c;
  }
  function ui() {   // live meter + pitch readout, ~15 fps, only while the mic runs
    var lv = Math.max(0, Math.min(1, Math.sqrt(S.level / 0.12)));
    put('mcLvl', 'transform', 'scaleX(' + lv.toFixed(2) + ')');
    var tx = '\u2013';
    if (S.hz > 0) { var m = Math.round(69 + 12 * Math.log(S.hz / 440) / Math.LN2); tx = NAMES[(m % 12 + 12) % 12] + (Math.floor(m / 12) - 1) + ' \u00b7 ' + Math.round(S.hz) + ' Hz'; }
    put('mcNote', 'text', tx);
    put('mcNote', 'color', S.hz > 0 ? '#ffe9a8' : '');
  }

  // ---------- start / stop ----------
  function fail(st) { setState(st); if (HELP[st]) H.toast(HELP[st], 12000); }
  function enable() {
    if (S.state === 'live' || S.state === 'requesting') return;
    var nav = navigator;
    if (!window.isSecureContext) return fail('insecure');
    if (!nav.mediaDevices || !nav.mediaDevices.getUserMedia) return fail('unavailable');
    var AC = window.AudioContext || window.webkitAudioContext;
    ctx = H.audio && H.audio.ctx;
    if (!ctx) { if (!AC) return fail('unavailable'); ctx = new AC(); ownCtx = true; }
    try { var rp = ctx.resume && ctx.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e) {}   // same tap as getUserMedia (iOS)
    var pref = hpPref(); S.hp = pref === true; S.hpAuto = false;
    setState('requesting');
    var c = { audio: { echoCancellation: !S.hp, noiseSuppression: false, autoGainControl: false, channelCount: 1 } };
    var p; try { p = nav.mediaDevices.getUserMedia(c); } catch (e) { return fail('error'); }
    p.then(onStream, onErr);
  }
  function onErr(err) {
    var n = err && err.name || '';
    S.err = n + (err && err.message ? ': ' + err.message : '');
    if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') fail('denied');
    else if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') fail('nodevice');
    else if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') fail('busy');
    else fail('error');
    if (ownCtx && ctx) { try { ctx.close(); } catch (e) {} ctx = null; ownCtx = false; }
  }
  function onStream(st) {
    stream = st; track = st.getAudioTracks()[0];
    if (!track) { teardown(); return fail('nodevice'); }
    var set = track.getSettings ? track.getSettings() : {};
    S.aec = set.echoCancellation != null ? set.echoCancellation : null; S.label = track.label || '';
    track.onended = function () { if (S.state === 'live') { teardown(); fail('busy'); } };
    if (S.hpAuto === false && hpPref() === null && /airpod|head(set|phone)|earbud|buds|bluetooth|wired|usb/i.test(S.label)) { S.hp = true; S.hpAuto = true; }
    try { startGraph(set); } catch (e) { S.err = String(e && e.message || e); teardown(); return fail('error'); }
    S.bleed = 0; S.scored = 0; S.frames = 0; tipShown = false;
    setState('live');
    H.setLive(true, S.hp);
    clearInterval(uiT); uiT = setInterval(ui, 66);
    if (!S.hp) { var gi = H.gameInfo(); if (!gi.playing) calibrate(); else S.cal = 'skipped'; }
    if (!S.hp && !tipShown) { tipShown = true; H.homeToast('Headphones recommended \u2014 on the speaker we lower the music and mute the guide vocal so your voice is what scores.', 9000); }
    else H.homeToast('Mic on \u2014 pick a song and sing!', 3500);
  }
  function startGraph(set) {
    var HOP = 512, WIN = 1024, DEC = ctx.sampleRate > 60000 ? 4 : 2;
    var hopDec = HOP / DEC, dsr = ctx.sampleRate / DEC, ring = new Float32Array(WIN);
    S.sr = ctx.sampleRate;
    var src = ctx.createMediaStreamSource(stream);
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 65;   // same band-limit as the room-phone mic page
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    proc = ctx.createScriptProcessor(HOP, 1, 1);
    var mute = ctx.createGain(); mute.gain.value = 0;   // iOS only runs a processor that is connected to the output
    src.connect(hp); hp.connect(lp); lp.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
    nodes = [src, hp, lp, proc, mute];
    // playback tap (band-limited the same way as the mic path) so the bleed gate compares like with like
    an = null; pbHist = [];
    if (H.audio && H.audio.master && H.audio.ctx === ctx) {
      var php = ctx.createBiquadFilter(); php.type = 'highpass'; php.frequency.value = 65;
      var plp = ctx.createBiquadFilter(); plp.type = 'lowpass'; plp.frequency.value = 1400;
      an = ctx.createAnalyser(); an.fftSize = 1024; pbBuf = new Float32Array(an.fftSize);
      H.audio.master.connect(php); tapIn = php; php.connect(plp); plp.connect(an); nodes.push(php, plp, an);
    }
    var inLat = set && set.latency > 0 ? set.latency * 1000 : 30;
    var latMs = (WIN / 2) / dsr * 1000 + HOP / ctx.sampleRate * 1000 + (ctx.baseLatency || 0) * 1000 + inLat;   // voice -> frame: window centre + buffer + device
    var tracker = new KaraokeYin.Tracker({ gateRatio: 2.5 });
    proc.onaudioprocess = function (e) {
      var input = e.inputBuffer.getChannelData(0);
      ring.copyWithin(0, hopDec);
      for (var i = 0, j = WIN - hopDec; i < hopDec; i++, j++) { var s = 0; for (var q = 0; q < DEC; q++) s += input[DEC * i + q]; ring[j] = s / DEC; }
      var r = KaraokeYin.detect(ring, dsr, { minRms: 0.004 });
      var f = tracker.push(r);
      S.level = r.rms; S.frames++;
      // what the speaker is playing right now (max over ~130 ms: output -> air -> mic delay)
      var pbMax = 0;
      if (an) { an.getFloatTimeDomainData(pbBuf); var ss = 0; for (var k = 0; k < pbBuf.length; k++) ss += pbBuf[k] * pbBuf[k]; pbHist.push(Math.sqrt(ss / pbBuf.length)); if (pbHist.length > 12) pbHist.shift(); for (k = 0; k < pbHist.length; k++) if (pbHist[k] > pbMax) pbMax = pbHist[k]; }
      if (calc) { calc.frame(r.rms, pbMax); S.hz = 0; return; }
      var gate = S.hp ? 0 : S.leak * pbMax * 1.6;   // bleed gate: the mic must be clearly louder than the speaker's leak of what is playing
      if (f > 0 && r.rms < gate) { f = 0; S.bleed++; }
      else if (f <= 0 && !S.hp && pbMax > 0.01) { var ratio = r.rms / pbMax; if (ratio < S.leak) S.leak = S.leak * 0.97 + ratio * 0.03; }   // learn a lower leak from quiet gaps; never higher
      S.hz = f > 0 ? f : 0;
      if (f > 0) S.scored++;
      H.pitch(f, r.clarity, latMs);
    };
  }
  // ---------- "speaker check": a soft blip, mic level before vs during it => how much the speaker leaks into the mic ----------
  function calibrate() {
    if (!an || !ctx || ctx.state !== 'running') { S.cal = 'skipped'; return; }
    S.cal = 'running'; render();
    var base = [], burst = [], pb = [], t0 = performance.now(), osc = [], g = ctx.createGain(), done = false;
    // 0-450 ms: let the mic filters, the pitch ring and the echo canceller settle; 450-800 ms: quiet baseline; blip from 850 ms; read 1050-1500 ms
    calc = { frame: function (mic, p) { var t = performance.now() - t0; if (t > 450 && t < 800) base.push(mic); else if (t > 1050 && t < 1500) { burst.push(mic); pb.push(p); } } };
    g.gain.value = 0; g.connect(H.audio.master);
    [220, 330, 440, 660, 880].forEach(function (f) { var o = ctx.createOscillator(); o.frequency.value = f; var og = ctx.createGain(); og.gain.value = 0.04; o.connect(og); og.connect(g); osc.push(o); });
    function finish() {
      if (done) return; done = true; calc = null;
      try { osc.forEach(function (o) { o.stop(); }); g.disconnect(); } catch (e) {}
      var avg = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
      var mb = avg(base), mt = avg(burst), pp = avg(pb);
      S.leak = pp > 0.003 ? Math.max(0, Math.min(0.6, (mt - mb) / pp)) : 0.15;
      S.cal = 'done'; S.calInfo = { base: +mb.toFixed(4), burst: +mt.toFixed(4), pb: +pp.toFixed(4) }; render();
      if (S.leak > 0.45) H.toast('The speaker is leaking into the mic. Headphones or a lower volume will score better.', 6000);
    }
    var tn = ctx.currentTime;
    osc.forEach(function (o) { o.start(tn + 0.85); o.stop(tn + 1.65); });
    g.gain.setValueAtTime(0, tn + 0.85); g.gain.linearRampToValueAtTime(1, tn + 0.92); g.gain.setValueAtTime(1, tn + 1.5); g.gain.linearRampToValueAtTime(0, tn + 1.6);
    setTimeout(finish, 1700);
  }
  function teardown() {
    clearInterval(uiT); calc = null;
    try { if (proc) proc.onaudioprocess = null; } catch (e) {}
    nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    try { if (tapIn && H.audio && H.audio.master) H.audio.master.disconnect(tapIn); } catch (e) {}
    nodes = []; proc = null; an = null; tapIn = null;
    if (stream) { try { stream.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); } catch (e) {} }
    stream = null; track = null; S.level = 0; S.hz = 0;
    if (ownCtx && ctx) { try { ctx.close(); } catch (e) {} ctx = null; ownCtx = false; }
    H.setLive(false, S.hp); ui();
  }
  function disable() { if (S.state === 'live') { teardown(); setState('off'); H.toast('Mic off \u2014 Sing plays without a score.', 3000); } else if (S.state !== 'requesting') setState('off'); }
  function toggle(fromHome) { if (S.state === 'live') disable(); else if (S.state === 'requesting') return; else enable(); }
  function toggleHp() {
    S.hp = !S.hp; S.hpAuto = false; try { localStorage.setItem(HP_KEY, S.hp ? '1' : '0'); } catch (e) {}
    try { if (track && track.applyConstraints) track.applyConstraints({ echoCancellation: !S.hp, noiseSuppression: false, autoGainControl: false }).catch(function () {}); } catch (e) {}
    if (S.state === 'live') { H.setLive(true, S.hp); if (!S.hp && S.cal !== 'done' && !H.gameInfo().playing) calibrate(); }
    H.toast(S.hp ? 'Headphones: the music plays at full volume and the guide vocal is back to your setting.' : 'Speaker mode: the music is lowered and the guide vocal is muted so your voice scores.', 4500);
    render();
  }
  function chipTap() {
    if (S.state === 'live') { H.toast('Mic is on. Open the pause menu for the mic and headphones switches.', 2500); return; }
    if (FAIL[S.state] && HELP[S.state]) H.toast(HELP[S.state], 12000);
    enable();
  }
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden && S.state === 'live' && ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} } });

  window.KTVMic = { state: function () { return S.state; }, info: function () { var o = {}; for (var k in S) o[k] = S[k]; o.words = WORDS[S.state]; return o; }, enable: enable, disable: disable, toggle: toggle, toggleHp: toggleHp, chipTap: chipTap, hud: hud, help: function (s) { return HELP[s || S.state] || ''; } };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', build); else build();
})();
