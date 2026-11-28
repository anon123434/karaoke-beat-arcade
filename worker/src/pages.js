export const FONT_B64 = 'd09GMgABAAAAAASEABAAAAAACBQAAAQqAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhYbgRQcLgZgP1NUQVREAGQRCAqENINRCxQAATYCJAMkBCAFhAoHIAwHG4cGyAQe+m/zPXfZ6EJCM0R8I6oQVdJ6hBjEyD5xaB3qYuRV7Ut1f/5y2phg+cZyu/Fvvtb699s2xrQwDzBKT6M1MMFEpEU8iwnKwL8XARgRsIRgIdR9BsLJpBzJ1tk/ToRrWltFUeQm/L+iw+lwrxIasjaRkRRtKOS2qnVTiaE9T7f11xOItBsIIhjBB0JmlQRGQECqRXkEx15IIYbuuAW3w4kFlGzhBGBs7CEdLj1KUFHySVPE3+cfEEdRLixgbFci/WBVD5fNRFnS8gs8VTS5+P9TpuRisUOFCxY7/Kr0KKAeErNZsLiazNKOhUVtgWeWtGmXSEJgQcawgYRI3iqyCcI0BtCL2SZY2jA+kRkGAeay4yrFzOLAxRraptZyms0r+uf6B/oV+uX6hfr5+jkjrxvdAqHrRBJ9WCAqlO7AgU+brVwPCNMv8T+r5slmc7EsG+3ee15R/M89FC9u3gr3vfsunkBA8R8sEBc++GK47+W7p/0H7ZM3vhjue/huccU9jyj+h27Dc6GlxYjpAq/wbm2F+959F08gsCdYCbF7OgYPlkUnvK0tL90Fd/Ym9vGbKt8Q3qdfr77/4ZuF9wbFH8iz3/xyU+8n8Tz1WtV9D930x94Y7rv/9cMxiUlZCbJ73lL87wjv2+G+Nx/6Ov23M9LiW14LnLveFVPZv7PBttzTbXPubOiv7IpxnxO4TU1KO+1XMsOmdlszrCeqptNyM/7fk29yfZyeuOPwlJC5zqak8WtjopXeuoWV6uFhra7J2dvT4tTqMdxjNF5oJPXrbqtzR0Nf3/YGm7O7x+bc3tDXt6PB6ry4O/Odf1KSlWcyM59WklP+eZux65tnv+3KHo8pHz2st7fA+lRj0mfHRZqGolN70l+umr7mNdshueX9yS/lF9qvVHqvsUSax2LNj3qQX9lXue+LK1xnuWi3Zk/k5ldlZ1fl504AgAAM9z2z8KfTeXRk42+hBsN3AO9403YBvvjxdOGYfsT/54SY5EQEwfeM7YHutOqQTP2I/6dCTPcFh4lfxW8LQXxPitSEKiJokAZRxYtEi2aCRDtWqi6M4wmjCLk/eq2KkfNvtCzfs+zNvBwzLybwNNZKxoedBrI5l8LZKI7FziASWHQGE8WkI4JK0mUxTyAGb5jG6xNJGAnHUjJ3CkZZY4VpVulB43xdLDGLHUd1gUU0u11jnXpKuFObzOJmiXU0NinGeAkXPbeGmwVKGKKTfnrf4QdoFNHOGi7mmMSBu+WjNVZRqaCYGsoo5czqSjluYInblU/DaLzPE8mKyTq7gCHQVZVySu12lXEWcdCVmfAwbr66jIPZNGlj20aZTUibJJS76cAmDwtAyotsY0aB2UPDJSzxZA7HiMTNtpHGl5jBhYMiot2ldfCzQt4vjBb36ZdSjtH5oNBPuFM+DQ==';
export const HOME_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>coolest.co</title>
<style>@font-face{font-family:"Jost cc";src:url(/_f/jost-cc.woff2) format("woff2");font-weight:700;font-display:block}
html,body{height:100%;margin:0}body{display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0a0a0a;color:#fafafa;font-family:Futura,"Futura PT","Futura Std","Jost cc","Century Gothic",CenturyGothic,"Avenir Next",sans-serif;-webkit-font-smoothing:antialiased}
.c{font-size:clamp(44px,12vw,136px);font-weight:700;letter-spacing:-.01em}
.p{position:fixed;bottom:clamp(24px,6vh,56px);left:0;right:0;text-align:center;font:400 13px/1.7 "Futura","Futura PT","Century Gothic","Avenir Next",system-ui,sans-serif;letter-spacing:.04em}
.p b{display:block;font-weight:500;color:#6f6f6f;text-transform:uppercase;font-size:11px;letter-spacing:.18em}
.p a{display:table;margin:3px auto 0;color:#bdbdbd;text-decoration:none;border-bottom:1px solid #3a3a3a;padding-bottom:1px;transition:color .2s,border-color .2s}
.p a:hover,.p a:focus{color:#fff;border-color:#fff;outline:none}
.p .pair{display:table;margin:3px auto 0}.p .pair a{display:inline;margin:0}.p .pair a+a{margin-left:.7em}</style></head>
<body><div class="c">coolest.co</div><nav class="p"><b>Projects:</b><span class="pair"><a href="/kba">Karaoke Beat Arcade</a><a href="https://github.com/anon123434/karaoke-beat-arcade" rel="noopener">GitHub</a></span></nav></body></html>`;

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Entry pages: phone landing (MOBILE_HTML) and join problem (JOIN_ERR_HTML). One look ("Design B"), styled by /kba/web/splash.css. No secret-code lock.
// The START overlay inside the app (web/tv-web.js) uses the same CSS and the same markup language. Layout is driven by html[data-device="phone|desktop|tv"].
// ---------------------------------------------------------------------------------------------------------------------------------------------
const ICON = (n, f) => `<svg class="sp-i${f ? ' f' : ''}" aria-hidden="true"><use href="#si-${n}"/></svg>`;
const SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
  '<symbol id="si-play" viewBox="0 0 24 24"><path d="M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11.6-7.2a.8.8 0 0 0 0-1.4L8.7 4.1a.8.8 0 0 0-1.2.7z"/></symbol>' +
  '<symbol id="si-phone" viewBox="0 0 24 24"><rect x="6.5" y="2" width="11" height="20" rx="3"/><path d="M10.5 18.5h3"/></symbol>' +
  '<symbol id="si-mic" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8.5 22h7"/></symbol>' +
  '<symbol id="si-keypad" viewBox="0 0 24 24"><g fill="currentColor" stroke="none"><circle cx="5.5" cy="5" r="1.7"/><circle cx="12" cy="5" r="1.7"/><circle cx="18.5" cy="5" r="1.7"/><circle cx="5.5" cy="11.5" r="1.7"/><circle cx="12" cy="11.5" r="1.7"/><circle cx="18.5" cy="11.5" r="1.7"/><circle cx="5.5" cy="18" r="1.7"/><circle cx="12" cy="18" r="1.7"/><circle cx="18.5" cy="18" r="1.7"/></g></symbol>' +
  '<symbol id="si-copy" viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15V6a3 3 0 0 1 3-3h8"/></symbol>' +
  '<symbol id="si-bars" viewBox="0 0 24 24"><path d="M5 21V11M12 21V4M19 21v-7"/></symbol>' +
  '<symbol id="si-beat" viewBox="0 0 24 24"><path d="M4.5 14v5M9.5 6v13M14.5 10v9M19.5 3.5v15.5" stroke-width="2.6"/></symbol>' +
  '<symbol id="si-duet" viewBox="0 0 24 24"><circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6"/></symbol>' +
  '<symbol id="si-note" viewBox="0 0 24 24"><path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></symbol>' +
  '<symbol id="si-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></symbol>' +
  '<symbol id="si-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>' +
  '<symbol id="si-back" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></symbol>' +
  '<symbol id="si-retry" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></symbol>' +
  '</defs></svg>';
const WAVE = (() => { let h = ''; const n = 56; for (let i = 0; i < n; i++) { const e = Math.sin(Math.PI * (i + .5) / n); h += `<i style="--i:${i};--h:${(0.12 + 0.88 * Math.pow(e, 1.6) * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.7)))).toFixed(3)}"></i>`; } return h; })();
const SCENE = `<div class="sp-bg" aria-hidden="true"><div class="sp-floor"><i></i></div><div class="sp-sun"></div><div class="sp-wave">${WAVE}</div><div class="sp-vig"></div></div>`;
const MODES = `<div class="sp-modes" role="radiogroup" aria-label="Play style"><button type="button" role="radio" data-k="sing" class="on" aria-checked="true">${ICON('mic')}Sing</button><button type="button" role="radio" data-k="beat" aria-checked="false">${ICON('beat')}Beat</button><button type="button" role="radio" data-k="duet" aria-checked="false">${ICON('duet')}Duet</button><button type="button" role="radio" data-k="jam" aria-checked="false">${ICON('note')}Jam</button></div>`;
const LOGO = '<img class="sp-logo" src="/kba/web/m/logo.webp?v=coolest" width="720" height="331" alt="COOLEST! Karaoke Beat Arcade">';
const TAG = '<div class="sp-tag">Sing it. Hit it. Score it.</div>';
const FOOT = `<footer class="sp-foot"><nav class="sp-links"><a class="k-link" id="legal" href="/kba/about">Disclaimer</a></nav><p class="sp-legal">A private, non-commercial fan project for family and friends. Not for sale, no ads or fees.</p></footer>`;
const HEAD = (title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#14052f"><title>${title}</title><link rel="stylesheet" href="/kba/web/splash.css"></head>`;
// Device detection (same rules as the worker's isPhone() and tv/index.html). ?device=phone|desktop|tv forces a layout (QA). ES5 on purpose: smart-TV browsers.
const DETECT = `var d=document,de=d.documentElement,ua=navigator.userAgent||'',fm=/[?&]device=(phone|desktop|tv)\\b/.exec(location.search);
var tv=!!window.tizen||/Tizen|SMART-TV|SmartTV|WebOS|Web0S|NetCast|Tesla|CrKey|AppleTV|AFT[MST]|BRAVIA|VIZIO/i.test(ua);
var ph=/iPhone|iPod|Windows Phone|BlackBerry|IEMobile|Opera Mini/i.test(ua)||(/Android/i.test(ua)&&/Mobile/i.test(ua))||/Mobile.*Firefox/i.test(ua);
var co=false;try{co=matchMedia('(pointer: coarse)').matches}catch(e){}var sh=Math.min(screen.width||9999,screen.height||9999);
de.setAttribute('data-device',fm?fm[1]:tv?'tv':(ph||((navigator.maxTouchPoints||0)>0&&co&&sh<=600))?'phone':'desktop');
function $(i){return d.getElementById(i)}`;
// Play style on the entry pages (Sing / Beat / Duet / Jam). Same four as the in-app #modeSwitch (Beat map stays admin-only). Writes karaoke.play so the START overlay and song list pick it up. ES5 on purpose.
const MODE_JS = `var KINDS=['sing','beat','duet','jam'];
function kindOf(){var v='';try{v=localStorage.getItem('karaoke.play')||''}catch(e){}if(v==='both')v='duet-normal';v=(v.split('-')[0]||'sing');return KINDS.indexOf(v)>=0?v:'sing'}
function diffOf(){var v='';try{v=localStorage.getItem('karaoke.play')||''}catch(e){}var d=v.indexOf('-')>0?v.split('-')[1]:'normal';return d==='easy'||d==='hard'?d:'normal'}
function modeList(){return d.querySelectorAll('.sp-modes [data-k]')}
function paintModes(){var k=kindOf(),ms=modeList();for(var i=0;i<ms.length;i++){var on=ms[i].getAttribute('data-k')===k;ms[i].className=on?'on':'';ms[i].setAttribute('aria-checked',on?'true':'false')}}
function setMode(kk){if(KINDS.indexOf(kk)<0)return;var v=(kk==='beat'||kk==='duet')?kk+'-'+diffOf():kk;try{localStorage.setItem('karaoke.play',v)}catch(e){}if(window.KaraokeTVDebug&&KaraokeTVDebug.play)try{KaraokeTVDebug.play(v)}catch(e){}paintModes()}
(function(){var root=d.querySelector('.sp-modes');if(!root)return;root.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-k]'):null;if(b){setMode(b.getAttribute('data-k'));if(b.focus)b.focus()}});paintModes();
d.addEventListener('keydown',function(e){var k=e.keyCode,act=d.activeElement,ms=modeList(),i=-1,n;for(n=0;n<ms.length;n++)if(ms[n]===act)i=n;if(i<0){if(k===38&&act===$('goMobile')){var up=d.querySelector('.sp-modes [data-k].on')||ms[0];if(up)up.focus();e.preventDefault()}return;}
if(k===37||k===39){var j=i+(k===39?1:-1);if(j>=0&&j<ms.length)ms[j].focus();e.preventDefault()}
else if(k===13||k===32){setMode(act.getAttribute('data-k'));e.preventDefault()}
else if(k===40){var mob=$('goMobile');if(mob)mob.focus();e.preventDefault()}})})();`;
const page = (title, scripts, inner) => `${HEAD(title)}<body style="margin:0;background:#07021a">${SPRITE}<div class="sp">${SCENE}<main class="sp-main">${inner}${FOOT}</main></div><script>(function(){${DETECT}${scripts}})();</script></body></html>`;
// Phone landing: a phone that has not chosen "Play on this phone" yet. Primary: play on the phone (/kba/?play=1 sets ktv_play). No secret code.
export const MOBILE_HTML = page('COOLEST! Karaoke Beat Arcade', `
${MODE_JS}
$('copyLink').addEventListener('click',function(){var u=location.origin+'/kba/',t=$('toast');function ok(){t.textContent='Link copied';t.className='sp-toast on';setTimeout(function(){t.className='sp-toast'},2200)}
try{navigator.clipboard.writeText(u).then(ok,fb)}catch(e){fb()}function fb(){var a=d.createElement('textarea');a.value=u;a.style.cssText='position:fixed;opacity:0';d.body.appendChild(a);a.select();try{d.execCommand('copy')}catch(e){}d.body.removeChild(a);ok()}});
`, `<div class="sp-hero"><div class="sp-top">${LOGO}${TAG}${MODES}</div>
<div class="sp-panel"><div id="land">%%MSGBOX%%<div class="sp-acts"><a class="k-cta" id="goMobile" href="/kba/?play=1">${ICON('play', 1)}Play on this phone</a></div>
<div class="sp-sub"><button class="k-link" id="copyLink" type="button">${ICON('copy')}Copy link for a TV or computer</button></div>
<p class="sp-hint">Want the big screen? Open <b>coolest.co/kba</b> on a TV or computer, then scan its code with this phone to sing.</p></div></div></div><div class="sp-toast" id="toast" role="status"></div>`);
const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// landing with an optional notice line (e.g. an old/expired TV code): the notice replaces %%MSGBOX%%
export const mobileHtml = msg => MOBILE_HTML.replace('%%MSGBOX%%', msg ? '<p class="sp-note" role="alert">' + escH(msg) + '</p>' : '');

// Join problem (a phone that scanned the TV's QR but cannot join right now). Not the landing: own heading, no "play on this phone", so a failed join is never mistaken for "open this on a TV".
export const JOIN_ERR_HTML = page('COOLEST! Karaoke Beat Arcade', '',
  `<div class="sp-hero"><div class="sp-top">${LOGO}${TAG}</div><div class="sp-panel"><h1 class="sp-title">%%TITLE%%</h1><p class="sp-why">%%WHY%%</p>
<div class="sp-acts"><a class="k-btn" id="retry" href="javascript:location.reload()">${ICON('retry')}Try again</a></div></div></div>`);

export const ABOUT_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Disclaimer \u00b7 COOLEST! Karaoke Beat Arcade</title>
<style>
html,body{margin:0;background:#111;color:#eee;font:18px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:38em;margin:0 auto;padding:28px 20px 64px}
h1{font-size:1.5rem;font-weight:700;margin:0 0 1.2em}
p{margin:0 0 1em}
a{color:#cde}a:focus{outline:2px solid #fff}
.back{display:inline-block;margin-bottom:1.6em;color:#bbb}
</style></head>
<body><main>
<a class="back" href="/kba/">\u2190 Back</a>
<h1>Disclaimer</h1>
<p>COOLEST! Karaoke Beat Arcade is a private, non-commercial fan project made for entertainment purposes only among family and friends. It is not for sale and is not monetized in any way: no ads, fees or subscriptions.</p>
<p>All songs, lyrics and recordings belong to their respective artists, labels and publishers. No copyright infringement is intended.</p>
<p>Rights holders can request removal of any content by contacting the site owner via <a href="https://coolest.co/">coolest.co</a>.</p>
</main></body></html>`;
