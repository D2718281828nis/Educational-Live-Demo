// js/math-core.js must reproduce the formulas and reference values of docs/methods_and_harness.md.
// Run: node tests/math_check.js
"use strict";
var path = require("path");
var M = require(path.join(__dirname, "..", "js", "math-core.js"));
var O = require(path.join(__dirname, "..", "js", "onedim-core.js"));

var failures = 0, total = 0;
function report(ok, label, got, want) {
  total++; if (!ok) failures++;
  console.log((ok ? "ok   " : "FAIL ") + label + (ok ? "" : "  got " + JSON.stringify(got) + " want " + JSON.stringify(want)));
}
function near(a, b, tol) { return Math.abs(a - b) <= tol; }
function rel(a, b, tol) { return Math.abs(a - b) <= tol * Math.abs(b); }

// ------------------------------------------------------------ M1
report(rel(M.mu(0.001, 3), 1001001000, 1e-12), "M1  mu(0.001, 3) = 1 001 001 000", M.mu(0.001, 3), 1001001000);
report(rel(M.arl0(0.999, 3), 1001001000, 1e-12), "M1  ARL0(gamma 0.999, r 3)", M.arl0(0.999, 3), 1001001000);
[1, 2, 3, 4, 6].forEach(function (r) {
  report(rel(M.muClosed(0.3, r), M.mu(0.3, r), 1e-12), "M1  closed form = sum, r = " + r, M.muClosed(0.3, r), M.mu(0.3, r));
  report(M.arl0(0.99, r) >= M.arlBound(0.99, r), "M1  ARL0 >= (1 - gamma)^-r, r = " + r, M.arl0(0.99, r), M.arlBound(0.99, r));
});
[[0.5, [1, 4, 11]], [0.8, [0.25, 0.8125, 1.765625]]].forEach(function (c) {
  c[1].forEach(function (want, i) {
    var got = M.onsetBias(c[0], i + 1);
    report(near(got, want, 1e-12), "M1  onset bias pi1 = " + c[0] + ", r = " + (i + 1), got, want);
  });
});
report(near(M.alarmDelay(0.5, 3), 13, 1e-12), "M1  alarm delay mu_3(0.5) - 1 = 13", M.alarmDelay(0.5, 3), 13);
[[0.5, 1], [0.5, 3], [0.2, 2], [0.01, 3], [0.9, 6], [0.001, 2]].forEach(function (c) {
  var got = M.arlMarkov(c[0], c[0], c[1]), want = M.mu(c[0], c[1]);
  report(rel(got, want, 1e-9), "M1  Markov chain with p01 = p11 = " + c[0] + ", r = " + c[1] + " equals mu_r", got, want);
});
report(M.arlMarkov(0.05, 0.6, 3) < M.mu(M.markovStationary(0.05, 0.6), 3), "M1  clustered exceedances: ARL below the independent value at the same rate",
  M.arlMarkov(0.05, 0.6, 3), M.mu(M.markovStationary(0.05, 0.6), 3));
report(rel(M.arlShortBackground(1000, 3, 0.5), 1000 / Math.pow(1.5, 3), 1e-12), "M1  ln ARL - r ln(1 + delta)", M.arlShortBackground(1000, 3, 0.5), 1000 / 3.375);
var rng = O.makeRng("math-check-mc");
[[0.5, 1], [0.5, 2], [0.5, 3], [0.3, 2], [0.8, 3], [0.2, 1]].forEach(function (c) {
  var n = 4000, xs = [];
  for (var i = 0; i < n; i++) xs.push(M.simulateRunLength(c[0], c[1], rng));
  var m = M.sum(xs) / n, se = Math.sqrt(M.variance(xs) / n), want = M.mu(c[0], c[1]);
  report(Math.abs(m - want) <= 3 * se, "M1  Monte Carlo within 3 SE of mu_r, pi = " + c[0] + ", r = " + c[1], m, want);
});

// ------------------------------------------------------------ H1
var lim = M.potThreshold(1, 0.7, 1e-12, 0.999, 0.9), expo = 1 - 0.7 * Math.log((1 - 0.999) / (1 - 0.9));
report(near(lim, expo, 1e-9), "H1  q_EVT with xi -> 0 equals the exponential limit", lim, expo);
report(near(M.potThreshold(1, 0.7, 1e-6, 0.999, 0.9), expo, 1e-4), "H1  q_EVT continuous at xi = 0", M.potThreshold(1, 0.7, 1e-6, 0.999, 0.9), expo);
var bg = M.sampleBackground("exp", 5000, O.makeRng("pot-exp")), fit = M.potFit(bg, 0.9, 0.999), trueQ = -Math.log(0.001);
report(Math.abs(fit.threshold - trueQ) < 1.0, "H1  POT on Exp(1): q_EVT near the true 0.999-quantile 6.91", fit.threshold, trueQ);

