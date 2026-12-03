# Prompt for the VS Code agent — new section “Math & Harness (track 2.3.5)”

> Paste everything below the line into the VS Code agent (Claude Code / Copilot agent mode) opened at the repo root
> `Educational-Live-Demo`. Before running, put the source document in the repo as
> `docs/methods_and_harness.md` (the file «Методы и средства … – поток 2.3.5»).

---

## Role and goal

You are working in the repo **Educational-Live-Demo** (GitHub Pages, static site, no build step, no runtime packages).
Add a **new section “Math & Harness”** to `index.html`. It explains every mathematical method **M1–M9** and the harness
**H0–H10** of track 2.3.5 from `docs/methods_and_harness.md`. Every method must have:

1. its **formula in LaTeX** (rendered, not Unicode imitation);
2. a **plain explanation**: what it is → symbols → meaning → cost → limitation (the same order as the source);
3. a **visualisation** (SVG chart or diagram);
4. a **small interactive example** with **sliders**, **checkboxes** and/or a **listbox (`<select>`)**. The result updates
   live as values change, so the reader *sees* how inputs drive the output;
5. a **“values in the dissertation”** row: the reference numbers from the source, with the repo tag (R1, R3, R4, R5…).

Do not invent new dissertation numbers. Every number quoted as a result must appear in `docs/methods_and_harness.md`.
The toy examples may produce their own numbers, but label them “toy example”.

## Read first (do not skip)

- `docs/methods_and_harness.md` — the source of truth for formulas, wording (RU) and reference values.
- `index.html` — especially `<section id="s2">` (cards `.rv-card`, `.rv-f`, `.rv-harness`) and `<section id="s3">`
  (controls `.od-controls`, `.od-ctl`, `.seg`, `input[type=range]`, value badges `<b id="od-v-…">`).
- `js/onedim-core.js` — reuse, do not duplicate: `makeRng`, `mean`, `std`, `quantile`, `wilson`, `robustZ`, `gpdFit`,
  `gpdPdf`, `arl`, `potDetect`, `firstRun`, `countRuns`, `doublyResolving`, `metric`, `arrivalFit`, `softmax`,
  `rankSources`, `functionalGraph`, `grangerMatrix`, `compareEdges`, `pipeline`, `specGrid`, `SPEC`.
- `js/p3-core.js` — reuse `checkNumbers`, `verifyNumbers`, `fingerprint` (FNV-1a), `deepFreeze` for M6/H9/H10.
- `js/p2-core.js` — check what graph/ablation helpers exist before writing new ones.
- `js/site.js` — the language switch fires `document` event `eld:lang`; re-render text and number formats on it.
- `css/site.css` — use the existing variables only (`--ink`, `--muted`, `--grid`, `--axis`, `--band`, `--good`, `--bad`,
  `--series-1/2/3/7`, `--surface`, `--border`); the section must work in light **and** dark themes.
- `tests/p3_check.js`, `.github/workflows/port-check.yml` — the test style and the CI you must extend.

## Project conventions (must follow)

- **Bilingual EN/RU**: every visible string is a pair `<span lang="en">…</span><span lang="ru">…</span>` (the CSS hides
  the other language). In JS, use `L(en, ru)` and `num()` like `js/p3.js`: decimal **dot** in EN, **comma** in RU.
  RU terms are taken word for word from the source (e.g. «правило устойчивости», «дважды разрешает», «завышение»,
  «правило несведения», «сеть без рёбер», «затравка», «фолд»).
- Code is split as **`js/math-core.js`** (pure numerics, UMD: `window.MathCore` + `module.exports`, no DOM) and
  **`js/math.js`** (UI only). New CSS goes at the end of `css/site.css` under a comment banner, class prefix `mh-`.
- ES5-style IIFE like the other files; `"use strict"`; no frameworks; no bundler.
- Deterministic by default: seeded RNG (`makeRng` or mulberry32), a “New noise” button changes the seed.
- Performance: initialise each demo lazily with `IntersectionObserver`; debounce slider input with
  `requestAnimationFrame`; any Monte Carlo ≤ ~50 ms per update (cap runs, or run on button press).
