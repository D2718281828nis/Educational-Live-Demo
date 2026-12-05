// UI of the "Math & Harness" section (#math): KaTeX formulas, labs M1–M9, H1, key quantities and the harness H0–H10.
// Numerics live in js/math-core.js (window.MathCore); this file only builds controls, figures and readouts.

(function () {
  "use strict";

  var section = document.getElementById("math");
  if (!section) return;
  var M = window.MathCore, O = window.OneDimCore, P3 = window.P3Core;
  var root = document.documentElement;

  // ------------------------------------------------------------ language and numbers
  function ru() { return root.getAttribute("data-lang") === "ru"; }
  function L(en, r) { return ru() ? r : en; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function bi(en, r) { return '<span lang="en">' + en + '</span><span lang="ru">' + r + '</span>'; }
  /** Fixed decimals; RU uses a decimal comma. */
  function num(v, d) {
    if (v == null || isNaN(v)) return "—";
    if (!isFinite(v)) return v > 0 ? "∞" : "−∞";
    var s = (+v).toFixed(d == null ? 2 : d);
    if (s.charAt(0) === "-") s = "−" + s.slice(1);
    return ru() ? s.replace(".", ",") : s;
  }
  /** Large numbers with thin-space groups (1 001 001 000), or scientific above 1e15. */
  function big(v) {
    if (v == null || isNaN(v)) return "—";
    if (!isFinite(v)) return "∞";
    if (Math.abs(v) >= 1e15) { var e = Math.floor(Math.log10(Math.abs(v))); return num(v / Math.pow(10, e), 2) + "·10^" + e; }
    if (Math.abs(v - Math.round(v)) < 1e-6 && Math.abs(v) >= 10) v = Math.round(v);
    if (Math.abs(v) < 1000) return v === Math.round(v) && Math.abs(v) >= 10 ? num(v, 0) : num(v, Math.abs(v) < 10 ? 2 : 1);
    return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u2009");
  }
  function pct(v, d) { return num(100 * v, d == null ? 0 : d) + " %"; }

  // ------------------------------------------------------------ TeX
  function texSource(el) { return (ru() && el.getAttribute("data-tex-ru")) || el.getAttribute("data-tex") || ""; }
  /** RU decimal comma inside formulas: 0.5 → 0{,}5. */
  function localTex(tex) { return ru() ? tex.replace(/(\d)\.(\d)/g, "$1{,}$2") : tex; }
  function renderTex(el, tex, display) {
    tex = localTex(tex);
    if (window.katex) {
      try { window.katex.render(tex, el, { throwOnError: false, displayMode: !!display }); return; } catch (e) { /* fall through */ }
    }
    el.innerHTML = "<code>" + esc(tex) + "</code>";
  }
  function renderStaticTex() {
    section.querySelectorAll(".mh-tex[data-tex]").forEach(function (el) { renderTex(el, texSource(el), el.classList.contains("mh-display")); });
    applyHover();
  }
  function texNum(v, d) { return num(v, d).replace("−", "-").replace(",", "."); } // localTex converts the separator

  // ------------------------------------------------------------ notation (§0) and hover tooltips
  var NOTATION = [
    ["k,\\ T_b", "k", "T_b", "number of observed channels; background length", "число наблюдаемых каналов; длина фона"],
    ["I_t,\\ k_{\\mathrm{top}}", "I_t", "k_{\\mathrm{top}}", "aggregated state indicator; number of averaged channels with the largest deviations", "агрегированный индикатор состояния; число усредняемых каналов с наибольшими отклонениями"],
    ["p_{\\gamma},\\ q", "p_{\\gamma}", "q", "tail threshold and its quantile", "порог хвоста и его квантиль"],
    ["\\gamma,\\ q_{\\mathrm{EVT}}", "\\gamma", "q_{\\mathrm{EVT}}", "non-exceedance level of the alarm threshold on the background; alarm threshold", "уровень непревышения порога тревоги на фоне; порог тревоги"],
    ["r", "r", null, "number of exceedances in a row (persistence rule)", "число превышений подряд (правило устойчивости)"],
    ["p_0,\\ p_1", "p_0", "p_1", "probability of an exceedance before and after t*", "вероятность превышения до и после t*"],
    ["c", "c", null, "propagation speed over the graph", "скорость распространения по графу"],
    ["K,\\ R", "K", "R", "number of folds and seeds", "число фолдов и затравок"],
    ["m,\\ g", "m", "g", "size of a physical group; group label of a node (shaft, engine, sector)", "размер физической группы; метка группы узла (ствол, двигатель, сектор)"],
    ["h,\\ a_0", "h", "a_0", "label agreement inside a group; accuracy from features on new groups", "согласие меток внутри группы; точность по признакам на новых группах"],
    ["M(\\cdot)", "M(", null, "quality metric (AUROC, AUPRC, Top-1, MRR)", "метрика качества (AUROC, AUPRC, Top-1, MRR)"],
    ["w(E)", "w(E)", null, "share of edges inside a physical group", "доля рёбер графа внутри физической группы"],
    ["\\Theta", "\\Theta", null, "pre-set grid of pipeline specifications", "заранее заданная сетка спецификаций конвейера"],
    ["\\Phi", "\\Phi", null, "standard normal distribution function", "функция стандартного нормального распределения"]
  ];
  function fillNotation() {
    var body = section.querySelector("#mh-notation-table tbody");
    body.innerHTML = NOTATION.map(function (n) {
      return '<tr><td><span class="mh-tex" data-tex="' + esc(n[0]) + '"></span></td><td>' + bi(n[3], n[4]) + "</td></tr>";
    }).join("");
  }
  function applyHover() {
    var on = document.getElementById("mh-hover").checked;
    section.querySelectorAll(".mh-tex").forEach(function (el) {
      if (!on) { el.removeAttribute("title"); return; }
      var tex = el.getAttribute("data-tex") || el.getAttribute("data-live") || "", list = [];
      NOTATION.forEach(function (n) {
        var hit = [n[1], n[2]].some(function (sym) { return sym && symbolIn(tex, sym); });
        if (hit) list.push(n[0].replace(/\\[a-zA-Z]+\{?|[{}\\]/g, function (m) { return m === "\\gamma" ? "γ" : m === "\\Theta" ? "Θ" : m === "\\Phi" ? "Φ" : ""; }).replace(/_0/g, "₀").replace(/_1/g, "₁") + " — " + L(n[3], n[4]));
      });
      if (list.length) el.title = list.join("\n"); else el.removeAttribute("title");
    });
  }
  function symbolIn(tex, sym) {
    if (/^[a-zA-Z]$/.test(sym)) return new RegExp("(^|[^a-zA-Z\\\\])" + sym + "($|[^a-zA-Z])").test(tex);
    return tex.indexOf(sym) >= 0;
  }

  // ------------------------------------------------------------ SVG plotting
  function plot(o) {
    var w = o.w || 520, h = o.h || 220, pad = o.pad || { l: 52, r: 14, t: 12, b: 34 };
    var x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
    var lx = o.logX ? Math.log10 : function (v) { return v; }, ly = o.logY ? Math.log10 : function (v) { return v; };
    function sx(v) { return pad.l + (lx(v) - lx(x0)) / (lx(x1) - lx(x0) || 1) * (w - pad.l - pad.r); }
    function sy(v) { return h - pad.b - (ly(v) - ly(y0)) / (ly(y1) - ly(y0) || 1) * (h - pad.t - pad.b); }
    var g = "";
    (o.yticks || []).forEach(function (t) {
      g += '<line class="mh-grid" x1="' + pad.l + '" x2="' + (w - pad.r) + '" y1="' + sy(t).toFixed(1) + '" y2="' + sy(t).toFixed(1) + '"/>' +
        '<text class="mh-tick" x="' + (pad.l - 6) + '" y="' + (sy(t) + 4).toFixed(1) + '" text-anchor="end">' + esc((o.yfmt || String)(t)) + "</text>";
    });
    (o.xticks || []).forEach(function (t) {
      g += '<text class="mh-tick" x="' + sx(t).toFixed(1) + '" y="' + (h - pad.b + 15) + '" text-anchor="middle">' + esc((o.xfmt || String)(t)) + "</text>";
    });
    g += '<line class="mh-axis" x1="' + pad.l + '" x2="' + (w - pad.r) + '" y1="' + (h - pad.b) + '" y2="' + (h - pad.b) + '"/>';
    if (o.xlabel) g += '<text class="mh-axlabel" x="' + ((pad.l + w - pad.r) / 2) + '" y="' + (h - 4) + '" text-anchor="middle">' + esc(o.xlabel) + "</text>";
    if (o.ylabel) g += '<text class="mh-axlabel" x="12" y="' + ((pad.t + h - pad.b) / 2) + '" text-anchor="middle" transform="rotate(-90 12 ' + ((pad.t + h - pad.b) / 2) + ')">' + esc(o.ylabel) + "</text>";
    var body = o.draw ? o.draw(sx, sy, { w: w, h: h, pad: pad }) : "";
    return '<svg class="mh-svg' + (o.cls ? " " + o.cls : "") + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(o.label || "") + '">' + g + body + "</svg>";
  }
  function poly(pts, sx, sy, cls) {
    return '<polyline class="' + cls + '" points="' + pts.map(function (p) { return sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1); }).join(" ") + '"/>';
  }
  function vline(x, sx, dims, cls, label, row) {
    var X = sx(x).toFixed(1);
    return '<line class="' + cls + '" x1="' + X + '" x2="' + X + '" y1="' + dims.pad.t + '" y2="' + (dims.h - dims.pad.b) + '"/>' +
      (label ? '<text class="mh-vlabel ' + cls + '-t" x="' + (+X + 3) + '" y="' + (dims.pad.t + 10 + 12 * (row || 0)) + '">' + esc(label) + "</text>" : "");
  }
  function logTicks(a, b) { var t = []; for (var e = Math.ceil(Math.log10(a)); e <= Math.floor(Math.log10(b)); e++) t.push(Math.pow(10, e)); return t; }
  function pow10(v) { var e = Math.round(Math.log10(v)); return e === 0 ? "1" : e === 1 ? "10" : "10^" + e; }

  // ------------------------------------------------------------ controls
  var SEEDS = {};
  function seedOf(id) { if (SEEDS[id] == null) SEEDS[id] = 1; return SEEDS[id]; }
  function rngOf(id, extra) { return M.makeRng("math", id, seedOf(id), extra == null ? "" : extra); }

  function controlHTML(c, uid) {
    var id = uid + "-" + c.key;
    if (c.type === "range") {
      var min = c.values ? 0 : c.min, max = c.values ? c.values.length - 1 : c.max, step = c.values ? 1 : c.step;
      var val = c.values ? c.values.indexOf(c.value) : c.value;
      return '<label class="mh-ctl" for="' + id + '"><span class="mh-ctl-label">' + bi(c.en, c.ru) + ' <b class="mh-v" data-for="' + id + '"></b></span>' +
        '<input type="range" id="' + id + '" data-key="' + c.key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
    }
    if (c.type === "check") {
      return '<label class="mh-check" for="' + id + '"><input type="checkbox" id="' + id + '" data-key="' + c.key + '"' + (c.value ? " checked" : "") + "> " + bi(c.en, c.ru) + "</label>";
    }
    if (c.type === "select") {
      return '<label class="mh-ctl" for="' + id + '"><span class="mh-ctl-label">' + bi(c.en, c.ru) + '</span><select id="' + id + '" data-key="' + c.key + '">' +
        c.options.map(function (op) { return '<option value="' + esc(op[0]) + '" data-en="' + esc(op[1]) + '" data-ru="' + esc(op[2] || op[1]) + '"' + (op[0] === c.value ? " selected" : "") + ">" + esc(L(op[1], op[2] || op[1])) + "</option>"; }).join("") +
        "</select></label>";
    }
    if (c.type === "button") return '<button type="button" class="btn small mh-btn" id="' + id + '" data-key="' + c.key + '">' + bi(c.en, c.ru) + "</button>";
    if (c.type === "heading") return '<p class="mh-ctl-head">' + bi(c.en, c.ru) + "</p>";
    return "";
  }

  /** A lab block: controls on the left, figure, readouts and live formula on the right. */
  function Lab(host, def, card) {
    this.def = def; this.card = card;
    this.uid = "mh-" + def.id;
    this.st = {};
    var self = this;
    def.controls.forEach(function (c) { if (c.type !== "button" && c.type !== "heading") self.st[c.key] = c.value; });
    var el = document.createElement("div");
    el.className = "mh-lab-block";
    el.innerHTML = (def.title ? '<h4 class="mh-lab-title">' + bi(def.title[0], def.title[1]) + "</h4>" : "") +
      '<div class="mh-lab-grid"><div class="mh-controls">' + def.controls.map(function (c) { return controlHTML(c, self.uid); }).join("") +
      '<div class="mh-extra-controls"></div></div>' +
      '<div class="mh-view"><div class="mh-fig"></div><div class="mh-out readout" aria-live="polite"></div>' +
      '<div class="mh-live" aria-live="polite"><span class="mh-live-label">' + bi("Live formula", "Формула с текущими значениями") + '</span><div class="mh-tex mh-live-tex"></div></div></div></div>';
    host.appendChild(el);
    this.el = el;
    this.fig = el.querySelector(".mh-fig"); this.out = el.querySelector(".mh-out");
    this.liveTex = el.querySelector(".mh-live-tex"); this.extra = el.querySelector(".mh-extra-controls");
    if (!def.live) el.querySelector(".mh-live").hidden = true;
    var pending = false;
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; self.render(); });
    }
    this.schedule = schedule;
    el.querySelectorAll("[data-key]").forEach(function (input) {
      var c = def.controls.filter(function (x) { return x.key === input.getAttribute("data-key"); })[0];
      if (!c) return;
      if (c.type === "button") {
        input.addEventListener("click", function () { if (c.onClick) c.onClick(self); self.render(); });
        return;
      }
      input.addEventListener(c.type === "range" ? "input" : "change", function () {
        self.st[c.key] = c.type === "check" ? input.checked : c.type === "range" ? (c.values ? c.values[+input.value] : +input.value) : input.value;
        if (c.onChange) c.onChange(self);
        schedule();
      });
    });
    if (def.init) def.init(this);
  }
  Lab.prototype.input = function (key) { return this.el.querySelector('[data-key="' + key + '"]'); };
  Lab.prototype.set = function (key, value) {
    var c = this.def.controls.filter(function (x) { return x.key === key; })[0], input = this.input(key);
    this.st[key] = value;
    if (!input || !c) return;
    if (c.type === "check") input.checked = !!value;
    else if (c.type === "range") input.value = c.values ? c.values.indexOf(value) : value;
    else input.value = value;
  };
  Lab.prototype.render = function () {
    var self = this;
    this.def.controls.forEach(function (c) {
      if (c.type !== "range") return;
      var b = self.el.querySelector('.mh-v[data-for="' + self.uid + "-" + c.key + '"]');
      if (b) b.textContent = c.fmt ? c.fmt(self.st[c.key], self.st) : num(self.st[c.key], c.d == null ? 2 : c.d);
    });
    var res = this.def.render(this) || {};
    if (res.live != null) { this.liveTex.setAttribute("data-live", res.live); renderTex(this.liveTex, res.live, true); }
    if (res.take && this.card) {
      var take = this.card.querySelector(".mh-take");
      if (take) { take.innerHTML = res.take; take.classList.toggle("good", res.good === true); take.classList.toggle("bad", res.good === false); }
    }
    prettify(this.el);
    if (this.card) prettify(this.card.querySelector(".mh-take"));
    if (document.getElementById("mh-hover").checked) applyHover();
  };
  Lab.prototype.relabel = function () {
    this.el.querySelectorAll("option[data-en]").forEach(function (op) { op.textContent = op.getAttribute(ru() ? "data-ru" : "data-en"); });
    this.render();
  };
  /** Display pass: plain-text x_ab, x_{ab}, x^{ab}, x^−r in rendered text → <sub>/<sup> (SVG: tspan).
   * Skips code, KaTeX, textareas and options; leaves snake_case identifiers (channel_00) alone. */
  var PRETTY_RE = /_(\{[^{}]*\}|[A-Za-z0-9α-ωΑ-Ω]+)|\^\{([^{}]*)\}|\^([−\-]?[A-Za-z0-9]+)/g;
  var PRETTY_SKIP = "code, pre, textarea, option, select, script, .katex, .mh-tex";
  function prettify(root) {
    if (!root || !document.createTreeWalker) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) if (/[_^]/.test(n.nodeValue) && n.nodeValue.indexOf("\\") < 0 && !(n.parentElement && n.parentElement.closest(PRETTY_SKIP))) nodes.push(n);
    nodes.forEach(function (node) {
      var t = node.nodeValue, svg = node.parentElement.namespaceURI === "http://www.w3.org/2000/svg", frag = document.createDocumentFragment(), last = 0, m, any = false;
      var re = new RegExp(PRETTY_RE.source, "g");
      while ((m = re.exec(t))) {
        var i = m.index, sub = m[1] != null;
        if (i === 0 || /\s/.test(t.charAt(i - 1)) || (sub && /[A-Za-z0-9]{2}/.test(t.slice(Math.max(0, i - 2), i)))) continue;
        var body = sub ? m[1].replace(/^\{|\}$/g, "") : (m[2] != null ? m[2] : m[3]);
        frag.appendChild(document.createTextNode(t.slice(last, i)));
        var el;
        if (svg) { el = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); el.setAttribute("baseline-shift", sub ? "sub" : "super"); el.setAttribute("font-size", "75%"); }
        else el = document.createElement(sub ? "sub" : "sup");
        el.textContent = body; if (/[_^]/.test(body)) prettify(el); frag.appendChild(el);
        last = i + m[0].length; any = true;
      }
      if (!any) return;
      frag.appendChild(document.createTextNode(t.slice(last)));
      if (!svg) { var wrap = document.createElement("span"); wrap.appendChild(frag); frag = wrap; } // one flex item in legends
      node.parentNode.replaceChild(frag, node);
    });
  }
  function newSeed(id) { return function () { SEEDS[id] = seedOf(id) + 1; }; }
  function light(ok, label) { return '<span class="mh-light ' + (ok ? "on" : "off") + '">' + (ok ? "✓" : "✗") + " " + label + "</span>"; }

  // ============================================================ M1
  var GAMMAS = [0.9, 0.95, 0.97, 0.98, 0.99, 0.995, 0.999, 0.9995, 0.9999];
  var WINDOWS = {
    brain: { en: "1 s windows (brain)", ru: "окна 1 с (мозг)", per: 31557600, unitEn: "years", unitRu: "лет", stepEn: "s", stepRu: "с" },
    engine: { en: "1 cycle (engine)", ru: "1 цикл (двигатель)", per: 1, unitEn: "cycles", unitRu: "циклов", stepEn: "cycles", stepRu: "циклов" },
    market: { en: "1 trading day (market)", ru: "1 торговый день (рынок)", per: 252, unitEn: "trading years (252 days)", unitRu: "торговых лет (252 дня)", stepEn: "trading days", stepRu: "торговых дней" }
  };
  var mcM1 = null;
  var DEF_M1 = {
    id: "M1", live: true,
    controls: [
      { type: "range", key: "gamma", en: "Threshold level γ (log scale of 1 − γ)", ru: "Уровень порога γ (лог. шкала 1 − γ)", values: GAMMAS, value: 0.999, fmt: function (v) { return num(v, v >= 0.999 ? 4 : 3); } },
      { type: "range", key: "r", en: "Persistence rule r", ru: "Правило устойчивости r", min: 1, max: 6, step: 1, value: 3, d: 0 },
      { type: "range", key: "p1", en: "p₁ after the onset", ru: "p₁ после начала", min: 0.3, max: 0.99, step: 0.01, value: 0.5 },
      { type: "select", key: "win", en: "Window length", ru: "Длина окна", value: "brain", options: [["brain", WINDOWS.brain.en, WINDOWS.brain.ru], ["engine", WINDOWS.engine.en, WINDOWS.engine.ru], ["market", WINDOWS.market.en, WINDOWS.market.ru]] },
      { type: "check", key: "markov", en: "Dependent exceedances (Markov, toy)", ru: "Зависимые превышения (Марков, игрушечный)", value: false },
      { type: "range", key: "p11", en: "p₁₁ = P(B_t = 1 | B_{t−1} = 1)", ru: "p₁₁ = P(B_t = 1 | B_{t−1} = 1)", min: 0, max: 0.95, step: 0.05, value: 0.5 },
      { type: "range", key: "delta", en: "Threshold error δ from a short background", ru: "Ошибка порога δ при коротком фоне", min: -0.5, max: 3, step: 0.1, value: 0, d: 1 },
      { type: "check", key: "mc", en: "Monte Carlo of the delay (≤ 2000 runs)", ru: "Монте-Карло запаздывания (≤ 2000 прогонов)", value: false },
      { type: "button", key: "run", en: "Run Monte Carlo", ru: "Запустить Монте-Карло", onClick: function (lab) { lab.set("mc", true); mcM1 = null; SEEDS.M1mc = seedOf("M1mc") + 1; } },
      { type: "button", key: "noise", en: "New noise", ru: "Новый шум", onClick: newSeed("M1") }
    ],
    render: function (lab) {
      var s = lab.st, p0 = 1 - s.gamma, r = s.r, arl = M.mu(p0, r), bound = M.arlBound(s.gamma, r), win = WINDOWS[s.win];
      var p01 = Math.max(1e-12, p0 * (1 - s.p11) / (1 - p0)), arlM = s.markov ? M.arlMarkov(p01, s.p11, r) : null;
      var arlD = M.arlShortBackground(s.markov ? arlM : arl, r, s.delta), bias = M.onsetBias(s.p1, r), delay = M.alarmDelay(s.p1, r);
      lab.input("p11").disabled = !s.markov;
      // (a) ARL₀ for r = 1…6, exact versus bound (log)
      var rows = [1, 2, 3, 4, 5, 6].map(function (k) { return { r: k, exact: M.mu(p0, k), bound: M.arlBound(s.gamma, k), markov: s.markov ? M.arlMarkov(p01, s.p11, k) : null }; });
      var ymax = Math.max(10, rows[5].exact * 3), ymin = 1;
      var figA = plot({ w: 520, h: 210, x: [0.5, 6.5], y: [ymin, ymax], logY: true, yticks: logTicks(ymin, ymax).filter(function (_, i, a) { return a.length < 9 || i % 3 === 0; }), yfmt: pow10,
        xticks: [1, 2, 3, 4, 5, 6], xfmt: function (v) { return "r = " + v; }, ylabel: "ARL₀", label: "ARL0 by r",
        draw: function (sx, sy, dm) {
          return rows.map(function (row) {
            var x = sx(row.r), cls = row.r === r ? " mh-cur" : "", bw = s.markov ? 9 : 13;
            var out = '<rect class="mh-bar1' + cls + '" x="' + (x - bw - 1).toFixed(1) + '" width="' + bw + '" y="' + sy(row.exact).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(row.exact)).toFixed(1) + '"/>' +
              '<rect class="mh-bar2' + cls + '" x="' + (x + 1).toFixed(1) + '" width="' + bw + '" y="' + sy(row.bound).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(row.bound)).toFixed(1) + '"/>';
            if (s.markov) out += '<rect class="mh-bar3' + cls + '" x="' + (x + bw + 3).toFixed(1) + '" width="' + bw + '" y="' + sy(Math.max(1, row.markov)).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(Math.max(1, row.markov))).toFixed(1) + '"/>';
            return out;
          }).join("");
        } });
      // (t) time-series example: indicator I_t, threshold, onset, alarm, delay
      var ts = m1Series(p0, s.p1, r), figTS = m1SeriesFigure(ts, r, win), figPair = m1PairFigure(s.gamma, s.p1, r);
      // (b) Bernoulli strip around the onset
      var rng = rngOf("M1"), n = 48, tStar = 16, cells = [], run = 0, tau = -1;
      for (var t = 0; t < n; t++) {
        var p = t < tStar ? Math.max(p0, 0.02) : s.p1, b = rng.uniform() < p;
        cells.push(b);
        if (t >= tStar && tau < 0) { run = b ? run + 1 : 0; if (run >= r) tau = t; }
      }
      var cw = 10, strip = '<svg class="mh-svg" viewBox="0 0 520 70" role="img" aria-label="exceedance strip">';
      cells.forEach(function (b, i) {
        var inRun = tau >= 0 && i > tau - r && i <= tau;
        strip += '<rect x="' + (12 + i * cw) + '" y="18" width="' + (cw - 1.5) + '" height="18" class="' + (inRun ? "mh-cell-run" : b ? "mh-cell-on" : "mh-cell-off") + '"/>';
      });
      strip += '<line class="mh-vt" x1="' + (12 + tStar * cw - 1) + '" x2="' + (12 + tStar * cw - 1) + '" y1="10" y2="44"/><text class="mh-vlabel" x="' + (12 + tStar * cw + 1) + '" y="10">t*</text>';
      if (tau >= 0) {
        var th = tau - r + 1;
        strip += '<text class="mh-vlabel" x="' + (12 + th * cw) + '" y="54">t̂ = τ_r − r + 1</text><text class="mh-vlabel" x="' + (12 + tau * cw) + '" y="66">τ_r</text>';
      }
      strip += "</svg>" + '<p class="mh-note">' + esc(L("Exceedance strip: background before t* (p₀ shown ≥ 0.02 to be visible), p₁ after it.", "Полоса превышений: фон до t* (p₀ показано ≥ 0,02, чтобы было видно), p₁ после.")) + "</p>";
      // (c) Monte Carlo of the delay τ_r − t* + 1 with probability p₁
      var mcHTML = "";
      if (s.mc) {
        var key = [s.p1, r, seedOf("M1mc")].join("|");
        if (!mcM1 || mcM1.key !== key) {
          var rm = M.makeRng("M1mc", seedOf("M1mc")), xs = [];
          for (var i = 0; i < 2000; i++) xs.push(M.simulateRunLength(s.p1, r, rm, 1e6));
          mcM1 = { key: key, xs: xs, mean: M.sum(xs) / xs.length, se: Math.sqrt(M.variance(xs) / xs.length) };
        }
        var mu1 = M.mu(s.p1, r), xmax = Math.min(Math.max.apply(null, mcM1.xs), Math.max(10, mu1 * 4)), bins = 30, bw2 = Math.max(1, Math.ceil(xmax / bins)), hist = new Array(bins).fill(0);
        mcM1.xs.forEach(function (x) { var k = Math.min(bins - 1, Math.floor((x - 1) / bw2)); hist[k]++; });
        var hmax = Math.max.apply(null, hist);
        mcHTML = plot({ w: 520, h: 170, x: [1, 1 + bins * bw2], y: [0, hmax * 1.1], xticks: [1, Math.round(mu1), 1 + bins * bw2], yticks: [0, hmax], xlabel: L("observations to the end of the first run of r (p = p₁)", "наблюдений до конца первой серии из r (p = p₁)"), label: "Monte Carlo histogram",
          draw: function (sx, sy, dm) {
            return hist.map(function (c, k) { return '<rect class="mh-bar1" x="' + sx(1 + k * bw2).toFixed(1) + '" width="' + Math.max(1, sx(1 + (k + 1) * bw2) - sx(1 + k * bw2) - 1).toFixed(1) + '" y="' + sy(c).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(c)).toFixed(1) + '"/>'; }).join("") +
              vline(mu1, sx, dm, "mh-vt", "μ_r(p₁) = " + num(mu1, 2)) + vline(mcM1.mean, sx, dm, "mh-vq", L("MC mean ", "среднее МК ") + num(mcM1.mean, 2), 1);
          } }) + '<p class="mh-note">' + esc(L("Toy example: 2000 runs, mean ", "Игрушечный пример: 2000 прогонов, среднее ")) + num(mcM1.mean, 2) + " ± " + num(mcM1.se, 2) + esc(L(" (SE) versus μ_r(p₁) = ", " (ст. ош.) против μ_r(p₁) = ")) + num(mu1, 2) + "</p>";
      }
      lab.fig.innerHTML = figTS + '<div class="legend"><span class="key"><i class="mh-sw mh-bar1"></i>' + esc(L("exact μ_r(1 − γ)", "точно μ_r(1 − γ)")) + '</span><span class="key"><i class="mh-sw mh-bar2"></i>' + esc(L("bound (1 − γ)^−r", "граница (1 − γ)^−r")) + "</span>" +
        (s.markov ? '<span class="key"><i class="mh-sw mh-bar3"></i>' + esc(L("Markov, same rate p₀", "Марков, та же частота p₀")) + "</span>" : "") + "</div>" + figA + figPair + strip + mcHTML;
      var tsLine = ts.tau >= 0
        ? esc(L("Series above: alarm τ_r − t* = ", "Ряд выше: тревога τ_r − t* = ")) + "<b>" + ts.delay + "</b> " + esc(L(win.stepEn, win.stepRu)) + esc(L(", t̂ − t* = ", ", t̂ − t* = ")) + "<b>" + (ts.tau - r + 1 - ts.tStar) + "</b>" + (ts.falseAt >= 0 ? esc(L("; a false alarm at t = ", "; ложная тревога при t = ")) + ts.falseAt : "")
        : esc(L("Series above: no alarm inside the event (run of r not reached)", "Ряд выше: тревоги внутри события нет (серия из r не набрана)"));
      lab.out.innerHTML =
        "<b>ARL₀ = μ<sub>" + r + "</sub>(" + num(p0, p0 < 0.001 ? 4 : 3) + ") = " + big(arl) + "</b> " + esc(L("windows; bound ", "окон; граница ")) + big(bound) + "<br>" +
        esc(L("In time: ", "Во времени: ")) + "<b>" + esc(s.markov ? m1Time(arlM, s.win) : m1Time(arl, s.win)) + "</b>" +
        (s.markov ? "<br>" + esc(L("Markov chain (p₀₁ = ", "Марковская цепь (p₀₁ = ")) + num(p01, 5) + ", p₁₁ = " + num(s.p11, 2) + "): ARL₀ = <b>" + big(arlM) + "</b>" + esc(L(" — clusters shorten it", " — кластеры его сокращают")) : "") +
        (s.delta !== 0 ? "<br>" + esc(L("Short background, p̂₀ = p₀(1 + δ): ARL₀ ≈ ", "Короткий фон, p̂₀ = p₀(1 + δ): ARL₀ ≈ ")) + "<b>" + big(arlD) + "</b>" : "") +
        "<br>" + esc(L("Onset bias E[t̂ − t*] = ", "Смещение начала E[t̂ − t*] = ")) + "<b>" + num(bias, 2) + "</b>" + esc(L(" observations; alarm delay E[τ_r − t*] = ", " наблюдения; запаздывание тревоги E[τ_r − t*] = ")) + "<b>" + num(delay, 2) + "</b> " + esc(L(win.stepEn, win.stepRu)) + "<br>" + tsLine +
        '<p class="mh-note mh-read">' + m1Reading(p0, r, arl, bound, s.win) + "</p>";
      // live formula: μ_r(1 − γ) with the terms
      var terms = [];
      for (var j = 1; j <= r; j++) terms.push(texBig(Math.pow(p0, -j)));
      var live = "\\mu_{" + r + "}(" + texNum(p0, p0 < 0.001 ? 4 : 3) + ")=" + (r <= 4 ? terms.join("+") + "=" : "") + texBig(arl) +
        ",\\quad \\mathbb E[\\hat t-t^{*}]=\\mu_{" + r + "}(" + texNum(s.p1, 2) + ")-" + r + "=" + texNum(bias, 2);
      // takeaway: two moving bars
      var rare = arl >= 1e6, early = bias <= 20;
      var maxLog = Math.log10(M.mu(0.0001, 6)), barA = Math.min(100, 100 * Math.log10(Math.max(1, arl)) / maxLog), barB = Math.min(100, 100 * bias / M.onsetBias(0.3, 6));
      var take = esc(L("Larger r → rarer false alarms, but a later onset.", "Больше r → реже ложные тревоги, но позже начало.")) +
        '<span class="mh-tradeoff"><span class="mh-tbar"><i style="width:' + barA.toFixed(1) + '%"></i></span>' + esc(L("ARL₀ (log)", "ARL₀ (лог.)")) +
        '<span class="mh-tbar mh-tbar-b"><i style="width:' + barB.toFixed(1) + '%"></i></span>' + esc(L("onset bias", "смещение начала")) + "</span> " +
        esc(rare && early ? L("Now: rare false alarms and a bias of at most 20 observations.", "Сейчас: ложные тревоги редки, смещение не больше 20 наблюдений.") :
          !rare ? L("Now: false alarms are frequent (ARL₀ < 10⁶ windows).", "Сейчас: ложные тревоги часты (ARL₀ < 10⁶ окон).") : L("Now: the onset is late (bias > 20 observations).", "Сейчас: начало запаздывает (смещение > 20 наблюдений)."));
      return { live: live, take: take, good: rare && early };
    }
  };
  /** Window count → readable physical time for the chosen window length. */
  function m1Time(n, winKey) {
    if (winKey === "engine") return big(n) + " " + L("cycles", "циклов");
    if (winKey === "market") return n < 252 ? num(n, n < 10 ? 1 : 0) + " " + L("trading days", "торговых дней") : big(n / 252) + " " + L("trading years", "торговых лет");
    var sec = n, u = [[31557600, "years", "лет"], [86400, "days", "сут"], [3600, "h", "ч"], [60, "min", "мин"], [1, "s", "с"]];
    for (var i = 0; i < u.length; i++) if (sec >= u[i][0] || i === u.length - 1) return (sec / u[i][0] >= 1e6 ? big(sec / u[i][0]) : num(sec / u[i][0], sec / u[i][0] < 10 ? 1 : 0)) + " " + L(u[i][1], u[i][2]);
  }
  /** Plain-words reading of the M1 readout for the current sliders. */
  function m1Reading(p0, r, arl, bound, winKey) {
    var terms = [], vals = [];
    for (var j = 1; j <= r; j++) { terms.push("1/" + num(p0, p0 < 0.001 ? 4 : 3) + (j > 1 ? "^" + j : "")); vals.push(big(Math.pow(p0, -j))); }
    var sumTxt = r <= 3 ? terms.join(" + ") + " = " + vals.join(" + ") + " = " : "";
    var gap = (arl - bound) / bound;
    return "<b>" + esc(L("How to read it: ", "Как читать: ")) + "</b>" +
      esc(L("each background window exceeds the threshold with probability p₀ = 1 − γ = ", "каждое фоновое окно превышает порог с вероятностью p₀ = 1 − γ = ")) + num(p0, p0 < 0.001 ? 4 : 3) +
      esc(L("; a false alarm needs r = " + r + (r === 1 ? " exceedance" : " exceedances in a row") + ". On average that happens once every μ_" + r + "(p₀) = ",
        "; для ложной тревоги нужно r = " + r + (r === 1 ? " превышение" : " превышения подряд") + ". В среднем это случается раз в μ_" + r + "(p₀) = ")) + esc(sumTxt) + "<b>" + big(arl) + "</b>" +
      esc(L(" windows, i.e. every ", " окон, то есть раз в ")) + "<b>" + esc(m1Time(arl, winKey)) + "</b>. " +
      esc(L("The bound " + big(bound) + " = (1 − γ)^−" + r + " keeps only the last term; the exact value is " + num(100 * gap, gap < 0.01 ? 2 : 1) + " % above it.",
        "Граница " + big(bound) + " = (1 − γ)^−" + r + " оставляет только последнее слагаемое; точное значение выше на " + num(100 * gap, gap < 0.01 ? 2 : 1) + " %."));
  }
  /** Operating points (mean alarm delay, ARL₀) for r = 1…6 and a few γ at the current p₁. */
  function m1PairFigure(gamma, p1, r) {
    var gs = [0.95, 0.99, 0.999]; if (gs.indexOf(gamma) < 0) gs.push(gamma); gs.sort();
    var lines = gs.map(function (g) { return { g: g, pts: [1, 2, 3, 4, 5, 6].map(function (k) { return [M.alarmDelay(p1, k), M.mu(1 - g, k), k]; }) }; });
    var xs = lines[0].pts.map(function (q) { return q[0]; }), x0 = Math.min.apply(null, xs) / 1.6, x1 = Math.max.apply(null, xs) * 1.6;
    var y1 = Math.max.apply(null, lines.map(function (l) { return l.pts[5][1]; })) * 10, y0 = 1;
    var xt = logTicks(x0, x1), yt = logTicks(y0, y1); while (yt.length > 7) yt = yt.filter(function (_, i) { return i % 2 === 0; });
    var cur = [M.alarmDelay(p1, r), M.mu(1 - gamma, r)];
    var svg = plot({ w: 520, h: 250, pad: { l: 52, r: 64, t: 14, b: 36 }, x: [x0, x1], y: [y0, y1], logX: true, logY: true, xticks: xt, xfmt: pow10, yticks: yt, yfmt: pow10,
      xlabel: L("mean alarm delay E[τ_r − t*], observations (log)", "среднее запаздывание E[τ_r − t*], наблюдения (лог.)"), ylabel: "ARL₀", label: "detector operating points: ARL0 against delay",
      draw: function (sx, sy, dm) {
        var out = '<text class="mh-vlabel" x="' + (dm.pad.l + 6) + '" y="' + (dm.pad.t + 12) + '">↖ ' + esc(L("better: rare false alarms, early alarm", "лучше: ложные тревоги редки, тревога ранняя")) + "</text>";
        lines.forEach(function (l) {
          var on = l.g === gamma, last = l.pts[5];
          out += poly(l.pts, sx, sy, on ? "mh-line2" : "mh-line1 mh-soft");
          l.pts.forEach(function (q) { out += '<circle r="' + (on ? 3.5 : 2.5) + '" cx="' + sx(q[0]).toFixed(1) + '" cy="' + sy(q[1]).toFixed(1) + '" class="' + (on ? "mh-dot2" : "mh-dot1 mh-soft") + '"/>'; });
          out += '<text class="mh-vlabel" x="' + (sx(last[0]) + 6).toFixed(1) + '" y="' + (sy(last[1]) - 5).toFixed(1) + '">γ = ' + num(l.g, Math.abs(l.g * 1000 - Math.round(l.g * 1000)) > 1e-9 ? 4 : Math.abs(l.g * 100 - Math.round(l.g * 100)) > 1e-9 ? 3 : 2) + "</text>";
          if (on) l.pts.forEach(function (q) { out += '<text class="mh-tick" x="' + (sx(q[0]) + 5).toFixed(1) + '" y="' + (sy(q[1]) + 13).toFixed(1) + '">r=' + q[2] + "</text>"; });
        });
        out += '<circle r="7" cx="' + sx(cur[0]).toFixed(1) + '" cy="' + sy(cur[1]).toFixed(1) + '" fill="none" class="mh-cur"/>';
        return out;
      } });
    return '<p class="mh-lab-title">' + esc(L("A detector is the pair (ARL₀, delay)", "Детектор — это пара (ARL₀, запаздывание)")) + "</p>" + svg +
      '<p class="mh-note">' + esc(L("Each point is one setting (γ, r) at the current p₁ = ", "Каждая точка — одна настройка (γ, r) при текущем p₁ = ")) + num(p1, 2) +
      esc(L(". Raising r moves along a line: up (rarer false alarms) and right (later alarm). Raising γ moves straight up at no cost in delay in this model, because p₁ is fixed; in a real record a higher threshold also lowers p₁ and moves the point right. The circle is the current setting: (",
        ". Рост r сдвигает точку вдоль линии: вверх (ложные тревоги реже) и вправо (тревога позже). Рост γ в этой модели сдвигает точку только вверх, потому что p₁ задано; в реальной записи более высокий порог снижает и p₁, и точка уходит вправо. Кружок — текущая настройка: (")) +
      big(cur[1]) + "; " + num(cur[0], 2) + ").</p>";
  }
  /** Toy indicator for M1: background I_t ~ Exp(1), so the threshold −ln(1 − γ) is exceeded with probability p₀ = 1 − γ exactly;
   * during the event I_t = Exp(1) + shift with P(I_t > q) = p₁. One uniform per step, so moving γ, r or p₁ keeps the same noise. */
  function m1Series(p0, p1, r) {
    var n = 200, tb = 100, tStar = 120, dur = 60, q = -Math.log(p0), shift = q + Math.log(p1), rng = rngOf("M1", "ts"), x = [], exc = [];
    for (var t = 0; t < n; t++) {
      var e = -Math.log(Math.max(1e-300, rng.uniform())), inEv = t >= tStar && t < tStar + dur;
      x.push(e + (inEv ? shift : 0)); exc.push(x[t] > q);
    }
    var falseAt = -1, tau = -1, run = 0;
    for (t = 0; t < tStar && falseAt < 0; t++) { run = exc[t] ? run + 1 : 0; if (run >= r) falseAt = t; }
    run = 0; // the detector is re-armed at t*: the delay is measured from the onset
    for (t = tStar; t < tStar + dur && tau < 0; t++) { run = exc[t] ? run + 1 : 0; if (run >= r) tau = t; }
    return { n: n, tb: tb, tStar: tStar, dur: dur, q: q, x: x, exc: exc, tau: tau, falseAt: falseAt, delay: tau >= 0 ? tau - tStar : null };
  }
  function m1SeriesFigure(ts, r, win) {
    var ymax = Math.max(ts.q * 1.25, Math.max.apply(null, ts.x) * 1.05), yt = [0, Math.round(ts.q)];
    var svg = plot({ w: 520, h: 230, pad: { l: 40, r: 14, t: 30, b: 34 }, x: [0, ts.n - 1], y: [0, ymax], yticks: yt, yfmt: function (v) { return num(v, 0); },
      xticks: [0, ts.tb, ts.tStar, ts.n - 1], xlabel: L("time, observations (" + win.stepEn + ")", "время, наблюдения (" + win.stepRu + ")"), label: "indicator time series with threshold, onset and alarm",
      draw: function (sx, sy, dm) {
        var bot = dm.h - dm.pad.b, top = dm.pad.t, out = "";
        // background used for the threshold, and the event interval
        out += '<rect x="' + sx(0).toFixed(1) + '" y="' + top + '" width="' + (sx(ts.tb) - sx(0)).toFixed(1) + '" height="' + (bot - top) + '" class="mh-cell-off" style="opacity:0.45"/>';
        out += '<rect x="' + sx(ts.tStar).toFixed(1) + '" y="' + top + '" width="' + (sx(ts.tStar + ts.dur) - sx(ts.tStar)).toFixed(1) + '" height="' + (bot - top) + '" class="mh-cell-on" style="opacity:0.1"/>';
        out += '<text class="mh-vlabel" x="' + (sx(0) + 3) + '" y="' + (top + 11) + '">' + esc(L("background → threshold", "фон → порог")) + "</text>";
        out += poly(ts.x.map(function (v, i) { return [i, Math.min(v, ymax)]; }), sx, sy, "mh-line1");
        out += '<line class="mh-vq" x1="' + sx(0) + '" x2="' + sx(ts.n - 1) + '" y1="' + sy(ts.q).toFixed(1) + '" y2="' + sy(ts.q).toFixed(1) + '"/>' +
          '<text class="mh-vlabel mh-vq-t" x="' + (sx(ts.n - 1) - 2) + '" y="' + (sy(ts.q) - 4).toFixed(1) + '" text-anchor="end">q_EVT</text>';
        ts.x.forEach(function (v, i) {
          if (!ts.exc[i]) return;
          var inRun = ts.tau >= 0 && i > ts.tau - r && i <= ts.tau, isFalse = ts.falseAt >= 0 && i > ts.falseAt - r && i <= ts.falseAt;
          out += '<circle r="' + (inRun || isFalse ? 3.2 : 2.2) + '" cx="' + sx(i).toFixed(1) + '" cy="' + sy(Math.min(v, ymax)).toFixed(1) + '" class="' + (isFalse ? "mh-dot-bad" : "mh-dot2") + '"/>';
        });
        out += vline(ts.tStar, sx, dm, "mh-vt", "t*", -1.6);
        if (ts.falseAt >= 0) out += vline(ts.falseAt, sx, dm, "mh-ve", L("false alarm", "ложная тревога"), -1.6);
        if (ts.tau >= 0) {
          var th = ts.tau - r + 1, yb = bot - 8;
          out += vline(ts.tau, sx, dm, "mh-ve", "τ_r", -0.6);
          if (th !== ts.tau) out += vline(th, sx, dm, "mh-vg");
          out += '<line class="mh-axis" x1="' + sx(ts.tStar).toFixed(1) + '" x2="' + sx(ts.tau).toFixed(1) + '" y1="' + yb + '" y2="' + yb + '" stroke-width="2"/>' +
            '<line class="mh-axis" x1="' + sx(ts.tStar).toFixed(1) + '" x2="' + sx(ts.tStar).toFixed(1) + '" y1="' + (yb - 4) + '" y2="' + (yb + 4) + '"/>' +
            '<line class="mh-axis" x1="' + sx(ts.tau).toFixed(1) + '" x2="' + sx(ts.tau).toFixed(1) + '" y1="' + (yb - 4) + '" y2="' + (yb + 4) + '"/>' +
            '<text class="mh-vlabel" x="' + (sx(ts.tau) + 4).toFixed(1) + '" y="' + (yb - 3) + '">' + esc(L("delay ", "запаздывание ")) + ts.delay + "</text>";
        }
        return out;
      } });
    return '<div class="legend"><span class="key"><i class="mh-sw mh-bar1"></i>I_t</span><span class="key"><i class="mh-sw mh-bar2"></i>' + esc(L("threshold q_EVT and exceedances", "порог q_EVT и превышения")) +
      '</span><span class="key"><i class="mh-sw mh-bar3"></i>' + esc(L("t̂ = τ_r − r + 1", "t̂ = τ_r − r + 1")) + "</span></div>" + svg +
      '<p class="mh-note">' + esc(L("Toy example: background I_t ~ Exp(1), so P(I_t > q_EVT) = 1 − γ exactly; during the event (shaded, 60 observations) P(I_t > q_EVT) = p₁. The detector is re-armed at t*; the bracket is the alarm delay τ_r − t*.",
        "Игрушечный пример: фон I_t ~ Exp(1), поэтому P(I_t > q_EVT) = 1 − γ точно; во время события (заливка, 60 наблюдений) P(I_t > q_EVT) = p₁. В t* детектор перезапускается; скобка — запаздывание тревоги τ_r − t*.")) + "</p>";
  }
  function texBig(v) {
    if (v >= 1e15) { var e = Math.floor(Math.log10(v)); return texNum(v / Math.pow(10, e), 2) + "\\cdot10^{" + e + "}"; }
    if (Math.abs(v - Math.round(v)) < 1e-6 && v >= 10) v = Math.round(v);
    if (v < 1000) return v === Math.round(v) && v >= 10 ? texNum(v, 0) : texNum(v, v < 10 ? 2 : 1);
    return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
  }

  // ============================================================ H1
  function invCdf(cdf, lo, hi, p) { for (var i = 0; i < 100; i++) { var m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function trueQuantile(kind, g) {
    if (kind === "exp") return -Math.log(1 - g);
    if (kind === "uniform") return g;
    if (kind === "student") return invCdf(function (x) { return M.studentTcdf(x, 3); }, -50, 200, g);
    return invCdf(M.normalCdf, -10, 10, g);
  }
  var DEF_H1 = {
    id: "H1", live: true,
    controls: [
      { type: "select", key: "dist", en: "Background distribution", ru: "Распределение фона", value: "student", options: [["gauss", "Gaussian", "гауссово"], ["student", "Student t, ν = 3", "Стьюдента, ν = 3"], ["exp", "exponential", "экспоненциальное"], ["uniform", "bounded uniform", "ограниченное равномерное"]] },
      { type: "range", key: "Tb", en: "Background length T_b", ru: "Длина фона T_b", min: 200, max: 5000, step: 100, value: 1000, d: 0 },
      { type: "range", key: "q", en: "Tail quantile q", ru: "Квантиль хвоста q", min: 0.8, max: 0.98, step: 0.01, value: 0.9 },
      { type: "range", key: "gamma", en: "Level γ", ru: "Уровень γ", values: [0.95, 0.97, 0.99, 0.995, 0.999], value: 0.99, fmt: function (v) { return num(v, 3); } },
      { type: "check", key: "emp", en: "Show the empirical γ-quantile", ru: "Показать эмпирический γ-квантиль", value: true },
      { type: "check", key: "gev", en: "GEV check (block maxima of 20)", ru: "Проверка GEV (блочные максимумы по 20)", value: false },
      { type: "button", key: "noise", en: "New noise", ru: "Новый шум", onClick: newSeed("H1") }
    ],
    render: function (lab) {
      var s = lab.st, x = M.sampleBackground(s.dist, s.Tb, rngOf("H1", s.dist + s.Tb)), fit = M.potFit(x, s.q, s.gamma);
      var emp = O.quantile(x, s.gamma), tq = trueQuantile(s.dist, s.gamma), kap = M.kurtosis(x), gev = s.gev ? M.blockMaximaThreshold(x, 20, s.gamma) : null;
      // stability: the same fit on 12 other backgrounds of the same length
      var spread = [];
      for (var k = 0; k < 12; k++) spread.push(M.potFit(M.sampleBackground(s.dist, s.Tb, M.makeRng("H1spread", s.dist, s.Tb, k, seedOf("H1"))), s.q, s.gamma).threshold);
      var sm = M.sum(spread) / spread.length, ssd = Math.sqrt(M.variance(spread));
      var hiX = Math.max(fit.threshold, tq, emp, O.quantile(x, 0.999)) * 1.05 + 0.05, loX = fit.u;
      var bins = 24, bw = (hiX - loX) / bins, counts = new Array(bins).fill(0);
      for (var i = 0; i < x.length; i++) if (x[i] > loX && x[i] < hiX) counts[Math.min(bins - 1, Math.floor((x[i] - loX) / bw))]++;
      var dens = counts.map(function (c) { return c / (x.length * bw); }), model = [];
      if (fit.gpd) for (var t = 0; t <= 60; t++) { var xv = loX + (hiX - loX) * t / 60; model.push([xv, (1 - s.q) * O.gpdPdf(xv - fit.u, fit.xi, fit.sigma)]); }
      var ymax = Math.max(1e-6, Math.max.apply(null, dens.concat(model.map(function (p) { return p[1]; })))) * 1.15;
      var fig = plot({ w: 520, h: 220, x: [loX, hiX], y: [0, ymax], xticks: [loX, (loX + hiX) / 2, hiX], xfmt: function (v) { return num(v, 2); }, yticks: [0, ymax / 2], yfmt: function (v) { return num(v, 3); },
        xlabel: L("background value above u", "значение фона выше u"), label: "tail histogram with GPD",
        draw: function (sx, sy, dm) {
          var g = dens.map(function (d, k) { return '<rect class="mh-bar1 mh-soft" x="' + sx(loX + k * bw).toFixed(1) + '" width="' + Math.max(1, sx(loX + (k + 1) * bw) - sx(loX + k * bw) - 1).toFixed(1) + '" y="' + sy(d).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(d)).toFixed(1) + '"/>'; }).join("");
          if (model.length) g += poly(model, sx, sy, "mh-line2");
          g += vline(fit.threshold, sx, dm, "mh-vq", "q_EVT") + vline(tq, sx, dm, "mh-vt", L("true", "истинный"), 1);
          if (s.emp) g += vline(emp, sx, dm, "mh-ve", L("empirical", "эмпир."), 2);
          if (gev && isFinite(gev.threshold)) g += vline(gev.threshold, sx, dm, "mh-vg", "GEV", 3);
          return g;
        } });
      var lo2 = Math.min.apply(null, spread.concat([tq])), hi2 = Math.max.apply(null, spread.concat([tq])), padd = (hi2 - lo2) * 0.1 + 1e-6;
      var strip = plot({ w: 520, h: 70, pad: { l: 52, r: 14, t: 8, b: 22 }, x: [lo2 - padd, hi2 + padd], y: [0, 1], xticks: [lo2, hi2], xfmt: function (v) { return num(v, 2); }, label: "q_EVT over 12 backgrounds",
        draw: function (sx, sy, dm) { return spread.map(function (v) { return '<circle class="mh-dot1" cx="' + sx(v).toFixed(1) + '" cy="' + sy(0.5).toFixed(1) + '" r="4"/>'; }).join("") + vline(tq, sx, dm, "mh-vt"); } });
      lab.fig.innerHTML = fig + '<p class="mh-note">' + esc(L("q_EVT on 12 other backgrounds of the same length (toy example):", "q_EVT на 12 других фонах той же длины (игрушечный пример):")) + "</p>" + strip;
      lab.out.innerHTML = "p_γ = " + num(fit.u, 3) + ", " + esc(L("excesses ", "превышений ")) + fit.excess.length + ", σ̂ = " + num(fit.sigma, 3) + ", ξ̂ = " + num(fit.xi, 3) + ", κ = " + num(kap, 2) +
        "<br><b>q_EVT = " + num(fit.threshold, 3) + "</b>; " + esc(L("true γ-quantile ", "истинный γ-квантиль ")) + num(tq, 3) + (s.emp ? "; " + esc(L("empirical ", "эмпирический ")) + num(emp, 3) : "") +
        (gev ? "; GEV " + num(gev.threshold, 3) : "") + "<br>" + esc(L("Spread of q_EVT over backgrounds: mean ", "Разброс q_EVT по фонам: среднее ")) + num(sm, 3) + ", sd " + num(ssd, 3) + " (" + pct(ssd / Math.abs(tq), 1) + ")";
      var live = fit.gpd ? "q_{\\mathrm{EVT}}=" + texNum(fit.u, 3) + "+\\frac{" + texNum(fit.sigma, 3) + "}{" + texNum(fit.xi, 3) + "}\\Big[\\Big(\\frac{1-" + texNum(s.gamma, 3) + "}{1-" + texNum(s.q, 2) + "}\\Big)^{" + texNum(-fit.xi, 3) + "}-1\\Big]=" + texNum(fit.threshold, 3)
        : "q_{\\mathrm{EVT}}=\\hat Q_{" + texNum(s.gamma, 3) + "}=" + texNum(fit.threshold, 3);
      var stable = ssd / Math.abs(tq) < 0.08 && fit.excess.length >= 50;
      return { live: live, good: stable, take: esc(stable ? L("Stable threshold: enough excesses over u, the spread over backgrounds is below 8 %.", "Порог устойчив: превышений над u достаточно, разброс по фонам меньше 8 %.")
        : L("Unstable threshold: a short background leaves few excesses — the δ of M1 is large.", "Порог неустойчив: короткий фон даёт мало превышений — δ из М1 велико.")) };
    }
  };

  // ============================================================ M2
  function layoutGraph(g) {
    var n = g.n, pos = [];
    if (g.labels[0] === "A" && n === 5) return [[60, 60], [170, 40], [110, 150], [230, 185], [300, 95]];
    if (g.labels[0] === "c") { pos.push([180, 110]); for (var i = 1; i < n; i++) { var a = -Math.PI / 2 + (i - 1) * 2 * Math.PI / (n - 1); pos.push([180 + 85 * Math.cos(a), 110 + 85 * Math.sin(a)]); } return pos; }
    if (g.edges.length === n - 1) { for (i = 0; i < n; i++) pos.push([40 + i * (280 / (n - 1)), 110]); return pos; }
    for (i = 0; i < n; i++) { var b = -Math.PI / 2 + i * 2 * Math.PI / n; pos.push([180 + 90 * Math.cos(b), 110 + 90 * Math.sin(b)]); }
    return pos;
  }
  var DEF_M2A = {
    id: "M2a", title: ["A · Which observed sets O identify the source?", "A · При каких наблюдаемых O источник идентифицируем?"],
    controls: [
      { type: "select", key: "graph", en: "Graph", ru: "Граф", value: "five", options: [["five", "A–E of section 3 (delays τ)", "A–E раздела 3 (задержки τ)"], ["ring", "ring of 8", "кольцо из 8"], ["path", "path of 6", "путь из 6"], ["star", "star (centre + 5)", "звезда (центр + 5)"]],
        onChange: function (lab) { lab.obs = null; lab.buildNodes(); } }
    ],
    init: function (lab) {
      lab.buildNodes = function () {
        var g = M.graphPreset(lab.st.graph);
        if (!lab.obs) lab.obs = lab.st.graph === "five" ? [4] : [0];
        lab.extra.innerHTML = '<fieldset class="mh-fieldset"><legend>' + bi("Observed set O (click a node or tick)", "Наблюдаемое множество O (щёлкните узел или отметьте)") + "</legend>" +
          g.labels.map(function (lb, i) { return '<label class="mh-check mh-inline"><input type="checkbox" data-node="' + i + '"' + (lab.obs.indexOf(i) >= 0 ? " checked" : "") + "> " + esc(lb) + "</label>"; }).join("") + "</fieldset>";
        lab.extra.querySelectorAll("[data-node]").forEach(function (cb) {
          cb.addEventListener("change", function () { lab.toggle(+cb.getAttribute("data-node"), cb.checked); });
        });
      };
      lab.toggle = function (i, on) {
        var k = lab.obs.indexOf(i);
        if (on == null) on = k < 0;
        if (on && k < 0) lab.obs.push(i); if (!on && k >= 0) lab.obs.splice(k, 1);
        lab.obs.sort(function (a, b) { return a - b; });
        var cb = lab.extra.querySelector('[data-node="' + i + '"]'); if (cb) cb.checked = on;
        lab.schedule();
      };
      lab.fig.addEventListener("click", function (e) { var c = e.target.closest("[data-gnode]"); if (c) lab.toggle(+c.getAttribute("data-gnode")); });
      lab.fig.addEventListener("keydown", function (e) { var c = e.target.closest("[data-gnode]"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); lab.toggle(+c.getAttribute("data-gnode")); } });
      lab.buildNodes();
    },
    render: function (lab) {
      var g = M.graphPreset(lab.st.graph), pos = layoutGraph(g), bad = M.unresolvedPairs(lab.obs, g.d), total = g.n * (g.n - 1) / 2;
      var badSet = new Set(bad.map(function (p) { return p[0] + "-" + p[1]; }));
      var svg = '<svg class="mh-svg mh-graph" viewBox="0 0 360 230" role="img" aria-label="graph with observed nodes">';
      g.edges.forEach(function (e, k) {
        svg += '<line class="mh-edge" x1="' + pos[e[0]][0] + '" y1="' + pos[e[0]][1] + '" x2="' + pos[e[1]][0] + '" y2="' + pos[e[1]][1] + '"/>';
        if (g.weighted) svg += '<text class="mh-tick" x="' + ((pos[e[0]][0] + pos[e[1]][0]) / 2 + 4) + '" y="' + ((pos[e[0]][1] + pos[e[1]][1]) / 2 - 4) + '">τ=' + O.EDGES[k][2] + "</text>";
      });
      pos.forEach(function (p, i) {
        var on = lab.obs.indexOf(i) >= 0;
        svg += '<g data-gnode="' + i + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + esc(g.labels[i]) + '"><circle class="mh-node' + (on ? " on" : "") + '" cx="' + p[0] + '" cy="' + p[1] + '" r="15"/><text class="mh-node-t" x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle">' + esc(g.labels[i]) + "</text></g>";
      });
      svg += "</svg>";
      var cell = Math.min(26, 200 / g.n), mat = '<svg class="mh-svg mh-matrix" viewBox="0 0 ' + (cell * g.n + 24) + " " + (cell * g.n + 24) + '" role="img" aria-label="pair matrix">';
      for (var u = 0; u < g.n; u++) {
        mat += '<text class="mh-tick" x="' + (24 + u * cell + cell / 2) + '" y="14" text-anchor="middle">' + esc(g.labels[u]) + '</text><text class="mh-tick" x="12" y="' + (24 + u * cell + cell / 2 + 4) + '" text-anchor="middle">' + esc(g.labels[u]) + "</text>";
        for (var v = 0; v < g.n; v++) {
          if (u === v) continue;
          var key = Math.min(u, v) + "-" + Math.max(u, v);
          mat += '<rect class="' + (badSet.has(key) ? "mh-bad" : "mh-good") + '" x="' + (24 + v * cell) + '" y="' + (24 + u * cell) + '" width="' + (cell - 2) + '" height="' + (cell - 2) + '"/>';
        }
      }
      mat += "</svg>";
      var ok = bad.length === 0, p = lab.obs.length;
      var chips = [p === 1 ? L("k = 1: “where” becomes temporal", "k = 1: «где» становится временны́м") : null, p === g.n ? L("O = V: identifiable", "O = V: идентифицируем") : null,
        p > 0 && p < g.n ? L("s* ∉ O possible: the earliest observed element is the nearest, not the source", "возможно s* ∉ O: самый ранний наблюдаемый — ближайший, а не источник") : null].filter(Boolean);
      lab.fig.innerHTML = '<div class="mh-two">' + svg + mat + "</div>" + '<div class="mh-chips">' + chips.map(function (c) { return '<span class="mh-chip">' + esc(c) + "</span>"; }).join("") + "</div>";
      lab.out.innerHTML = '<span class="mh-banner ' + (ok ? "good" : "bad") + '">' + esc(ok ? L("Source identifiable", "Источник идентифицируем") : L("Source not identifiable", "Источник неидентифицируем")) + "</span> " +
        esc(L("resolved pairs: ", "разрешено пар: ")) + "<b>" + (total - bad.length) + " / " + total + "</b>" + (p === 0 ? esc(L(" (no observed node)", " (нет наблюдаемых узлов)")) : "");
      return { good: ok, take: esc(ok ? L("O doubly resolves V: arrival times name one source.", "O дважды разрешает V: моменты прихода называют один источник.") : L("O does not doubly resolve V: several sources explain the same arrival times.", "O не разрешает V дважды: одни и те же моменты прихода объясняются разными источниками.")) };
    }
  };
  var RING12 = M.bfsMetric(12, Array.apply(null, Array(12)).map(function (_, i) { return [i, (i + 1) % 12]; }));
  var mcM2 = null;
  var DEF_M2B = {
    id: "M2b", live: true, title: ["B · Noisy arrival times on a ring of 12 channels", "B · Зашумлённые моменты прихода на кольце из 12 каналов"],
    controls: [
      { type: "range", key: "s", en: "True source s*", ru: "Истинный источник s*", min: 0, max: 11, step: 1, value: 0, fmt: function (v) { return "channel_" + (v < 10 ? "0" : "") + v; } },
      { type: "range", key: "sigma", en: "Noise σ", ru: "Шум σ", min: 0, max: 5, step: 0.1, value: 1 },
      { type: "range", key: "c", en: "Speed c", ru: "Скорость c", min: 0.5, max: 3, step: 0.1, value: 1 },
      { type: "check", key: "hidden", en: "s* not observed", ru: "s* не наблюдается", value: false },
      { type: "button", key: "noise", en: "New noise", ru: "Новый шум", onClick: newSeed("M2b") },
      { type: "button", key: "mc", en: "Monte Carlo (2000 draws)", ru: "Монте-Карло (2000 выборок)", onClick: function () { mcM2 = "run"; } }
    ],
    render: function (lab) {
      var s = lab.st, Obs = [];
      for (var o = 0; o < 12; o++) if (!(s.hidden && o === s.s)) Obs.push(o);
      var a = M.arrivalTimes(RING12, Obs, s.s, s.c, s.sigma, 100, rngOf("M2b", [s.s, s.sigma, s.c, s.hidden].join("|"))), res = M.rssSources(a, RING12, Obs, s.c);
      var maxR = Math.max.apply(null, res.rss) || 1;
      var fig = plot({ w: 520, h: 190, x: [-0.5, 11.5], y: [0, maxR * 1.1], xticks: [0, 2, 4, 6, 8, 10], yticks: [0, maxR], yfmt: function (v) { return num(v, 1); }, xlabel: L("candidate source v", "кандидат v"), ylabel: "RSS(v)", label: "RSS bars",
        draw: function (sx, sy, dm) { return res.rss.map(function (v, k) { return '<rect class="' + (k === res.best ? "mh-bar2" : k === s.s ? "mh-bar1" : "mh-bar1 mh-soft") + '" x="' + (sx(k) - 13).toFixed(1) + '" width="26" y="' + sy(v).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(v)).toFixed(1) + '"/>'; }).join(""); } });
      var nb1 = (s.s + 1) % 12, nb2 = (s.s + 2) % 12, opp = (s.s + 6) % 12;
      var pairs = [[nb1, L("ring neighbour", "сосед по кольцу")], [nb2, L("second neighbour", "второй сосед")], [opp, L("opposite", "напротив")]];
      if (mcM2 === "run") {
        var rm = M.makeRng("M2mc", seedOf("M2b"), s.s), wins = pairs.map(function () { return 0; });
        for (var i = 0; i < 2000; i++) {
          var aa = M.arrivalTimes(RING12, Obs, s.s, s.c, s.sigma, 100, rm), rr = M.rssSources(aa, RING12, Obs, s.c).rss;
          pairs.forEach(function (pp, k) { if (rr[pp[0]] < rr[s.s]) wins[k]++; });
        }
        mcM2 = { key: [s.s, s.sigma, s.c, s.hidden].join("|"), wins: wins };
      }
      var mcOk = mcM2 && mcM2.key === [s.s, s.sigma, s.c, s.hidden].join("|");
      var table = '<table class="mh-table mh-compact"><thead><tr><th>v</th><th>‖P(d<sub>u</sub> − d<sub>v</sub>)‖</th><th>' + esc(L("Φ(…) analytic", "Φ(…) аналитически")) + "</th><th>" + esc(L("Monte Carlo", "Монте-Карло")) + "</th></tr></thead>" +
        pairs.map(function (pp, k) {
          var gap = M.norm(M.centre(Obs.map(function (o2) { return RING12[s.s][o2] - RING12[pp[0]][o2]; })));
          return "<tr><td>" + esc(pp[1]) + "</td><td>" + num(gap, 2) + (Math.abs(gap * gap - Math.round(gap * gap)) < 1e-9 ? " = √" + Math.round(gap * gap) : "") + "</td><td>" + num(M.pairError(RING12, Obs, s.s, pp[0], s.c, s.sigma), 4) + "</td><td>" + (mcOk ? num(mcM2.wins[k] / 2000, 4) : "—") + "</td></tr>";
        }).join("") + "</table>";
      lab.fig.innerHTML = '<div class="legend"><span class="key"><i class="mh-sw mh-bar1"></i>' + esc(L("true source", "истинный источник")) + '</span><span class="key"><i class="mh-sw mh-bar2"></i>' + esc(L("argmin RSS = ŝ", "argmin RSS = ŝ")) + "</span></div>" + fig + table;
      var right = res.best === s.s;
      lab.out.innerHTML = esc(L("Observed ", "Наблюдается ")) + Obs.length + esc(L(" of 12 channels. ", " из 12 каналов. ")) + "<b>ŝ = channel_" + (res.best < 10 ? "0" : "") + res.best + "</b> — " +
        esc(right ? L("the true source", "истинный источник") : s.hidden ? L("the source is hidden: the nearest observed element wins", "источник скрыт: выигрывает ближайший наблюдаемый элемент") : L("wrong: noise moved the minimum", "ошибка: шум сдвинул минимум"));
      var gap1 = M.norm(M.centre(Obs.map(function (o2) { return RING12[s.s][o2] - RING12[nb1][o2]; })));
      return { live: "P\\big(\\mathrm{RSS}(v)<\\mathrm{RSS}(u)\\big)=\\Phi\\!\\left(-\\frac{" + texNum(gap1, 2) + "}{2\\cdot" + texNum(s.c, 1) + "\\cdot" + texNum(s.sigma, 1) + "}\\right)=" + texNum(M.pairError(RING12, Obs, s.s, nb1, s.c, s.sigma), 4) };
    }
  };
  var DEF_M2C = {
    id: "M2c", live: true, title: ["C · One sensor (k = 1): hits of the onset window against chance", "C · Один датчик (k = 1): попадания в окно начала против случая"],
    controls: [
      { type: "range", key: "w", en: "Window w", ru: "Окно w", min: 8, max: 64, step: 8, value: 32, d: 0 },
      { type: "range", key: "h", en: "Step h", ru: "Шаг h", min: 1, max: 32, step: 1, value: 8, d: 0 },
      { type: "range", key: "Nw", en: "Number of windows N_w", ru: "Число окон N_w", min: 50, max: 400, step: 1, value: 154, d: 0 },
      { type: "range", key: "n", en: "Records n", ru: "Записей n", min: 10, max: 80, step: 1, value: 40, d: 0, onChange: function (lab) { if (lab.st.k > lab.st.n) lab.set("k", lab.st.n); lab.input("k").max = lab.st.n; } },
      { type: "range", key: "k", en: "Hits k", ru: "Попаданий k", min: 0, max: 40, step: 1, value: 24, d: 0 }
    ],
    render: function (lab) {
      var s = lab.st, pr = M.piRandom(s.w, s.h, s.Nw), pv = M.binomTail(s.k, s.n, pr), pmf = [];
      for (var j = 0; j <= s.n; j++) pmf.push(Math.exp(M.lgamma(s.n + 1) - M.lgamma(j + 1) - M.lgamma(s.n - j + 1) + j * Math.log(pr) + (s.n - j) * Math.log(1 - pr)));
      var ym = Math.max.apply(null, pmf);
      lab.fig.innerHTML = plot({ w: 520, h: 170, x: [-0.5, s.n + 0.5], y: [0, ym * 1.1], xticks: [0, Math.round(s.n / 2), s.n], yticks: [0, ym], yfmt: function (v) { return num(v, 2); }, xlabel: L("hits under the null Bin(n, p_rnd)", "попадания при нулевой гипотезе Bin(n, p_rnd)"), label: "binomial pmf",
        draw: function (sx, sy, dm) { return pmf.map(function (v, k) { return '<rect class="' + (k >= s.k ? "mh-bar2" : "mh-bar1 mh-soft") + '" x="' + (sx(k) - 3).toFixed(1) + '" width="6" y="' + sy(v).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(v)).toFixed(1) + '"/>'; }).join("") + vline(s.k, sx, dm, "mh-vq", "k = " + s.k); } });
      lab.out.innerHTML = "<b>p_rnd = " + num(pr, 3) + "</b>; " + esc(L("expected hits by chance ", "ожидаемо случайных попаданий ")) + num(s.n * pr, 2) + "; " + esc(L("one-sided p = P(X ≥ k) = ", "односторонний p = P(X ≥ k) = ")) + "<b>" + (pv < 1e-4 ? "&lt; " + num(0.0001, 4) : num(pv, 4)) + "</b>";
      return { live: "p_{\\mathrm{rnd}}=\\lceil " + s.w + "/" + s.h + "\\rceil/" + s.Nw + "=" + texNum(pr, 3) + ",\\quad P(X\\geqslant" + s.k + ")" + (pv < 1e-4 ? "<10^{-4}" : "=" + texNum(pv, 4)) };
    }
  };

  // ============================================================ M3
  var DEF_M3 = {
    id: "M3", live: true,
    controls: [
      { type: "range", key: "K", en: "Folds K", ru: "Фолдов K", min: 2, max: 10, step: 1, value: 5, d: 0 },
      { type: "range", key: "m", en: "Group size m", ru: "Размер группы m", min: 1, max: 80, step: 0.1, value: 8.3, d: 1 },
      { type: "range", key: "h", en: "Label agreement h", ru: "Согласие меток h", min: 0.5, max: 1, step: 0.01, value: 0.85 },
      { type: "range", key: "a0", en: "Honest quality a₀", ru: "Честное качество a₀", min: 0.5, max: 1, step: 0.01, value: 0.7 },
      { type: "check", key: "grouped", en: "Group split (folds by group)", ru: "Разбиение по группе (фолды по группам)", value: false },
      { type: "button", key: "sim", en: "New simulation", ru: "Новая симуляция", onClick: newSeed("M3") }
    ],
    render: function (lab) {
      var s = lab.st, ps = M.pSeen(s.K, s.m), D = M.deltaCopy(s.K, s.m, s.h, s.a0), sim = M.simulateInflation(s.K, s.m, s.h, s.a0, 800, rngOf("M3", [s.K, s.m, s.h, s.a0].join("|")));
      var curves = [2, 5, 10].map(function (K) { var pts = []; for (var m = 1; m <= 20; m += 0.25) pts.push([m, M.pSeen(K, m)]); return { K: K, pts: pts }; });
      var fig1 = plot({ w: 520, h: 180, x: [1, 20], y: [0, 1], xticks: [1, 5, 10, 15, 20], yticks: [0, 0.5, 1], yfmt: function (v) { return num(v, 1); }, xlabel: "m", ylabel: "1 − K^−(m−1)", label: "p_seen curves",
        draw: function (sx, sy) {
          return curves.map(function (c) { return poly(c.pts, sx, sy, c.K === s.K ? "mh-line2" : "mh-line1 mh-soft") + '<text class="mh-tick" x="' + (sx(c.pts[6][0]) + 4) + '" y="' + (sy(c.pts[6][1]) + 12) + '">K=' + c.K + "</text>"; }).join("") +
            (s.m <= 20 ? '<circle class="mh-dot2" cx="' + sx(s.m).toFixed(1) + '" cy="' + sy(ps).toFixed(1) + '" r="5"/>' : "") +
            ([2, 5, 10].indexOf(s.K) < 0 ? poly(curves[0].pts.map(function (p) { return [p[0], M.pSeen(s.K, p[0])]; }), sx, sy, "mh-line2") : "");
        } });
      // split diagram: 6 groups of up to 8 nodes into K folds
      var size = Math.max(1, Math.min(8, Math.round(s.m))), rng = rngOf("M3split", s.K + "|" + size), cols = s.K, svg = '<svg class="mh-svg" viewBox="0 0 520 ' + (40 + 6 * 22) + '" role="img" aria-label="split diagram">';
      for (var f = 0; f < cols; f++) svg += '<text class="mh-tick" x="' + (60 + f * (440 / cols) + 440 / cols / 2) + '" y="14" text-anchor="middle">' + esc(L("fold ", "фолд ")) + (f + 1) + "</text>";
      for (var gi = 0; gi < 6; gi++) {
        var counts = new Array(cols).fill(0), gf = Math.floor(rng.uniform() * cols);
        for (var i = 0; i < size; i++) {
          var fold = s.grouped ? gf : Math.floor(rng.uniform() * cols), x = 60 + fold * (440 / cols) + 8 + counts[fold] * 9;
          counts[fold]++;
          svg += '<circle class="mh-grp mh-grp' + gi + '" cx="' + Math.min(x, 60 + (fold + 1) * (440 / cols) - 6).toFixed(1) + '" cy="' + (32 + gi * 22) + '" r="4"/>';
        }
        svg += '<text class="mh-tick" x="4" y="' + (36 + gi * 22) + '">' + esc(L("group ", "группа ")) + (gi + 1) + "</text>";
      }
      svg += "</svg>";
      var measured = s.grouped ? 0 : sim.diff;
      var bars = plot({ w: 520, h: 120, pad: { l: 150, r: 20, t: 8, b: 22 }, x: [0, Math.max(0.05, D * 1.4, sim.diff * 1.4)], y: [0, 2], xticks: [0, Math.max(0.05, D * 1.4, sim.diff * 1.4)], xfmt: function (v) { return num(v, 3); }, label: "measured versus formula",
        draw: function (sx, sy) {
          return '<rect class="mh-bar2" x="' + sx(0) + '" y="' + (sy(1.8)).toFixed(1) + '" height="22" width="' + Math.max(0, sx(D) - sx(0)).toFixed(1) + '"/><text class="mh-tick" x="4" y="' + (sy(1.8) + 15).toFixed(1) + '">Δ ' + esc(L("formula", "формула")) + "</text>" +
            '<rect class="mh-bar1" x="' + sx(0) + '" y="' + (sy(0.9)).toFixed(1) + '" height="22" width="' + Math.max(0, sx(measured) - sx(0)).toFixed(1) + '"/><text class="mh-tick" x="4" y="' + (sy(0.9) + 15).toFixed(1) + '">' + esc(s.grouped ? L("grouped − grouped", "по группе − по группе") : L("random − grouped (toy)", "случайно − по группе (игр.)")) + "</text>";
        } });
      lab.fig.innerHTML = fig1 + svg + bars;
      lab.out.innerHTML = "1 − K<sup>−(m−1)</sup> = <b>" + num(ps, 5) + "</b>; Δ = <b>" + num(D, 4) + "</b><br>" +
        esc(L("Toy simulation (", "Игрушечная симуляция (")) + sim.n + esc(L(" nodes, groups of ", " узлов, группы по ")) + sim.size + "): " + esc(L("random split ", "случайное разбиение ")) + num(sim.random, 3) + ", " + esc(L("grouped ", "по группе ")) + num(sim.grouped, 3) +
        ", " + esc(L("difference ", "разность ")) + num(sim.diff, 4) + esc(L(", share with a seen group-mate ", ", доля с виденным соседом по группе ")) + num(sim.pSeen, 3);
      var live = "\\Delta=\\big(1-" + s.K + "^{-(" + texNum(s.m, 1) + "-1)}\\big)(" + texNum(s.h, 2) + "-" + texNum(s.a0, 2) + ")=" + texNum(ps, 5) + "\\cdot" + texNum(s.h - s.a0, 2) + "=" + texNum(D, 4);
      return { live: live, good: s.grouped || D < 0.005, take: esc(s.grouped ? L("Group split: no test node has a seen group-mate, the estimate is honest (a₀).", "Разбиение по группе: ни у одного тестового узла нет виденного соседа по группе, оценка честная (a₀).")
        : L("Random split: quality is inflated by Δ = ", "Случайное разбиение: качество завышено на Δ = ") + num(D, 3) + L(" — a false “graph gain”.", " — ложный «выигрыш графа».")) };
    }
  };

  // ============================================================ M4
  var M4H = [[1, 0], [0.4, 1], [0.8, 0.6], [0.2, 0.3], [1, 0]], M4W = [[0.9, -0.4], [0.3, 1.1]];
  function adjOf(kind, n) {
    var A = []; for (var i = 0; i < n; i++) A.push(new Array(n).fill(0));
    function add(a, b) { A[a][b] = A[b][a] = 1; }
    if (kind === "star") for (i = 1; i < n; i++) add(0, i);
    else if (kind === "complete") { for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) add(i, j); }
    else for (i = 1; i < n; i++) add(i - 1, i);
    return A;
  }
  function heat(Mx, cls) {
    var mx = Math.max(1e-9, Math.max.apply(null, Mx.map(function (r) { return Math.max.apply(null, r); })));
    return '<table class="mh-heat ' + (cls || "") + '">' + Mx.map(function (row, i) {
      return "<tr><th>" + i + "</th>" + row.map(function (v) { return '<td style="--v:' + (v / mx).toFixed(3) + '">' + num(v, 2) + "</td>"; }).join("") + "</tr>";
    }).join("") + "</table>";
  }
  var DEF_M4A = {
    id: "M4a", title: ["A · Without edges message passing collapses to an MLP", "A · Без рёбер передача сообщений вырождается в MLP"],
    controls: [
      { type: "check", key: "edges", en: "Edges on", ru: "Рёбра включены", value: true },
      { type: "select", key: "kind", en: "Graph", ru: "Граф", value: "path", options: [["path", "path 0–1–2–3–4", "путь 0–1–2–3–4"], ["star", "star around 0", "звезда вокруг 0"], ["complete", "complete", "полный"]] }
    ],
    render: function (lab) {
      var Z = adjOf("none", 5).map(function (r) { return r.map(function () { return 0; }); }), A = lab.st.edges ? adjOf(lab.st.kind, 5) : Z;
      var out = M.gcnLayer(A, M4H, M4W), mlp = M.gcnLayer(Z, M4H, M4W), same = JSON.stringify(out) === JSON.stringify(mlp), twins = JSON.stringify(out[0]) === JSON.stringify(out[4]);
      lab.fig.innerHTML = '<div class="mh-two"><div><p class="mh-note">' + esc(L("GCN layer σ(ÂHW)", "Слой GCN σ(ÂHW)")) + "</p>" + heat(out) + '</div><div><p class="mh-note">' + esc(L("MLP layer σ(HW)", "Слой MLP σ(HW)")) + "</p>" + heat(mlp) + "</div></div>";
      lab.out.innerHTML = esc(same ? L("Identical to the MLP row by row: Ã = I.", "Совпадает с MLP построчно: Ã = I.") : L("Differs from the MLP: neighbours enter each row.", "Отличается от MLP: в каждую строку входят соседи.")) + " " +
        esc(twins ? L("Nodes 0 and 4 have equal features and get equal outputs — local indistinguishability.", "Узлы 0 и 4 с одинаковыми признаками получают одинаковый выход — локальная неразличимость.") : L("Nodes 0 and 4 have equal features but different outputs: their neighbourhoods differ.", "У узлов 0 и 4 одинаковые признаки, но разные выходы: различаются окрестности."));
      return {};
    }
  };
  var DEF_M4B = {
    id: "M4b", live: true, title: ["B · Decision rule (a)–(c) on K × R fold differences (toy)", "B · Правило решения (а)–(в) на разностях K × R фолдов (игрушечный пример)"],
    controls: [
      { type: "range", key: "gain", en: "Mean gain Δ̄", ru: "Средний прирост Δ̄", min: -0.05, max: 0.05, step: 0.001, value: 0.02, d: 3 },
      { type: "range", key: "fold", en: "Spread between folds", ru: "Разброс между фолдами", min: 0, max: 0.08, step: 0.002, value: 0.03, d: 3 },
      { type: "range", key: "seed", en: "Spread between seeds", ru: "Разброс между затравками", min: 0, max: 0.03, step: 0.001, value: 0.004, d: 3 },
      { type: "range", key: "K", en: "Folds K", ru: "Фолдов K", min: 3, max: 10, step: 1, value: 5, d: 0 },
      { type: "range", key: "R", en: "Seeds R", ru: "Затравок R", min: 1, max: 10, step: 1, value: 3, d: 0 },
      { type: "range", key: "ratio", en: "n_test / n_train", ru: "n_test / n_train", min: 0.1, max: 0.5, step: 0.01, value: 0.25 },
      { type: "check", key: "nb", en: "Nadeau–Bengio correction for (c)", ru: "Поправка Надо–Бенжио для (в)", value: true },
      { type: "button", key: "seeds", en: "New seeds", ru: "Новые затравки", onClick: newSeed("M4b") }
    ],
    render: function (lab) {
      var s = lab.st, grid = M.foldGrid(s.K, s.R, s.gain, s.fold, s.seed, rngOf("M4b", [s.K, s.R].join("|"))), rule = M.decisionRule(grid, s.ratio, 1);
      var c = s.nb ? rule.c : rule.nb.naiveP < 0.05, confirmed = rule.a && rule.b && c, all = [];
      grid.forEach(function (r) { r.forEach(function (v) { all.push(v); }); });
      var lim = Math.max(0.02, Math.max.apply(null, all.map(Math.abs))) * 1.1;
      var fig = plot({ w: 520, h: 200, x: [0.5, s.K + 0.5], y: [-lim, lim], xticks: grid.map(function (_, k) { return k + 1; }), xfmt: function (v) { return L("fold ", "ф. ") + v; }, yticks: [-lim, 0, lim], yfmt: function (v) { return num(v, 3); }, ylabel: "d_kr", label: "fold differences",
        draw: function (sx, sy) {
          var g = '<line class="mh-axis" x1="' + sx(0.5) + '" x2="' + sx(s.K + 0.5) + '" y1="' + sy(0) + '" y2="' + sy(0) + '"/>';
          grid.forEach(function (row, k) { row.forEach(function (v, r) { g += '<circle class="' + (v > 0 ? "mh-dot-good" : "mh-dot-bad") + '" cx="' + (sx(k + 1) + (r - (s.R - 1) / 2) * 6).toFixed(1) + '" cy="' + sy(v).toFixed(1) + '" r="3.5"/>'; }); });
          return g + '<line class="mh-vq" x1="' + sx(0.5) + '" x2="' + sx(s.K + 0.5) + '" y1="' + sy(rule.mean).toFixed(1) + '" y2="' + sy(rule.mean).toFixed(1) + '"/>';
        } });
      lab.fig.innerHTML = fig + '<div class="mh-lights">' + light(rule.a, L("(a) mean > 0", "(а) среднее > 0")) + light(rule.b, L("(b) > 0 on every seed", "(б) > 0 на каждой затравке")) + light(c, L("(c) one-sided p < 0.05", "(в) односторонний p < 0,05")) +
        '<span class="mh-banner ' + (confirmed ? "good" : "bad") + '">' + esc(confirmed ? L("confirmed", "подтверждена") : L("not confirmed", "не подтверждена")) + "</span></div>";
      lab.out.innerHTML = "J = K·R = " + rule.nb.J + ", df = " + rule.nb.df + "; d̄ = " + num(rule.nb.mean, 4) + "; " + esc(L("per seed: ", "по затравкам: ")) + rule.perSeed.map(function (v) { return num(v, 3); }).join(" · ") +
        "<br>" + esc(L("Corrected t = ", "Исправленный t = ")) + num(rule.nb.t, 2) + ", <b>p = " + num(rule.nb.p, 3) + "</b>; " + esc(L("naive t = ", "наивный t = ")) + num(rule.nb.naiveT, 2) + ", p = " + num(rule.nb.naiveP, 3) +
        (rule.nb.naiveP < 0.05 && rule.nb.p >= 0.05 ? " — " + esc(L("the naive test would call it significant", "наивный критерий счёл бы это значимым")) : "");
      var live = "t=\\frac{" + texNum(rule.nb.mean, 4) + "}{\\sqrt{\\left(\\frac1{" + rule.nb.J + "}+" + texNum(s.ratio, 2) + "\\right)\\cdot" + texNum(rule.nb.s2 * 1e4, 3) + "\\cdot10^{-4}}}=" + texNum(rule.nb.t, 2) + ",\\quad \\mathrm{df}=" + rule.nb.df + ",\\quad p=" + texNum(rule.nb.p, 3);
      return { live: live, good: confirmed, take: esc(confirmed ? L("Value of the graph confirmed: (a), (b) and (c) hold together.", "Ценность графа подтверждена: (а), (б) и (в) выполнены одновременно.") :
        rule.a && rule.b ? L("(a) and (b) hold but (c) does not — as for partial correlation and Granger on the brain: not confirmed.", "(а) и (б) выполнены, (в) нет — как у частной корреляции и Грейнджера на мозге: не подтверждена.") : L("Not confirmed: the gain is not positive on every seed.", "Не подтверждена: прирост положителен не на каждой затравке.")) };
    }
  };
  var DEF_M4C = {
    id: "M4c", live: true, title: ["C · Wilson interval for few positives (2.18.8)", "C · Интервал Уилсона при малом числе положительных (2.18.8)"],
    controls: [
      { type: "range", key: "n", en: "Positives n", ru: "Положительных n", min: 1, max: 100, step: 1, value: 5, d: 0, onChange: function (lab) { if (lab.st.k > lab.st.n) lab.set("k", lab.st.n); lab.input("k").max = lab.st.n; } },
      { type: "range", key: "k", en: "Found k", ru: "Найдено k", min: 0, max: 5, step: 1, value: 4, d: 0 }
    ],
    render: function (lab) {
      var w = M.wilson(lab.st.k, lab.st.n), ph = lab.st.k / lab.st.n;
      lab.fig.innerHTML = plot({ w: 520, h: 70, pad: { l: 20, r: 20, t: 10, b: 22 }, x: [0, 1], y: [0, 1], xticks: [0, 0.25, 0.5, 0.75, 1], xfmt: function (v) { return num(v, 2); }, label: "Wilson interval",
        draw: function (sx, sy) { return '<rect class="mh-bar1 mh-soft" x="' + sx(w[0]).toFixed(1) + '" width="' + (sx(w[1]) - sx(w[0])).toFixed(1) + '" y="' + sy(0.75) + '" height="' + (sy(0.25) - sy(0.75)) + '"/><circle class="mh-dot2" cx="' + sx(ph).toFixed(1) + '" cy="' + sy(0.5) + '" r="5"/>'; } });
      lab.out.innerHTML = "“" + lab.st.k + " / " + lab.st.n + "” → <b>[" + num(w[0], 2) + "; " + num(w[1], 2) + "]</b>";
      return { live: "\\hat p=" + lab.st.k + "/" + lab.st.n + "=" + texNum(ph, 2) + ",\\quad \\text{Wilson}_{95\\%}=[" + texNum(w[0], 2) + ";\\ " + texNum(w[1], 2) + "]" };
    }
  };

  // ============================================================ M5
  var DEF_M5A = {
    id: "M5a", live: true, title: ["A · Do two side estimates agree often enough to be merged?", "A · Достаточно ли часто совпадают две оценки стороны, чтобы их сводить?"],
    controls: [
      { type: "range", key: "ai", en: "Accuracy a_i", ru: "Точность a_i", min: 0, max: 1, step: 0.01, value: 0.7 },
      { type: "range", key: "aj", en: "Accuracy a_j", ru: "Точность a_j", min: 0, max: 1, step: 0.01, value: 0.8 },
      { type: "check", key: "dep", en: "Dependent estimators (toy)", ru: "Зависимые оценки (игрушечный)", value: false },
      { type: "range", key: "rho", en: "Correlation ρ of errors", ru: "Корреляция ρ ошибок", min: -1, max: 1, step: 0.05, value: 0.4 },
      { type: "range", key: "obs", en: "Observed agreement", ru: "Наблюдаемое согласие", min: 0, max: 1, step: 0.01, value: 0.45 }
    ],
    render: function (lab) {
      var s = lab.st, P = s.dep ? M.agreeProbDependent(s.ai, s.aj, s.rho) : M.agreeProb(s.ai, s.aj), N = 21;
      lab.input("rho").disabled = !s.dep;
      var svg = '<svg class="mh-svg mh-square" viewBox="0 0 260 260" role="img" aria-label="agreement heat map">';
      for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
        var ai = i / (N - 1), aj = j / (N - 1), v = s.dep ? M.agreeProbDependent(ai, aj, s.rho) : M.agreeProb(ai, aj);
        svg += '<rect x="' + (30 + i * 10.5).toFixed(1) + '" y="' + (220 - (j + 1) * 10.5).toFixed(1) + '" width="10.5" height="10.5" class="' + (v >= 0.5 ? "mh-hgood" : "mh-hbad") + '" style="opacity:' + (0.25 + 0.75 * Math.abs(v - 0.5) * 2).toFixed(2) + '"/>';
      }
      svg += '<line class="mh-vt" x1="' + (30 + 10 * 10.5 + 5) + '" x2="' + (30 + 10 * 10.5 + 5) + '" y1="0" y2="220"/><line class="mh-vt" x1="30" x2="250" y1="' + (220 - 10 * 10.5 - 5) + '" y2="' + (220 - 10 * 10.5 - 5) + '"/>' +
        '<circle class="mh-dot2" cx="' + (30 + s.ai * 20 * 10.5 + 5).toFixed(1) + '" cy="' + (220 - s.aj * 20 * 10.5 - 5).toFixed(1) + '" r="6"/>' +
        '<text class="mh-tick" x="140" y="244" text-anchor="middle">a_i</text><text class="mh-tick" x="12" y="110" text-anchor="middle">a_j</text></svg>';
      var merge = s.obs >= 0.5;
      lab.fig.innerHTML = '<div class="mh-two">' + svg + '<div class="mh-note">' + esc(L("Green: P(agree) ≥ ½; red: below ½. The cross marks a = ½ (a coin).", "Зелёное: P(совпадения) ≥ ½; красное: ниже ½. Крест — a = ½ (монетка).")) + "</div></div>";
      lab.out.innerHTML = esc(L("Predicted agreement ", "Ожидаемое согласие ")) + "<b>" + num(P, 3) + "</b>; " + esc(L("observed ", "наблюдаемое ")) + "<b>" + num(s.obs, 2) + "</b> — " +
        '<span class="mh-banner ' + (merge ? "good" : "bad") + '">' + esc(merge ? L("merge allowed", "слияние допустимо") : L("keep side by side", "сохранить рядом")) + "</span>";
      return { live: "P(\\hat S_i=\\hat S_j)=\\tfrac12+2(" + texNum(s.ai, 2) + "-\\tfrac12)(" + texNum(s.aj, 2) + "-\\tfrac12)" + (s.dep ? "+2\\rho\\sqrt{\\cdots}" : "") + "=" + texNum(P, 3),
        good: merge, take: esc(merge ? L("Agreement is at least ½: merging the estimates is allowed.", "Согласие не ниже ½: сводить оценки допустимо.") : L("Agreement below ½: at least one estimate is no better than chance, or they are dependent — keep them side by side with C.", "Согласие ниже ½: хотя бы одна оценка не лучше случайной, или они зависимы — сохраняем рядом с матрицей C.")) };
    }
  };
  var LI_EST = [["inv", "involved", "вовлечённые", 2.7, 7.45], ["early", "early", "ранние", 0, 5], ["gnn", "GNN", "ГНС", 2.3, 7.75], ["trace", "trace", "след", 5.02, 4.98]];
  var DEF_M5B = {
    id: "M5b", title: ["B · Laterality index LI and the agreement matrix C (toy R, L chosen to give the brain LI)", "B · Индекс латерализации LI и матрица согласия C (игрушечные R, L подобраны под LI мозга)"],
    controls: [].concat.apply([], LI_EST.map(function (e) {
      return [{ type: "range", key: e[0] + "R", en: e[1] + ": R", ru: e[2] + ": R", min: 0, max: 10, step: 0.01, value: e[3] }, { type: "range", key: e[0] + "L", en: e[1] + ": L", ru: e[2] + ": L", min: 0, max: 10, step: 0.01, value: e[4] }];
    })).concat([{ type: "check", key: "prior", en: "Add the clinical prior (right side)", ru: "Добавить клинический приор (правая сторона)", value: true }]),
    render: function (lab) {
      var s = lab.st, names = LI_EST.map(function (e) { return L(e[1], e[2]); }), li = LI_EST.map(function (e) { return M.laterality(s[e[0] + "R"], s[e[0] + "L"]); });
      var sides = li.map(function (v) { return v > 0 ? 1 : v < 0 ? -1 : 0; });
      if (s.prior) { names.push(L("clinical prior", "клинический приор")); sides.push(1); li.push(NaN); }
      var C = M.agreementMatrix(sides), agree = 0, pairs = 0;
      for (var i = 0; i < sides.length; i++) for (var j = i + 1; j < sides.length; j++) { pairs++; agree += C[i][j]; }
      var tbl = '<table class="mh-table mh-compact"><thead><tr><th></th><th>LI</th><th>Ŝ</th>' + names.map(function (n, k) { return "<th>" + (k + 1) + "</th>"; }).join("") + "</tr></thead>" +
        names.map(function (n, i) { return "<tr><th>" + (i + 1) + ". " + esc(n) + "</th><td>" + (isNaN(li[i]) ? "—" : num(li[i], 3)) + "</td><td>" + (sides[i] > 0 ? "R" : sides[i] < 0 ? "L" : "0") + "</td>" + C[i].map(function (v, j) { return '<td class="' + (i === j ? "" : v ? "mh-cgood" : "mh-cbad") + '">' + (i === j ? "·" : v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>";
      lab.fig.innerHTML = tbl;
      var share = agree / pairs;
      lab.out.innerHTML = esc(L("Agreeing pairs ", "Согласных пар ")) + agree + " / " + pairs + " = <b>" + num(share, 2) + "</b> — " + '<span class="mh-banner ' + (share >= 0.5 ? "good" : "bad") + '">' + esc(share >= 0.5 ? L("merge allowed", "слияние допустимо") : L("keep side by side", "сохранить рядом")) + "</span>";
      return {};
    }
  };

  // ============================================================ M6
  var M6 = null;
  function m6Evidence() {
    if (M6) return M6;
    var x = O.pipeline(Object.assign({}, O.DEFAULTS), {});
    var ev = { onset_t_hat: x.tHat, source: x.source != null ? O.NODES[x.source] : null, threshold_q_evt: +x.ev1.threshold.toFixed(4), gamma: x.spec.gamma, r: x.spec.r, q: x.spec.q, arl0_windows: Math.round(O.arl(1 - x.spec.gamma, x.spec.r)), alarm_1d: x.ev1.alarm };
    M6 = { y: P3.deepFreeze(ev) };
    M6.fp = P3.fingerprint(M6.y);
    return M6;
  }
  function m6Text(fault) {
    var e = m6Evidence().y, thr = fault === "threshold" ? (e.threshold_q_evt * 0.8).toFixed(2) : e.threshold_q_evt.toFixed(2), onset = fault === "misquote" ? e.onset_t_hat + 7 : e.onset_t_hat;
    return L("The alarm threshold is q_EVT = " + thr + " at gamma = " + e.gamma + " with r = " + e.r + " exceedances in a row. The event starts at t = " + onset + "; the source is node " + e.source + ". The 1-D alarm fired at sample " + e.alarm_1d + ".",
      "Порог тревоги q_EVT = " + thr.replace(".", ",") + " при gamma = " + String(e.gamma).replace(".", ",") + " и r = " + e.r + " превышениях подряд. Событие начинается в t = " + onset + "; источник — узел " + e.source + ". Одномерная тревога сработала на отсчёте " + e.alarm_1d + ".");
  }
  var DEF_M6 = {
    id: "M6",
    controls: [
      { type: "select", key: "fault", en: "Agent fault", ru: "Ошибка агента", value: "none", options: [["none", "none", "нет"], ["misquote", "misquotes the onset", "искажает начало"], ["threshold", "changes the threshold", "меняет порог"]], onChange: function (lab) { lab.text.value = m6Text(lab.st.fault); } },
      { type: "check", key: "skip", en: "Skip integers below 10", ru: "Пропускать целые меньше 10", value: true },
      { type: "check", key: "pct", en: "Accept percentages (a = 100·e)", ru: "Принимать проценты (a = 100·e)", value: true }
    ],
    init: function (lab) {
      lab.extra.innerHTML = '<label class="mh-ctl"><span class="mh-ctl-label">' + bi("Agent report (editable)", "Отчёт агента (можно править)") + '</span><textarea class="mh-text" rows="6"></textarea></label>';
      lab.text = lab.extra.querySelector("textarea");
      lab.text.value = m6Text("none");
      lab.text.addEventListener("input", lab.schedule);
    },
    render: function (lab) {
      var ev = m6Evidence(), res = P3.checkNumbers(lab.text.value, ev.y, 1e-9, lab.st.skip ? 10 : 0);
      if (!lab.st.pct) res.forEach(function (n) { if (n.percent) n.status = "bad"; });
      var txt = lab.text.value, html = "", at = 0;
      res.forEach(function (n) { html += esc(txt.slice(at, n.index)) + '<mark class="mh-num ' + n.status + '" title="' + esc(n.status === "ok" ? "= " + n.match : n.status) + '">' + esc(n.raw) + "</mark>"; at = n.index + n.raw.length; });
      html += esc(txt.slice(at));
      var bad = res.filter(function (n) { return n.status === "bad"; }), fpNow = P3.fingerprint(ev.y);
      lab.fig.innerHTML = '<div class="mh-two"><div><p class="mh-note">' + esc(L("Frozen evidence y (deepFreeze; computed by the section 3 pipeline)", "Замороженные данные y (deepFreeze; посчитаны конвейером раздела 3)")) + '</p><pre class="mh-pre">' + esc(JSON.stringify(ev.y, null, 1)) + "</pre></div>" +
        '<div><p class="mh-note">' + esc(L("Numbers in the report", "Числа в отчёте")) + '</p><p class="mh-report">' + html + "</p>" +
        '<div class="legend"><span class="key"><mark class="mh-num ok">ok</mark></span><span class="key"><mark class="mh-num bad">' + esc(L("unverified", "не подтверждено")) + '</mark></span><span class="key"><mark class="mh-num skipped">' + esc(L("skipped", "пропущено")) + "</mark></span></div></div></div>";
      lab.out.innerHTML = esc(L("Fingerprint of y (FNV-1a): ", "Отпечаток y (FNV-1a): ")) + "<code>" + fpNow + "</code> " + esc(fpNow === ev.fp ? L("— unchanged by the text (invariance)", "— текст его не меняет (инвариантность)") : "") +
        "<br>" + esc(L("Unverified numbers: ", "Неподтверждённые числа: ")) + "<b>" + (bad.length ? bad.map(function (n) { return esc(n.raw); }).join(", ") : "0") + "</b>";
      return { good: !bad.length, take: esc(bad.length ? L("The report changes a number of the result: one rewrite, then the mismatch is marked. Necessary, not sufficient.", "Отчёт меняет число результата: одна переписка, затем расхождение помечается. Необходимо, но не достаточно.")
        : L("Every number of the report matches the result; y is unchanged. Wording and references are not covered.", "Каждое число отчёта совпадает с результатом; y не изменился. Формулировки и ссылки проверка не охватывает.")) };
    }
  };

  // ============================================================ M7
  var DEF_M7 = {
    id: "M7",
    controls: [
      { type: "range", key: "bursts", en: "Bursts in the record", ru: "Всплесков в записи", min: 5, max: 8, step: 1, value: 6, d: 0 },
      { type: "range", key: "thr", en: "Threshold", ru: "Порог", min: 1.5, max: 5, step: 0.1, value: 3, d: 1 },
      { type: "range", key: "rho", en: "Refractory ρ", ru: "Рефрактерный период ρ", min: 0, max: 100, step: 1, value: 50, d: 0 },
      { type: "range", key: "tau", en: "τ_match", ru: "τ_match", min: 0, max: 60, step: 1, value: 25, d: 0 },
      { type: "range", key: "cmin", en: "c_min", ru: "c_min", min: 0.3, max: 0.9, step: 0.05, value: 0.5 },
      { type: "range", key: "dmin", en: "δ_min", ru: "δ_min", min: 0, max: 0.5, step: 0.05, value: 0.2 },
      { type: "check", key: "ann", en: "Annotations available for some episodes", ru: "Ручная разметка есть для части эпизодов", value: true },
      { type: "button", key: "noise", en: "New record", ru: "Новая запись", onClick: newSeed("M7") }
    ],
    render: function (lab) {
      var s = lab.st, n = 1200, rec = M.burstRecord(n, s.bursts, rngOf("M7", s.bursts)), ev = M.findEvents(rec.x, s.thr, 2, s.rho), rng = rngOf("M7lab", s.bursts);
      var jitter = rec.episodes.map(function () { return Math.round((rng.uniform() - 0.5) * 40); }), posts = rec.episodes.map(function (e) { return M.teacherPosterior(e.source, rng); });
      var labels = ev.map(function (t) {
        var k = -1, best = Infinity;
        rec.episodes.forEach(function (e, i) { var d = Math.abs(e.t - t); if (d < best) { best = d; k = i; } });
        var matched = best <= 60, tAnn = s.ann && matched && k % 2 === 0 ? rec.episodes[k].t + jitter[k] : null, P = matched ? posts[k] : [0.3, 0.3, 0.2, 0.2];
        return { t: t, k: matched ? k : -1, prov: M.labelProvenance(t, tAnn, P, s.tau, s.cmin, s.dmin), P: P };
      });
      var ranks = [], probs = [];
      labels.forEach(function (lb) { if (lb.prov === "manual" && lb.k >= 0) { var src = rec.episodes[lb.k].source; ranks.push(M.rankOf(lb.P, src)); probs.push(lb.P[src]); } });
      var met = M.localisationMetrics(ranks, probs), cnt = { manual: 0, pseudo: 0, abstained: 0 };
      labels.forEach(function (lb) { cnt[lb.prov]++; });
      var ymax = Math.max.apply(null, Array.prototype.slice.call(rec.x)) * 1.05, pts = [];
      for (var t = 0; t < n; t += 2) pts.push([t, rec.x[t]]);
      var fig = plot({ w: 520, h: 200, x: [0, n], y: [0, ymax], xticks: [0, 300, 600, 900, 1200], yticks: [0, s.thr], yfmt: function (v) { return num(v, 1); }, xlabel: L("time", "время"), label: "record with episodes",
        draw: function (sx, sy, dm) {
          var g = poly(pts, sx, sy, "mh-line1") + '<line class="mh-vq" x1="' + sx(0) + '" x2="' + sx(n) + '" y1="' + sy(s.thr).toFixed(1) + '" y2="' + sy(s.thr).toFixed(1) + '"/>';
          rec.episodes.forEach(function (e) { g += '<path class="mh-true" d="M' + sx(e.t).toFixed(1) + " " + (dm.pad.t + 2) + " l-4 -6 h8 z" + '"/>'; });
          labels.forEach(function (lb) { g += '<line class="mh-ep ' + lb.prov + '" x1="' + sx(lb.t).toFixed(1) + '" x2="' + sx(lb.t).toFixed(1) + '" y1="' + dm.pad.t + '" y2="' + (dm.h - dm.pad.b) + '"/>'; });
          return g;
        } });
      var strip = '<div class="mh-strip">' + labels.map(function (lb) { return '<span class="mh-ep-chip ' + lb.prov + '">t=' + lb.t + " · " + esc(lb.prov) + "</span>"; }).join("") + "</div>";
      lab.fig.innerHTML = '<div class="legend"><span class="key">▼ ' + esc(L("true onsets", "истинные начала")) + '</span><span class="key"><i class="mh-sw manual"></i>manual</span><span class="key"><i class="mh-sw pseudo"></i>pseudo</span><span class="key"><i class="mh-sw abstained"></i>abstained</span></div>' + fig + strip;
      lab.out.innerHTML = esc(L("Episodes found ", "Найдено эпизодов ")) + "<b>" + ev.length + "</b>" + esc(L(" of ", " из ")) + rec.episodes.length + "; manual " + cnt.manual + ", pseudo " + cnt.pseudo + ", abstained " + cnt.abstained +
        "<br>" + esc(L("On manual labels only (toy example): ", "Только по ручной разметке (игрушечный пример): ")) + "Top-1 = <b>" + (met.n ? num(met.top1, 2) : "—") + "</b>, MRR = <b>" + (met.n ? num(met.mrr, 2) : "—") + "</b>, NLL = " + (met.n ? num(met.nll, 2) : "—") + " (n = " + met.n + ")";
      var ok = ev.length === rec.episodes.length;
      return { good: ok && met.n > 0, take: esc(!ok ? L("Declustering does not match the true episodes: change the threshold or ρ (an aftershock or a missed burst).", "Декластеризация не совпадает с истинными эпизодами: измените порог или ρ (повторный всплеск или пропуск).")
        : met.n ? L("Every episode is found; quality is measured only on the manual labels, pseudo-labels serve pre-training.", "Все эпизоды найдены; качество — только по ручной разметке, псевдометки — для предобучения.")
          : L("Every episode is found, but no manual label — quality cannot be measured.", "Все эпизоды найдены, но ручной разметки нет — качество измерить нельзя.")) };
    }
  };

  // ============================================================ M8
  function m8Score(data, E, noise, shuffle, rng) {
    var f = M.nodeFeature(data.y, noise, rng);
    if (shuffle) f = M.shuffle(f, rng);
    return { G: M.auroc(M.meanAggregate(f, E), data.y), empty: M.auroc(f, data.y) };
  }
  var DEF_M8 = {
    id: "M8", live: true,
    controls: [
      { type: "select", key: "kind", en: "Toy data", ru: "Игрушечные данные", value: "chains", options: [["chains", "chains", "цепочки"], ["circles", "circles", "окружности"], ["blobs", "blobs", "облака"]] },
      { type: "range", key: "k", en: "k of the kNN graph", ru: "k графа kNN", min: 1, max: 10, step: 1, value: 5, d: 0 },
      { type: "range", key: "p", en: "Share of edges removed p", ru: "Доля удалённых рёбер p", min: 0, max: 1, step: 0.05, value: 0 },
      { type: "range", key: "noise", en: "Feature noise", ru: "Шум признака", min: 0.3, max: 2, step: 0.1, value: 1, d: 1 },
      { type: "check", key: "rewire", en: "Degree-preserving rewiring", ru: "Перестановка с сохранением степеней", value: false },
      { type: "check", key: "shuffle", en: "Shuffle features", ru: "Перемешать признаки", value: false },
      { type: "button", key: "noise2", en: "New sample", ru: "Новая выборка", onClick: newSeed("M8") }
    ],
    render: function (lab) {
      var s = lab.st, data = M.toyPoints(s.kind, 120, rngOf("M8", s.kind)), E0 = M.knnEdges(data.pts, s.k), rng = rngOf("M8e", [s.kind, s.k, s.p, s.rewire].join("|"));
      var E = M.dropEdges(E0, s.p, rng);
      if (s.rewire) E = M.rewire(E, rng);
      var h = M.homophily(E, data.y), sc = m8Score(data, E, s.noise, s.shuffle, rngOf("M8f", [s.kind, s.noise].join("|")));
      var curve = [0, 0.25, 0.5, 1].map(function (p) {
        var acc = 0;
        for (var r = 0; r < 5; r++) { var rr = M.makeRng("M8curve", seedOf("M8"), s.kind, s.k, p, r), Ep = M.dropEdges(E0, p, rr); if (s.rewire) Ep = M.rewire(Ep, rr); acc += m8Score(data, Ep, s.noise, s.shuffle, M.makeRng("M8cf", seedOf("M8"), r)).G; }
        return [p, acc / 5];
      });
      var svg = '<svg class="mh-svg mh-square" viewBox="0 0 260 260" role="img" aria-label="kNN graph of toy points">';
      function px(p) { return [130 + p[0] * 110, 130 - p[1] * 110]; }
      E.forEach(function (e) { var a = px(data.pts[e[0]]), b = px(data.pts[e[1]]); svg += '<line class="' + (data.y[e[0]] === data.y[e[1]] ? "mh-edge" : "mh-edge-x") + '" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>'; });
      data.pts.forEach(function (p, i) { var q = px(p); svg += '<circle class="' + (data.y[i] ? "mh-dot1" : "mh-dot2") + '" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3"/>'; });
      svg += "</svg>";
      var bars = plot({ w: 260, h: 150, pad: { l: 40, r: 10, t: 10, b: 30 }, x: [0, 3], y: [0.4, 1], xticks: [0.8, 2.2], xfmt: function (v) { return v < 1.5 ? "M(G)" : "M(∅)"; }, yticks: [0.5, 0.75, 1], yfmt: function (v) { return num(v, 2); }, label: "M(G) versus M(empty)",
        draw: function (sx, sy, dm) { return '<rect class="mh-bar2" x="' + (sx(0.8) - 22) + '" width="44" y="' + sy(sc.G).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(sc.G)).toFixed(1) + '"/><rect class="mh-bar1" x="' + (sx(2.2) - 22) + '" width="44" y="' + sy(sc.empty).toFixed(1) + '" height="' + (dm.h - dm.pad.b - sy(sc.empty)).toFixed(1) + '"/>'; } });
      var curveSvg = plot({ w: 260, h: 150, pad: { l: 40, r: 10, t: 10, b: 30 }, x: [0, 1], y: [0.4, 1], xticks: [0, 0.25, 0.5, 1], xfmt: function (v) { return num(v, 2); }, yticks: [0.5, 0.75, 1], yfmt: function (v) { return num(v, 2); }, xlabel: "p", label: "edge removal curve",
        draw: function (sx, sy) { return poly(curve, sx, sy, "mh-line2") + curve.map(function (c) { return '<circle class="mh-dot2" cx="' + sx(c[0]).toFixed(1) + '" cy="' + sy(c[1]).toFixed(1) + '" r="3.5"/>'; }).join(""); } });
      lab.fig.innerHTML = '<div class="mh-two">' + svg + "<div>" + bars + curveSvg + "</div></div>";
      var gain = sc.G - sc.empty;
      lab.out.innerHTML = esc(L("Edges ", "Рёбер ")) + E.length + ", <b>h(E) = " + num(h, 3) + "</b>; AUROC M(G) = <b>" + num(sc.G, 3) + "</b>, M(∅) = <b>" + num(sc.empty, 3) + "</b>, Δ_G = " + num(gain, 3) +
        "<br>" + esc(L("Toy example: a weak feature f = y + noise, one-hop mean over the closed neighbourhood; the readout is monotone, so AUROC of the score equals that of a logistic readout on it.", "Игрушечный пример: слабый признак f = y + шум, среднее по замкнутой окрестности на один шаг; выход монотонен, поэтому AUROC балла равен AUROC логистического выхода на нём."));
      var live = "h(E)=" + texNum(h, 3) + ",\\quad M(G_{" + texNum(s.p, 2) + "})-M(\\varnothing)=" + texNum(sc.G, 3) + "-" + texNum(sc.empty, 3) + "=" + texNum(gain, 3);
      return { live: live, good: gain > 0.02, take: esc(gain > 0.02 ? L("The graph helps here because h(E) is high: neighbours share the label.", "Граф помогает здесь, потому что h(E) высоко: соседи разделяют метку.")
        : L("No gain from the graph: h(E) is low, the features are shuffled, or the edges were removed.", "Граф не даёт прироста: h(E) низко, признаки перемешаны или рёбра удалены.")) };
    }
  };

  // ============================================================ M9
  var M9 = { cache: {}, running: false };
  var GRID = { q: [0.85, 0.9, 0.95], gamma: [0.97, 0.99, 0.999], r: [1, 2, 3] };
  function m9Key(q, g, r, free) { return [q, g, r, free ? 1 : 0].join("|"); }
  var DEF_M9 = {
    id: "M9", live: true,
    controls: [
      { type: "heading", en: "Tail quantile q", ru: "Квантиль хвоста q" },
      { type: "check", key: "q85", en: "0.85", ru: "0,85", value: false }, { type: "check", key: "q90", en: "0.90", ru: "0,90", value: true }, { type: "check", key: "q95", en: "0.95", ru: "0,95", value: true },
      { type: "heading", en: "Level γ", ru: "Уровень γ" },
      { type: "check", key: "g97", en: "0.97", ru: "0,97", value: false }, { type: "check", key: "g99", en: "0.99", ru: "0,99", value: true }, { type: "check", key: "g999", en: "0.999", ru: "0,999", value: true },
      { type: "heading", en: "Persistence r", ru: "Устойчивость r" },
      { type: "check", key: "r1", en: "1", ru: "1", value: true }, { type: "check", key: "r2", en: "2", ru: "2", value: false }, { type: "check", key: "r3", en: "3", ru: "3", value: true },
      { type: "heading", en: "Graph for “where”", ru: "Граф для «где»" },
      { type: "check", key: "gs", en: "structural", ru: "структурный", value: true }, { type: "check", key: "gf", en: "functional", ru: "функциональный", value: false }, { type: "check", key: "ge", en: "empty", ru: "пустой", value: false },
      { type: "select", key: "concl", en: "Conclusion c", ru: "Вывод c", value: "source", options: [["source", "source correct", "источник верен"], ["onset", "onset within ±16 samples", "начало в пределах ±16 отсчётов"], ["free", "no alarm on an event-free series", "нет тревоги на ряде без события"]] },
      { type: "button", key: "run", en: "Run the grid", ru: "Рассчитать сетку", onClick: function (lab) { m9Run(lab); } }
    ],
    init: function (lab) { lab.extra.innerHTML = '<div class="mh-progress" hidden><i></i></div>'; },
    render: function (lab) {
      var s = lab.st, specs = m9Specs(s), graphs = [["gs", "rank", L("structural", "структурный")], ["gf", "rankF", L("functional", "функциональный")], ["ge", "rankE", L("empty", "пустой")]].filter(function (g) { return s[g[0]]; });
      var cols = s.concl === "source" ? graphs : [["all", null, "—"]], results = [], missing = 0, o = O.DEFAULTS;
      var rows = specs.map(function (sp) {
        var x = M9.cache[m9Key(sp.q, sp.gamma, sp.r, false)], f = M9.cache[m9Key(sp.q, sp.gamma, sp.r, true)];
        return { sp: sp, cells: cols.map(function (g) {
          if (!x || (s.concl === "free" && !f)) { missing++; return null; }
          var ok;
          if (s.concl === "source") { var rk = x[g[1]]; ok = !!rk && x.ids[rk.source] === o.source; }
          else if (s.concl === "onset") ok = x.tHat != null && Math.abs(x.tHat - o.onset) <= 16;
          else ok = f.tHat == null;
          results.push(ok);
          return ok;
        }) };
      });
      var R = M.robustness(results);
      lab.fig.innerHTML = specs.length > 54 ? "" : '<div class="table-scroll"><table class="mh-table mh-compact mh-grid-table"><thead><tr><th>q</th><th>γ</th><th>r</th>' + cols.map(function (g) { return "<th>" + esc(g[2]) + "</th>"; }).join("") + "</tr></thead>" +
        rows.map(function (rw) { return "<tr><td>" + num(rw.sp.q, 2) + "</td><td>" + num(rw.sp.gamma, 3) + "</td><td>" + rw.sp.r + "</td>" + rw.cells.map(function (c) { return '<td class="' + (c == null ? "" : c ? "mh-cgood" : "mh-cbad") + '">' + (c == null ? "…" : c ? "✓" : "✗") + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
      lab.out.innerHTML = "|Θ| = " + (specs.length * cols.length) + (missing ? " · " + esc(L("press “Run the grid” to compute ", "нажмите «Рассчитать сетку», чтобы посчитать ")) + missing + esc(L(" cells", " ячеек")) : "") +
        (results.length ? "<br>ℛ(c) = <b>" + results.filter(Boolean).length + " / " + results.length + " = " + num(R, 2) + "</b>" + esc(L(" (toy example: the section 3 series, seed 42)", " (игрушечный пример: ряд раздела 3, затравка 42)")) : "");
      lab.run = function () { m9Run(lab); };
      if (!results.length) return { live: "\\mathcal R(c)=\\tfrac{1}{\\lvert\\Theta\\rvert}\\sum_{\\theta}\\mathbb 1[\\dots]" };
      return { live: "\\mathcal R(c)=\\frac{" + results.filter(Boolean).length + "}{" + results.length + "}=" + texNum(R, 2), good: R === 1,
        take: esc(R === 1 ? L("The conclusion holds at every specification of the grid.", "Вывод верен при каждой спецификации сетки.") : L("The conclusion depends on the specification: report ℛ(c) together with it.", "Вывод зависит от спецификации: сообщайте ℛ(c) вместе с ним.")) };
    }
  };
  function m9Specs(s) {
    var out = [];
    [["q85", 0.85], ["q90", 0.9], ["q95", 0.95]].forEach(function (q) { if (!s[q[0]]) return;
      [["g97", 0.97], ["g99", 0.99], ["g999", 0.999]].forEach(function (g) { if (!s[g[0]]) return;
        [["r1", 1], ["r2", 2], ["r3", 3]].forEach(function (r) { if (s[r[0]]) out.push({ q: q[1], gamma: g[1], r: r[1] }); }); }); });
    return out;
  }
  function m9Run(lab) {
    if (M9.running) return;
    var specs = m9Specs(lab.st), jobs = [];
    specs.forEach(function (sp) { [false, true].forEach(function (free) { if (!M9.cache[m9Key(sp.q, sp.gamma, sp.r, free)] && (!free || lab.st.concl === "free")) jobs.push({ sp: sp, free: free }); }); });
    if (!jobs.length) { lab.render(); return; }
    var bar = lab.extra.querySelector(".mh-progress"), btn = lab.input("run"), done = 0;
    M9.running = true; bar.hidden = false; btn.disabled = true;
    (function step() {
      var t0 = Date.now();
      while (done < jobs.length && Date.now() - t0 < 40) {
        var j = jobs[done++], o = Object.assign({}, O.DEFAULTS);
        if (j.free) o.magnitude = 0;
        M9.cache[m9Key(j.sp.q, j.sp.gamma, j.sp.r, j.free)] = O.pipeline(o, { q: j.sp.q, gamma: j.sp.gamma, r: j.sp.r });
      }
      bar.querySelector("i").style.width = (100 * done / jobs.length).toFixed(0) + "%";
      if (done < jobs.length) { setTimeout(step, 0); return; }
      M9.running = false; bar.hidden = true; btn.disabled = false; lab.render();
      section.dataset.m9 = "done";
    })();
  }

  // ============================================================ key quantities
  var BUILDERS = [["corr", "correlation", "корреляция"], ["partial", "partial correlation", "частная корреляция"], ["random", "random", "случайный"], ["structural", "structural", "структурный"]];
  var GROUPS9 = [0, 0, 0, 1, 1, 1, 2, 2, 2], STRUCT9 = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8]];
  function build9(kind, k, X, rng) {
    if (kind === "structural") return STRUCT9;
    if (kind === "random") return M.randomEdges(9, 9 * k - Math.floor(9 * k / 3), rng).slice(0, Math.max(3, Math.round(4.5 * k)));
    var C = M.corrMatrix(X);
    return M.topkEdges(kind === "partial" ? M.partialCorr(C) : C, k);
  }
  function graph9(E, label) {
    var pos = GROUPS9.map(function (g, i) { var a = -Math.PI / 2 + g * 2 * Math.PI / 3, cx = 120 + 62 * Math.cos(a), cy = 110 + 62 * Math.sin(a), b = (i % 3) * 2 * Math.PI / 3; return [cx + 24 * Math.cos(b), cy + 24 * Math.sin(b)]; });
    var svg = '<svg class="mh-svg mh-g9" viewBox="0 0 240 220" role="img" aria-label="' + esc(label) + '">';
    E.forEach(function (e) { svg += '<line class="' + (GROUPS9[e[0]] === GROUPS9[e[1]] ? "mh-edge" : "mh-edge-x") + '" x1="' + pos[e[0]][0].toFixed(1) + '" y1="' + pos[e[0]][1].toFixed(1) + '" x2="' + pos[e[1]][0].toFixed(1) + '" y2="' + pos[e[1]][1].toFixed(1) + '"/>'; });
    pos.forEach(function (p, i) { svg += '<circle class="mh-grp mh-grp' + GROUPS9[i] + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="7"/>'; });
    return svg + '<text class="mh-tick" x="120" y="214" text-anchor="middle">' + esc(label) + "</text></svg>";
  }
  var DEF_KA = {
    id: "Ka", live: true, title: ["A · Two graph hypotheses on 9 nodes in 3 groups: J, w(E), w_rnd", "A · Две гипотезы графа на 9 узлах в 3 группах: J, w(E), w_rnd"],
    controls: [
      { type: "select", key: "a", en: "Builder E₁", ru: "Построитель E₁", value: "corr", options: BUILDERS },
      { type: "select", key: "b", en: "Builder E₂", ru: "Построитель E₂", value: "partial", options: BUILDERS },
      { type: "range", key: "k", en: "top-k per node", ru: "top-k на узел", min: 1, max: 4, step: 1, value: 2, d: 0 },
      { type: "range", key: "coup", en: "Coupling inside a group", ru: "Связь внутри группы", min: 0.3, max: 0.95, step: 0.05, value: 0.8 },
      { type: "button", key: "noise", en: "New noise", ru: "Новый шум", onClick: newSeed("Ka") }
    ],
    render: function (lab) {
      var s = lab.st, X = M.groupSeries(600, s.coup, rngOf("Ka", s.coup)), E1 = build9(s.a, s.k, X, rngOf("Ka1", s.k)), E2 = build9(s.b, s.k, X, rngOf("Ka2", s.k));
      var J = M.jaccard(E1, E2), w1 = M.withinGroup(E1, GROUPS9), w2 = M.withinGroup(E2, GROUPS9), wr = M.wRandom([3, 3, 3]);
      var nm = function (k) { return L(BUILDERS.filter(function (b) { return b[0] === k; })[0][1], BUILDERS.filter(function (b) { return b[0] === k; })[0][2]); };
      var bars = plot({ w: 520, h: 110, pad: { l: 120, r: 20, t: 8, b: 22 }, x: [0, 1], y: [0, 3], xticks: [0, 0.25, 0.5, 0.75, 1], xfmt: function (v) { return num(v, 2); }, label: "J and w(E)",
        draw: function (sx, sy) {
          function bar(y, v, cls, label) { return '<rect class="' + cls + '" x="' + sx(0) + '" y="' + (sy(y) - 9).toFixed(1) + '" height="16" width="' + Math.max(0, sx(v) - sx(0)).toFixed(1) + '"/><text class="mh-tick" x="4" y="' + (sy(y) + 3).toFixed(1) + '">' + esc(label) + "</text>"; }
          return bar(2.6, J, "mh-bar3", "J(E₁, E₂)") + bar(1.6, w1, "mh-bar1", "w(E₁)") + bar(0.6, w2, "mh-bar2", "w(E₂)") + '<line class="mh-vt" x1="' + sx(wr) + '" x2="' + sx(wr) + '" y1="2" y2="' + sy(0) + '"/><text class="mh-vlabel" x="' + (sx(wr) + 3) + '" y="12">w_rnd</text>';
        } });
      lab.fig.innerHTML = '<div class="mh-two">' + graph9(E1, "E₁: " + nm(s.a)) + graph9(E2, "E₂: " + nm(s.b)) + "</div>" + bars;
      lab.out.innerHTML = "|E₁| = " + E1.length + ", |E₂| = " + E2.length + "; <b>J = " + num(J, 2) + "</b>; w(E₁) = " + num(w1, 2) + ", w(E₂) = " + num(w2, 2) + ", w_rnd = " + num(wr, 2) + esc(L(" (toy example)", " (игрушечный пример)"));
      return { live: "J=" + texNum(J, 2) + ",\\quad w(E_1)=" + texNum(w1, 2) + ",\\quad w(E_2)=" + texNum(w2, 2) + ",\\quad w_{\\mathrm{rnd}}=\\frac{3\\cdot3\\cdot2}{9\\cdot8}=" + texNum(wr, 2) };
    }
  };
  var DEF_KB = {
    id: "Kb", live: true, title: ["B · Gaussian chain a − b − c: correlation links a–c, partial correlation does not", "B · Гауссова цепочка a − b − c: корреляция связывает a–c, частная корреляция — нет"],
    controls: [{ type: "range", key: "rho", en: "Coupling ρ", ru: "Связь ρ", min: 0, max: 0.95, step: 0.05, value: 0.8 }],
    render: function (lab) {
      var X = M.gaussianChain(2000, lab.st.rho, rngOf("Kb", lab.st.rho)), C = M.corrMatrix(X), P = M.partialCorr(C);
      lab.fig.innerHTML = '<table class="mh-table mh-compact"><thead><tr><th></th><th>a–b</th><th>b–c</th><th>a–c</th></tr></thead><tr><th>' + esc(L("correlation", "корреляция")) + "</th><td>" + num(C[0][1], 3) + "</td><td>" + num(C[1][2], 3) + '</td><td class="mh-cbad">' + num(C[0][2], 3) + "</td></tr><tr><th>" +
        esc(L("partial correlation", "частная корреляция")) + "</th><td>" + num(P[0][1], 3) + "</td><td>" + num(P[1][2], 3) + '</td><td class="mh-cgood">' + num(P[0][2], 3) + "</td></tr></table>";
      lab.out.innerHTML = esc(L("Theory: corr(a, c) = ρ² = ", "Теория: corr(a, c) = ρ² = ")) + num(lab.st.rho * lab.st.rho, 3) + esc(L(", partial corr(a, c | b) = 0. Toy sample, T = 2000.", ", частная corr(a, c | b) = 0. Игрушечная выборка, T = 2000."));
      return { live: "\\operatorname{corr}(a,c)=" + texNum(C[0][2], 3) + "\\approx\\rho^2=" + texNum(lab.st.rho * lab.st.rho, 3) + ",\\qquad \\lvert -P_{ac}/\\sqrt{P_{aa}P_{cc}}\\rvert=" + texNum(P[0][2], 3) };
    }
  };
  var DEF_KC = {
    id: "Kc", live: true, title: ["C · Single-feature AUROC", "C · Однопризнаковый AUROC"],
    controls: [
      { type: "range", key: "sep", en: "Class separation", ru: "Разделение классов", min: 0, max: 3, step: 0.1, value: 1, d: 1 },
      { type: "range", key: "np", en: "Positives n₊", ru: "Положительных n₊", min: 3, max: 30, step: 1, value: 5, d: 0 },
      { type: "range", key: "nn", en: "Negatives n₋", ru: "Отрицательных n₋", min: 3, max: 100, step: 1, value: 60, d: 0 },
      { type: "check", key: "def", en: "Label defined through the feature (2.18.9)", ru: "Метка задана через признак (2.18.9)", value: false },
      { type: "button", key: "noise", en: "New sample", ru: "Новая выборка", onClick: newSeed("Kc") }
    ],
    render: function (lab) {
      var s = lab.st, rng = rngOf("Kc", [s.np, s.nn].join("|")), sc = [], y = [];
      if (s.def) {
        var ell = []; for (var i = 0; i < s.np + s.nn; i++) ell.push(rng.uniform());
        var sorted = ell.slice().sort(function (a, b) { return a - b; }), cut = sorted[s.np - 1];
        ell.forEach(function (l) { sc.push(-l); y.push(l <= cut ? 1 : 0); });
      } else {
        for (i = 0; i < s.np; i++) { sc.push(s.sep + rng.normal()); y.push(1); }
        for (i = 0; i < s.nn; i++) { sc.push(rng.normal()); y.push(0); }
      }
      var A = M.auroc(sc, y), roc = M.rocCurve(sc, y);
      lab.fig.innerHTML = plot({ cls: "mh-square", w: 300, h: 260, pad: { l: 44, r: 14, t: 10, b: 36 }, x: [0, 1], y: [0, 1], xticks: [0, 0.5, 1], yticks: [0, 0.5, 1], xfmt: function (v) { return num(v, 1); }, yfmt: function (v) { return num(v, 1); }, xlabel: "FPR", ylabel: "TPR", label: "ROC curve",
        draw: function (sx, sy) { return poly([[0, 0], [1, 1]], sx, sy, "mh-line1 mh-soft") + poly(roc, sx, sy, "mh-line2"); } });
      lab.out.innerHTML = "<b>AUROC = " + num(A, 3) + "</b>" + esc(s.def ? L(" — the label is a threshold on the feature itself: AUROC(−ℓ) = 1.", " — метка — порог по самому признаку: AUROC(−ℓ) = 1.") : L(" (toy example; Mann–Whitney: P(score₊ > score₋) + ½ P(tie))", " (игрушечный пример; Манн–Уитни: P(балл₊ > балл₋) + ½ P(равенство))"));
      return { live: "\\mathrm{AUROC}=\\frac{1}{n_+n_-}\\sum_{i\\in+}\\sum_{j\\in-}\\mathbb 1[s_i>s_j]=" + texNum(A, 3), good: !s.def,
        take: esc(s.def ? L("The task is trivial: the label is predicted by one feature with AUROC = 1 — check the target before any model.", "Задача тривиальна: метку предсказывает один признак с AUROC = 1 — проверяйте целевую переменную до любой модели.")
          : L("A model that does not beat the best single feature adds nothing; on the brain line length gives 0.916 against GATv2 0.879.", "Модель, не превосходящая лучший одиночный признак, ничего не добавляет; на мозге длина линии даёт 0,916 против GATv2 0,879.")) };
    }
  };

  // ============================================================ harness
  var HANDLERS = {
    IN: { x: 70, y: 30, en: "Data + object dictionary", ru: "Данные + словарь объекта" },
    H0: { x: 70, y: 90, en: "input and representation", ru: "вход и представление", out: ["input profile; features and phases of channels", "профиль входа; признаки и фазы каналов"], check: ["input validation; robustness to non-physical segments", "валидация входа; робастность к нефизическим сегментам"], gu: "утв. 2.18.2", repo: "R3, R1",
      tex: ["z_{t,j}=\\dfrac{\\lvert X_{t,j}-m_j\\rvert}{\\max(1.4826\\,\\mathrm{MAD}_j,\\ \\varepsilon)}", "Y_j(t)=\\sum_{\\tau\\le t}(x_j-\\bar x_j);\\ F_j(n)\\propto n^{\\alpha_j}"], demo: "#math-H0" },
    H1: { x: 70, y: 150, en: "“when”: POT/GPD + rule r", ru: "«когда»: POT/GPD + правило r", out: ["t̂, ARL₀, all episodes of the record", "t̂, ARL₀, все эпизоды записи"], check: ["false alarms on a normal segment; GEV", "ложные тревоги на нормальном участке; GEV"], gu: "М1, М9", repo: "R3, R1",
      tex: ["q_{\\mathrm{EVT}}=p_{\\gamma}+\\dfrac{\\hat\\sigma}{\\hat\\xi}\\Big[\\Big(\\dfrac{1-\\gamma}{1-q}\\Big)^{-\\hat\\xi}-1\\Big]", "\\hat t=\\tau_r-r+1"], demo: "#math-H1" },
    H2: { x: 40, y: 220, en: "graph hypotheses + structure recovery", ru: "гипотезы графа + восстановление структуры", out: ["a set of graphs {G_i} and their match to the physical structure", "набор графов {G_i} и их соответствие физической структуре"], check: ["Jaccard, w(E) versus w_rnd, surrogates, positive control of builders", "Жаккар, w(E) против w_rnd, суррогаты, положительный контроль построителей"], gu: "М4 (раздельно), М8", repo: "R1, R3, R6",
      tex: ["J(E_1,E_2)=\\dfrac{\\lvert E_1\\cap E_2\\rvert}{\\lvert E_1\\cup E_2\\rvert}", "w(E)\\ \\text{vs}\\ w_{\\mathrm{rnd}}"], demo: "#math-K" },
    H3T: { x: 175, y: 220, en: "temporal graph of windows (k = 1)", ru: "временной граф окон (k = 1)", out: ["onset window at k = 1", "окно начала при k = 1"], check: ["gate of M2; chance level p_rnd", "ворота М2; уровень случайности p_rnd"], gu: "М2", repo: "R3",
      tex: ["p_{\\mathrm{rnd}}\\approx\\lceil w/h\\rceil/N_w"], demo: "#math-M2" },
    H3: { x: 40, y: 290, en: "“where”: ranking, GATv2, occlusion", ru: "«где»: ранжирование, GATv2, окклюзия", out: ["P(s); onset window at k = 1", "P(s); окно начала при k = 1"], check: ["positive control; gate of M2", "положительный контроль; ворота М2"], gu: "М2", repo: "R3, R1, R2",
      tex: ["P(s=j)=\\operatorname{softmax}_j\\big(\\text{peak}_j+\\sqrt{E_j}+0.15\\,\\text{nbr}_j-0.5\\,\\text{lat}_j\\big)"], demo: "#math-M2" },
    H4: { x: 110, y: 360, en: "verification: value of the graph", ru: "верификация: ценность графа", out: ["decision on the value of the graph by rule (a)–(c)", "решение о ценности графа по правилу (а)–(в)"], check: ["grouping, ablation, Nadeau–Bengio, perturbations, specifications", "группировка, абляция, Надо–Бенжио, возмущения, спецификации"], gu: "М3, М4, М8, М9", repo: "R1, R6, R4",
      tex: ["\\Delta=(1-K^{-(m-1)})(h-a_0)", "\\Delta_G=M(G)-M(\\varnothing)"], demo: "#math-M4" },
    H5: { x: 110, y: 420, en: "integration of layers", ru: "интеграция слоёв", out: ["object model with the agreement matrix", "объектная модель с матрицей согласия"], check: ["no-merging rule", "правило несведения"], gu: "М5", repo: "R1, R2, R7",
      tex: ["LI_i=\\dfrac{R_i-L_i}{\\lvert R_i\\rvert+\\lvert L_i\\rvert},\\ C_{ij}=\\mathbb 1[\\hat S_i=\\hat S_j]"], demo: "#math-M5" },
    H9: { x: 110, y: 480, en: "reviewer agents and knowledge graph", ru: "агенты-рецензенты и граф знаний", out: ["text review of the result", "текстовый разбор результата"], check: ["invariance, number check, knowledge-graph ablation", "инвариантность, сверка чисел, абляция графа знаний"], gu: "М6", repo: "R3, R8",
      tex: ["\\forall a\\in N(A)\\ \\exists e\\in N(s(y)):\\ \\lvert a-e\\rvert\\leqslant\\varepsilon_{\\mathrm{round}}(e)"], demo: "#math-M6" },
    H10: { x: 110, y: 540, en: "reproducibility, report, interactive labs", ru: "воспроизводимость, отчёт, интерактивные лаборатории", out: ["manifest, check against the reference, interactive demonstration", "manifest, сверка с эталоном, интерактивная демонстрация"], check: ["bit-exact deterministic numbers; fixed folds", "побитовое совпадение детерминированных чисел; зафиксированные фолды"], gu: "—", repo: "R1, R2, R4, R5",
      tex: ["\\text{manifest}=(\\text{config},\\ \\mathrm{MD5},\\ \\text{seeds},\\ \\text{folds},\\ \\text{time})"], demo: "#math-H10" },
    H7: { x: 290, y: 120, en: "orchestrator: plan, act, observe", ru: "оркестратор: план, действие, наблюдение", out: ["plan, steps done, stop reason", "план, выполненные шаги, причина остановки"], check: ["deterministic route; evaluation by cases", "детерминированный маршрут; оценка по случаям"], gu: "—", repo: "R3",
      tex: ["\\texttt{inspect\\_input}\\to\\texttt{detect\\_evt}\\to\\texttt{rank\\_source}"], demo: "#math-H" },
    H6: { x: 290, y: 260, en: "positive control", ru: "положительный контроль", out: ["recovered (t*, s*) and known structure", "восстановленные (t*, s*) и известная структура"], check: ["known moment, source and modules", "известные момент, источник и модули"], gu: "М1, М2", repo: "R4, R3, R5, R1",
      tex: ["w_{\\mathrm{rnd}}=0.294\\ \\text{(3 modules of 6)}"], demo: "#math-K" },
    H8: { x: 290, y: 330, en: "episode labelling", ru: "разметка эпизодов", out: ["manual / pseudo / abstained", "manual / pseudo / abstained"], check: ["match with manual labels", "сверка с ручной разметкой"], gu: "М7", repo: "R3",
      tex: ["P_{(1)}\\geqslant c_{\\min},\\ P_{(1)}-P_{(2)}\\geqslant\\delta_{\\min}"], demo: "#math-M7" }
  };
  var FLOW = [["IN", "H0"], ["H0", "H1"], ["H1", "H2", "k > 1"], ["H1", "H3T", "k = 1"], ["H2", "H3"], ["H3", "H4"], ["H3T", "H4"], ["H4", "H5"], ["H5", "H9"], ["H9", "H10"], ["H8", "H3"], ["H4", "H10"]];
  var DASHED = [["H7", "H0"], ["H7", "H1"], ["H7", "H2"], ["H7", "H3"], ["H6", "H1"], ["H6", "H2"], ["H6", "H3"], ["H6", "H4"]];
  var FAULTS = [
    { key: "fWhole", en: "Tune the threshold on the whole record", ru: "Подобрать порог по всей записи", catch: "H1", steps: [3] },
    { key: "fRandom", en: "Random split instead of grouped", ru: "Случайное разбиение вместо группированного", catch: "H4", steps: [7] },
    { key: "fP1", en: "k = 1 without the temporal path", ru: "k = 1 без временного пути", catch: "H7", steps: [1, 5] },
    { key: "fNone", en: "No event in the record", ru: "В записи нет события", catch: "H7", steps: [3] },
    { key: "fAgent", en: "Agent changes a number", ru: "Агент меняет число", catch: "H9", steps: [9] },
    { key: "fTheta", en: "Change θ after the run", ru: "Изменить θ после расчёта", catch: "H10", steps: [10] }
  ];
  var ALGO = [
    ["H6 benchmarks with known (t*, s*) and structure → recovered? otherwise STOP", "H6 эталоны с известными (t*, s*) и известной структурой → восстановлены? иначе СТОП"],
    ["H7 route plan from the input profile (H0) and background stationarity", "H7 план маршрута по профилю входа (H0) и стационарности фона"],
    ["H0 drop non-physical segments; z by the background; wavelet, DFA, bands", "H0 исключить нефизические сегменты; z по фону; вейвлет, DFA, полосы"],
    ["H1 q_EVT ← POT/GPD(background); t̂ ← start of the first run of r; all episodes; false-alarm control on a normal segment; GEV check", "H1 q_EVT ← POT/GPD(фон); t̂ ← начало первой серии из r превышений; все эпизоды записи; контроль ложных тревог на нормальном участке; проверка GEV"],
    ["H2 {G₁..G_m} ← builders(background) on the same input series and edge rule; diagnostics J, w(E) vs w_rnd, h, R_s", "H2 {G₁..G_m} ← построители(фон) на том же входном ряде и с тем же правилом рёбер; диагностики J, w(E) против w_rnd, h, R_s"],
    ["H3 gate of M2: k = 1 → temporal graph of windows; else the channel graph; P_trans(s); P_GNN(s | G_i); occlusion", "H3 ворота М2: k = 1 → временной граф окон; иначе — граф каналов; P_trans(s); P_GNN(s | G_i); окклюзия по группам"],
    ["H8 episode labelling → training episodes split by record", "H8 разметка эпизодов → обучающие эпизоды с разбиением по записям"],
    ["H4 grouped CV on fixed folds; Δ_{G_i} versus ∅; rule (a)–(c); inflation; single-feature AUROC; R(c) over Θ → decision", "H4 группированная CV на зафиксированных фолдах; Δ_{G_i} против ∅; правило (а)–(в); завышение; однопризнаковые AUROC; R(c) по сетке Θ → решение"],
    ["H5 layer estimates → agreement matrix C → rule M5", "H5 оценки слоёв → матрица согласия C → правило М5"],
    ["H9 reviewer agents on the summary; number check (M6)", "H9 агенты-рецензенты по сводке результата; проверка чисел (М6)"],
    ["H10 manifest with the fold composition; check against the reference; figures; interactive demonstration", "H10 manifest с составом фолдов; сверка с эталоном; рисунки; интерактивная демонстрация"]
  ];
  var IMPL_REPOS = ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"];
  var IMPL = [
    ["H0", "✓✓✓✓–✓✓–"], ["H1", "✓✓✓✓––––"], ["H2: structural, functional, kNN", "✓✓–––✓––"], ["H2: cross-DFA, wavelet–Kuramoto, ensemble", "✓–✓✓––––"],
    ["H2: partial correlation, Granger", "✓–✓–✓–––"], ["H2: correlation, lagged / whitened cross-correlation; edge rules", "––✓–✓–––"], ["H2: hypergraph, hyperbolic geometry", "○––––✓––"],
    ["H3: ranking, GATv2, occlusion", "✓✓✓✓––––"], ["H3: temporal graph with context", "○–✓✓––––"], ["H4: grouping, ablation", "✓✓✓––✓✓–"], ["H4: Nadeau–Bengio and rule (a)–(c)", "✓–––––––"],
    ["H4: inductive graph", "✓––––✓––"], ["H4: perturbations, cluster bootstrap (M8)", "○––––✓––"], ["H4: specification grid (M9)", "✓––✓––––"], ["H5: layers, LI, agreement", "✓✓––––––"],
    ["H5: dynamic Neural ODE layer", "○–––––✓–"], ["H6", "✓✓✓✓✓–––"], ["H7", "✓✓✓✓✓✓✓✓"], ["H8", "○–✓✓––––"], ["H9", "○–✓✓–––✓"], ["H10: check, manifest", "✓✓✓✓✓✓✓✓"], ["H10: folds as an artifact", "✓–––––––"]
  ];
  function clip(t, n) { return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }
  function harnessDiagram(sel, caught) {
    var svg = '<svg class="mh-svg mh-flow" viewBox="0 0 400 580" role="img" aria-label="harness pipeline H0–H10"><defs><marker id="mh-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" class="mh-arrowhead"/></marker></defs>';
    function c(k) { var h = HANDLERS[k]; return [h.x + 55, h.y + 16]; }
    DASHED.forEach(function (e) { var a = c(e[0]), b = c(e[1]); svg += '<line class="mh-flow-dash" x1="' + (a[0] - 55) + '" y1="' + a[1] + '" x2="' + (b[0] + 55) + '" y2="' + b[1] + '"/>'; });
    FLOW.forEach(function (e) {
      var a = c(e[0]), b = c(e[1]), down = b[1] > a[1];
      svg += '<line class="mh-flow-e" x1="' + a[0] + '" y1="' + (a[1] + (down ? 16 : 0)) + '" x2="' + b[0] + '" y2="' + (b[1] - (down ? 17 : 0)) + '" marker-end="url(#mh-arrow)"/>';
      if (e[2]) svg += '<text class="mh-tick" x="' + ((a[0] + b[0]) / 2 + 4) + '" y="' + ((a[1] + b[1]) / 2 + 8) + '">' + esc(e[2]) + "</text>";
    });
    Object.keys(HANDLERS).forEach(function (k) {
      var h = HANDLERS[k], cls = "mh-hnode" + (k === sel ? " sel" : "") + (caught.indexOf(k) >= 0 ? " caught" : "") + (k === "H6" || k === "H7" || k === "H8" ? " side" : "");
      svg += '<g class="' + cls + '" data-h="' + k + '" tabindex="0" role="button" aria-label="' + esc(k + " " + L(h.en, h.ru)) + '"><rect x="' + h.x + '" y="' + h.y + '" width="110" height="32" rx="6"/>' +
        '<text x="' + (h.x + 55) + '" y="' + (h.y + 13) + '" text-anchor="middle" class="mh-hcode">' + (k === "IN" ? "IN" : k === "H3T" ? "H3·t" : k) + '</text><text x="' + (h.x + 55) + '" y="' + (h.y + 26) + '" text-anchor="middle" class="mh-hname">' + esc(clip(L(h.en, h.ru), 23)) + "</text></g>";
    });
    return svg + "</svg>";
  }
  function harnessPanel(k) {
    var h = HANDLERS[k];
    if (!h || !h.out) return '<p class="mh-note">' + esc(L("Input of the pipeline: the series X and the object dictionary (nodes, groups g, event).", "Вход конвейера: ряд X и словарь объекта (узлы, группы g, событие).")) + "</p>";
    return "<h5>" + esc((k === "H3T" ? "H3 · " : k + " · ") + L(h.en, h.ru)) + '</h5><table class="mh-table mh-compact"><tr><th>' + esc(L("Input", "Вход")) + "</th><td>" + esc(L("background X₁:T_b; after the background — application only", "фон X₁:T_b; после фона — только применение")) + "</td></tr>" +
      "<tr><th>θ</th><td>" + esc(L("fixed before the run", "фиксируются до расчёта")) + "</td></tr><tr><th>" + esc(L("Output hypothesis", "Выход-гипотеза")) + "</th><td>" + esc(L(h.out[0], h.out[1])) + "</td></tr><tr><th>" + esc(L("Check", "Чем проверяется")) + "</th><td>" + esc(L(h.check[0], h.check[1])) + "</td></tr>" +
      "<tr><th>" + esc(L("Guarantee", "Гарантия")) + "</th><td>" + esc(ru() ? h.gu : h.gu.replace(/М/g, "M").replace("утв.", "statement").replace("раздельно", "separately")) + "</td></tr><tr><th>" + esc(L("Repositories", "Репозитории")) + "</th><td>" + esc(h.repo) + "</td></tr></table>" +
      h.tex.map(function (t) { return '<div class="mh-tex mh-display" data-tex="' + esc(t) + '"></div>'; }).join("") + '<p><a href="' + h.demo + '">' + esc(L("Open the matching demo ↓", "Открыть соответствующую демонстрацию ↓")) + "</a></p>";
  }
  function faultOutcome(f) {
    if (f.key === "fWhole") {
      var rng = M.makeRng("Hfault", seedOf("H")), n = 1400, x = [], tStar = 900;
      for (var t = 0; t < n; t++) x.push(Math.abs(rng.normal()) + (t >= tStar && t < tStar + 60 ? 1.2 : 0));
      var honest = M.potFit(x.slice(0, 600), 0.9, 0.999).threshold, best = honest, bestGap = Infinity;
      for (var thr = 1; thr <= honest; thr += 0.05) { var al = O.firstRun(x, thr, 3, 600); var gap = al < 0 ? Infinity : Math.abs(al - tStar); if (gap < bestGap) { bestGap = gap; best = thr; } }
      var normalHonest = O.countRuns(x, honest, 3, 600, tStar), normalLeak = O.countRuns(x, best, 3, 600, tStar);
      return L("Threshold from the background ", "Порог по фону ") + num(honest, 2) + L(" → false alarms on the normal segment: ", " → ложных тревог на нормальном участке: ") + normalHonest + L("; threshold tuned on the whole record ", "; порог, подобранный по всей записи, ") + num(best, 2) + " → " + normalLeak + L(". H1 catches it on the normal segment.", ". H1 ловит это на нормальном участке.");
    }
    if (f.key === "fRandom") return L("H4: random split inflates quality by Δ = ", "H4: случайное разбиение завышает качество на Δ = ") + num(M.deltaCopy(5, 8.3, 0.85, 0.7), 3) + L(" (K = 5, m = 8.3, h = 0.85, a₀ = 0.7, toy) — present already without edges (M3).", " (K = 5, m = 8,3, h = 0,85, a₀ = 0,7, игрушечный) — есть уже без рёбер (М3).");
    if (f.key === "fP1") return L("H7 stops with ", "H7 останавливается с ") + "<code>single_channel_cannot_localize</code>" + L(": one sensor does not resolve any of the 10 pairs (M2).", ": один датчик не разрешает ни одной из 10 пар (М2).");
    if (f.key === "fNone") return L("H7 stops with ", "H7 останавливается с ") + "<code>no_evt_detected</code>" + L(": graph and localisation are skipped.", ": граф и локализация пропускаются.");
    if (f.key === "fAgent") { var bad = P3.verifyNumbers(m6Text("misquote"), m6Evidence().y); return L("H9 ", "H9 ") + "<code>verify_numbers</code>" + L(" flags: ", " помечает: ") + esc(bad.join(", ")) + " (M6)."; }
    var man = { config: { q: 0.95, gamma: 0.999, r: 3 }, data_md5: "toy", seeds: [1001, 1002], folds: "stable_group_kfold" }, fp0 = P3.fingerprint(man);
    man.config.gamma = 0.99;
    return L("H10: manifest fingerprint ", "H10: отпечаток manifest ") + "<code>" + fp0 + "</code> → <code>" + P3.fingerprint(man) + "</code>" + L(" — the result no longer matches its manifest.", " — результат больше не соответствует своему manifest.");
  }
  function initHarness(host) {
    var st = { sel: "H1", caught: [], step: -1, outlier: 20, robust: true, repo: "all", timer: 0 };
    host.innerHTML = '<div class="mh-lab-grid mh-harness"><div>' + '<div class="mh-flow-box"></div></div><div class="mh-hpanel card" aria-live="polite"></div></div>' +
      '<div class="mh-lab-grid"><div class="mh-controls"><p class="mh-ctl-head">' + bi("Break a rule", "Нарушить правило") + "</p>" +
      FAULTS.map(function (f) { return '<label class="mh-check"><input type="checkbox" data-fault="' + f.key + '"> ' + bi(f.en, f.ru) + "</label>"; }).join("") +
      '<button type="button" class="btn small mh-btn" data-run>' + bi("Run the toy pipeline", "Запустить игрушечный конвейер") + "</button></div>" +
      '<div class="mh-view"><ol class="mh-algo">' + ALGO.map(function (a, i) { return '<li data-step="' + i + '">' + bi(esc(a[0]), esc(a[1])) + "</li>"; }).join("") + '</ol><div class="mh-faults readout" aria-live="polite"></div></div></div>' +
      '<div class="mh-lab-grid" id="math-H0"><div class="mh-controls"><p class="mh-ctl-head">' + bi("H0 · robust standardisation", "H0 · робастная стандартизация") + "</p>" +
      '<label class="mh-ctl" for="mh-h0-out"><span class="mh-ctl-label">' + bi("Outlier amplitude", "Амплитуда выброса") + ' <b class="mh-v" id="mh-h0-v"></b></span><input type="range" id="mh-h0-out" min="0" max="50" step="1" value="20"></label>' +
      '<label class="mh-check" for="mh-h0-mad"><input type="checkbox" id="mh-h0-mad" checked> ' + bi("MAD (robust) instead of std", "MAD (робастно) вместо std") + "</label></div>" +
      '<div class="mh-view"><div class="mh-h0-fig"></div><div class="mh-h0-out readout" aria-live="polite"></div><div class="mh-tex mh-display" data-tex="z_{t,j}=\\frac{\\lvert X_{t,j}-m_j\\rvert}{\\max(1.4826\\,\\mathrm{MAD}_j,\\ \\varepsilon)}"></div></div></div>' +
      '<div class="mh-lab-grid" id="math-H10"><div class="mh-controls"><p class="mh-ctl-head">' + bi("H10 · manifest and its fingerprint", "H10 · manifest и его отпечаток") + '</p><label class="mh-ctl" for="mh-h10-text"><span class="mh-ctl-label">' + bi("Manifest JSON (editable)", "Manifest JSON (можно править)") + '</span><textarea id="mh-h10-text" class="mh-text" rows="9"></textarea></label>' +
      '<button type="button" class="btn small mh-btn" id="mh-h10-reset">' + bi("Reset", "Сброс") + '</button></div><div class="mh-view"><div class="mh-h10-out readout" aria-live="polite"></div></div></div>' +
      '<div class="mh-impl"><label class="mh-ctl mh-inline-ctl" for="mh-impl-repo"><span class="mh-ctl-label">' + bi("Implementation state · repository", "Состояние реализации · репозиторий") + '</span><select id="mh-impl-repo"><option value="all" data-en="all" data-ru="все">all</option>' +
      IMPL_REPOS.map(function (r) { return '<option value="' + r + '" data-en="' + r + '" data-ru="' + r + '">' + r + "</option>"; }).join("") + '</select></label><div class="table-scroll mh-impl-table"></div>' +
      '<p class="mh-note">' + bi("✓ — implemented; ○ — not in R1, transfer proposed; – — absent. Source §2.5.", "✓ — реализовано; ○ — нет в R1, перенос предлагается; – — нет. Источник §2.5.") + "</p></div>";
    var flow = host.querySelector(".mh-flow-box"), panel = host.querySelector(".mh-hpanel"), faults = host.querySelector(".mh-faults");
    var MANIFEST = { config: { q: 0.95, gamma: 0.999, r: 3, graph: "structural" }, data_md5: "d41d8cd98f00b204e9800998ecf8427e", packages: { numpy: "1.26" }, seeds: [1001, 1002, 1003], folds: [["SA", "SB"], ["SC", "SD"], ["SE"]], time: "2026-10-31T12:00:00Z" };
    var h10 = host.querySelector("#mh-h10-text"), fp0 = P3.fingerprint(MANIFEST);
    h10.value = JSON.stringify(MANIFEST, null, 1);
    function drawFlow() {
      flow.innerHTML = harnessDiagram(st.sel, st.caught);
      panel.innerHTML = harnessPanel(st.sel);
      panel.querySelectorAll(".mh-tex[data-tex]").forEach(function (el) { renderTex(el, el.getAttribute("data-tex"), true); });
      prettify(panel); prettify(flow);
    }
    function drawH0() {
      var rng = M.makeRng("H0", st.outlier), x = [];
      for (var i = 0; i < 200; i++) x.push(rng.normal());
      x[150] = st.outlier;
      var zr = M.zScores(x, true), zs = M.zScores(x, false), z = st.robust ? zr : zs, normalMax = Math.max.apply(null, z.filter(function (_, i) { return i !== 150; }));
      var top = Math.max(5, Math.max.apply(null, z) * 1.05);
      host.querySelector(".mh-h0-fig").innerHTML = plot({ w: 520, h: 160, x: [0, 199], y: [0, top], xticks: [0, 100, 199], yticks: [0, 3, top], yfmt: function (v) { return num(v, 0); }, ylabel: "z", label: "z scores",
        draw: function (sx, sy) { return z.map(function (v, i) { return '<circle class="' + (i === 150 ? "mh-dot2" : "mh-dot1") + '" cx="' + sx(i).toFixed(1) + '" cy="' + sy(v).toFixed(1) + '" r="' + (i === 150 ? 4 : 2) + '"/>'; }).join("") + '<line class="mh-vq" x1="' + sx(0) + '" x2="' + sx(199) + '" y1="' + sy(3) + '" y2="' + sy(3) + '"/>'; } });
      host.querySelector("#mh-h0-v").textContent = st.outlier;
      host.querySelector(".mh-h0-out").innerHTML = esc(L("Outlier z: MAD ", "z выброса: MAD ")) + num(zr[150], 1) + ", std " + num(zs[150], 1) + "; " + esc(L("largest z of normal points: MAD ", "наибольший z обычных точек: MAD ")) +
        num(Math.max.apply(null, zr.filter(function (_, i) { return i !== 150; })), 2) + ", std " + num(Math.max.apply(null, zs.filter(function (_, i) { return i !== 150; })), 2) +
        esc(L(" — the std inflates with the outlier and hides the others; the MAD stays put (toy example).", " — std раздувается выбросом и прячет остальные; MAD не меняется (игрушечный пример)."));
      void normalMax;
    }
    function drawH10() {
      var out = host.querySelector(".mh-h10-out"), obj = null;
      try { obj = JSON.parse(h10.value); } catch (e) { /* invalid */ }
      var fp = obj ? P3.fingerprint(obj) : null;
      out.innerHTML = obj ? esc(L("Fingerprint (FNV-1a of the canonical JSON): ", "Отпечаток (FNV-1a канонического JSON): ")) + "<code>" + fp + "</code> " + '<span class="mh-banner ' + (fp === fp0 ? "good" : "bad") + '">' + esc(fp === fp0 ? L("matches the run", "совпадает с расчётом") : L("changed — not the manifest of this result", "изменился — это не manifest этого результата")) + "</span>"
        : '<span class="mh-banner bad">' + esc(L("invalid JSON", "некорректный JSON")) + "</span>";
    }
    function drawImpl() {
      var rs = st.repo === "all" ? IMPL_REPOS : [st.repo];
      host.querySelector(".mh-impl-table").innerHTML = '<table class="mh-table mh-compact"><thead><tr><th>H</th>' + rs.map(function (r) { return "<th>" + r + "</th>"; }).join("") + "</tr></thead>" +
        IMPL.filter(function (row) { return st.repo === "all" || row[1].charAt(IMPL_REPOS.indexOf(st.repo)) !== "–"; }).map(function (row) {
          return "<tr><td>" + esc(row[0]) + "</td>" + rs.map(function (r) { var ch = row[1].charAt(IMPL_REPOS.indexOf(r)); return '<td class="' + (ch === "✓" ? "mh-cgood" : ch === "○" ? "mh-cwarn" : "") + '">' + ch + "</td>"; }).join("") + "</tr>";
        }).join("") + "</table>";
    }
    function runPipeline() {
      clearTimeout(st.timer);
      var chosen = FAULTS.filter(function (f) { return host.querySelector('[data-fault="' + f.key + '"]').checked; });
      st.caught = []; st.step = -1; drawFlow();
      faults.innerHTML = esc(L("Running…", "Выполняется…"));
      var items = host.querySelectorAll(".mh-algo li"), stopAt = chosen.some(function (f) { return f.key === "fP1" || f.key === "fNone"; }) ? (chosen.some(function (f) { return f.key === "fNone"; }) ? 3 : 5) : ALGO.length - 1;
      (function tick(i) {
        items.forEach(function (li, k) { li.classList.toggle("active", k === i); li.classList.toggle("done", k < i); li.classList.toggle("stopped", false); });
        chosen.forEach(function (f) { if (f.steps.indexOf(i) >= 0 && st.caught.indexOf(f.catch) < 0) { st.caught.push(f.catch); drawFlow(); } });
        if (i >= stopAt) {
          if (stopAt < ALGO.length - 1) items[i].classList.add("stopped");
          faults.innerHTML = chosen.length ? "<ul>" + chosen.map(function (f) { return "<li><b>" + esc(L(f.en, f.ru)) + "</b> → " + faultOutcome(f) + "</li>"; }).join("") + "</ul>" :
            esc(L("No rule broken: every check passes, the manifest is written (H10).", "Ни одно правило не нарушено: все проверки пройдены, manifest записан (H10)."));
          prettify(faults);
          section.dataset.harness = "done";
          return;
        }
        st.timer = setTimeout(function () { tick(i + 1); }, 140);
      })(0);
    }
    flow.addEventListener("click", function (e) { var g = e.target.closest("[data-h]"); if (g) { st.sel = g.getAttribute("data-h"); drawFlow(); } });
    flow.addEventListener("keydown", function (e) { var g = e.target.closest("[data-h]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); st.sel = g.getAttribute("data-h"); drawFlow(); flow.querySelector('[data-h="' + st.sel + '"]').focus(); } });
    host.querySelector("[data-run]").addEventListener("click", runPipeline);
    host.querySelector("#mh-h0-out").addEventListener("input", function () { st.outlier = +this.value; requestAnimationFrame(drawH0); });
    host.querySelector("#mh-h0-mad").addEventListener("change", function () { st.robust = this.checked; drawH0(); });
    h10.addEventListener("input", drawH10);
    host.querySelector("#mh-h10-reset").addEventListener("click", function () { h10.value = JSON.stringify(MANIFEST, null, 1); drawH10(); });
    host.querySelector("#mh-impl-repo").addEventListener("change", function () { st.repo = this.value; drawImpl(); });
    // links from section 2 (data-handler) select the handler
    document.querySelectorAll(".mh-jump[data-handler]").forEach(function (a) {
      a.addEventListener("click", function () { var k = a.getAttribute("data-handler"); if (HANDLERS[k]) { st.sel = k; drawFlow(); } });
    });
    var api = { relabel: function () { host.querySelectorAll("option[data-en]").forEach(function (op) { op.textContent = op.getAttribute(ru() ? "data-ru" : "data-en"); }); drawFlow(); drawH0(); drawH10(); drawImpl(); prettify(host); if (st.step >= 0) runPipeline(); } };
    drawFlow(); drawH0(); drawH10(); drawImpl(); prettify(host);
    host.querySelectorAll(".mh-tex[data-tex]").forEach(function (el) { renderTex(el, el.getAttribute("data-tex"), true); });
    return api;
  }

  // ------------------------------------------------------------ wiring: lazy init per card
  var DEMOS = { M1: [DEF_M1], H1: [DEF_H1], M2: [DEF_M2A, DEF_M2B, DEF_M2C], M3: [DEF_M3], M4: [DEF_M4A, DEF_M4B, DEF_M4C], M5: [DEF_M5A, DEF_M5B],
    M6: [DEF_M6], M7: [DEF_M7], M8: [DEF_M8], M9: [DEF_M9], K: [DEF_KA, DEF_KB, DEF_KC] };
  var live = [];
  function initCard(card) {
    if (card.dataset.ready) return;
    card.dataset.ready = "1";
    var host = card.querySelector(".mh-lab"), id = card.getAttribute("data-demo");
    if (id === "H") { live.push(initHarness(host)); return; }
    var labs = (DEMOS[id] || []).map(function (def) { return new Lab(host, def, card); });
    labs.slice().reverse().forEach(function (lab) { lab.render(); }); // the first lab of a card sets the takeaway
    live.push({ relabel: function () { labs.slice().reverse().forEach(function (lab) { lab.relabel(); }); } });
  }
  function initAll() { section.querySelectorAll(".mh-card").forEach(initCard); }

  fillNotation();
  renderStaticTex();
  document.getElementById("mh-hover").addEventListener("change", applyHover);
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { initCard(e.target); io.unobserve(e.target); } });
    }, { rootMargin: "600px 0px" });
    section.querySelectorAll(".mh-card").forEach(function (c) { io.observe(c); });
  } else initAll();
  // a jump link into a card initialises it at once
  window.addEventListener("hashchange", function () { var t = document.getElementById(location.hash.slice(1)); var c = t && t.closest ? t.closest(".mh-card") : null; if (c) initCard(c); });
  document.addEventListener("eld:lang", function () { renderStaticTex(); live.forEach(function (x) { x.relabel(); }); });
  section.dataset.ready = "true";
  window.MathUI = { initAll: initAll };
})();