// ------------------------------------------------------------ M2
var five = M.graphPreset("five");
report(O.doublyResolving([4], five.d).length === 10 && M.unresolvedPairs([4], five.d).length === 10,
  "M2  section 3 graph, O = {E}: 0 of 10 pairs resolved", M.unresolvedPairs([4], five.d).length, 10);
report(M.unresolvedPairs([0, 1, 2, 3, 4], five.d).length === 0 && O.doublyResolving([0, 1, 2, 3, 4], five.d).length === 0,
  "M2  O = V: all 10 pairs resolved", M.unresolvedPairs([0, 1, 2, 3, 4], five.d).length, 0);
report(M.unresolvedPairs([2], M.graphPreset("ring").d).length === 28, "M2  ring of 8, one sensor: 28 of 28 pairs unresolved", M.unresolvedPairs([2], M.graphPreset("ring").d).length, 28);
report(M.unresolvedPairs([0, 5], M.graphPreset("path").d).length === 0, "M2  path of 6 with both ends observed is doubly resolved", M.unresolvedPairs([0, 5], M.graphPreset("path").d).length, 0);
var ring = M.graphPreset("ring"), Oall = [0, 1, 2, 3, 4, 5, 6, 7];
var a0 = M.arrivalTimes(ring.d, Oall, 3, 1.5, 0, 100, O.makeRng("arr"));
report(M.rssSources(a0, ring.d, Oall, 1.5).best === 3, "M2  noiseless arrivals: argmin RSS is the true source", M.rssSources(a0, ring.d, Oall, 1.5).best, 3);
report(near(M.pairError(ring.d, Oall, 3, 4, 1, 0), 0, 0), "M2  pairwise error is 0 without noise", M.pairError(ring.d, Oall, 3, 4, 1, 0), 0);
report(near(M.piRandom(32, 8, 154), 0.026, 0.0005), "M2  pi_rnd(w 32, h 8, N_w 154) = 0.026", M.piRandom(32, 8, 154), 0.026);
report(near(M.binomTail(0, 10, 0.3), 1, 1e-12) && near(M.binomTail(10, 10, 0.5), Math.pow(0.5, 10), 1e-12), "M2  binomial tail edges", M.binomTail(10, 10, 0.5), Math.pow(0.5, 10));

// ------------------------------------------------------------ distributions
report(near(M.normalCdf(0), 0.5, 1e-7) && near(M.normalCdf(1.959964), 0.975, 1e-6), "Phi(0) = 0.5, Phi(1.96) = 0.975", M.normalCdf(1.959964), 0.975);
report(near(M.studentTcdf(2.132, 4), 0.95, 5e-4), "Student t, df 4: t = 2.132 -> 0.95", M.studentTcdf(2.132, 4), 0.95);
report(near(M.studentTcdf(1.761, 14), 0.95, 5e-4), "Student t, df 14: t = 1.761 -> 0.95", M.studentTcdf(1.761, 14), 0.95);
report(near(M.studentTcdf(0, 7), 0.5, 1e-12) && near(M.studentTcdf(-1.5, 9) + M.studentTcdf(1.5, 9), 1, 1e-12), "Student t symmetric", M.studentTcdf(0, 7), 0.5);
report(near(M.studentTcdf(1, 1), 0.75, 1e-10), "Student t, df 1 (Cauchy): t = 1 -> 0.75", M.studentTcdf(1, 1), 0.75);

// ------------------------------------------------------------ M3
report(near(M.pSeen(5, 8.3), 0.99999, 5e-6), "M3  1 - K^-(m-1), K 5, m 8.3 = 0.99999", M.pSeen(5, 8.3), 0.99999);
var d1 = M.deltaCopy(5, 3, 0.8, 0.6), d2 = M.deltaCopy(5, 3, 0.9, 0.6);
report(near(d2 / d1, 0.3 / 0.2, 1e-12) && M.deltaCopy(5, 3, 0.7, 0.7) === 0, "M3  Delta linear in (h - a0), zero at h = a0", d2 / d1, 1.5);
report(near(M.expectedRandom(5, 3, 0.9, 0.6) - 0.6, M.deltaCopy(5, 3, 0.9, 0.6), 1e-12), "M3  E R_rnd - R_new = Delta", M.expectedRandom(5, 3, 0.9, 0.6) - 0.6, M.deltaCopy(5, 3, 0.9, 0.6));
var sim = M.simulateInflation(5, 4, 0.85, 0.65, 4000, O.makeRng("infl"));
report(Math.abs(sim.diff - M.deltaCopy(5, 4, 0.85, 0.65)) < 0.02, "M3  simulated inflation matches Delta", sim.diff, M.deltaCopy(5, 4, 0.85, 0.65));

