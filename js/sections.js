/* Shared section markup for V1–V4. Each version page puts placeholders like
   <div data-sec="features" data-tone="dark"></div> and loads this file right after them.
   Copy is from Figma アサインAI_案2 (4718:25986); additions are listed in NOTES.md. */
(function () {
  const ic = (id, cls = 'icon') => `<svg class="${cls}"><use href="#${id}"/></svg>`;
  const mk = (cls = 'mk') => `<svg class="${cls}" viewBox="0 0 421 528"><use href="#mk-slash"/></svg>`;
  const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  /* ---------- mini visuals (FV card tiles, V3 riders) ---------- */
  function miniViz(kind) {
    if (kind === 'code') {
      const ws = [['58%', ''], ['74%', 's'], ['40%', 's r'], ['66%', 's'], ['52%', 's'], ['30%', ''], ['62%', ''], ['44%', 's r']];
      return `<div class="mv-code">${ws.map((w, i) => `<i class="${w[1]}" style="--w:${w[0]};--i:${i}"></i>`).join('')}</div>`;
    }
    if (kind === 'wave') {
      const r = rnd(7); let s = '';
      for (let i = 0; i < 26; i++) { const h = (0.25 + 0.75 * Math.abs(Math.sin(i * 0.7) * 0.6 + r() * 0.4)).toFixed(2); s += `<i style="--h:${h};--i:${i}"></i>`; }
      return `<div class="mv-wave">${s}</div>`;
    }
    const ys = [16, 34, 55, 76, 94], outs = [24, 55, 86];
    const ins = ys.map((y, i) => `<path class="${i === 2 ? 'r' : ''}" d="M10 ${y} C44 ${y}, 50 55, 74 55"/>`).join('');
    const os = outs.map((y, i) => `<path class="${i === 0 ? 'r' : ''}" d="M88 55 C110 55, 108 ${y}, 128 ${y}"/>`).join('');
    const rs = outs.map((y, i) => `<rect class="mvo ${i === 0 ? 'r' : ''}" x="128" y="${y - 5}" width="22" height="10" rx="2"/>`).join('');
    return `<svg class="mv-match" viewBox="0 0 160 110" preserveAspectRatio="xMidYMid meet">${ins}${os}<rect class="mvc" x="74" y="48" width="14" height="14" rx="3"/>${rs}</svg>`;
  }

  /* ---------- header / breadcrumb ---------- */
  const header = () => `
<header class="hdr">
  <div class="hdr__in">
    <a href="#" aria-label="ASSIGN">${ic('lg-assign', 'logo logo--assign')}</a>
    <nav class="hdr__nav"><a href="#">提供サービス</a><a href="#">アサインについて</a><a href="#">お知らせ</a><a href="#">採用情報</a></nav>
    <div class="hdr__cta"><a class="btn" href="#">キャリア面談を予約</a><a class="btn btn--outline" href="#">転職サイトに登録</a></div>
  </div>
</header>`;
  const crumb = () => `<nav class="crumb" aria-label="パンくず"><ol><li>ホーム</li><li>アサインAI</li></ol></nav>`;

  /* ---------- concept ---------- */
  function concept(el) {
    const tone = el.dataset.tone || 'light', variant = el.dataset.variant || 'wires';
    const txt = `
      <div class="concept__txt">
        <span class="pill" data-rv>Service Concept</span>
        <h2 class="concept__h" data-rv style="--d:.08s"><span class="dim">技術は、</span>人の価値を<br>高めるために。</h2>
        <div class="concept__body" data-rv style="--d:.16s">
          <p>アサインは、「人」と「技術」の力でキャリアをサポートしています。<br>技術活用は、その方向性が重要です。</p>
          <p>省力化やコストカットではなく、<br>＊＊価値の向上を目的に、<br>業界最先端のテクノロジー活用をご紹介します。</p>
        </div>
        <div class="concept__cta" data-rv style="--d:.24s">
          <a class="lbtn lbtn--red" href="#">ASSIGNに会員登録${ic('ic-arrow')}</a>
          <a class="lbtn lbtn--line" href="#">エンジニア採用ページ${ic('ic-arrow')}</a>
        </div>
      </div>`;
    let side = '';
    if (variant === 'merge') side = mergeDiagram();
    if (variant === 'ace') side = `
      <div class="acec" data-rv style="--d:.2s">
        <canvas class="acec__neon"></canvas>
        <span class="acec__top"><b>価値の向上</b><small>VALUE</small></span>
        <span class="strand acec__l" style="--c:var(--red)"><i></i>人<small>PEOPLE</small></span>
        <span class="strand acec__r" style="--c:var(--txt-2)"><i></i>技術<small>TECHNOLOGY</small></span>
      </div>`;
    const wires = variant === 'wires'
      ? `<canvas class="concept__gl"></canvas>
         <span class="strand" data-l="0" style="--c:var(--red)"><i></i>人<small>PEOPLE</small></span>
         <span class="strand" data-l="1" style="--c:var(--txt-2)"><i></i>技術<small>TECHNOLOGY</small></span>` : '';
    return `
<section class="concept concept--${variant} t-${tone}" id="concept">
  ${wires}
  <div class="frame ${variant === 'wires' ? 'frame--open' : ''} concept__in">
    <div class="concept__grid">${txt}${side}</div>
  </div>
</section>`;
  }

  function mergeDiagram() {
    // two bundles (人 / 技術) merge into one stream that ends in 価値の向上
    const n = 7; let p = '', t = '', v = '';
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 5;
      p += `<path class="w w--p" d="M0 ${70 + o} C150 ${70 + o}, 190 ${190 + o * 0.4}, 300 ${190 + o * 0.35}"/>`;
      t += `<path class="w w--t" d="M0 ${310 + o} C150 ${310 + o}, 190 ${190 + o * 0.4}, 300 ${190 + o * 0.35}"/>`;
      v += `<path class="w ${i % 2 ? 'w--t' : 'w--v'}" d="M300 ${190 + o * 0.35} C350 ${190 + o * 0.35 + 6}, 380 ${190 - o * 0.6}, 430 ${190 + o * 0.5}"/>`;
    }
    return `
      <div class="merge" data-rv style="--d:.2s">
        <div class="stage-wrap" style="--sw:560;--sh:390"><div class="stage">
          <svg viewBox="0 0 540 380" aria-hidden="true" style="width:540px;height:380px">
            ${p}${t}${v}
            <path class="flow flow--p" d="M0 70 C150 70, 190 190, 300 190"/>
            <path class="flow flow--t" d="M0 310 C150 310, 190 190, 300 190"/>
            <path class="flow flow--v" d="M300 190 C350 196, 380 190, 430 190"/>
            <circle cx="300" cy="190" r="0" />
          </svg>
          <span class="strand" style="--c:var(--red);transform:translate(-8px,54px)"><i></i>人<small>PEOPLE</small></span>
          <span class="strand" style="--c:var(--txt-2);transform:translate(-8px,294px)"><i></i>技術<small>TECHNOLOGY</small></span>
          <span class="merge__end" style="position:absolute;left:432px;top:166px;display:grid;place-items:center;width:112px;height:48px;border-radius:10px;background:var(--txt);color:var(--bg);font-size:14px;font-weight:700;letter-spacing:.04em;box-shadow:var(--shadow-lg)">価値の向上</span>
        </div></div>
      </div>`;
  }

  /* ---------- features ---------- */
  const checks = `<ul class="fchecks"><li>デザインシステム整備によるFigma to Code</li><li>rules.整備によるテストケースまでの自動生成</li></ul>`;
  function ftext(no, en, cat, ttl, body) {
    return `<div class="ftext">
      <p class="fno" data-rv><b>${no}</b><span>SERVICE FEATURE ${no}<em>${cat}</em></span></p>
      <h3 class="fttl" data-rv style="--d:.06s">${ttl}</h3>
      <p class="fbody" data-rv style="--d:.12s">${body}</p>
      <div data-rv style="--d:.18s">${checks}</div>
    </div>`;
  }
  function fvis(cap, capJa, hint, inner, ace) {
    return `<div class="fvis" data-rv style="--d:.1s">
      <p class="fvis__cap"><span>${cap} <em>${capJa}</em></span><span class="hint">${hint}</span></p>
      <div class="stage-wrap" style="--sw:600;--sh:400"><div class="stage">${inner}</div></div>
    </div>`;
  }
  const aceIcon = (cls) => `<canvas class="ace-mini ${cls || ''}"></canvas>`;

  function devVis() {
    return `<div class="dev" data-demo="dev">
      <div class="dev__canvas">
        <div class="dev__bar">${mk()}Design System ／ Components</div>
        <div class="dev__grid">
          <div class="cmp" data-c="0"><p class="cmp__lbl">Button / Primary</p><span class="ui-btn">応募する</span></div>
          <div class="cmp" data-c="1"><p class="cmp__lbl">Chip</p><div class="ui-chips"><span class="ui-chip ui-chip--ink">リモート可</span><span class="ui-chip">正社員</span></div></div>
          <div class="cmp cmp--wide" data-c="2"><p class="cmp__lbl">Card / Job</p>
            <div class="ui-card"><div class="ui-card__top"><i class="ui-card__logo"></i><div><b>株式会社〇〇</b><small>事業企画｜東京</small></div></div>
              <i class="ui-card__ln" style="width:86%"></i><i class="ui-card__ln" style="width:60%"></i>
              <div class="ui-card__ft"><span>新着</span><em>詳しく見る →</em></div></div></div>
          <div class="cmp cmp--wide" data-c="3"><p class="cmp__lbl">Input / Search</p><div class="ui-input"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/></svg>職種・キーワードで検索</div></div>
          <div class="sel"><i></i><i></i><i></i><i></i><span class="sel__tag">Button / Primary</span><span class="sel__scan"></span></div>
        </div>
      </div>
      <div class="dev__code">
        <div class="dev__tabs"><span class="dev__tab is-on">Button.tsx</span><span class="dev__tab">Button.test.ts</span></div>
        <div class="code"><div class="code__ln"></div><div class="code__tx"></div></div>
      </div>
      <div class="dev__status"><span>テスト自動生成</span><i class="dev__prog"><b></b></i><span class="dev__ok">✓ <em>0</em> passed</span>
        <span class="dev__upd">年間<em data-upd>70</em>回以上のアップデート</span></div>
    </div>`;
  }
  function voiceVis(ace) {
    const head = ace ? `<span class="orb orb--ace">${aceIcon()}</span>` : `<span class="orb"><span class="eq">${[0, 1, 2, 3, 4].map((i) => `<i style="--i:${i}"></i>`).join('')}</span></span>`;
    return `<div class="voice" data-demo="voice">
      <div class="voice__hd">${head}
        <div class="voice__ttl"><b>面談音声の解析</b><small>LIVE</small></div>
        <button class="voice__play" type="button"><svg viewBox="0 0 10 10"><rect x="1.5" y="1" width="2.4" height="8"/><rect x="6.1" y="1" width="2.4" height="8"/></svg><span>一時停止</span></button>
      </div>
      <div class="voice__wave"><canvas></canvas></div>
      <div class="voice__time"><span data-now>00:00</span><span>04:30</span></div>
      <div class="voice__body">
        <div class="tx">
          <p class="tx__l" data-at="0.6"><b class="who who--a">エージェント</b><span>次のキャリアで、いちばん大切にしたいことは何ですか？</span></p>
          <p class="tx__l" data-at="2.4"><b class="who who--c">求職者</b><span><mark data-k="0">年収</mark>は上げたいです。<mark data-k="1">リモート</mark>で働けると嬉しいですし、将来は<mark data-k="2">マネジメント</mark>にも挑戦したいです。</span></p>
        </div>
        <div class="needs"><p class="needs__h">抽出された要望<span>AI</span></p>
          <div class="need" data-k="0">年収アップ<i></i></div>
          <div class="need" data-k="1">リモート可<i></i></div>
          <div class="need" data-k="2">マネジメント志向<i></i></div>
        </div>
      </div>
    </div>`;
  }
  function matchVis(ace) {
    const r = rnd(3); let rows = '';
    for (let i = 0; i < 8; i++) rows += `<li class="row"><i class="row__lg"></i><span class="row__tx" style="--w:${Math.round(60 + r() * 34)}%"><i></i><i></i></span></li>`;
    const props = [['事業企画', ['魅力', '魅力'], ['懸念']], ['マーケティング', ['魅力'], ['懸念']], ['エンジニア', ['魅力', '魅力'], []]]
      .map((p, i) => `<div class="prop"><p class="prop__t"><i></i>株式会社〇〇｜${p[0]}</p><i class="prop__bar"><b></b></i>
        <div class="prop__flags">${p[1].map((f) => `<span class="flag flag--good">${f}</span>`).join('')}${p[2].map((f) => `<span class="flag flag--warn">${f}</span>`).join('')}<span class="flag flag--rank">0${i + 1}</span></div></div>`).join('');
    return `<div class="match" data-demo="match">
      <p class="match__h" style="left:18px">求人案件データ</p>
      <p class="match__h" style="right:18px;width:196px">提案候補<small style="margin-left:auto">AI</small></p>
      <ul class="rows">${rows}</ul>
      <svg class="match__wires"></svg>
      <div class="core ${ace ? 'core--ace' : ''}">${ace ? aceIcon() : mk()}<span class="core__lbl">ASSIGN AI</span></div>
      <div class="props">${props}</div>
    </div>`;
  }
  function features(el) {
    const tone = el.dataset.tone || 'light', ace = el.dataset.ace === '1';
    return `
<section class="feat t-${tone} ${ace ? 'feat--ace' : ''}" id="features">
  <div class="frame">
    <header class="feat__head sh sh--c">
      <span class="pill" data-rv>Service Feature</span>
      <h2 class="sh__h" data-rv style="--d:.08s"><span>サービス特長</span><span class="dim">人の価値を高める、3つのAI活用。</span></h2>
    </header>
    <nav class="fnav" aria-label="サービス特長"><div class="fnav__in">
      <button type="button" class="is-on"><b>01</b>AI駆動開発</button><button type="button"><b>02</b>音声解析</button><button type="button"><b>03</b>求人案解析</button>
    </div></nav>
    <article class="frow" id="f1">
      ${ftext('01', 'AI-DRIVEN DEVELOPMENT', 'AI駆動開発', '年間70回以上のアップデートを<br>実現するAI駆動開発',
        'アサインでは就活時から転職、その先の活躍支援まで一貫するために基幹システムは全て内製化。求職者起点の両面エージェントの実現している高速開発プロセス。')}
      ${fvis('AI-DRIVEN DEV', '開発画面', 'コンポーネントをクリック', devVis(), ace)}
    </article>
    <article class="frow frow--rev" id="f2">
      ${ftext('02', 'VOICE ANALYSIS', '音声解析', '面談の“声”から、<br>一人ひとりの要望を読み解く音声解析',
        '面談や説明会音声データを解析し、一人ひとりの要望に最適な支援を。')}
      ${fvis('VOICE ANALYSIS', '面談音声の解析', '要望にカーソルを合わせる', voiceVis(ace), ace)}
    </article>
    <article class="frow" id="f3">
      ${ftext('03', 'JOB ANALYSIS', '求人案解析', 'キャリアプランを叶える<br>条件提案を実現する求人案解析',
        '＊件以上の案件から、提案するために＊＊はデータを＊＊＊＊解析')}
      ${fvis('JOB ANALYSIS', '求人案解析', '提案候補にカーソルを合わせる', matchVis(ace), ace)}
    </article>
  </div>
</section>`;
  }

  /* ---------- data ---------- */
  function data(el) {
    const tone = el.dataset.tone || 'light', box = el.dataset.box === '1', wires = el.dataset.wires !== '0';
    const stat = (n, lbl, num, unit, d) => `<div class="stat" style="--d:${d}s"><p class="stat__lbl">${lbl}<small>${n}</small></p>
      <p class="stat__num"><b data-count="${num}">${num}</b>${unit}</p></div>`;
    return `
<section class="data t-${tone}" id="data">
  ${wires ? '<canvas class="data__gl"></canvas>' : ''}
  <div class="frame">
    <div class="data__in">
      <header class="sh">
        <span class="pill" data-rv>Our Data</span>
        <h2 class="sh__h" data-rv style="--d:.08s"><span>AI活用による顧客価値向上を</span><span class="dim">支える独自のデータ</span></h2>
      </header>
      <div class="stats ${box ? 'stats--box' : ''}">
        ${stat('01', 'キャリア登録者数', 100, '<span>万人</span>', 0)}
        ${stat('02', '1ヶ月の伴走連絡数', 4000, '<em>+</em>', 0.15)}
        ${stat('03', '1ヶ月のキャリア診断数', 10000, '<em>+</em>', 0.3)}
      </div>
    </div>
  </div>
</section>`;
  }

  /* ---------- outreach ---------- */
  const outreach = () => `
<section class="out t-light" id="outreach">
  <div class="frame"><div class="sec-in">
    <header class="sh"><span class="pill" data-rv>Outreach</span><h2 class="sh__h" data-rv style="--d:.08s"><span>対外活動</span></h2></header>
    <div class="out__grid">
      <a class="oc" href="#" data-rv><div class="oc__img"><img src="assets/img/stage-3030.jpg" alt=""></div>
        <div class="oc__cap"><p>アサインは、一般社団法人<br>＊＊＊＊＊＊＊＊＊加盟しています。</p><span class="go">${ic('ic-arrow')}</span></div></a>
      <a class="oc" href="#" data-rv style="--d:.1s"><div class="oc__img"><img src="assets/img/podium-summit.jpg" alt=""></div>
        <div class="oc__cap"><p>技術カンファレンスでの登壇や AIエンジニア<br>の交流予定を確認</p><span class="go">${ic('ic-arrow')}</span></div></a>
    </div>
  </div></div>
</section>`;

  /* ---------- news ---------- */
  function news() {
    const imgs = ['podium-summit', 'summit-kv', 'stage-3030', 'podium-summit', 'summit-kv', 'stage-3030', 'podium-summit', 'summit-kv'];
    const cards = imgs.map((im) => `<a class="nc" href="#"><div class="nc__img"><img src="assets/img/${im}.jpg" alt=""></div>
      <div class="nc__body"><p class="nc__meta"><span>ASSIGN AGENT</span>2026.09.09</p><p class="nc__ttl">株式会社ベイカレントより2年連続で年間…</p></div></a>`).join('');
    return `
<section class="news t-light" id="news">
  <div class="frame"><div class="sec-in" style="padding-top:40px">
    <div class="news__top">
      <header class="sh"><span class="pill" data-rv>News</span><h2 class="sh__h" data-rv style="--d:.08s"><span>お知らせ</span></h2></header>
      <a class="news__all" href="#">お知らせ一覧を見る${ic('ic-chev')}</a>
    </div>
    <div class="news__vp"><div class="news__track">${cards}</div></div>
    <div class="news__ctl"><p class="news__pg"><span data-pg>01</span><small> / 05</small></p>
      <button class="arw arw--prev" type="button" aria-label="前へ">${ic('ic-chev')}</button><button class="arw arw--next" type="button" aria-label="次へ">${ic('ic-chev')}</button></div>
  </div></div>
</section>`;
  }

  /* ---------- app + footer (current site parts) ---------- */
  const app = () => `
<section class="lapp">
  <div class="frame frame--open"><div class="lapp__in">
    <div class="lapp__ph"><img src="assets/img/app-phones.png" alt=""></div>
    <div>
      <p class="app__en">ASSIGN APP</p>
      <h2 class="lapp__copy">アプリで加速する、<br>キャリア形成への近道。</h2>
      <p class="lapp__txt">ここにテキストが入りますここにテキストが入りますここにテキストが入りますここにテキストが入ります</p>
    </div>
    <div class="lapp__dl">
      <div class="qr"><img src="assets/img/app-qr.png" alt=""></div>
      <div class="stores">
        <a class="store" href="#">${ic('ic-apple')}<span><small>Download on the</small><b>App Store</b></span></a>
        <a class="store" href="#">${ic('ic-play')}<span><small>GET IT ON</small><b>Google Play</b></span></a>
      </div>
    </div>
  </div></div>
</section>`;
  const footer = () => `
<footer class="ftr">
  <img class="ftr__bg" src="assets/img/footer-bg.jpg" alt="">
  <div class="ftr__in">
    <div class="fgrp"><h3 class="fgrp__h">提供サービス</h3>
      <ul class="fgrp__list">
        <li><span>ASSIGN ENTRY<small>ハイエンド学生特化の就活エージェント</small></span></li>
        <li><span>ASSIGN AGENT<small>若手ハイエンド特化の転職エージェント</small></span></li>
        <li><span>ASSIGN EXECUTIVE<small>次世代エグゼクティブ特化型サーチ</small></span></li>
        <li><span>ASSIGN EXPERT<small>スペシャリスト特化の転職エージェント/SE/マーケター/人事</small></span></li>
        <li><span>ASSIGN CONSULTING</span></li><li><span>ASSIGN(キャリアプラットフォーム)</span></li><li><span>ALMU</span></li>
      </ul></div>
    <div>
      <div class="fgrp"><h3 class="fgrp__h">アサインについて</h3><ul class="fgrp__list"><li><span>エージェント一覧</span></li><li><span>アサインAI</span></li><li><span>会社概要</span></li><li><span>お知らせ</span></li></ul></div>
      <div class="fgrp"><h3 class="fgrp__h">採用情報</h3><ul class="fgrp__list"><li><span>採用トップ</span></li><li><span>新卒採用</span></li><li><span>中途採用</span></li><li><span>エンジニア採用</span></li><li><span>社員インタビュー</span></li></ul></div>
    </div>
  </div>
  <div class="ftr__bar"><div class="ftr__bar-in">${ic('lg-assign', 'logo logo--assign')}
    <nav><span>採用企業問い合わせ</span><span>プライバシーポリシー</span><span>転職者問い合わせ</span><span>利用規約</span></nav>
    <div class="ftr__sns"><span style="background:#FF0000;border-radius:5px;width:26px;height:18px">▶</span><span style="color:#111">W</span><span style="background:#1877F2">f</span></div>
  </div></div>
  <p class="ftr__copy">©ASSIGN Inc. All Right Reserved.</p>
</footer>`;


  /* ---------- features v2 (bento + new coded visuals) ---------- */
  const ICON = {
    figma: '<svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="5" height="5" rx="1.2"/><circle cx="11" cy="5" r="2.5"/><path d="M5 9.5l2.8 4.5H2.2z"/><rect x="8.5" y="8.5" width="5" height="5" rx="2.5"/></svg>',
    doc: '<svg viewBox="0 0 16 16"><path d="M4 1.8h5l3 3V14H4z"/><path d="M9 1.8V5h3M6 8h4M6 10.5h4"/></svg>',
    code: '<svg viewBox="0 0 16 16"><path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M9 3l-2 10"/></svg>',
    test: '<svg viewBox="0 0 16 16"><path d="M6 1.8h4M6.8 1.8v4.4L3 12.6A1 1 0 0 0 3.9 14h8.2a1 1 0 0 0 .9-1.4L9.2 6.2V1.8"/><path d="M4.6 10h6.8"/></svg>',
    ship: '<svg viewBox="0 0 16 16"><path d="M8 1.5c2.6 1.6 3.7 4.3 3.3 7.6L8 12.4 4.7 9.1C4.3 5.8 5.4 3.1 8 1.5z"/><path d="M6.2 12.2L5 14.6M9.8 12.2l1.2 2.4M8 5.6v1.6"/></svg>',
    search: '<svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.6"/><path d="M10.4 10.4L14 14"/></svg>',
    spark: '<svg viewBox="0 0 16 16"><path d="M8 1.5l1.5 4.2 4.2 1.5-4.2 1.5L8 12.9 6.5 8.7 2.3 7.2l4.2-1.5z"/><path d="M12.6 11.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/></svg>',
    bld: '<svg viewBox="0 0 16 16"><path d="M2.5 14V3.5l6-2v12.5M8.5 6h5v8M1.5 14h13"/><path d="M5 5.5v.1M5 8v.1M5 10.5v.1M11 8.5v.1M11 11v.1"/></svg>',
    mic: '<svg viewBox="0 0 16 16"><rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2"/></svg>',
    tag: '<svg viewBox="0 0 16 16"><path d="M2 2h5.6L14 8.4 8.4 14 2 7.6z"/><circle cx="5" cy="5" r=".9"/></svg>'
  };
  /* 01 agent pipeline — thin isometric slabs that lift as each step runs */
  function pipeVis(n = 70) {   /* n: updates per year shown on the release card (W1 70, W11 200) */
    const X = 132, ys = [74, 146, 218, 290, 362];
    const steps = [['Figma', 'デザインシステム', 'figma'], ['rules.md', '開発ルール', 'doc'], ['コード生成', 'Figma to Code', 'code'], ['テスト自動生成', 'rules → テストケース', 'test'], ['リリース', `年間${n}回以上`, 'ship']];
    let g = '';
    ys.forEach((y, i) => {
      if (i < ys.length - 1) g += `<path class="plink" data-i="${i}" d="M${X} ${y + 34} L${X} ${ys[i + 1] - 24}"/><path class="plink__beam" data-i="${i}" pathLength="1" d="M${X} ${y + 34} L${X} ${ys[i + 1] - 24}"/>`;
      g += `<path class="pleader" d="M${X + 52} ${y} H${X + 96}"/>`;
      g += `<g class="slab" data-i="${i}"><ellipse class="slab__glow" cx="${X}" cy="${y + 26}" rx="74" ry="20"/>
        <g class="slab__body"><polygon class="sl" points="${X - 48},${y} ${X},${y + 24} ${X},${y + 34} ${X - 48},${y + 10}"/>
        <polygon class="sr" points="${X},${y + 24} ${X + 48},${y} ${X + 48},${y + 10} ${X},${y + 34}"/>
        <polygon class="st" points="${X},${y - 24} ${X + 48},${y} ${X},${y + 24} ${X - 48},${y}"/></g></g>`;
    });
    const labels = steps.map((st, i) => `<li class="pstep" data-i="${i}" style="top:${ys[i] - 21}px"><span class="pstep__ic">${ICON[st[2]]}</span><span class="pstep__t"><b>${st[0]}</b><small>${st[1]}</small></span><span class="pstate"><i></i><em>待機</em></span></li>`).join('');
    /* releases per month: a clear rising trend with some month-to-month variation (not 14 near-equal bars) */
    let bars = ''; for (let i = 0; i < 14; i++) bars += `<i style="--h:${Math.min(1, 0.14 + 0.78 * Math.pow(i / 13, 1.35) + 0.1 * Math.sin(i * 2.3)).toFixed(2)}"></i>`;
    return `<div class="pipe tiltable" data-demo="pipe" data-rel="${n}">
      <p class="vlabel"><span>AGENT PIPELINE</span><em>開発フロー</em></p>
      <svg class="pipe__svg" viewBox="0 0 600 440" aria-hidden="true">
        <defs><radialGradient id="slabGlow"><stop offset="0" style="stop-color:var(--acc);stop-opacity:.34"/><stop offset=".55" style="stop-color:var(--acc);stop-opacity:.12"/><stop offset="1" style="stop-color:var(--acc);stop-opacity:0"/></radialGradient></defs>${g}</svg>
      <ul class="pipe__steps">${labels}</ul>
      <div class="pipe__rel">
        <p class="pipe__relh"><span>${ICON.ship}RELEASE</span><b class="pipe__no">#${String(n).padStart(3, '0')}</b></p>
        <span class="pipe__env">Production</span>
        <ul class="pipe__log"><li data-l="2"><i></i>コードを生成</li><li data-l="3"><i></i>テストケース <b data-pass>0</b>件</li><li data-l="4"><i></i>本番にリリース</li></ul>
        <div class="pipe__bars">${bars}</div>
        <p class="pipe__relf">年間<em>${n}</em>回以上の<br>アップデート</p>
      </div>
    </div>`;
  }
  /* 02 voice — glassy orb inside a ring of live level bars */
  function orbVis() {
    let eq = ''; for (let i = 0; i < 7; i++) eq += `<i style="--i:${i}"></i>`;
    let ring = ''; const N = 56;
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      ring += `<line data-i="${i}" x1="${(260 + c * 70).toFixed(1)}" y1="${(148 + s * 70).toFixed(1)}" x2="${(260 + c * 78).toFixed(1)}" y2="${(148 + s * 78).toFixed(1)}"/>`; }
    const chips = [['年収アップ', 26, 70, 0, .92], ['リモート可', 382, 52, 1, .84], ['マネジメント志向', 360, 178, 2, .71]];
    const links = ['M184 132 C160 126, 170 92, 150 92', 'M336 128 C356 112, 360 74, 382 74', 'M334 168 C350 184, 344 200, 360 200'];
    return `<div class="orbv tiltable" data-demo="orb">
      <p class="vlabel"><span>VOICE</span><em>面談音声の解析</em></p>
      <div class="orbv__halo"></div>
      <svg class="orbv__ring" viewBox="0 0 520 360" aria-hidden="true">${ring}</svg>
      <svg class="orbv__links" viewBox="0 0 520 360" aria-hidden="true">${links.map((d, i) => `<path data-k="${i}" pathLength="1" d="${d}"/>`).join('')}</svg>
      <div class="orbv__orb"><span class="eq">${eq}</span></div>
      <span class="orbv__state"><span class="ic">${ICON.mic}</span><em>聞き取り中</em><b class="orbv__time">00:00</b></span>
      ${chips.map((c) => `<span class="ochip" data-k="${c[3]}" style="left:${c[1]}px;top:${c[2]}px;--conf:${c[4]}"><span class="ochip__ic">${ICON.tag}</span><span class="ochip__t">${c[0]}<i class="ochip__bar"><b></b></i></span></span>`).join('')}
      <p class="orbv__tx"><b>求職者</b><span class="orbv__line"></span><i class="caret"></i></p>
    </div>`;
  }
  /* 03 retrieval — plan → scored sources → proposal */
  function retVis() {
    const jobs = [['事業企画', .94, 'A'], ['プロダクト', .58, 'B'], ['マーケティング', .31, 'C']];   /* fit spread wide enough to read the ranking */
    /* one 460px column (x 30–490) shared by the label, the query bar, the three cards and the proposal;
       even 30px gaps bar → cards → proposal. Only the winning card (A) connects down, straight into the proposal. */
    const CW = 144, xs = jobs.map((_, i) => 30 + i * (CW + 14));   /* 30 / 188 / 346 */
    const up = xs.map((x, i) => `<path class="lk lk--up" data-i="${i}" pathLength="1" d="M${x + CW / 2} 88 L${x + CW / 2} 118"/>`).join('');
    const dn = `<path class="lk lk--dn" data-i="0" pathLength="1" d="M${xs[0] + CW / 2} 218 L${xs[0] + CW / 2} 254"/>`;   /* from A's lifted bottom edge */
    return `<div class="ret tiltable" data-demo="ret">
      <p class="vlabel"><span>MATCHING</span><em>求人案解析</em></p>
      <svg class="ret__links" viewBox="0 0 520 372" aria-hidden="true">${up}${dn}</svg>
      <div class="ret__q"><span class="ret__qi">${ICON.search}</span><span class="ret__ql">キャリアプラン</span><span class="ret__qt"></span><i class="caret"></i><span class="ret__model">${ICON.spark}ASSIGN AI</span></div>
      ${jobs.map((j, i) => `<div class="rcard" data-i="${i}" data-fit="${j[1]}" style="left:${xs[i]}px"><span class="rcard__tag">提案</span>
        <p class="rcard__h"><span class="rcard__ic">${ICON.bld}</span><b>株式会社〇〇</b></p><small>${j[0]}</small>
        <i class="rcard__sk"></i><i class="rcard__sk" style="width:62%"></i>
        <p class="rcard__f"><i class="rcard__bar"><b></b></i><span>適合 ${j[2]}</span></p></div>`).join('')}
      <div class="ret__ans"><p class="ret__ah"><span class="ret__spark">${ICON.spark}</span>PROPOSAL<em>提案 01</em></p>
        <p class="ret__at"><b>株式会社〇〇｜事業企画</b></p>
        <p class="ret__af"><span class="flag flag--good">魅力 年収・リモート</span><span class="flag flag--warn">懸念 勤務地</span></p></div>
    </div>`;
  }
  function features2(el) {
    const tone = el.dataset.tone || 'light';
    const ck = `<ul class="f2checks"><li>デザインシステム整備によるFigma to Code</li><li>rules.整備によるテストケースまでの自動生成</li></ul>`;
    const txt = (no, cat, ttl, body) => `<div class="f2txt">
        <p class="f2no"><b>${no}</b><span>SERVICE FEATURE ${no}<em>${cat}</em></span></p>
        <h3 class="f2ttl">${ttl}</h3><p class="f2body">${body}</p>${ck}</div>`;
    const vis = (w, h, inner) => `<div class="f2vis"><div class="stage-wrap" style="--sw:${w};--sh:${h}"><div class="stage">${inner}</div></div></div>`;
    return `
<section class="feat2 t-${tone}" id="features">
  <div class="frame frame--open">
    <header class="feat2__head sh sh--c">
      <span class="pill" data-rv>Service Feature</span>
      <h2 class="sh__h" data-rv style="--d:.08s"><span>サービス特長</span><span class="dim">人の価値を高める、3つのAI活用。</span></h2>
    </header>
    <div class="f2grid">
      <article class="f2card f2card--wide" id="f1" data-rv>
        ${vis(600, 440, pipeVis())}
        ${txt('01', 'AI駆動開発', '年間70回以上のアップデートを<br>実現するAI駆動開発', 'アサインでは就活時から転職、その先の活躍支援まで一貫するために基幹システムは全て内製化。求職者起点の両面エージェントの実現している高速開発プロセス。')}
      </article>
      <article class="f2card" id="f2" data-rv style="--d:.08s">
        ${vis(520, 360, orbVis())}
        ${txt('02', '音声解析', '面談の“声”から、<br>一人ひとりの要望を読み解く音声解析', '面談や説明会音声データを解析し、一人ひとりの要望に最適な支援を。')}
      </article>
      <article class="f2card" id="f3" data-rv style="--d:.16s">
        ${vis(520, 372, retVis())}
        ${txt('03', '求人案解析', 'キャリアプランを叶える<br>条件提案を実現する求人案解析', '＊件以上の案件から、提案するために＊＊はデータを＊＊＊＊解析')}
      </article>
    </div>
  </div>
</section>`;
  }

  const T = { header, crumb, concept, features, features2, data, outreach, news, app, footer };
  document.querySelectorAll('[data-sec]').forEach((el) => {
    const f = T[el.dataset.sec]; if (!f) return;
    el.outerHTML = f(el);
  });
  document.querySelectorAll('[data-mini]').forEach((el) => { el.innerHTML = miniViz(el.dataset.mini); });
  /* reuse a W1 feature visual anywhere: <div data-w1vis="pipe|orb|ret" data-n="200"> (feat2.js then runs it).
     A unique attribute on purpose: W3 uses data-vis="0|1|2" for its own stage. */
  const W1VIS = { pipe: (el) => pipeVis(+el.dataset.n || 70), orb: () => orbVis(), ret: () => retVis() };
  document.querySelectorAll('[data-w1vis]').forEach((el) => { const f = W1VIS[el.dataset.w1vis]; if (f) el.outerHTML = f(el); });

  /* version switcher (demo only). window.LP_VSW = false leaves it out (hand-off package);
     an entry [href, label, 'dl', title, filename] is a download button, shown first (filename for data: hrefs) */
  const files = window.LP_VSW === false ? [] : window.LP_VSW || [['v1-laser-dark.html', 'V1 Dark'], ['v2-laser-light.html', 'V2 Light'], ['v3-wires-light.html', 'V3 Wires'], ['v4-ace-neon.html', 'V4 Neon A'], ['index.html', 'Index']];
  if (files.length) {
    const here = location.pathname.split('/').pop();
    const dlIc = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10"/></svg>';
    const sw = document.createElement('nav'); sw.className = 'vsw';
    const dl = files.filter((f) => f[2] === 'dl'), nav = files.filter((f) => f[2] !== 'dl');
    if (!nav.length) sw.classList.add('vsw--solo');   // Download only (standalone): a compact pill, not a full-width bar on SP
    sw.innerHTML = dl.map((f) => `<a href="${f[0]}" class="vsw__dl" download="${f[4] || ''}" title="${f[3] || ''}">${dlIc}<span>${f[1]}</span></a>`).join('')
      + (dl.length && nav.length ? '<i class="vsw__sep" aria-hidden="true"></i>' : '')
      + nav.map((f) => `<a href="${f[0]}" class="${f[0] === here ? 'is-on' : ''}">${f[1]}</a>`).join('');
    document.body.appendChild(sw);
  }
  window.LPX = { miniViz };
})();