- Accessibility: every control has a `<label>`; readouts are in `aria-live="polite"`; SVG has `role="img"` + `aria-label`;
  keyboard operable; layout works at 360 px width.

## LaTeX rendering

- Vendor **KaTeX 0.16.x** into `vendor/katex/` (`katex.min.css`, `katex.min.js`, `contrib/auto-render.min.js`, `fonts/`),
  copied from `node_modules` after `npm i -D katex` (dev dependency only; the published page loads the vendored files —
  no CDN at runtime). Add a `LICENSE` note for KaTeX (MIT) in `vendor/katex/`.
- Put formulas in elements `<span class="mh-tex" data-tex="…">` (inline) and `<div class="mh-tex mh-display" data-tex="…">`
  (display). `math.js` renders them with `katex.render(tex, el, {throwOnError:false, displayMode})`. Fallback when KaTeX
  failed to load: show the raw TeX in `<code>`.
- Keep the formulas language-neutral; where a decimal number appears in a formula, render two versions
  (`data-tex-en` / `data-tex-ru`, RU uses `{,}` as in the source).
- Live formulas: in each demo show the formula **with the current slider values substituted** (rendered again with KaTeX
  on change), next to the symbolic formula. Example: $\mu_3(0{,}5)=2+4+8=14$.

## Placement

- New `<section id="math">` **directly after `<section id="s2">`** and before `s3`.
- Header like the others: `.sec-head` with `<span class="num">Σ</span>`, title
  EN “Math & Harness: every method, formula and check” / RU «Математика и средства: каждый метод, формула и проверка».
- Add a toc link in `<nav class="topbar">` after `#s2`: `<a href="#math"><b>Σ</b><span lang="en">Math & harness</span><span lang="ru">Математика и средства</span></a>`.
- In section 2, add a small link “interactive ↓ Σ.x” to each `.rv-card` (M1–M9) and to each `.rv-h` (H0–H10).
- Inside the section: a sticky sub-menu (chips M1…M9 · H0…H10) and a **notation table** (§0 of the source:
  $p, T_b, I_t, u, q, \gamma, q_{\mathrm{EVT}}, r, \pi_0, \pi_1, c, K, R, m, g, h, a_0, M, w(E), \Theta, \Phi$), with a
  checkbox “show symbols on hover” that adds `title` tooltips to every symbol in the section.

## Each method card (template)

```
<article class="mh-card" id="math-M1">
  head: code M1 · status (proved, St. 3.1 / proposed) · Positions (П1…) · handlers (H1…)
  .mh-explain  : What it is / Symbols / Meaning / Cost / Limitation   (EN+RU)
  .mh-tex      : main formula(s), display mode
  .mh-lab      : controls (left)  |  SVG figure + live readouts + live formula (right)
  .mh-ref      : “Values in the dissertation” table (from the source; repo tags)
  .mh-take     : one-sentence takeaway that changes colour (--good/--bad) with the current result
</article>
```

## Content and interactive examples — methods

**Σ.1 · M1. ARL₀ and the persistence rule r** (St. 3.1)
- TeX: `\mu_r(\pi)=\sum_{j=1}^{r}\pi^{-j}=\frac{1-\pi^{r}}{(1-\pi)\,\pi^{r}}`,
  `\mathrm{ARL}_0=\mu_r(1-\gamma)\geqslant(1-\gamma)^{-r}`,
  `\mathbb E[\hat t-t^{*}]=\sum_{j=1}^{r}(\pi_1^{-j}-1)`, `\mathbb E[\tau_r-t^{*}]=\mu_r(\pi_1)-1`,
  Markov form `\mathrm{ARL}_0=\boldsymbol\alpha^\top(\mathbf I-\mathbf Q)^{-1}\mathbf 1`,
  short background `\ln\mathrm{ARL}_0(\hat\pi_0)\approx\ln\mathrm{ARL}_0(\pi_0)-r\ln(1+\delta)`.