// ------------------------------------------------------------ M4
var A = [[0, 1, 0], [1, 0, 1], [0, 1, 0]], Z = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], H = [[1, 0], [0.5, 1], [1, 0]], W = [[1, -0.5], [0.3, 1]];
var mlp = H.map(function (row) { return W[0].map(function (_, c) { return Math.max(0, row[0] * W[0][c] + row[1] * W[1][c]); }); });
report(JSON.stringify(M.gcnLayer(Z, H, W)) === JSON.stringify(mlp), "M4  GCN with A = 0 is sigma(HW)", M.gcnLayer(Z, H, W), mlp);
report(JSON.stringify(M.gcnLayer(A, H, W)) !== JSON.stringify(mlp), "M4  GCN with edges differs", M.gcnLayer(A, H, W), "≠ MLP");
report(JSON.stringify(M.gcnLayer(Z, H, W)[0]) === JSON.stringify(M.gcnLayer(Z, H, W)[2]), "M4  equal features, no edges: equal outputs (local indistinguishability)", M.gcnLayer(Z, H, W)[0], M.gcnLayer(Z, H, W)[2]);
var nb = M.nadeauBengio([0.02, 0.01, 0.03, -0.01, 0.02], 1, 4);
var tWant = 0.014 / Math.sqrt((1 / 5 + 0.25) * M.variance([0.02, 0.01, 0.03, -0.01, 0.02]));
report(near(nb.t, tWant, 1e-12) && nb.df === 4 && nb.naiveP < nb.p, "M4  Nadeau-Bengio t, df = J - 1, corrected p above naive p", nb.t, tWant);
var gridYes = [[0.03, 0.031, 0.029], [0.032, 0.03, 0.031], [0.028, 0.03, 0.03], [0.031, 0.029, 0.03], [0.03, 0.03, 0.032]];
var ruleYes = M.decisionRule(gridYes, 1, 4), ruleNo = M.decisionRule([[0.05, 0.05], [-0.04, -0.04], [0.02, 0.03]], 1, 2);
report(ruleYes.confirmed && ruleYes.nb.J === 15, "M4  rule (a)-(c): consistent gain is confirmed, J = K*R = 15", ruleYes, true);
report(ruleNo.a && ruleNo.b && !ruleNo.c && !ruleNo.confirmed, "M4  rule: (a) and (b) hold, (c) does not -> not confirmed", ruleNo, "a, b, not c");
var w45 = M.wilson(4, 5);
report(w45[0].toFixed(2) === "0.38" && w45[1].toFixed(2) === "0.96", "M4  Wilson 4 of 5 -> [0.38; 0.96]", w45, [0.38, 0.96]);

// ------------------------------------------------------------ M5
[[0.7, 0.9], [0.3, 0.8], [0.5, 0.2], [0.95, 0.05]].forEach(function (c) {
  report(near(M.agreeProb(c[0], c[1]), M.agreeProbCentred(c[0], c[1]), 1e-12), "M5  both forms equal, a = " + c, M.agreeProb(c[0], c[1]), M.agreeProbCentred(c[0], c[1]));
});
report(M.agreeProb(0.5, 0.93) === 0.5 && M.agreeProb(0.17, 0.5) === 0.5, "M5  P(agree) = 1/2 when either estimate is a coin", M.agreeProb(0.5, 0.93), 0.5);
report(near(M.agreeProbDependent(0.7, 0.8, 0), M.agreeProb(0.7, 0.8), 1e-12), "M5  dependent form reduces at rho = 0", M.agreeProbDependent(0.7, 0.8, 0), M.agreeProb(0.7, 0.8));
report(M.laterality(0, 5) === -1 && M.laterality(5, 0) === 1 && M.laterality(3, 3) === 0, "M5  LI = (R - L)/(|R| + |L|)", [M.laterality(0, 5), M.laterality(5, 0)], [-1, 1]);

