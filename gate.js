/* Viewing password for the published demo (GitHub Pages).
   This is a light client-side gate, not real security: the repo is public and anyone can read the files.
   Only the SHA-256 of the password is stored here. Pages embedded by the demo index (same-origin iframes)
   skip the gate, since the index itself is gated. A successful entry is remembered in this browser. */
(function () {
  var HASH = '481f6cc0511143ccdd7e2d1b1b94faf0a700a8b49cd13922a70b5ae28acaa8c5';
  var KEY = 'alp-demo-auth';
  try { if (window.top !== window && window.top.location.origin === location.origin) return; } catch (e) {}
  var ok = false;
  try { ok = localStorage.getItem(KEY) === HASH || sessionStorage.getItem(KEY) === HASH; } catch (e) {}
  if (ok) return;
  var d = document.documentElement;
  d.classList.add('pw-lock');
  var st = document.createElement('style');
  st.textContent =
    'html.pw-lock body > *:not(#pw-gate){display:none!important}' +
    'html.pw-lock, html.pw-lock body{background:#0B0C0F!important;overflow:hidden!important}' +
    '#pw-gate{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;background:radial-gradient(60% 50% at 50% 40%,#1a1d2b 0%,#0B0C0F 70%);color:#F3F4F6;font:500 14px/1.6 "Heebo","Noto Sans JP","Yu Gothic",sans-serif}' +
    '#pw-gate form{width:min(100%,340px);display:grid;gap:14px;padding:28px 26px 24px;border-radius:18px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 30px 80px rgba(0,0,0,.45)}' +
    '#pw-gate h1{font-size:17px;font-weight:700;letter-spacing:.03em;margin:0}' +
    '#pw-gate p{margin:0;font-size:12.5px;color:rgba(243,244,246,.6)}' +
    '#pw-gate input{height:44px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.35);color:#fff;font:500 15px/1 "Heebo",sans-serif;letter-spacing:.2em;outline:none}' +
    '#pw-gate input:focus{border-color:#5B86FF;box-shadow:0 0 0 3px rgba(91,134,255,.25)}' +
    '#pw-gate button{height:44px;border:0;border-radius:10px;background:#F3F4F6;color:#0B0C0F;font:700 14px/1 "Noto Sans JP","Yu Gothic",sans-serif;cursor:pointer}' +
    '#pw-gate button:hover{background:#fff}' +
    '#pw-gate .err{min-height:1.2em;color:#FF8A8A;font-size:12px}' +
    '#pw-gate label{display:flex;align-items:center;gap:8px;font-size:12px;color:rgba(243,244,246,.6);cursor:pointer}';
  (document.head || d).appendChild(st);
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function mount() {
    if (document.getElementById('pw-gate')) return;
    var g = document.createElement('div');
    g.id = 'pw-gate';
    g.innerHTML = '<form autocomplete="off"><h1>アサインAI LP — Demo</h1><p>閲覧にはパスワードが必要です。</p>' +
      '<input id="pw-gate-in" type="password" inputmode="numeric" aria-label="Password" placeholder="Password" autofocus>' +
      '<label><input id="pw-gate-keep" type="checkbox" checked style="height:auto;letter-spacing:0">このブラウザで記憶する</label>' +
      '<button type="submit">表示する</button><div class="err" aria-live="polite"></div></form>';
    document.body.appendChild(g);
    var f = g.querySelector('form'), inp = g.querySelector('#pw-gate-in'), err = g.querySelector('.err'), keep = g.querySelector('#pw-gate-keep');
    inp.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!window.crypto || !crypto.subtle) { err.textContent = 'このブラウザでは確認できません（https で開いてください）。'; return; }
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(inp.value.trim())).then(function (b) {
        if (hex(b) === HASH) {
          try { (keep.checked ? localStorage : sessionStorage).setItem(KEY, HASH); } catch (x) {}
          location.reload();
        } else { err.textContent = 'パスワードが違います。'; inp.select(); }
      });
    });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