- Controls: slider γ (log scale, 0.9 … 0.9999), slider r (1–6), slider π₁ (0.3–0.99), select “window length”
  (1 s — brain / 1 cycle — engine / 1 day — market) to convert ARL₀ into time; checkbox “dependent exceedances (Markov)”
  + slider p₁₁ = P(B_t=1 | B_{t−1}=1); slider δ (−0.5…+3) “threshold error from a short background”;
  checkbox “Monte Carlo” (≤ 2000 runs, button “run”).
- Figures: (a) log-scale bars of ARL₀ for r = 1…6 (exact μ_r vs bound (1−γ)^{−r}); (b) a Bernoulli exceedance strip with
  the first run of r highlighted, t̂ = τ_r − r + 1 marked; (c) histogram of simulated run lengths vs μ_r.
- Markov: states k = 0…r−1 (current run length); from 0 → 1 with p₀₁, else 0; from k ≥ 1 → k+1 with p₁₁, else 0;
  reaching r absorbs; α = e₀. With p₁₁ = p₀₁ = π it must equal μ_r(π) exactly (test).
- Reference row: r = 1,2,3 at π₁ = 0.5 → bias 1; 4; 11; at 0.8 → 0.25; 0.81; 1.77; brain γ = 0.999, r = 3 →
  1 001 001 000 windows ≈ 31.74 years, observed 0 false alarms in 1.87 h *does not confirm* it; engine GEV r = 2 →
  nominal 0.29 per 100 engines, observed 35; POT r = 3 → 7.
- Takeaway: “larger r → rarer false alarms, but later onset”; show the trade-off as two moving bars.

**Σ.1b · H1 threshold POT/GPD** (put under M1, it is the threshold M1 uses)
- TeX: `q_{\mathrm{EVT}}=u+\frac{\hat\sigma}{\hat\xi}\Big[\Big(\frac{1-\gamma}{1-q}\Big)^{-\hat\xi}-1\Big]`
  (and the ξ → 0 limit `u-\hat\sigma\ln\frac{1-\gamma}{1-q}`).
- Controls: select background distribution (Gaussian / Student-t ν = 3 / exponential / bounded uniform),
  slider T_b (200–5000), slider q (0.80–0.98), slider γ; checkbox “show empirical quantile”; checkbox “GEV check
  (block maxima)”.
- Fit with `gpdFit` on excesses over u; figure: tail histogram with the GPD density, lines u, q_EVT and the empirical
  γ-quantile; readouts σ̂, ξ̂, q_EVT, kurtosis κ. Show that a short T_b makes q_EVT unstable (δ of M1).

**Σ.2 · M2. Identifiability of the source** (Def. 6.1, Th. 6.1, St. 6.1, St. 3.3)
- TeX: Def. 6.1 `\forall u\neq v\ \exists o_1,o_2\in O:\ d(u,o_1)-d(u,o_2)\neq d(v,o_1)-d(v,o_2)`;
  St. 6.1 `\hat s=\arg\min_{v}\lVert P(\mathbf a-\mathbf d_v/c)\rVert^2`,
  `P(\mathrm{RSS}(v)<\mathrm{RSS}(u))=\Phi\!\left(-\frac{\lVert P(\mathbf d_u-\mathbf d_v)\rVert}{2c\sigma}\right)`,
  `P=I-\tfrac1p\mathbf 1\mathbf 1^{\top}`; St. 3.3 `\pi_{\mathrm{rnd}}\approx\lceil w/h\rceil/N_w`, hits `\sim\mathrm{Bin}(n,\pi_{\mathrm{rnd}})`.
- Demo A (identifiability): select graph (the 5-node graph A–E of section 3 / ring of 8 / path of 6 / star);
  **checkboxes on the nodes = observed set O** (click a node or tick its box). Show the pair matrix (all pairs, green =
  doubly resolved, red = not) using `doublyResolving` + `metric`; banner “source identifiable / not”. Default O = {E} →
  0 of 10 pairs resolved (matches R5). Consequence chips: p = 1, O = V, s* ∉ O.
