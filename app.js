(() => {
  "use strict";
  const { items, adapters, USE_ORDER, TYPES } = window.DATA;
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const adById = Object.fromEntries(adapters.map((a) => [a.id, a]));
  const $ = (s, el = document) => el.querySelector(s);
  const main = $("#main"), dlg = $("#detail"), tip = $("#tip"), live = $("#live");

  const USE = { all: "特になし", bass: "低音", voice: "声", game: "ゲーム", flat: "素直な音" };
  const ADV = { 0: "定番の", 1: "少し変わった", 2: "挑戦的な" };
  const ADVN = { 0: "定番", 1: "少し変わり種", 2: "挑戦的" };
  const BUDGETS = [4000, 5000, 6500, 7500, 10000];
  const VERDICT = { pick: "推し", ok: "候補", skip: "見送り", same: "Castorと同系統", over: "予算超え", ref: "基準機" };
  const KIND = { measured: "測定", review: "レビュー", maker: "メーカー値" };
  const BANDS = [["bass", "低音"], ["low", "中低音のへこみ"], ["peak", "高音側の山"], ["high", "5〜6kHz付近"]];

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const yen = (n) => n.toLocaleString("ja-JP") + "円";
  const day = (s) => {
    if (!s) return "日付不明";
    const [y, m, d] = s.split("-");
    return d ? `${+m}月${+d}日` : `${y}年${+m}月`;
  };
  const priceText = (o) => (o.approx ? "約" : "") + yen(o.price).replace("円", "") + (o.max ? "〜" + o.max.toLocaleString("ja-JP") : "") + "円";
  const best = (x) => (x.offers || []).filter((o) => !o.avoid).sort((a, b) => a.price - b.price)[0];
  const ext = (url, text, cls = "") => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}<span class="vh">（別タブで開く）</span></a>`;
  const shopLabel = (o) => (/kakaku\.com/.test(o.url || "") ? "価格.com" : o.shop);

  const shortName = (x) => x.name.replace(/^(KBEAR|KZ|TANGZU|MOONDROP|TRUTHEAR|TANCHJIM|KEFINE|CVJ|GK|CCA|CCZ|DUNU|TWISTURA|Celest|PULA|NICEHCK|HZSOUND|TINHIFI) /, "");

  // ---- 状態 ----
  const S = { use: "all", adv: 2, budget: 6500, need: true, q: "", show: "buy", type: "", sort: "rec", cmp: [null, null, null] };
  try {
    const c = JSON.parse(localStorage.getItem("cmp"));
    S.cmp = Array.isArray(c) && c.length === 3 ? c.map((id) => (byId[id] && !byId[id].ref ? id : null)) : ["kb02", "redlion", null];
  } catch { S.cmp = ["kb02", "redlion", null]; }
  const slotOf = (id) => S.cmp.indexOf(id) + 1 || 1; // 比較中の機種は、どの画面でも同じ色
  const saveCmp = () => { try { localStorage.setItem("cmp", JSON.stringify(S.cmp)); } catch { /* 保存できない環境では毎回初期値 */ } };

  // ---- 値段 ----
  function cost(item) {
    const o = best(item);
    const a = S.need && item.adapter ? adById[item.adapter] : null;
    const ao = a && best(a);
    return { o, a, ao, total: o.price + (ao ? ao.price : 0), shipUnknown: o.ship !== "in" || (ao && ao.ship !== "in") };
  }

  function choose() {
    const order = USE_ORDER[S.use];
    const inBudget = (id) => cost(byId[id]).total <= S.budget;
    const here = order[S.adv];
    const hit = here.find(inBudget);
    if (hit) return { id: hit };
    const near = [0, 1, 2].filter((a) => a !== S.adv).sort((a, b) => Math.abs(a - S.adv) - Math.abs(b - S.adv));
    let alt = null;
    for (const a of near) { alt = order[a].find(inBudget); if (alt) break; }
    let why;
    if (!here.length) why = `「${USE[S.use]}」に合う${ADV[S.adv]}機種は、調べた中になかった。`;
    else {
      const c = here.map((id) => [id, cost(byId[id]).total]).sort((a, b) => a[1] - b[1])[0];
      why = `${ADV[S.adv]}機種は${yen(S.budget)}に届かない。一番安い${byId[c[0]].name}で${yen(c[1])}。`;
    }
    return { id: alt, why };
  }

  // ---- 部品 ----
  const ICON = {
    phone: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="9" y="4" width="14" height="24" rx="3"/><path d="M14 24h4"/></svg>',
    adapter: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="12" width="8" height="8" rx="3"/><path d="M11 16h4"/><rect x="15" y="10" width="14" height="12" rx="3"/><path d="M25 16h.01"/></svg>',
    ear: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 27v-8a8 8 0 1 1 11 6.500c-3 1.200-4-1-7-1"/><circle cx="18" cy="16" r="3"/></svg>',
  };
  function pathHTML(item) {
    const c = cost(item);
    const n = (icon, name, sub) => `<li><span class="ic">${ICON[icon]}</span><b>${esc(name)}</b><span>${sub}</span></li>`;
    return `<ol class="path" aria-label="つなぎ方と値段">
      ${n("phone", "スマホ", "USB-C")}
      ${item.adapter ? n("adapter", c.a ? c.a.name.replace("FiiO ", "") : "変換", c.a ? yen(c.ao.price) : "手持ち") : ""}
      ${n("ear", shortName(item), priceText(c.o))}
    </ol>`;
  }
  function totalHTML(item) {
    const c = cost(item);
    const ship = c.shipUnknown ? "送料は一部未確認" : "送料込み";
    return `<p class="total"><strong>${c.total.toLocaleString("ja-JP")}<small>円</small></strong>
      <span>${c.a ? "変換込み、" : ""}${ship}<br>${day(c.o.seen)}に見た新品の値段</span></p>`;
  }

  // 帯域ごとの点グラフ。1機種1段なので値が同じでも重ならない。
  function bandsHTML(list) {
    const lo = 55, hi = 75, pos = (v) => ((v - lo) / (hi - lo)) * 100;
    const mid = (r) => (r[0] + r[1]) / 2;
    const val = (r) => (r[0] === r[1] ? `${r[0]}` : `${r[0]}〜${r[1]}`);
    const cls = (x) => (x.item.ref ? "ref" : "s" + x.slot);
    const rows = BANDS.map(([k, label]) => `<div class="band"><div class="bl">${label}</div><div class="plot">
      ${list.map((x) => {
        const r = x.item.fr[k];
        const t = `${x.item.name}|${val(r)}dB|${label}（${r[2]}）`;
        return `<div class="lane"><span class="dot ${cls(x)}" tabindex="0" role="img" aria-label="${esc(`${x.item.name} ${label} ${val(r)}dB ${r[2]}`)}" data-tip="${esc(t)}" style="left:${pos(mid(r))}%"></span></div>`;
      }).join("")}</div></div>`).join("");
    const ticks = [55, 60, 65, 70, 75].map((t) => `<span style="left:${pos(t)}%">${t}</span>`).join("");
    return `<figure class="chart">
      <ul class="legend">${list.map((x) => `<li><i class="dot ${cls(x)}"></i>${esc(x.item.name)}</li>`).join("")}</ul>
      ${rows}
      <div class="band axis"><div class="bl"></div><div class="plot">${ticks}</div></div>
      <figcaption>音の大きさ（dB）。右ほど大きい。測定グラフを目で読んだ値で、1dB前後ずれうる。</figcaption>
      <details><summary>数値で見る</summary><div class="scroll" tabindex="0" role="region" aria-label="帯域ごとの測定値"><table class="nums"><thead><tr><th scope="col">機種</th>${BANDS.map((b) => `<th scope="col">${b[1]}</th>`).join("")}</tr></thead>
      <tbody>${list.map((x) => `<tr><th scope="row">${ext(x.item.fr.url, x.item.name)}</th>${BANDS.map(([k]) => `<td>${val(x.item.fr[k])}<small>${esc(x.item.fr[k][2])}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div></details>
    </figure>`;
  }

  function offersHTML(x) {
    if (!x.offers.length) return `<p class="mute">国内の値段を確認できていない。</p>`;
    const max = Math.max(...x.offers.map((o) => o.price)), b = best(x);
    return `<ul class="offers">${[...x.offers].sort((p, q) => p.price - q.price).map((o) => {
      const top = o === b && x.offers.length > 1;
      const meta = [day(o.seen) + (o.seen ? "に見た" : ""), o.ship === "in" ? "送料込み" : "送料は未確認", o.via].filter(Boolean).join("、");
      return `<li class="${top ? "best" : ""}">
        <div class="ol"><b>${o.url ? ext(o.url, shopLabel(o) === o.shop ? o.shop : `${o.shop}（価格.com経由）`) : esc(o.shop)}</b>${top ? '<em class="tag on">最安</em>' : ""}${o.avoid ? '<em class="tag warn">勧めない</em>' : ""}<strong>${priceText(o)}</strong></div>
        ${x.offers.length > 1 ? `<div class="bar" aria-hidden="true"><i style="width:${(o.price / max) * 100}%"></i></div>` : ""}
        <p>${esc(meta)}${o.note ? `。${esc(o.note)}` : ""}</p></li>`;
    }).join("")}</ul>${x.offersNote ? `<p class="mute">${esc(x.offersNote)}</p>` : ""}`;
  }
  const evidenceHTML = (x) => x.evidence.length
    ? `<ul class="ev">${x.evidence.map(([k, t, u]) => `<li><em class="tag ${k}">${KIND[k]}</em><span>${u ? ext(u, t) : esc(t)}</span></li>`).join("")}</ul>`
    : `<p class="mute">個別に載せられる出典はない。</p>`;
  const cmpBtn = (id) => {
    const on = S.cmp.includes(id);
    return `<button type="button" class="btn" data-cmp="${id}" aria-pressed="${on}">${on ? "比較から外す" : "比較に入れる"}</button>`;
  };

  // ---- 選ぶ ----
  const sel = (key, label, opts) => `<label><span class="vh">${label}</span><select data-key="${key}">${opts.map(([v, t]) => `<option value="${v}"${String(S[key]) === String(v) ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
  function resultHTML() {
    const r = choose();
    if (!r.id) return `<div class="wrap result none"><p class="notice">${esc(r.why)}この予算に入る代わりの機種もない。</p><button type="button" class="btn main" data-budget="next">予算を上げる</button></div>${othersHTML(null)}`;
    const x = byId[r.id], c = cost(x);
    return `<div class="wrap result">
      ${r.why ? `<p class="notice">${esc(r.why)}代わりに「${ADVN[x.adv]}」の枠から選んだ。</p>` : ""}
      <section class="hero" aria-labelledby="r-name">
        <p class="kind">${esc(x.kind)}</p>
        <h2 id="r-name">${esc(x.name)}</h2>
        <p class="feel">${esc(x.feel)}</p>
        ${pathHTML(x)}
        ${totalHTML(x)}
        <div class="acts">${c.o.url ? ext(c.o.url, `${shopLabel(c.o)}で${shortName(x)}を見る`, "btn main") : ""}
          <a class="btn" href="#pick/${x.id}">詳しく</a></div>
      </section>
      <section class="diff" aria-labelledby="r-diff">
        <h3 id="r-diff">KZ Castorとの違い</h3>
        <p>${esc(x.vs || "比べた感想は見つけられていない。")}</p>
        ${x.fr ? bandsHTML([{ item: byId.castor }, { item: x, slot: slotOf(x.id) }]) : `<p class="mute">この機種の測定値は載せていない。違いはレビューをもとに書いた。</p>`}
        <h3>買う前に</h3>
        <p>${esc(x.risk)}</p>
        ${x.bad ? `<p><b>向かない人</b> ${esc(x.bad)}</p>` : ""}
      </section>
    </div>${othersHTML(x.id)}`;
  }
  const PRESETS = [
    { t: "無難にいく", id: "redlion", s: { use: "all", adv: 0, budget: 6500, need: true } },
    { t: "変換込みで5,000円以内", id: "duonic", s: { use: "all", adv: 1, budget: 5000, need: true } },
    { t: "変換を買わない", id: "bunnydsp", s: { use: "all", adv: 0, budget: 4000, need: true } },
    { t: "面白さで選ぶ", id: "kb02", s: { use: "all", adv: 2, budget: 6500, need: true } },
  ];
  function othersHTML(cur) {
    return `<section class="wrap others" aria-labelledby="o-h"><h2 id="o-h">別の選び方なら</h2><ul>${PRESETS.map((p, i) => {
      if (p.id === cur) return "";
      const x = byId[p.id], keep = S.need; S.need = true; const c = cost(x); S.need = keep;
      return `<li><button type="button" data-preset="${i}"><span>${p.t}</span><b>${esc(x.name)}</b><small>${c.a ? "変換込み" : "変換不要"} ${yen(c.total)}</small></button></li>`;
    }).join("")}</ul></section>`;
  }
  function viewPick() {
    main.innerHTML = `<section class="ask"><div class="wrap"><h1 class="vh">イヤホンを選ぶ</h1>
      <form class="say" aria-label="条件">
        <span class="ph">重視は${sel("use", "重視する音", Object.entries(USE))}で、</span>
        <span class="ph lead0">${sel("adv", "冒険度", Object.entries(ADV))}1本を。</span>
        <span class="ph">予算は${sel("need", "変換を含めるか", [["true", "変換込み"], ["false", "イヤホンだけ"]])}で</span>
        <span class="ph lead0">${sel("budget", "予算", BUDGETS.map((b) => [b, yen(b)]))}まで。</span>
      </form></div></section><div id="result">${resultHTML()}</div>`;
  }
  function refreshPick(announce) {
    $("#result").innerHTML = resultHTML();
    main.querySelectorAll("select[data-key]").forEach((s) => { s.value = String(S[s.dataset.key]); });
    if (announce) { const n = $("#r-name"); live.textContent = n ? `${n.textContent}を表示` : "合う機種なし"; }
  }

  // ---- 比べる ----
  function viewCompare() {
    const picked = S.cmp.map((id, i) => id && { item: byId[id], slot: i + 1 }).filter(Boolean);
    const cols = [{ item: byId.castor }, ...picked];
    const full = picked.length === 3;
    const cell = (v) => (v == null || v === "" ? '<span class="mute">未確認</span>' : v);
    const T = (k) => (x) => (x[k] ? esc(x[k]) : null);
    const NONE = '<span class="mute" aria-hidden="true">–</span><span class="vh">基準機なので空欄</span>';
    const N = (f) => (x) => (x.ref ? NONE : f(x));
    const rows = [
      ["値段", (x) => { const o = best(x); return x.ref ? NONE : o ? `<strong>${priceText(o)}</strong><small>${esc(o.shop)}、${day(o.seen)}${o.ship === "in" ? "、送料込み" : "、送料未確認"}</small>` : null; }],
      ["変換込みの合計", (x) => { if (x.ref) return NONE; if (!best(x) || x.light && !x.adapter) return null; const k = S.need; S.need = true; const c = cost(x); S.need = k; return `<strong>${yen(c.total)}</strong><small>${c.a ? esc(c.a.name) + "と合わせて" : "変換不要"}</small>`; }],
      ["音", T("feel")], ["Castorとの違い", (x) => (x.ref ? NONE : T("vs")(x))],
      ["買う前に知ること", (x) => (x.ref ? NONE : esc(x.risk || x.why || "") || null)],
      ["向く人", N(T("good"))], ["向かない人", N(T("bad"))],
      ["仕組み", T("kind")],
      ["レビュー集計", (x) => (x.score ? `<strong>${x.score.toFixed(1)}</strong><small>10点満点、IEMRanking</small>` : null)],
      ["端子", T("plug")], ["冒険度", (x) => ADVN[x.adv]],
    ];
    const useful = rows.filter(([l, f]) => cols.some((c) => !c.item.ref && f(c.item) != null) || l === "値段");
    const fr = cols.filter((c) => c.item.fr), nofr = picked.filter((c) => !c.item.fr).map((c) => c.item.name);
    const opt = (v, t) => items.filter((i) => v.includes(i.verdict) && !S.cmp.includes(i.id)).map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join("");
    main.innerHTML = `<div class="wrap page"><h1>比べる</h1>
      <p class="lead">KZ Castorを基準に、3機種まで並べる。</p>
      <div class="adder"><label for="add">機種を足す</label><select id="add" ${full ? "disabled" : ""}><option value="">${full ? "3機種まで。どれか外すと足せる" : "選ぶ"}</option>
        <optgroup label="推し・候補">${opt(["pick", "ok"])}</optgroup><optgroup label="見送った機種">${opt(["skip", "same"])}</optgroup><optgroup label="予算超え">${opt(["over"])}</optgroup></select></div>
      ${picked.length ? `<div class="scroll" tabindex="0" role="region" aria-label="比較表"><div class="cmp" role="table" aria-label="機種の比較" style="--n:${cols.length}">
        <div role="row" class="hd"><span role="columnheader" class="lab"><span class="vh">項目</span></span>${cols.map((c) => `<div role="columnheader"><i class="dot ${c.item.ref ? "ref" : "s" + c.slot}"></i><a href="#compare/${c.item.id}">${esc(c.item.name)}</a>${c.item.ref ? "" : `<button type="button" class="x" data-cmp="${c.item.id}" aria-label="${esc(c.item.name)}を外す">外す</button>`}</div>`).join("")}</div>
        ${useful.map(([l, f]) => `<div role="row"><span role="rowheader" class="lab">${l}</span>${cols.map((c) => `<div role="cell">${cell(f(c.item))}</div>`).join("")}</div>`).join("")}
      </div></div>
      <h2>測定で比べる</h2>${fr.length > 1 ? bandsHTML(fr) : ""}${nofr.length ? `<p class="mute">${nofr.map(esc).join("、")}は測定値を載せていない。</p>` : ""}`
      : `<p class="notice">まだ機種がない。上から選ぶか、<a href="#list">一覧</a>で気になる機種を開いて足す。</p>`}
    </div>`;
  }
  function toggleCmp(id) {
    const i = S.cmp.indexOf(id);
    if (i >= 0) { S.cmp[i] = null; live.textContent = `${byId[id].name}を比較から外した`; }
    else {
      const free = S.cmp.indexOf(null);
      if (free < 0) { live.textContent = "比較は3機種まで"; return false; }
      S.cmp[free] = id; live.textContent = `${byId[id].name}を比較に入れた`;
    }
    saveCmp(); badge(); return true;
  }
  const badge = () => { const n = S.cmp.filter(Boolean).length; $('[data-tab="compare"]').innerHTML = `比べる${n ? `<sup aria-label="${n}機種">${n}</sup>` : ""}`; };

  // ---- 一覧 ----
  const SHOW = { buy: "買う候補", skip: "見送り", all: "全部" };
  function listRows() {
    const q = S.q.trim().toLowerCase();
    const rank = { pick: 0, ok: 1, skip: 2, same: 3, over: 4 };
    const xs = items.filter((i) => !i.ref
      && (S.show === "all" || (S.show === "buy") === (i.verdict === "pick" || i.verdict === "ok"))
      && (!S.type || TYPES[S.type][1].includes(i.id))
      && (!q || [i.name, i.full, i.kind, i.feel, i.why, i.plug].join(" ").toLowerCase().includes(q)));
    const p = (i) => best(i)?.price ?? Infinity;
    if (S.sort === "price") xs.sort((a, b) => p(a) - p(b));
    else if (S.sort === "score") xs.sort((a, b) => (b.score || 0) - (a.score || 0));
    else xs.sort((a, b) => rank[a.verdict] - rank[b.verdict]);
    if (!xs.length) return `<p class="notice">合う機種がない。言葉を短くするか、種類を「すべて」に、表示を「全部」に切り替える。</p>`;
    return `<p class="count">${xs.length}機種</p><ul class="rows">${xs.map((i) => { const o = best(i); return `<li><a href="#list/${i.id}">
      <span class="nm"><b>${esc(i.name)}</b><em class="tag v-${i.verdict}">${VERDICT[i.verdict]}</em></span>
      <span class="ds">${esc(i.light ? [i.feel, i.why].filter(Boolean).join("。") : i.feel)}</span>
      <span class="sc">${i.score ? `評価 ${i.score.toFixed(1)}/10` : ""}</span>
      <span class="pr">${o ? `<b>${priceText(o)}</b><small>${day(o.seen)}</small>` : "<small>値段は未確認</small>"}</span></a></li>`; }).join("")}</ul>`;
  }
  function viewList() {
    main.innerHTML = `<div class="wrap page"><h1>一覧</h1>
      <div class="tools"><input type="search" id="q" placeholder="機種名、USB-C、平面駆動など" aria-label="機種を探す" value="${esc(S.q)}">
      <div class="seg" role="group" aria-label="表示する機種">${Object.entries(SHOW).map(([k, v]) => `<button type="button" data-show="${k}" aria-pressed="${S.show === k}">${v}</button>`).join("")}</div>
      <label class="sort"><span>種類</span><select id="type"><option value="">すべて</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}</select></label>
      <label class="sort"><span>並べ方</span><select id="sort"><option value="rec">勧める順</option><option value="price">安い順</option><option value="score">レビュー集計順</option></select></label></div>
      <div id="rows">${listRows()}</div></div>`;
    $("#sort").value = S.sort; $("#type").value = S.type;
  }

  // ---- 変換 ----
  function viewAdapter() {
    const [a, b, ...rest] = adapters;
    const big = (x) => `<section class="ad" aria-labelledby="a-${x.id}"><p class="kind">${esc(x.role)}</p><h2 id="a-${x.id}">${esc(x.name)}</h2><p class="feel">${esc(x.line)}</p>
      <dl><div><dt>出力</dt><dd>${esc(x.power)} <em class="tag maker">メーカー値</em></dd></div><div><dt>EQ</dt><dd>${esc(x.eq)}</dd></div><div><dt>弱点</dt><dd>${esc(x.risk)}</dd></div></dl>
      <h3>店ごとの値段</h3>${offersHTML(x)}
      <h3>使うとき</h3><ul class="plain">${x.more.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
      ${x.evidence.length ? `<h3>根拠</h3>${evidenceHTML(x)}` : ""}</section>`;
    main.innerHTML = `<div class="wrap page"><h1>変換</h1><p class="lead">USB-Cしかないスマホに、3.5mmのイヤホンをつなぐ部品。迷ったらJA11。国内の店で安く買うならQlink-CかNK1 MAX。</p>
      <div class="two">${big(a)}${big(b)}</div>
      <h2>ほかの変換</h2><ul class="rows flat">${rest.map((x) => { const o = best(x); return `<li><div><span class="nm"><b>${esc(x.name)}</b></span><span class="ds">${esc(x.risk)}出力は${esc(x.power)}、EQは${esc(x.eq)}。${x.evidence.map((e) => ext(e[2], e[1])).join("")}</span><span class="sc"></span><span class="pr"><b>${o.url ? ext(o.url, priceText(o)) : priceText(o)}</b><small>${day(o.seen)}</small></span></div></li>`; }).join("")}</ul></div>`;
  }

  // ---- 見方 ----
  function viewAbout() {
    const L = (u, t) => ext(u, t);
    main.innerHTML = `<div class="wrap page text"><h1>見方</h1>
      <p class="lead">実物は聴いていない。測定、レビュー、メーカーの値を集めて、勧める順をこのサイトで決めた。</p>
      <h2>根拠の種類</h2><dl class="defs">
        <div><dt><em class="tag measured">測定</em></dt><dd>同じ測定環境（Super* Review、711系カプラー、60dBで正規化）のグラフを目で読んだ値。5機種だけにある。</dd></div>
        <div><dt><em class="tag review">レビュー</em></dt><dd>音の印象、装着感、点数、故障の報告。人の意見なので割れる。</dd></div>
        <div><dt><em class="tag maker">メーカー値</em></dt><dd>変換の出力など。第三者は確かめていない。</dd></div>
        <div><dt>判断</dt><dd>推し、候補、見送り、冒険度、勧める順。このサイトの考えで、点数ではない。</dd></div></dl>
      <h2>値段</h2><ul class="plain">
        <li>値段には見た日を付けた。買う前に店のページで確かめる。中古は入れていない。</li>
        <li>AliExpressはログインせず、日本宛ての円表示で見た。</li>
        <li>Amazonの商品ページは開けていない。値段は価格.comの掲載値で、在庫と販売元は未確認。</li>
        <li>「日付不明」は、載っていたページに日付がなかったもの。</li></ul>
      <h2>返品と税金</h2><ul class="plain">
        <li>リンクを付けたAliExpressのイヤホンと変換は、90日以内の返品無料と書いてあった（12月29日）。</li>
        <li>${L("https://www.rakuten.co.jp/e-earphone/info2.html", "eイヤホン楽天市場店")}は、初期不良なら到着後14日以内に連絡する決まり。</li>
        <li>合計1万円以下の輸入は、一部の品目を除いて${L("https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2026/explanation/PDF/p0823-0860.pdf", "関税も消費税もかからない")}（2026年12月時点）。</li>
        <li>AliExpressの「よりどり」はKB02が3,750円、Red Lionが3,450円からになるが、3点買わないと送料が無料にならない。</li>
        <li>海外の専門店は、${L("https://hifigo.com/pages/track-order", "HiFiGo")}が50ドル以上で送料無料なので1本では不利。${L("https://keephifi.com/products/kbear-kb02", "KeepHiFiのKB02")}は売り切れだった。</li></ul>
      <h2>評価が割れている所</h2><ul class="plain">
        <li>レビュー集計はIEMRankingの10点満点の値。レビュアーごとの甘さをならした点なので、4〜5点台でも悪い点ではない。</li>
        <li>IEMRankingの集計はRed Lion 5.2、竹III 4.6、Castor 4.3。両方を採点した7人のうち6人が、竹IIIよりRed Lionを上にした。</li>
        <li>Super* Reviewは逆で、竹IIIとGATEが星4、Red Lionが星3。</li></ul>
      <h2>確かめられていないこと</h2><ul class="plain">
        <li>Red Lionの片側が鳴らなくなる報告の件数。</li>
        <li>GATEなど「送料は未確認」とした店の送料。</li>
        <li>12月29日に足した機種の多くは、評価が1〜2か所ぶんしかない。海外の値段しか見つからない機種は「値段は未確認」にした。</li>
        <li>KZ PRXにKA11が合うかどうか。出力からの推測。</li></ul>
      <h2>主な出典</h2><ul class="plain">
        <li>${L("https://www.iemranking.com/show/kz-castor", "IEMRanking")}、${L("https://www.scarbir.com", "Scarbir")}、${L("https://bisonicr.ldblog.jp/", "bisonicr")}、${L("https://squig.link/?share=Tangzu_Waner_Red_Lion", "squig.link")}</li>
        <li>${L("https://hamham-audio.com/entry/kz-iem-recommend-2025-12", "KZ各機種の解説")}、${L("https://deathcoreweb.com/chinese-earphones/", "安い中華イヤホンの一覧")}</li></ul>
      <p class="mute">広告やアフィリエイトのリンクは入っていない。商品写真とロゴは使っていない。</p></div>`;
  }

  // ---- 詳細 ----
  function detailHTML(x) {
    const sec = (h, b) => (b ? `<section><h3>${h}</h3>${b}</section>` : "");
    const p = (t) => (t ? `<p>${esc(t)}</p>` : "");
    return `<div class="dh"><div><em class="tag v-${x.verdict}">${VERDICT[x.verdict]}</em><h2 id="d-name" tabindex="-1">${esc(x.full || x.name)}</h2>${x.kind ? `<p class="kind">${esc(x.kind)}</p>` : ""}</div>
      <button type="button" class="close" data-close>閉じる</button></div>
      <div class="db"><div>
      ${x.why ? sec("見送った理由", p(x.why)) : ""}
      ${sec("音", p(x.feel || "音の傾向がわかる評価を見つけられていない。"))}
      ${x.ref ? "" : sec("KZ Castorとの違い", p(x.vs))}
      ${x.good || x.bad ? sec("向き不向き", (x.good ? `<p><b>向く人</b> ${esc(x.good)}</p>` : "") + (x.bad ? `<p><b>向かない人</b> ${esc(x.bad)}</p>` : "")) : ""}
      ${x.risk ? sec("弱点", p(x.risk) + p(x.riskMore)) : ""}
      ${x.note ? sec("補足", p(x.note)) : ""}
      </div><div>
      ${x.ref ? "" : sec("店ごとの値段", offersHTML(x))}
      ${x.fr && !x.ref ? sec("測定", bandsHTML([{ item: byId.castor }, { item: x, slot: slotOf(x.id) }])) : ""}
      ${sec("根拠", evidenceHTML(x))}
      </div></div>
      ${x.ref ? "" : `<div class="df">${cmpBtn(x.id)}<a class="btn" href="#compare">比べる画面へ</a></div>`}`;
  }

  // ---- 画面の切り替え ----
  const VIEWS = { pick: viewPick, compare: viewCompare, list: viewList, adapter: viewAdapter, about: viewAbout };
  const TITLES = { pick: "選ぶ", compare: "比べる", list: "一覧", adapter: "変換", about: "見方" };
  let cur = null, opened = false, opener = null;
  function route() {
    let [v, id] = location.hash.slice(1).split("/");
    if (v === "main") return;
    if (!VIEWS[v]) v = "pick";
    hideTip();
    if (cur !== v) {
      const first = cur === null;
      cur = v; VIEWS[v]();
      document.title = `${TITLES[v]} | 中華有線イヤホン比較 5,000円まで`;
      document.querySelectorAll("[data-tab]").forEach((a) => (a.dataset.tab === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      if (!first) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    }
    if (id && byId[id]) {
      dlg.innerHTML = detailHTML(byId[id]);
      if (!dlg.open) dlg.showModal();
      dlg.scrollTop = 0; $("#d-name").focus({ preventScroll: true });
    } else if (dlg.open) dlg.close();
  }
  function closeDetail() {
    if (opened) { opened = false; history.back(); }
    else location.replace("#" + cur);
  }
  window.addEventListener("hashchange", route);
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeDetail(); });
  dlg.addEventListener("close", () => { if (opener) { const h = opener; opener = null; const el = main.querySelector(`a[href="${h}"]`); if (el) el.focus({ preventScroll: true }); } });

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t === dlg) return closeDetail();
    const link = t.closest("a[href^='#']");
    if (link) {
      const h = link.getAttribute("href");
      if (h === "#main") { e.preventDefault(); main.focus(); return; }
      if (h.includes("/")) { opened = true; opener = h; } else opened = false;
      return;
    }
    const b = t.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("close" in d) closeDetail();
    else if (d.cmp) {
      const ok = toggleCmp(d.cmp);
      if (b.classList.contains("x")) { viewCompare(); $("#add").focus(); }
      else if (!ok) b.textContent = "3機種まで。先に1つ外す";
      else { b.outerHTML = cmpBtn(d.cmp); $(`#detail [data-cmp="${d.cmp}"]`)?.focus(); if (cur === "compare") viewCompare(); }
    }
    else if (d.preset) { Object.assign(S, PRESETS[d.preset].s); refreshPick(true); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); $(".say select").focus({ preventScroll: true }); }
    else if (d.budget) { S.budget = BUDGETS[Math.min(BUDGETS.indexOf(S.budget) + 1, BUDGETS.length - 1)]; refreshPick(true); }
    else if (d.show) { S.show = d.show; b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("#rows").innerHTML = listRows(); live.textContent = $(".count")?.textContent || "0機種"; }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.key) { const k = t.dataset.key; S[k] = k === "need" ? t.value === "true" : k === "use" ? t.value : +t.value; refreshPick(true); }
    else if (t.id === "add" && t.value) { toggleCmp(t.value); viewCompare(); $("#add").focus(); }
    else if (t.id === "type") { S.type = t.value; $("#rows").innerHTML = listRows(); live.textContent = $(".count")?.textContent || "0機種"; }
    else if (t.id === "sort") { S.sort = t.value; $("#rows").innerHTML = listRows(); }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "q") { S.q = e.target.value; $("#rows").innerHTML = listRows(); } });
  document.addEventListener("submit", (e) => e.preventDefault());

  // ---- 吹き出し ----
  function showTip(el) {
    const [n, v, s] = el.dataset.tip.split("|");
    tip.replaceChildren(Object.assign(document.createElement("b"), { textContent: v }), Object.assign(document.createElement("span"), { textContent: n }), Object.assign(document.createElement("small"), { textContent: s }));
    (el.closest("dialog") || document.body).append(tip); tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
    tip.style.top = (r.top - h - 10 < 8 ? r.bottom + 10 : r.top - h - 10) + "px";
  }
  function hideTip() { tip.hidden = true; }
  document.addEventListener("pointerover", (e) => { const d = e.target.closest?.("[data-tip]"); d ? showTip(d) : hideTip(); });
  document.addEventListener("focusin", (e) => { const d = e.target.closest?.("[data-tip]"); d ? showTip(d) : hideTip(); });
  document.addEventListener("scroll", hideTip, { passive: true, capture: true });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideTip(); });

  badge(); route();
})();