// ------------------------------------------------------------ graph diagnostics
report(M.jaccard([[0, 1], [1, 2]], [[2, 1], [2, 3]]) === 1 / 3 && M.jaccard([[0, 1]], [[1, 0]]) === 1 && M.jaccard([[0, 1]], [[2, 3]]) === 0, "Jaccard on hand-made edge lists", M.jaccard([[0, 1], [1, 2]], [[2, 1], [2, 3]]), 1 / 3);
report(M.withinGroup([[0, 1], [1, 2], [3, 4]], [0, 0, 1, 1, 1]) === 2 / 3, "w(E) share of edges inside a group", M.withinGroup([[0, 1], [1, 2], [3, 4]], [0, 0, 1, 1, 1]), 2 / 3);
report(near(M.wRandom([3, 3, 3]), 18 / 72, 1e-12) && near(M.wRandom([6, 6, 6]), 90 / 306, 1e-12), "w_rnd: 3 x 3 = 0.25; 3 x 6 = 0.294 (modular Kuramoto)", M.wRandom([6, 6, 6]), 0.294);
report(M.homophily([[0, 1], [1, 2]], [1, 1, 0]) === 0.5, "h(E) label agreement on edges", M.homophily([[0, 1], [1, 2]], [1, 1, 0]), 0.5);
report(M.auroc([1, 2, 3, 4], [0, 0, 1, 1]) === 1 && M.auroc([4, 3, 2, 1], [0, 0, 1, 1]) === 0 && M.auroc([1, 1, 1, 1], [0, 1, 0, 1]) === 0.5, "AUROC perfect = 1, reversed = 0, ties = 0.5", M.auroc([1, 2, 3, 4], [0, 0, 1, 1]), 1);
var chain = M.gaussianChain(4000, 0.8, O.makeRng("chain")), Cc = M.corrMatrix(chain), Pc = M.partialCorr(Cc);
report(near(Cc[0][2], 0.64, 0.05) && Pc[0][2] < 0.05 && Pc[0][1] > 0.5, "Gaussian chain: corr(a, c) = rho^2, partial corr(a, c) = 0", [Cc[0][2], Pc[0][2]], [0.64, 0]);
var Ed = M.knnEdges(M.toyPoints("blobs", 40, O.makeRng("pts")).pts, 3), deg = function (E) { var d = {}; E.forEach(function (e) { d[e[0]] = (d[e[0]] || 0) + 1; d[e[1]] = (d[e[1]] || 0) + 1; }); return JSON.stringify(Object.keys(d).sort().map(function (k) { return [k, d[k]]; })); };
report(deg(Ed) === deg(M.rewire(Ed, O.makeRng("rw"))), "M8  degree-preserving rewiring keeps every degree", deg(M.rewire(Ed, O.makeRng("rw"))).slice(0, 40), deg(Ed).slice(0, 40));

// ------------------------------------------------------------ M7, M9
var rec = { x: [0, 0, 5, 5, 5, 0, 5, 5, 0, 0, 0, 0, 5, 5, 0] };
report(JSON.stringify(M.findEvents(rec.x, 1, 2, 3)) === JSON.stringify([2, 12]), "M7  declustering: refractory period drops the aftershock", M.findEvents(rec.x, 1, 2, 3), [2, 12]);
report(M.labelProvenance(100, 110, [0.4, 0.3, 0.2, 0.1], 25, 0.5, 0.2) === "manual" && M.labelProvenance(100, null, [0.7, 0.1, 0.1, 0.1], 25, 0.5, 0.2) === "pseudo" &&
  M.labelProvenance(100, null, [0.55, 0.4, 0.05, 0], 25, 0.5, 0.2) === "abstained", "M7  provenance: manual / pseudo / abstained", "", "");
var lm = M.localisationMetrics([1, 2, 1, 4], [0.5, 0.2, 0.6, 0.1]);
report(lm.top1 === 0.5 && near(lm.mrr, (1 + 0.5 + 1 + 0.25) / 4, 1e-12), "M7  Top-1 and MRR", lm, { top1: 0.5, mrr: 0.6875 });
report(M.robustness([true, true, false, false]) === 0.5 && M.robustness(new Array(28).fill(true)) === 1, "M9  R(c) = 2/4 and 28/28", M.robustness([true, true, false, false]), 0.5);

console.log(failures ? failures + " of " + total + " math checks failed" : "all " + total + " math checks passed");
process.exit(failures ? 1 : 0);
