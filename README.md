# Educational-Live-Demo · Interactive Labs

**Live page:** https://d2718281828nis.github.io/Educational-Live-Demo/ · [русская версия](https://d2718281828nis.github.io/Educational-Live-Demo/ru/)

[English](#english) · [Русский](#русский)

---

## English

A bilingual (EN/RU) hub of the browser-based labs that accompany the dissertation
**“Methods and tools for studying extreme events of complex systems based on graph neural networks”**
(Denis A. Andrikov).

The labs demonstrate the **“when — where”** method on synthetic data: extreme value theory (POT/GPD) estimates
*when* an observation became extreme, a dependence graph is a testable hypothesis of how the event spreads, and a
graph model ranks the nodes by the probability of being *where* it started. Everything runs in the browser, with no
installation.

### Labs

| Lab | What you can do | Dissertation | Language |
|---|---|---|---|
| [Graph-EVT: interactive guide](https://d2718281828nis.github.io/EVT-educational-demo/index) | additive Hurst signal, 1-D vs n-D, POT/GPD alarm, source ranking, graph trace and edge-value experiment, agent consilium | §§ 2.5, 3.8, 3.13, 4.3, 4.8, 5.2–5.5 (Figs. 1, 9–10, 13–15); Positions 1–3 | EN · RU |
| [Kuramoto propagation explorer](https://d2718281828nis.github.io/EVT-educational-demo/kuramoto/) | tune 12 coupled Kuramoto oscillators and watch a Hurst-coloured burst spread from `channel_00` | § 2.9, § 3.8 (Figs. 9–10); Position 1, positive control | EN |
| [Reservoir computing explainer](https://d2718281828nis.github.io/ML-Reservoir_Computing/) ([RU](https://d2718281828nis.github.io/ML-Reservoir_Computing/ru/)) | feed-forward network vs echo state network and NG-RC, trained in the browser; link to control theory | not in the text (auxiliary educational repository R11) | EN · RU |
| Catalog: [ai-is-out-there.github.io/#library](https://ai-is-out-there.github.io/#library) | all labs, including those outside the dissertation | — | — |

The page follows the dissertation in its specialty 2.3.5 version (“Mathematical and software support of computing
systems, complexes and computer networks”, v35). Section 1 states the scientific problem and the three Positions put forward
for defence: (1) software for detecting extreme states of a complex system without labels — one pipeline tuned on the
object’s own background, the feature space chosen before training by testable criteria, unsupervised outlier detectors and
an EVT threshold with a persistence rule; (2) the architecture of a transparent-AI software system on the “objects – events”
graph — stores, vertex-code dictionary, “Teragraph”, a parameterised graph builder, the edges’ contribution checked
separately; (3) the interaction model of a multi-agent LLM decision-support system — REST API, a consilium of agents with
separate RAG bases, Markdown/JSON, numbers computed before the agent layer and checked against the tools. A diagram shows how
the three fit into one software system; the page now has interactive demonstrations for all three Positions. Sections 4–5
show how to trace a graph decision and test the edge contribution, and how the agent layer can support—but cannot silently
change—the numerical result. Source localization (“where”), the identifiability
theorem and the arrival-time estimate are auxiliary results of 2.3.5 (Theorem 6.1, Statements 6.1–6.2, § 6.5, Appendix Б):
not published and not put forward for defence; the synthetic example is a positive control for Position 1. Then follow a
short visual review of the “when — where” task, the methods M1–M9 and the harness H0–H10 (section 2) and a worked
synthetic example (section 3).

**Σ Math & harness** (`#math`, right after section 2): one card per method M1–M9, the POT/GPD threshold H1, the key
quantities (Jaccard J, w(E) vs w_rnd, homophily, single-feature AUROC) and the harness H0–H10. Each card gives the
formula (KaTeX, vendored in `vendor/katex/`, no CDN), what it is / symbols / meaning / cost / limitation, a figure, a lab
with sliders and checkboxes and a live formula with the current values, the values from the source text with repository
tags, and a takeaway that changes colour with the result. The harness card has a clickable pipeline diagram, a
“break a rule” toy run that shows which handler catches each fault, a MAD-vs-std demo (H0), a manifest fingerprint (H10)
and the implementation matrix by repository. Numbers follow `docs/methods_and_harness.md`; lab values are toy examples.

**One sensor, five nodes** (section 3 of the page): from a single observed series to the answer “when — where”.
A Hurst-coloured burst of duration *D* starts at one of nodes A–D and reaches every node along the fastest path of the
graph (delay τ and gain w per edge). Each node has its own rhythm (characteristic frequency); the sensor at E records
their sum — the additive input of the guide (periodic + stochastic + fractal). By Theorem 6.1 one channel cannot tell
the source (O = {E} leaves all 10 node pairs unresolved), so the harness runs in two stages: **1-D EVT** (H7, H0, H1)
decides that an extreme event happened; a **structural analysis** of the background finds the nodes (spectral peaks
named through the object dictionary), the edges (structural graph) and an **n-D series** (Morlet envelopes, one per
node), after which the identifiability gate is re-checked; the **n-D path of Graph-EVT-agent** (`detect`,
`build_baseline_graph`, `rank_source`, ported from the guide) answers when and where, next to an arrival-time estimate
(statement 6.1). The page compares this with the 3σ rule on the raw series and per channel, verifies it by Monte Carlo
with Wilson intervals, three graph hypotheses (Δ_G) and a specification grid, and ends with a number check and a manifest.
With the defaults (20 seeds × 4 sources): true source in 77 of 80 runs, Wilson [0.90; 0.99], onset error median
+16 samples, no alarm in 20 event-free series; the 3σ rule alarms in 16 of 20 event-free series and on the raw series can
only point at the sensor; structural, functional and empty graphs give the same answer (Δ_G ≈ 0).
Interactive extras: a frequency slider per node with each node’s own signal around the event, fixed axes in the input
step, and an ARL₀ figure for the kσ rule (α ≈ 0.0027 at 3σ → ARL₀ ≈ 370; with r exceedances in a row ARL₀ = μ_r(α)),
whose k and r also drive the 3σ baseline.
The functional graph is learned from a separate identification record (length and excitation are parameters) by one of six
methods with parameters: ar, corr, partial, xcorr, prewhitened xcorr, conditional Granger. Pairwise measures stay near
J ≈ 0.6 even without noise; conditional Granger recovers the structure (J ≈ 0.94 on average with the defaults).

### Role in the dissertation

Repository R5, type **Direct** (specialty 2.3.5, v35; `disser-text/artifacts/2-3-5/repos.md`).

| | |
|---|---|
| Position | **Positions 1–3** — unlabeled event detection; transparent graph architecture; multi-agent decision support (passport 2.3.5, item 4) |
| Supports | Position 1: core rows 1.9, 1.10 and 1.20; reliability rows D7–D8. Position 2: traced object–event decisions and an isolated same-model graph/empty-graph comparison; the dissertation reports no confirmed edge contribution in 28 real-system checks. Position 3: demonstrates the frozen numerical result, bounded summary, number check and preserved classifier/agent disagreement; it does not claim measured agreement with clinicians. |
| Where | §§ 3.8, 4.2–4.8, 5.1–5.5; sections 4 and 5 of the page explain the examples and the limits of each claim |
| Code | `js/onedim-core.js`, `js/p2-core.js`, `js/p3-core.js` and their page renderers; Python-reference fixtures and checks in `tests/` |

The page is also the basis for an act of implementation in the educational process.

### Checking the numerical results and interactive protocols

The page's Position 1 results are recomputed in Node by the same functions the page calls (`mcJobs`, `mcAdd`,
`specGrid` in `js/onedim-core.js`). Position 2 datasets are compared with Python-generated reference values, and
Position 3's number-checking, verdict and fault scenarios are checked against reference cases. CI runs all checks in
`.github/workflows/port-check.yml`:

```bash
node tests/port_check.js           # JS graph methods = Graph-EVT-agent build_graph (Python) on a fixed input
node tests/experiments.js --check  # Monte Carlo 20 seeds × 4 sources + spec grid → results/onedim_summary.json
node tests/background_sweep.js --check  # the same runs for background ends T_b = 300…950 → results/onedim_background_sweep.json
node tests/p2_check.js             # Position 2 node types/K-hop trace and graph scores across four datasets
node tests/p3_check.js             # Position 3 number checks, verdict parsing and agent fault scenarios
node tests/p3_ui_check.js          # Position 3 UI helpers: draft diffs, permalink state, frozen-write probe
node tests/p3_agent_check.js       # Position 3 agents: replayed calls, 0 tokens, y unchanged, faults flagged; planner stops, tool matrix
node tests/math_check.js           # Σ Math & harness: pure functions of js/math-core.js (ARL₀, POT, Nadeau–Bengio, Wilson, …)
node tests/literature_check.js     # 373 sources, citation direction, metadata and ordinary/hyperbolic layouts
npm ci && npx playwright install chromium --no-shell
npm run test:literature            # static checks + real Chromium UI, subpaths, mobile, EN/RU and themes
npm run test:math                  # math_check + Chromium: KaTeX without errors, M1 slider, EN/RU decimals, 360 px
```

| Number in the dissertation | Key in `results/onedim_summary.json` | Expected (`tests/fixtures/onedim_expected.json`) |
|---|---|---|
| true source with structural / functional / empty graph (row 1.20) | `methods.chain_*_graph.top1` | 77 / 77 / 78 of 80 |
| alarms in event-free series: method vs 3σ rule (row 1.9) | `event_free_series_with_alarm` | 0 vs 16 of 20 |
| right answer across (q, γ, r) specifications (row 1.10) | `spec_grid` | 8 of 8 |

The surrogate test of the graph methods is left out of the port check on purpose: the page's `mulberry32` and numpy's
generator differ. `tests/make_graph_reference.py` regenerates the Python reference from a local Graph-EVT-agent.

### Related repositories

| Repository | Commit | Role |
|---|---|---|
| [Graph-EVT-agent](https://github.com/D2718281828nis/Graph-EVT-agent) | `244474c` | library: EVT detection (“when”), graph building and source ranking (“where”); the page ports its `detect`, `build_baseline_graph`, `rank_source` and graph methods |
| [EVT-educational-demo](https://github.com/D2718281828nis/EVT-educational-demo) | `2cc7071` | synthetic benchmarks with a known moment and source; hosts the guide and the Kuramoto explorer |
| [Extreme-Value-Theory-New-Approach](https://github.com/D2718281828nis/Extreme-Value-Theory-New-Approach) | `ff25c0f` | code and reference results of the three examples of chapter 6 (synced with the dissertation core on every key; check rerun 2026-11-29); also an additional ECG example (INCART) that is not part of the dissertation text |
| [ML-Reservoir_Computing](https://github.com/D2718281828nis/ML-Reservoir_Computing) | — | echo state networks (auxiliary educational repository R11, not in the dissertation text); hosts the reservoir explainer |

### Repository layout

```
index.html        bilingual page (EN/RU switch, ?lang=en|ru)
ru/index.html     Russian entry point → ../?lang=ru
css/site.css      styles, light and dark themes
js/site.js        language/theme switches and the Kuramoto card thumbnail
js/onedim-core.js numerics of section 3 (generator, 1-D EVT, structural analysis, n-D Graph-EVT-agent port); runs in Node too
js/p2-core.js     numerics of section 4 (objects–events graph trace and edge-value examples); runs in Node too
js/p3-core.js     rules of section 5 (number checks, verdicts and stub consilium); runs in Node too
js/p3-agent-core.js agent emulator of section 5: the consilium as a step trace of complete(system, user) calls; runs in Node too
js/p3-agent.js    section 5.1–5.2: agent-loop explainer, interactive pipeline and step-by-step emulator
js/p3-arch.js     section 5.4: one agentic architecture — agent passports, the planner agent's plan → act → observe loop, tool matrix
js/conclusion.js  section 6: conclusion — who computes what, with live values from sections 3 and 5
js/math-core.js   pure functions of the Σ Math & harness section (M1–M9, H1, key quantities); runs in Node too
js/math.js        Σ Math & harness: KaTeX formulas, labs, harness diagram (UI only, lazy per card)
vendor/katex/     KaTeX 0.16 (MIT), served locally; no CDN
docs/methods_and_harness.md source text of the methods and the harness (values quoted by the section)
js/literature-core.js deterministic five-level hierarchy/radial/hyperbolic layouts, recursive citation chains, age-based article distances, filters, Möbius transform and geodesics
js/literature.js    Canvas visualisers, shared controls, keyboard access and lazy paged source details
scripts/export_literature_graph.py validates the prepared graph and exports the two static JSON files (stdlib only)
data/literature-graph.json 390 nodes (four tasks and nine methods), 1,987 hierarchy/citation edges and short source metadata
data/literature-details.json full abstracts and 33,686 references, fetched only on source selection
data/p2_datasets.json synthetic datasets for the Position 2 interactive lab
js/p2-data.js     the same datasets as a script, so section 4.2 works from file:// (node tests/build_p2_data.js)
tests/port_check.js           checks the JS graph methods against Graph-EVT-agent (Python): node tests/port_check.js
tests/p2_check.js             checks Position 2 node types/K-hop trace and values against Python references
tests/p3_check.js             checks Position 3 rules and fault scenarios
tests/p3_ui_check.js          checks Position 3 UI helpers (draft diffs, permalink state)
tests/p3_agent_check.js       checks the Position 3 agent emulator trace
tests/math_check.js           checks js/math-core.js against closed forms and the source values
tests/math_browser_check.js   checks the Σ Math & harness section end to end in Chromium
tests/literature_check.js     checks literature schema, metadata, citation direction and layouts
tests/literature_browser_check.js checks the literature UI end to end in Chromium
tests/make_graph_reference.py regenerates tests/fixtures/graph_methods_reference.json from Graph-EVT-agent
tests/make_p2_reference.py    regenerates the Position 2 reference values
tests/make_p3_reference.py    regenerates the Position 3 reference cases
tests/experiments.js          reruns the page's Monte Carlo (seeds 1001–1020 × 4 sources) and spec grid: node tests/experiments.js --check → results/onedim_summary.json
tests/fixtures/               Python reference of the graph methods; numbers the dissertation quotes (onedim_expected.json)
results/onedim_summary.json   output of tests/experiments.js
tests/background_sweep.js     section 3 with the background end T_b moved away from t* (early alarms, source, 3σ); T_b = 900 must give the quoted numbers
results/onedim_background_sweep.json  output of tests/background_sweep.js
js/onedim.js      section 3: charts and controls
.github/workflows/pages.yml       deploys the site to GitHub Pages (manual run can publish another branch; writes version.json)
.github/workflows/port-check.yml  runs all reference, experiment and interactive-protocol checks
.github/workflows/literature-check.yml runs literature data and Chromium UI checks
.github/workflows/math-check.yml       runs the Σ Math & harness checks in Chromium
```

Run locally: `python3 -m http.server` in the repository root, then open http://localhost:8000/.

Numerical lab data are synthetic; the literature section uses the prepared Zotero bibliography metadata. The labs illustrate the method and are not intended for engineering, financial or clinical decisions.

---

## Русский

Двуязычная (RU/EN) витрина браузерных лабораторий, сопровождающих диссертацию
**«Методы и средства исследования экстремальных событий сложных систем на основе графовых нейронных сетей»**
(Андриков Денис Анатольевич).

Лаборатории показывают метод **«когда — где»** на синтетических данных: теория экстремальных значений (POT/GPD)
оценивает, *когда* наблюдение стало экстремальным, граф зависимостей служит проверяемой гипотезой о путях
распространения события, а графовая модель ранжирует узлы по вероятности быть тем местом, *где* оно началось.
Всё работает в браузере без установки.

### Лаборатории

| Лаборатория | Что можно сделать | В диссертации | Язык |
|---|---|---|---|
| [Graph-EVT: руководство](https://d2718281828nis.github.io/EVT-educational-demo/index?lang=ru) | аддитивный сигнал по Хёрсту, 1-D и n-D, тревога POT/GPD, ранжирование источника, трассировка графа и проверка ценности рёбер, консилиум агентов | §§ 2.5, 3.8, 3.13, 4.3, 4.8, 5.2–5.5 (рис. 1, 9–10, 13–15); Положения 1–3 | RU · EN |
| [Обозреватель Курамото](https://d2718281828nis.github.io/EVT-educational-demo/kuramoto/) | 12 связанных осцилляторов Курамото и распространение всплеска из `channel_00` | § 2.9, § 3.8 (рис. 9–10); Положение 1, положительный контроль | EN |
| [Резервуарные вычисления](https://d2718281828nis.github.io/ML-Reservoir_Computing/ru/) | сеть прямого распространения против сети эхо-состояний и NG-RC, обучение в браузере; связь с ТАУ | в текст не вошёл (вспомогательный образовательный репозиторий R11) | RU · EN |
| Каталог: [ai-is-out-there.github.io/#library](https://ai-is-out-there.github.io/#library) | все лаборатории, включая не относящиеся к диссертации | — | — |

Страница следует диссертации в версии по специальности 2.3.5 («Математическое и программное обеспечение вычислительных
систем, комплексов и компьютерных сетей», v35). Раздел 1 — научная проблема и три Положения, выносимые на защиту:
(1) алгоритмическое и программное обеспечение выявления экстремальных состояний сложной системы без разметки — единый
конвейер, настроенный по фону самого объекта, выбор признакового пространства до обучения по проверяемым критериям,
алгоритмы обнаружения выбросов без учителя и порог ТЭЗ с правилом устойчивости; (2) архитектура программной системы
прозрачного ИИ на графовой модели «объекты – события» — хранилища, словарь кодов вершин, «Тераграф», параметризуемый
построитель графа, отдельная проверка вклада рёбер; (3) модель взаимодействия программных компонентов мультиагентной СППР
на основе LLM — REST API, консилиум агентов с раздельными базами RAG, Markdown/JSON, числа считаются до агентного слоя и
сверяются с инструментами. Схема показывает, как три Положения складываются в одну программную систему; страница теперь
интерактивно показывает все три Положения. Разделы 4–5 поясняют трассировку решения графовой сети и проверку вклада
рёбер, а также поддержку принятия решения агентным слоем, который не может незаметно изменить численный результат.
Локализация источника («где»), теорема идентифицируемости и оценка по временам прихода —
вспомогательные результаты версии 2.3.5 (теорема 6.1, утверждения 6.1–6.2, § 6.5, приложение Б): не опубликованы и на
защиту не выносятся; синтетический пример служит положительным контролем Положения 1. Далее — короткий наглядный обзор
задачи «когда — где», методов М1–М9 и средств H0–H10 (раздел 2) и разобранный синтетический пример (раздел 3).

**Σ Математика и средства** (`#math`, сразу после раздела 2): по карточке на каждый метод М1–М9, порог POT/GPD (H1),
ключевые величины (Жаккар J, w(E) против w_rnd, гомофилия, однопризнаковый AUROC) и средства H0–H10. В карточке —
формула (KaTeX из `vendor/katex/`, без CDN), что это / обозначения / смысл / цена / ограничение, рисунок, лаборатория со
слайдерами и флажками и живой формулой с текущими значениями, значения из исходного текста с метками репозиториев и вывод,
меняющий цвет по результату. В карточке средств — кликабельная схема конвейера, игрушечный прогон «нарушить правило»
(какой обработчик ловит какую ошибку), демонстрация MAD против std (H0), отпечаток manifest (H10) и матрица реализации по
репозиториям. Числа взяты из `docs/methods_and_harness.md`; значения в лабораториях — игрушечные примеры.

**Один датчик, пять узлов** (раздел 3 страницы): от одного наблюдаемого ряда к ответу «когда — где». Всплеск по Хёрсту
длительностью *D* зарождается в одном из узлов A–D и приходит в каждый узел по самому быстрому пути графа (на ребре
задержка τ и коэффициент w). У каждого узла свой ритм (характерная частота); датчик в E записывает их сумму — аддитивный
вход руководства (периодика + стохастика + фрактал). По теореме 6.1 один канал не различает источник (при O = {E} не
разрешена ни одна из 10 пар узлов), поэтому конвейер работает в два этапа: **одномерная EVT** (H7, H0, H1) устанавливает,
что произошло экстремальное событие; **структурный анализ** фона находит узлы (спектральные пики, названные по словарю
объекта), рёбра (структурный граф) и **многомерный ряд** (огибающие Морле, по одной на узел), после чего ворота
идентифицируемости проверяются заново; **n-D-ветвь Graph-EVT-agent** (`detect`, `build_baseline_graph`, `rank_source`,
перенесены из руководства) отвечает, когда и где, рядом с оценкой по временам прихода (утверждение 6.1). Страница
сравнивает это с правилом 3σ по сырому ряду и по каналам, проверяет методом Монте-Карло с интервалами Уилсона, тремя
гипотезами графа (Δ_G) и сеткой спецификаций и завершается сверкой чисел и manifest. При настройках по умолчанию
(20 затравок × 4 источника): истинный источник найден в 77 из 80 опытов, Уилсон [0,90; 0,99], медиана ошибки начала
+16 отсчётов, ни одной тревоги в 20 рядах без события; правило 3σ даёт тревогу в 16 из 20 рядов без события и по сырому
ряду указывает только на датчик; структурный, функциональный и пустой графы дают один ответ (Δ_G ≈ 0).
Интерактивные дополнения: слайдер частоты каждого узла с собственным сигналом узла около события, фиксированные оси
на шаге входа и рисунок ARL₀ для правила kσ (при 3σ α ≈ 0,0027 → ARL₀ ≈ 370; при r превышениях подряд ARL₀ = μ_r(α));
его k и r управляют и базовым правилом 3σ.
Функциональный граф оценивается по отдельной идентификационной записи (длина и возбуждение — параметры) одним из шести
методов с параметрами: ar, corr, partial, xcorr, выбеленный xcorr, условная причинность по Грейнджеру. Попарные меры
остаются около J ≈ 0,6 даже без шума; условная причинность по Грейнджеру восстанавливает структуру (в среднем J ≈ 0,94
при настройках по умолчанию).

### Место в диссертации

Репозиторий R5, тип **прямой** (специальность 2.3.5, v35; `disser-text/artifacts/2-3-5/repos.md`).

| | |
|---|---|
| Положение | **Положения 1–3** — выявление событий без разметки; прозрачная архитектура на графе; многоагентная поддержка решений (паспорт 2.3.5, п. 4) |
| Что подтверждает | Положение 1: строки ядра 1.9, 1.10 и 1.20; достоверность Д7–Д8. Положение 2: трассировку решений на графе «объекты – события» и отдельное сравнение той же модели с графом и пустым графом; в диссертации на реальных системах вклад рёбер не подтверждён в 28 проверках. Положение 3: неизменность замороженного численного результата, ограниченную сводку, сверку чисел и сохранение расхождения вердиктов; согласие с врачами-экспертами не заявляется как измеренный результат. |
| Где | §§ 3.8, 4.2–4.8, 5.1–5.5; разделы страницы 4 и 5 объясняют примеры и ограничения выводов |
| Код | `js/onedim-core.js`, `js/p2-core.js`, `js/p3-core.js` и отрисовщики страницы; эталоны и тесты в `tests/` |

Страница также служит основанием для акта внедрения в учебный процесс.

### Проверка численных результатов и интерактивных протоколов

Результаты Положения 1 пересчитываются в Node теми же функциями, что вызывает страница (`mcJobs`, `mcAdd`, `specGrid`
в `js/onedim-core.js`). Данные Положения 2 сверяются с эталонными значениями, созданными в Python; сверка чисел,
разбор вердикта и сценарии ошибок Положения 3 проверяются по эталонным случаям. CI запускает все проверки
из `.github/workflows/port-check.yml`:

```bash
node tests/port_check.js           # графовые методы JS = build_graph Graph-EVT-agent (Python) на фиксированном входе
node tests/experiments.js --check  # Монте-Карло 20 затравок × 4 источника + сетка спецификаций → results/onedim_summary.json
node tests/background_sweep.js --check  # те же прогоны при конце фона T_b = 300…950 → results/onedim_background_sweep.json
node tests/p2_check.js             # типы вершин, трасса K шагов и значения Положения 2 на четырёх наборах
node tests/p3_check.js             # проверка чисел, разбор вердикта и сценарии ошибок агентов Положения 3
node tests/p3_ui_check.js          # помощники интерфейса Положения 3: различия черновиков, permalink состояния
node tests/p3_agent_check.js       # агенты Положения 3: воспроизведённые вызовы, 0 токенов, y неизменен, ошибки помечены; остановки планировщика, матрица инструментов
node tests/math_check.js           # Σ Математика и средства: функции js/math-core.js (ARL₀, POT, Надо–Бенжио, Уилсон, …)
node tests/literature_check.js     # 373 источников, направления цитирований, метаданные и обычные/гиперболические раскладки
npm ci && npx playwright install chromium --no-shell
npm run test:literature            # статические проверки + Chromium UI, относительные пути, mobile, EN/RU и темы
npm run test:math                  # math_check + Chromium: KaTeX без ошибок, слайдер М1, десятичные EN/RU, 360 px
```

| Число в диссертации | Ключ в `results/onedim_summary.json` | Ожидается (`tests/fixtures/onedim_expected.json`) |
|---|---|---|
| верный источник при структурном / функциональном / пустом графе (строка 1.20) | `methods.chain_*_graph.top1` | 77 / 77 / 78 из 80 |
| тревоги в рядах без события: метод против правила 3σ (строка 1.9) | `event_free_series_with_alarm` | 0 против 16 из 20 |
| верный ответ при спецификациях (q, γ, r) (строка 1.10) | `spec_grid` | 8 из 8 |

Суррогатный тест графовых методов в проверку переноса не входит намеренно: генератор страницы `mulberry32` и генератор
numpy различаются. `tests/make_graph_reference.py` заново строит эталон Python по локальной копии Graph-EVT-agent.

### Связанные репозитории

| Репозиторий | Коммит | Роль |
|---|---|---|
| [Graph-EVT-agent](https://github.com/D2718281828nis/Graph-EVT-agent) | `244474c` | библиотека: детекция по ТЭЗ («когда»), построение графа и ранжирование источника («где»); страница переносит её `detect`, `build_baseline_graph`, `rank_source` и графовые методы |
| [EVT-educational-demo](https://github.com/D2718281828nis/EVT-educational-demo) | `2cc7071` | синтетические эталоны с известными моментом и источником; на нём размещены руководство и обозреватель Курамото |
| [Extreme-Value-Theory-New-Approach](https://github.com/D2718281828nis/Extreme-Value-Theory-New-Approach) | `ff25c0f` | код и эталонные результаты трёх примеров главы 6 (совпадают с ядром диссертации по всем ключам; проверка повторена 29.11.2026); также дополнительный пример ЭКГ (INCART), в текст диссертации не входящий |
| [ML-Reservoir_Computing](https://github.com/D2718281828nis/ML-Reservoir_Computing) | — | эхо-сети (вспомогательный образовательный репозиторий R11, в текст диссертации не вошёл); на нём размещён разбор резервуарных вычислений |

### Состав репозитория

```
index.html        двуязычная страница (переключатель EN/RU, ?lang=en|ru)
ru/index.html     русская точка входа → ../?lang=ru
css/site.css      стили, светлая и тёмная темы
js/site.js        переключатели языка и темы, миниатюра карточки Курамото
js/onedim-core.js вычисления раздела 3 (генератор, 1-D EVT, структурный анализ, перенос n-D Graph-EVT-agent); работает и в Node
js/p2-core.js     вычисления раздела 4 (трассировка графа «объекты – события» и ценность рёбер); работает и в Node
js/p3-core.js     правила раздела 5 (проверка чисел, вердикты и консилиум-заглушка); работает и в Node
js/p3-ui-core.js  вспомогательные функции раздела 5 (разбор отличий черновиков, permalink состояния); работает и в Node
js/p3-agent-core.js эмулятор агентов раздела 5: консилиум как трасса вызовов complete(system, user); работает и в Node
js/p3-agent.js    раздел 5.1–5.2: схема цикла агента, интерактивный конвейер и пошаговый эмулятор
js/p3-arch.js     раздел 5.4: одна агентная архитектура — паспорта агентов, цикл агента-планировщика, матрица инструментов
js/conclusion.js  раздел 6: заключение — кто что вычисляет, с текущими значениями разделов 3 и 5
js/math-core.js   чистые функции раздела «Σ Математика и средства» (М1–М9, H1, ключевые величины); работает и в Node
js/math.js        «Σ Математика и средства»: формулы KaTeX, лаборатории, схема средств (только интерфейс, ленивая инициализация)
vendor/katex/     KaTeX 0.16 (MIT), раздаётся локально, без CDN
docs/methods_and_harness.md исходный текст методов и средств (значения, которые цитирует раздел)
js/literature-core.js детерминированные пятиуровневые иерархические/радиальные/гиперболические раскладки, рекурсивные цепочки цитирований, расстояния статей по возрасту, фильтры, преобразование Мёбиуса и геодезические
js/literature.js    Canvas-визуализаторы, общие фильтры, клавиатура и ленивая постраничная карточка источника
scripts/export_literature_graph.py проверка подготовленного графа и экспорт двух статических JSON (только stdlib)
data/literature-graph.json 390 узлов (четыре задачи и девять методов), 1987 иерархических/citation-рёбер и краткие метаданные источников
data/literature-details.json полные аннотации и 33 686 ссылок, загружаются только при выборе источника
data/p2_datasets.json синтетические данные для интерактивного опыта Положения 2
js/p2-data.js     те же данные в виде скрипта, чтобы раздел 4.2 работал из file:// (node tests/build_p2_data.js)
js/onedim.js      раздел 3: графики и элементы управления
tests/port_check.js           сверка графовых методов JS с Graph-EVT-agent (Python)
tests/p2_check.js             проверка типов вершин, трассы K шагов и значений Положения 2
tests/p3_check.js             проверка правил и сценариев ошибок Положения 3
tests/p3_ui_check.js          проверка помощников интерфейса Положения 3 (различия черновиков, permalink)
tests/p3_agent_check.js       проверка трассы эмулятора агентов Положения 3
tests/math_check.js           проверка js/math-core.js по замкнутым формулам и значениям источника
tests/math_browser_check.js   сквозная проверка раздела «Σ Математика и средства» в Chromium
tests/literature_check.js     проверка схемы, метаданных, цитат и раскладок графа литературы
tests/literature_browser_check.js end-to-end проверки нового раздела в Chromium
tests/make_graph_reference.py заново строит tests/fixtures/graph_methods_reference.json по Graph-EVT-agent
tests/make_p2_reference.py    заново строит эталонные значения Положения 2
tests/make_p3_reference.py    заново строит эталонные случаи Положения 3
tests/experiments.js          Монте-Карло и сетка спецификаций страницы → results/onedim_summary.json
tests/background_sweep.js     раздел 3 при конце фона T_b раньше t* (ранние тревоги, источник, 3σ) → results/onedim_background_sweep.json
tests/fixtures/               эталон графовых методов Python; числа, которые приводит диссертация (onedim_expected.json)
.github/workflows/pages.yml       публикация на GitHub Pages (ручной запуск может опубликовать другую ветку; пишет version.json)
.github/workflows/port-check.yml  запуск эталонных проверок, экспериментов и интерактивных протоколов
.github/workflows/literature-check.yml проверки данных и браузерные сценарии графа литературы
.github/workflows/math-check.yml       браузерные проверки раздела «Σ Математика и средства»
```

Локальный запуск: `python3 -m http.server` в корне репозитория, затем откройте http://localhost:8000/.

Численные данные лабораторий синтетические; раздел литературы использует подготовленные библиографические метаданные Zotero. Лаборатории иллюстрируют метод и не предназначены для инженерных, финансовых или клинических решений.

---

MIT License · © 2026 Denis A. Andrikov · ORCID [0000-0003-0359-0897](https://orcid.org/0000-0003-0359-0897)
