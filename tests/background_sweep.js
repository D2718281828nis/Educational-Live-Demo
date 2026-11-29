// Where the background ends: the "one sensor, five nodes" pipeline with T_b moved away from the true onset t*.
// Same code as the page (js/onedim-core.js pipeline, mcJobs) and the page defaults, except o.background.
// For each T_b: 20 seeds (1001–1020) × 4 sources, and the same seed without the event for source 0.
// Per run, on [T_b, t*) — the part of the series that is not background and not yet the event:
//   early   = declustered runs of r exceedances of q_EVT by the 1-D residual z (C.countRuns), the same count as the page;
//   expect  = (t* − T_b) / ARL_0, the number M1 predicts for independent samples;
//   first   = the 1-D alarm τ_r (C.potDetect) falls before t*, so the n-D stage searches near an early alarm.
// The default T_b = 900 must reproduce tests/fixtures/onedim_expected.json (checked by tests/experiments.js).
// Run: node tests/background_sweep.js           → writes results/onedim_background_sweep.json
//      node tests/background_sweep.js --check   → also checks that T_b = 900 gives the quoted numbers (exit 1 otherwise)
"use strict";
var fs = require("fs"), path = require("path");
var C = require(path.join(__dirname, "..", "js", "onedim-core.js"));

var BACKGROUNDS = [300, 400, 500, 600, 700, 800, 900, 950];

function defaults() {                       // js/onedim.js defaults() and defaultSpec(), as in tests/experiments.js
  var o = {}; for (var k in C.DEFAULTS) o[k] = C.DEFAULTS[k];
  o.hidden = -1; o.freqs = C.FREQS.slice();
  var g = {}; for (k in C.GRAPH) g[k] = C.GRAPH[k];
  return { o: o, spec: { q: 0.95, gamma: 0.999, r: 3, sigmaK: 3, sigmaR: 1, graph: g } };
}

function sweepOne(Tb) {
  var d = defaults(), jobs = C.mcJobs(), row = { background: Tb, runs: 0, source_right: 0, empty_graph_right: 0, first_alarm_early: 0,
    early_alarms: 0, expected_early_alarms: 0, event_free: 0, event_free_with_alarm: 0, ksigma_first_alarm_early: 0 };
  d.o.background = Tb;
  jobs.forEach(function (job) {
    var q = {}; for (var k in d.o) q[k] = d.o[k];
    q.seed = job.seed; q.source = job.source;
    var x = C.pipeline(q, d.spec), on = q.onset, ev = x.ev1;
    row.runs++;
    if (x.rank && x.ids[x.rank.source] === q.source) row.source_right++;
    if (x.rankE && x.ids[x.rankE.source] === q.source) row.empty_graph_right++;
    if (ev.alarm >= 0 && ev.alarm < on) row.first_alarm_early++;
    if (x.base1.alarm >= 0 && x.base1.alarm < on) row.ksigma_first_alarm_early++;
    row.early_alarms += C.countRuns(x.rz.z, ev.threshold, ev.r, Tb, on);
    row.expected_early_alarms += (on - Tb) / ev.arl0;
    if (q.source === 0) {
      q.magnitude = 0;
      var f = C.pipeline(q, d.spec);
      row.event_free++; if (f.det.detected) row.event_free_with_alarm++;
    }
  });
  row.expected_early_alarms = +row.expected_early_alarms.toPrecision(3);
  return row;
}

var rows = BACKGROUNDS.map(sweepOne);
var out = {
  settings: "page defaults (js/onedim-core.js DEFAULTS; spec q = 0.95, γ = 0.999, r = 3, 3σ with r = 1), onset t* = " + C.DEFAULTS.onset +
    "; seeds 1001–1020 × sources 0–3 per background end T_b",
  columns: {
    source_right: "structural graph names the true source (of runs)",
    empty_graph_right: "the same ranking with the empty graph",
    first_alarm_early: "runs whose 1-D EVT alarm τ_r comes before t*",
    early_alarms: "declustered 1-D EVT alarms on [T_b, t*), summed over runs",
    expected_early_alarms: "(t* − T_b) / ARL_0 summed over runs, for independent samples (M1)",
    ksigma_first_alarm_early: "runs whose 3σ alarm on the raw series comes before t*",
    event_free_with_alarm: "event-free series (source 0 seeds, M = 0) with an n-D alarm"
  },
  rows: rows
};
fs.mkdirSync(path.join(__dirname, "..", "results"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "..", "results", "onedim_background_sweep.json"), JSON.stringify(out, null, 1) + "\n");
rows.forEach(function (r) {
  console.log("T_b = " + r.background + ": source " + r.source_right + "/" + r.runs + " (empty graph " + r.empty_graph_right + "), 1-D alarm before t* " +
    r.first_alarm_early + "/" + r.runs + ", early alarms " + r.early_alarms + " vs expected " + r.expected_early_alarms +
    ", 3σ alarm before t* " + r.ksigma_first_alarm_early + "/" + r.runs + ", event-free with alarm " + r.event_free_with_alarm + "/" + r.event_free);
});

if (process.argv.indexOf("--check") >= 0) {
  var want = require(path.join(__dirname, "fixtures", "onedim_expected.json")), def = rows.filter(function (r) { return r.background === C.DEFAULTS.background; })[0];
  var ok = def && def.source_right === want.methods.chain_structural_graph.top1 && def.empty_graph_right === want.methods.chain_empty_graph.top1 &&
    def.event_free_with_alarm === want.event_free_series_with_alarm.chain;
  console.log(ok ? "T_b = " + C.DEFAULTS.background + " reproduces tests/fixtures/onedim_expected.json" : "T_b = " + C.DEFAULTS.background + " differs from tests/fixtures/onedim_expected.json");
  process.exit(ok ? 0 : 1);
}
