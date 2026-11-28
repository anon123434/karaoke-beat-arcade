/* KBA neon line icons (v13.18.8): inline SVG, thin strokes in currentColor + a soft glow, so they look the same on iOS, desktop and Tizen
 * (no emoji, no font glyphs). Markup: <i class="ic" data-ic="mic"></i> is swapped for the <svg> by KIcon.hydrate(); scripts call KIcon.svg('mic').
 * Colour comes from the surrounding text colour; add .ic-cy / .ic-pk / .ic-pu for the cyan / pink / purple neon accents. ES5 (Tizen). */
(function (win) {
  'use strict';
  var P = {   // 24 x 24 grid
    pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="2.4"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    note: '<circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/><path d="M9 17.5V6.5l10-2.5v11.5"/>',
    notes: '<path d="M5 9v6M9 6v12M13 8.5v7M17 5v14M21 10v4"/>',
    qr: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.2"/><path d="M14 14h3v3M20.5 14v.01M14 20.5h3M20.5 17.5v3"/>',
    rumble: '<rect x="8" y="4.5" width="8" height="15" rx="2.2"/><path d="M4.5 9v6M2 11v2M19.5 9v6M22 11v2"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 1.8M9.5 2.5h5"/>',
    restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4.5H9"/>',
    quit: '<path d="M5 14.5l7-8 7 8zM5 19h14"/>',
    fps: '<path d="M4 17.5a8 8 0 1 1 16 0M12 17.5l4-5M7 12.5v.01M12 8.5v.01M17 12.5v.01"/>',
    keys: '<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><path d="M6 10v.01M9.5 10v.01M13 10v.01M16.5 10v.01M7 14h10"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
    phones: '<path d="M4 10v4M20 10v4"/><rect x="8" y="3.5" width="8" height="17" rx="2.2"/><path d="M11 17.5h2"/>',
    headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.6"/><rect x="16.5" y="14" width="4" height="6" rx="1.6"/>',
    speaker: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>',
    gamepad: '<path d="M7.5 8h9a4.5 4.5 0 0 1 4.4 5.4l-.6 3.2a2.4 2.4 0 0 1-4 1.3L14.5 16h-5l-2.3 1.9a2.4 2.4 0 0 1-4-1.3l-.6-3.2A4.5 4.5 0 0 1 7.5 8z"/><path d="M8 10.8v3.2M6.4 12.4h3.2M15.5 11.4v.01M17.6 13.4v.01"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5"/>',
    versus: '<path d="M6 18L18 6M15 6h3v3M18 18L6 6M9 6H6v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    drum: '<ellipse cx="12" cy="10" rx="8" ry="3"/><path d="M4 10v6.5c0 1.7 3.6 3 8 3s8-1.3 8-3V10M7.5 3.5l4 5.5M16.5 3.5l-4 5.5"/>',
    duet: '<circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="8" r="3"/><path d="M3 19c.5-3.2 2.8-5 5.5-5s5 1.8 5.5 5M13 14.3c.9-.3 1.6-.3 2.5-.3 2.7 0 5 1.8 5.5 5"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/>',
    save: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
    bolt: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    chevdown: '<path d="M6 9.5l6 6 6-6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    // PS-style face symbols and D-pad arrows for the on-screen pad (same on every platform)
    tri: '<path d="M12 4.5L20 18.5H4z"/>',
    sq: '<rect x="5" y="5" width="14" height="14" rx="1.6"/>',
    circ: '<circle cx="12" cy="12" r="7.5"/>',
    cross: '<path d="M6 6l12 12M18 6L6 18" stroke-width="2.2"/>'
  };
  var FILLED = { up: 'M12 5l8 13H4z', down: 'M12 19L4 6h16z', left: 'M5 12l13-8v16z', right: 'M19 12L6 4v16z' };
  var SYM = { '\u25b3': 'tri', '\u25a1': 'sq', '\u25cb': 'circ', '\u2715': 'cross', '\u25b2': 'up', '\u25bc': 'down', '\u25c0': 'left', '\u25b6': 'right' };
  function svg(name, cls) {
    var body = P[name], attrs = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
    if (!body && FILLED[name]) { body = '<path d="' + FILLED[name] + '"/>'; attrs = 'fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"'; }
    if (!body) return '';
    return '<svg class="ic ic-' + name + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="1em" height="1em" ' + attrs + ' aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  function hydrate(root) {
    var d = win.document, els = (root || d).querySelectorAll('i.ic[data-ic]'), i, e, h;
    for (i = els.length - 1; i >= 0; i--) {
      e = els[i]; h = svg(e.getAttribute('data-ic'), e.getAttribute('data-cls') || '');
      if (h && e.parentNode) { e.insertAdjacentHTML('afterend', h); e.parentNode.removeChild(e); }
    }
  }
  win.KIcon = { svg: svg, hydrate: hydrate, sym: function (ch) { return SYM[ch] || ''; }, names: function () { return Object.keys(P).concat(Object.keys(FILLED)); } };
  if (win.document) { if (win.document.readyState === 'loading') win.document.addEventListener('DOMContentLoaded', function () { hydrate(); }); hydrate(); }
})(window);