- Demo B (noisy arrival times): select true s*, sliders σ (0–5), c (0.5–3), checkbox “s* not observed”; draw arrivals
  a_o = t* + d(s*,o)/c + ε; bar chart RSS(v) with argmin highlighted; table of the analytic pairwise error Φ(…) vs Monte
  Carlo (button). Show the R4 note: source vs ring neighbour √12 vs √40.
- Demo C (p = 1): sliders w (8–64), h (1–32), N_w (50–400), n records (10–80), hits k; readouts π_rnd and one-sided
  binomial p-value. Default w = 32, h = 8, N_w = 154 → π_rnd ≈ 0.026 (show the notebook's 0.006 vs 0.026 remark).

**Σ.3 · M3. Inflation Δ without grouping** (St. 4.1–4.2)
- TeX: `p_{\mathrm{seen}}=1-K^{-(m-1)}`,
  `\mathbb E\,\hat R_{\mathrm{rnd}}=p_{\mathrm{seen}}R_{\mathrm{seen}}+(1-p_{\mathrm{seen}})R_{\mathrm{new}}`,
  `\boxed{\Delta_{\mathrm{copy}}=p_{\mathrm{seen}}(h-a_0)}`.
- Controls: sliders K (2–10), m (1–80, step 0.1), h (0.5–1), a₀ (0.5–1); **checkbox “group split”** (random ↔ grouped).
- Figure: p_seen vs m for K = 2, 5, 10 (current K highlighted), and a split diagram: coloured groups dropped into K
  folds — random split scatters one group across folds, grouped split keeps it in one.
- Simulation (toy): groups with consistent labels (agreement h), a “copy the group label” predictor vs a feature
  predictor with accuracy a₀; measure the random-split minus grouped-split difference and draw it next to Δ_copy.
- Reference row: brain m ≈ 8.3, K = 5 → 0.99999; inflation +0.017…+0.068 AUROC, **empty network already +0.048**;
  market +0.033…+0.083, empty +0.034; engine +0.014…+0.022 AUPRC, empty +0.014. Note: Δ_copy is *not* a general formula
  for an arbitrary GNN.

**Σ.4 · M4. Value of the graph and the decision rule (a)–(c)** (St. 4.3, Def. 4.1)
- TeX: `\Delta_G=M(f_\theta(X,A))-M(f_\theta(X,\varnothing))`;
  GCN with A = 0: `\tilde A=I\Rightarrow\sigma(HW)`; GATv2 with N(i) = {i}: `\alpha_{ii}=1`;
  Nadeau–Bengio `t=\frac{\bar d}{\sqrt{\left(\frac1J+\frac{n_{\mathrm{test}}}{n_{\mathrm{train}}}\right)s_d^2}}`,
  `d_{kr}=M_{kr}(G)-M_{kr}(\varnothing)`, `J=K` (grouped, averaged over seeds) or `K\cdot R` (random), `\mathrm{df}=J-1`;
  Wilson interval.
- Demo A (message passing collapses): a 4–6-node graph with toggles “edges on/off”; show the layer output
  `\sigma(\hat A H W)` as a small heat matrix; with edges off it equals the MLP output row by row (two identical rows for two
  nodes with equal features — “local indistinguishability”).
- Demo B (decision rule): sliders mean gain Δ̄ (−0.05…+0.05), between-fold spread, between-seed spread, K (3–10),
  R (1–10), n_test/n_train (0.1–0.5); checkbox “grouped split (J = K)” vs random (J = K·R); button “new seeds”.
  Show d_kr as a K×R dot grid, then three lights (a) mean > 0, (b) > 0 on every seed, (c) one-sided p < 0.05; final
  verdict “confirmed / not confirmed”. Also show the **naive t-test p** beside the corrected p, to show why the correction
  matters. Implement the Student-t CDF via the regularised incomplete beta (Lentz continued fraction) in `math-core.js`.
- Demo C: Wilson interval sliders k, n (default 4 of 5 → [0.38; 0.96]), reuse `wilson`.
- Reference row: “0 of 28” means no check met (a)–(c) **at the same time**, not that all differences are negative:
  brain raw structural +0.021 (p = 0.48), kNN +0.014 (p = 0.31), phase sync +0.005 (p = 0.43); empty 0.858; conditional
  measures partial corr +0.027 (p = 0.50), Granger +0.031 (p = 0.60) — (a) and (b) hold, (c) does not.

**Σ.5 · M5. Estimates are not merged** (St. 6.2) + laterality index
- TeX: `P(\hat S_i=\hat S_j)=a_ia_j+(1-a_i)(1-a_j)=\tfrac12+2\big(a_i-\tfrac12\big)\big(a_j-\tfrac12\big)`,
  `C_{ij}=\mathbb 1[\hat S_i=\hat S_j]`, `LI=\frac{R-L}{\lvert R\rvert+\lvert L\rvert}`.
- Controls: sliders a_i, a_j (0–1); checkbox “dependent estimators” + slider correlation ρ; slider observed agreement.
- Figure: heat map of P(agree) over (a_i, a_j) with the ½ contour and the current point; verdict “merge allowed /
  keep side by side”. Second mini-demo: sliders R and L per estimate (4 estimates) → LI and sign → agreement matrix C.
- Reference row (brain): involved −0.468; early −1.000; GNN −0.542; trace +0.004; clinical prior → right;
  data → left; the mismatch is kept, not averaged.

**Σ.6 · M6. Numerical fidelity of the agent layer**
- TeX: invariance `y=f_\theta(X)` independent of L; fidelity
  `\forall a\in N(A)\ \exists e\in N(s(y)):\ \lvert a-e\rvert\leqslant\varepsilon_{\mathrm{round}}(e)`;
  `\Delta_{KG}=Q(\text{with graph})-Q(\text{without})`.
- Demo: editable textarea “agent report” + read-only frozen evidence JSON (`deepFreeze`); numbers highlighted
  verified / unverified / skipped via `P3Core.checkNumbers`; checkboxes “skip integers < 10”, “accept percentages”;
  select a fault (none / misquote / threshold change) that edits the text; show the FNV-1a fingerprint of y staying
  the same (invariance). State: necessary, not sufficient (texts and references are not covered).

**Σ.7 · M7. Episode labelling and the pseudo-label limit**
- TeX: Top-1 `\overline{\mathbb 1[\mathrm{rank}=1]}`, MRR `\overline{1/\mathrm{rank}}`, NLL `-\overline{\log P(s^{*})}`;
  provenance rule: manual if `\lvert t_k-t_{\mathrm{ann}}\rvert\leqslant\tau_{\mathrm{match}}`, pseudo if
  `P_{(1)}\geqslant c_{\min}` and `P_{(1)}-P_{(2)}\geqslant\delta_{\min}`, else abstained.
- Demo: toy long record with 5–8 bursts (seeded); sliders threshold, refractory ρ (default 50), τ_match (25),
  c_min (0.5), δ_min (0.2); checkbox “annotations available for some episodes”. Show declustered onsets on the series,
  and a coloured label strip manual / pseudo / abstained; Top-1 and MRR on manual labels only. Candidate statement:
  a student trained only on pseudo-labels reproduces the teacher, Acc(f) = Acc(T).

**Σ.8 · M8. Graph under perturbation** (chains & circles idea, R6)
- TeX: `M(G_p),\ p\in\{0;0{,}25;0{,}5;1\}`, `\Delta_{\mathrm{struct}}=M(G)-\mathbb E_{\tilde G\sim\mathrm{CM}(\deg G)}M(\tilde G)`,
  `M(G,\pi(X))`, homophily `h(E)=\overline{\mathbb 1[y_i=y_j]}_{(i,j)\in E}`.
- Demo: 2-D toy points of two classes (select: chains / circles / blobs); slider k of the kNN graph; slider edge-drop p;
  checkboxes “degree-preserving rewiring”, “shuffle features”; the model = one-hop mean aggregation + logistic readout vs
  the same readout without edges (computed in the browser, grouped by connected component). Show the graph, h(E), and
  M(G) vs M(∅) as two bars; curve M(G_p). The reader sees: gain only when h(E) is high.
- Add the measure comparison from the source: pairwise measures stay near J ≈ 0.6 to the true graph; Granger recovers it
  (J ≈ 0.94) on a long excited identification record.

**Σ.9 · M9. Robustness to the specification**
- TeX: `\mathcal R(c)=\frac{1}{\lvert\Theta\rvert}\sum_{\theta\in\Theta}\mathbb 1[\text{conclusion } c \text{ holds at } \theta]`.
- Demo: checkbox groups that build the grid Θ: q ∈ {0.85, 0.90, 0.95}, γ ∈ {0.97, 0.99, 0.999}, r ∈ {1, 2, 3},
  graph ∈ {structural, functional, empty}; select conclusion c (“source correct” / “onset within ±16 samples” /
  “no alarm on event-free series”). Run `OneDimCore.pipeline` for each θ on the section 3 synthetic series (reuse
  `specGrid` where possible; cap at 54 specs, run on button press with a progress bar). Heat map spec × result, ℛ(c) readout.
- Reference row: R4 benchmark ℛ(source correct) = 2/4 (“where” is more sensitive than “when”); R1 28/28, with conditional
  measures 34/34; R5 8 of 8.

**Σ.K · Key quantities** (header of the source, short cards with mini sliders; link to the method demos)
- Jaccard `J(E_1,E_2)=\frac{\lvert E_1\cap E_2\rvert}{\lvert E_1\cup E_2\rvert}`, `w(E)` vs
  `w_{\mathrm{rnd}}=\frac{\sum_g n_g(n_g-1)}{n(n-1)}`: two small graphs on 9 nodes in 3 groups; select builder
  (correlation / partial correlation / random / structural) and slider top-k; show J, w(E), w_rnd with Venn-like bars.
  Gaussian chain mini-demo: slider coupling; correlation links a–c, partial correlation does not.
- Single-feature AUROC: sliders class separation, n₊ (3–30), n₋; ROC curve; AUROC = P(score₊ > score₋) by Mann–Whitney;
  checkbox “label normalised by own spread” (toy) to show how a label can be predicted by one amplitude feature.
  Reference: line length 0.916 vs GATv2 0.879; without normalisation 0.594.

## Harness H0–H10 (Σ.H)

- TeX of the handler rule: `h_\theta:\ (\mathbf X_{1:T_b},\ \text{dictionary})\longmapsto(\mathcal H,\ \text{check},\ \text{manifest})`.
- **Interactive pipeline diagram** (SVG, same topology as the mermaid chart of §2.2 of the source: IN → H0 → H1 →
  (p > 1) H2 → H3 / (p = 1) H3-temporal → H4 → H5 → H9 → H10; H7 dashed over H0–H3; H6 into H1–H4; H8 into H3).
  Click a handler → side panel with its contract table (input, θ, output hypothesis, check, guarantee M-link, repos),
  its formulas (TeX) and a link to the matching Σ demo.
- **“Break a rule” toggles** (checkboxes) that run a toy pipeline and light up which check catches the fault:
  - “tune the threshold on the whole record” → H1 check on a normal segment fails (false alarms rise);
  - “random split instead of grouped” → H4 shows inflation (M3);
  - “p = 1 without the temporal path” → H7 stops with `single_channel_cannot_localize`;
  - “no event” → `no_evt_detected`, graph and localisation skipped;
  - “agent changes a number” → H9 `verify_numbers` flags it (M6);
  - “change θ after the run” → H10 manifest fingerprint changes.
- H0 mini-demo: slider outlier amplitude and checkbox “MAD vs std” → robust z
  `z_{t,j}=\frac{\lvert X_{t,j}-m_j\rvert}{\max(1{,}4826\,\mathrm{MAD}_j,\ \varepsilon)}` stays stable, std z does not.
- H10 mini-demo: a manifest JSON (config, data hash, seeds, **fold composition**, time) with its FNV-1a fingerprint;
  editing any field changes it.
- Implementation-state table (§2.5 of the source) as a compact matrix with ✓ / ○ / –, filter by select “repository”.
- The 10-step algorithm (§2.4) as an ordered list where the step is highlighted while the toy pipeline runs.

## Numerics module `js/math-core.js` (pure, testable)

Export at least: `mu(pi, r)`, `arlBound(gamma, r)`, `onsetBias(pi1, r)`, `alarmDelay(pi1, r)`, `arlMarkov(p01, p11, r)`,
`arlShortBackground(arl, r, delta)`, `potThreshold(u, sigma, xi, gamma, q)`, `pSeen(K, m)`, `deltaCopy(K, m, h, a0)`,
`agreeProb(ai, aj)`, `laterality(R, L)`, `jaccard(E1, E2)`, `withinGroup(E, g)`, `wRandom(sizes)`, `homophily(E, y)`,
`auroc(scores, labels)`, `studentTcdf(t, df)`, `normalCdf(x)`, `nadeauBengio(d, nTest, nTrain)`,
`decisionRule(dGrid, grouped, nTest, nTrain)`, `piRandom(w, h, Nw)`, `binomTail(k, n, p)`, `robustness(results)`,
plus small seeded generators for the toy data. Reuse `OneDimCore` functions instead of re-implementing them.

## Tests and CI

- New `tests/math_check.js` (Node, same style as `tests/p3_check.js`). Assert at least:
  - `mu(0.001, 3)` → 1 001 001 000 (relative 1e-12); bias at π₁ = 0.5 → 1, 4, 11; at 0.8 → 0.25, 0.8125, 1.765625;
  - `arlMarkov(p, p, r) === mu(p, r)` for several (p, r);
  - Monte Carlo of run lengths within 3 SE of μ_r on six (π, r) pairs (seeded);
  - `potThreshold` with ξ → 0 matches the exponential limit;
  - `pSeen(5, 8.3)` ≈ 0.99999; `deltaCopy` linear in (h − a₀);
  - `agreeProb(a, b)` equals both forms; equals ½ when either is ½;
  - `wilson(4, 5)` → [0.38; 0.96] (2 decimals); `piRandom(32, 8, 154)` ≈ 0.026;
  - `studentTcdf` against known values (df = 4: t = 2.132 → 0.95; df = 14: t = 1.761 → 0.95);
  - `doublyResolving` on the section 3 graph with O = {E} → 0 of 10 pairs, with O = all nodes → 10 of 10;
  - `jaccard`, `withinGroup`, `wRandom`, `auroc` on hand-made cases (AUROC of perfect order = 1, reversed = 0, ties = 0.5).
- `node --check js/math.js js/math-core.js`; add both files and the test to `.github/workflows/port-check.yml`
  (`paths:` triggers and `run:` steps).
- Extend `tests/literature_browser_check.js` style (Playwright, already a dev dependency) with a short
  `tests/math_browser_check.js`: open `index.html#math`, check that KaTeX rendered (no `.katex-error`), that moving the
  M1 r slider changes the ARL₀ readout, that EN/RU switch changes labels and decimal separators, no console errors.

## Docs

- README: add the section to the EN and RU section lists (one paragraph each, same tone as the existing text).
- Keep `ru/index.html` as is (it redirects).

## Definition of done

1. `node tests/math_check.js` and all existing checks in `port-check.yml` pass; the new Playwright check passes.
2. Every M1–M9 card and the harness have: TeX formula, explanation, figure, at least one slider plus a checkbox or
   listbox, a live result, a reference row with source tags.
3. Light/dark themes, EN/RU, 360 px width, keyboard: all work. No layout shift in other sections; existing numbers of
   sections 3–5 are unchanged (`node tests/experiments.js --check`).
4. No CDN or network requests at runtime (KaTeX is vendored).
5. Work in small commits: (1) KaTeX vendoring + section skeleton + nav; (2) math-core + tests; (3) M1–M3 demos;
   (4) M4–M6; (5) M7–M9 + key quantities; (6) harness; (7) README + CI. After each, run the tests and open the page with
   `python3 -m http.server` to check visually.
