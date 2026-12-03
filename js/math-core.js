// Numerics of the "Math & Harness" section: formulas of M1–M9 and H0–H10 from docs/methods_and_harness.md,
// toy generators for the demos. Pure functions, no DOM. Reuses OneDimCore (makeRng, quantile, wilson, gpdFit…).
// Browser: window.MathCore; Node: module.exports.

(function (global, factory) {
  var O = typeof module !== "undefined" && module.exports ? require("./onedim-core.js") : global.OneDimCore;
  var api = factory(O);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.MathCore = api;
})(typeof window !== "undefined" ? window : this, function (O) {
  "use strict";

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function sum(x) { var s = 0; for (var i = 0; i < x.length; i++) s += x[i]; return s; }
  function variance(x) { // sample variance (n − 1)
    var m = sum(x) / x.length, s = 0;
    for (var i = 0; i < x.length; i++) s += (x[i] - m) * (x[i] - m);
    return x.length > 1 ? s / (x.length - 1) : 0;
  }
  function solve(A, b) { // Gaussian elimination with partial pivoting; A is n×n (array of rows)
    var n = b.length, M = A.map(function (row, i) { return row.slice().concat(b[i]); });
    for (var c = 0; c < n; c++) {
      var p = c;
      for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (r = c + 1; r < n; r++) {
        var f = M[r][c] / M[c][c];
        for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    var x = new Array(n);
    for (var i = n - 1; i >= 0; i--) {
      var s = M[i][n];
      for (var j = i + 1; j < n; j++) s -= M[i][j] * x[j];
      x[i] = s / M[i][i];
    }
    return x;
  }

  // ------------------------------------------------------------ M1 (statement 2.18.1)
  /** μ_r(π) = Σ_{j=1..r} π^{−j}: mean number of observations to the end of the first run of r exceedances. */
  function mu(pi, r) { var s = 0; for (var j = 1; j <= r; j++) s += Math.pow(pi, -j); return s; }
  /** Closed form (1 − π^r) / ((1 − π) π^r); equals mu() for 0 < π < 1. */
  function muClosed(pi, r) { return (1 - Math.pow(pi, r)) / ((1 - pi) * Math.pow(pi, r)); }
  function arl0(gamma, r) { return mu(1 - gamma, r); }
  /** Lower bound ARL₀ ≥ (1 − γ)^{−r}. */
  function arlBound(gamma, r) { return Math.pow(1 - gamma, -r); }
  /** Onset bias E[t̂ − t*] = μ_r(π₁) − r = Σ (π₁^{−j} − 1), with t̂ = τ_r − r + 1. */
  function onsetBias(pi1, r) { return mu(pi1, r) - r; }
  /** Alarm delay E[τ_r − t*] = μ_r(π₁) − 1. */
  function alarmDelay(pi1, r) { return mu(pi1, r) - 1; }
  /**
   * Toy extension (not in the source): dependent exceedances as a two-state Markov chain,
   * P(B_t = 1 | B_{t−1} = 0) = p01, P(B_t = 1 | B_{t−1} = 1) = p11. States k = 0…r−1 = current run length,
   * reaching r absorbs. ARL = αᵀ(I − Q)^{−1} 1 with α = e₀. With p01 = p11 = π it equals μ_r(π).
   */
  function arlMarkov(p01, p11, r) {
    var I_Q = [], one = [];
    for (var k = 0; k < r; k++) {
      var row = new Array(r).fill(0), up = k === 0 ? p01 : p11;
      row[k] += 1;
      row[0] -= 1 - up;               // a non-exceedance resets the run
      if (k + 1 < r) row[k + 1] -= up; // an exceedance extends it (k + 1 = r absorbs)
      I_Q.push(row); one.push(1);
    }
    return solve(I_Q, one)[0];
  }
  /** Stationary exceedance probability of that chain: P(B = 1) = p01 / (1 − p11 + p01). */
  function markovStationary(p01, p11) { return p01 / (1 - p11 + p01); }
  /** Clustered exceedances (extremal index θ): ARL₀ ≈ [θ π₀ P(L ≥ r)]^{−1}. */
  function arlCluster(theta, pi0, pLr) { return 1 / (theta * pi0 * pLr); }
  /** Threshold error from a short background, π̂₀ = π₀(1 + δ): ln ARL₀(π̂₀) ≈ ln ARL₀(π₀) − r ln(1 + δ). */
  function arlShortBackground(arl, r, delta) { return Math.exp(Math.log(arl) - r * Math.log(1 + delta)); }
  /** Monte Carlo: length of the first run of r successes of probability π (counted in observations). */
  function simulateRunLength(pi, r, rng, cap) {
    cap = cap || 1e7;
    var run = 0;
    for (var t = 1; t <= cap; t++) { run = rng.uniform() < pi ? run + 1 : 0; if (run >= r) return t; }
    return cap;
  }
  function simulateRunLengthMarkov(p01, p11, r, rng, cap) {
    cap = cap || 1e7;
    var run = 0;
    for (var t = 1; t <= cap; t++) { run = rng.uniform() < (run === 0 ? p01 : p11) ? run + 1 : 0; if (run >= r) return t; }
    return cap;
  }

  // ------------------------------------------------------------ H1: POT/GPD threshold
  /** q_EVT = u + σ/ξ [((1 − γ)/(1 − q))^{−ξ} − 1]; ξ → 0: u − σ ln((1 − γ)/(1 − q)). */
  function potThreshold(u, sigma, xi, gamma, q) {
    var ratio = (1 - gamma) / (1 - q);
    if (Math.abs(xi) < 1e-9) return u - sigma * Math.log(ratio);
    return u + sigma / xi * (Math.pow(ratio, -xi) - 1);
  }
  /** Background generators for the H1 demo (seeded). */
  function sampleBackground(kind, n, rng) {
    var x = new Float64Array(n);
    for (var i = 0; i < n; i++) {
      if (kind === "student") { // Student t, ν = 3: Z / sqrt(χ²₃ / 3)
        var z = rng.normal(), c = 0;
        for (var k = 0; k < 3; k++) { var g = rng.normal(); c += g * g; }
        x[i] = z / Math.sqrt(c / 3);
      } else if (kind === "exp") x[i] = -Math.log(1 - rng.uniform());
      else if (kind === "uniform") x[i] = rng.uniform();
      else x[i] = rng.normal();
    }
    return x;
  }
  /** Excess kurtosis κ = m₄ / m₂² − 3. */
  function kurtosis(x) {
    var n = x.length, m = sum(x) / n, m2 = 0, m4 = 0;
    for (var i = 0; i < n; i++) { var d = x[i] - m; m2 += d * d; m4 += d * d * d * d; }
    m2 /= n; m4 /= n;
    return m4 / (m2 * m2) - 3;
  }
  /** Fit POT on a background sample: u = q-quantile, GPD on excesses (OneDimCore.gpdFit), q_EVT. */
  function potFit(x, q, gamma) {
    var u = O.quantile(x, q), ex = [];
    for (var i = 0; i < x.length; i++) if (x[i] > u) ex.push(x[i] - u);
    if (ex.length < 5) return { u: u, excess: ex, xi: NaN, sigma: NaN, threshold: O.quantile(x, gamma), gpd: false };
    var f = O.gpdFit(ex);
    return { u: u, excess: ex, xi: f.shape, sigma: f.scale, threshold: potThreshold(u, f.scale, f.shape, gamma, q), gpd: true };
  }
  /** GEV check by block maxima: the empirical γ^b-quantile of block maxima (b = block length) estimates the same level. */
  function blockMaximaThreshold(x, block, gamma) {
    var maxima = [];
    for (var s = 0; s + block <= x.length; s += block) {
      var m = -Infinity;
      for (var i = s; i < s + block; i++) if (x[i] > m) m = x[i];
      maxima.push(m);
    }
    if (maxima.length < 3) return { maxima: maxima, threshold: NaN };
    return { maxima: maxima, threshold: O.quantile(maxima, Math.pow(gamma, block)) };
  }

  // ------------------------------------------------------------ M2: identifiability on any small graph
  /** Unweighted shortest-path metric (BFS) for n nodes and an edge list [[i, j], …]. */
  function bfsMetric(n, edges) {
    var adj = []; for (var i = 0; i < n; i++) adj.push([]);
    edges.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    var d = [];
    for (var s = 0; s < n; s++) {
      var row = new Array(n).fill(Infinity), queue = [s]; row[s] = 0;
      for (var k = 0; k < queue.length; k++) adj[queue[k]].forEach(function (v) {
        if (row[v] === Infinity) { row[v] = row[queue[k]] + 1; queue.push(v); }
      });
      d.push(row);
    }
    return d;
  }
  /** Definition 2.18.2 on any metric d: the pairs (u, v) that O does not doubly resolve; total = n(n − 1)/2. */
  function unresolvedPairs(O_, d) {
    var n = d.length, bad = [];
    for (var u = 0; u < n; u++) for (var v = u + 1; v < n; v++) {
      var ok = false;
      for (var a = 0; a < O_.length && !ok; a++) for (var b = 0; b < O_.length && !ok; b++) {
        if (Math.abs((d[u][O_[a]] - d[u][O_[b]]) - (d[v][O_[a]] - d[v][O_[b]])) > 1e-12) ok = true;
      }
      if (!ok) bad.push([u, v]);
    }
    return bad;
  }
  /** Small graphs of the demo. "five" is the A–E graph of section 3 with delays τ (OneDimCore.metric). */
  function graphPreset(name) {
    var i, edges = [], labels = [];
    if (name === "five") {
      return { n: 5, labels: O.NODES.slice(), edges: O.EDGES.map(function (e) { return [e[0], e[1]]; }), d: O.metric(O.EDGES), weighted: true };
    }
    if (name === "ring") { for (i = 0; i < 8; i++) { edges.push([i, (i + 1) % 8]); labels.push(String(i)); } return { n: 8, labels: labels, edges: edges, d: bfsMetric(8, edges) }; }
    if (name === "path") { for (i = 0; i < 6; i++) { labels.push(String(i)); if (i) edges.push([i - 1, i]); } return { n: 6, labels: labels, edges: edges, d: bfsMetric(6, edges) }; }
    // star: centre 0 and five leaves
    labels.push("c"); for (i = 1; i <= 5; i++) { edges.push([0, i]); labels.push(String(i)); }
    return { n: 6, labels: labels, edges: edges, d: bfsMetric(6, edges) };
  }
  /** Centring projection P = I − (1/p) 1 1ᵀ applied to a vector. */
  function centre(v) { var m = sum(v) / v.length; return v.map(function (x) { return x - m; }); }
  function norm(v) { return Math.sqrt(v.reduce(function (s, x) { return s + x * x; }, 0)); }
  /** Statement 2.18.3: RSS(v) = ‖P(a − d_v / c)‖² over the observed set; ŝ = argmin. */
  function rssSources(a, d, Obs, c) {
    var rss = d.map(function (_, v) { return Math.pow(norm(centre(Obs.map(function (o, k) { return a[k] - d[v][o] / c; }))), 2); });
    var best = 0; rss.forEach(function (x, v) { if (x < rss[best]) best = v; });
    return { rss: rss, best: best };
  }
  /** P(RSS(v) < RSS(u)) = Φ(−‖P(d_u − d_v)‖ / (2cσ)) for true source u. */
  function pairError(d, Obs, u, v, c, sigma) {
    var gap = norm(centre(Obs.map(function (o) { return d[u][o] - d[v][o]; })));
    if (sigma <= 0) return gap > 0 ? 0 : 0.5;
    return normalCdf(-gap / (2 * c * sigma));
  }
  /** Arrival times a_o = t* + d(s*, o)/c + ε_o. */
  function arrivalTimes(d, Obs, s, c, sigma, tStar, rng) {
    return Obs.map(function (o) { return tStar + d[s][o] / c + sigma * rng.normal(); });
  }
  /** Statement 2.18.4 (p = 1): π_rnd ≈ ⌈w/h⌉ / N_w. */
  function piRandom(w, h, Nw) { return Math.ceil(w / h) / Nw; }
  /** One-sided binomial tail P(X ≥ k), X ~ Bin(n, p). */
  function binomTail(k, n, p) {
    if (k <= 0) return 1;
    if (k > n) return 0;
    var s = 0, logp = Math.log(p), logq = Math.log(1 - p);
    for (var j = k; j <= n; j++) s += Math.exp(lchoose(n, j) + j * logp + (n - j) * logq);
    return Math.min(1, s);
  }
  function lchoose(n, k) { return lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1); }

  // ------------------------------------------------------------ distributions
  var LANCZOS = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    var a = 0.99999999999980993, t = x + 7.5;
    for (var i = 0; i < 8; i++) a += LANCZOS[i] / (x + i + 1);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  /** Φ(x) via the Chebyshev fit of erfc (Numerical Recipes `erfcc`; fractional error < 1.2e-7). */
  function normalCdf(x) {
    var z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.5 * z);
    var erfc = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
      t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? 1 - erfc / 2 : erfc / 2;
  }
  /** Continued fraction for the incomplete beta (modified Lentz). */
  function betacf(a, b, x) {
    var TINY = 1e-300, qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < TINY) d = TINY;
    d = 1 / d;
    var h = d;
    for (var m = 1; m <= 300; m++) {
      var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      var del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  }
  /** Regularised incomplete beta I_x(a, b). */
  function ibeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  /** Student t CDF with df degrees of freedom. */
  function studentTcdf(t, df) {
    if (!isFinite(t)) return t > 0 ? 1 : 0;
    var x = df / (df + t * t), tail = 0.5 * ibeta(x, df / 2, 0.5);
    return t >= 0 ? 1 - tail : tail;
  }

  // ------------------------------------------------------------ M3 (statements 2.18.5–2.18.6)
  /** Probability that a test node of a group of size m has a group-mate in training under a random K-fold split. */
  function pSeen(K, m) { return 1 - Math.pow(K, -(m - 1)); }
  /** E R̂_rnd = p_seen R_seen + (1 − p_seen) R_new. */
  function expectedRandom(K, m, Rseen, Rnew) { var p = pSeen(K, m); return p * Rseen + (1 - p) * Rnew; }
  /** Δ = (1 − K^{−(m−1)})(h − a₀). */
  function deltaCopy(K, m, h, a0) { return pSeen(K, m) * (h - a0); }
  /**
   * Toy simulation of the mechanism: nGroups groups of size m, K folds. Under a grouped split no test node has a
   * group-mate in training → accuracy a₀. Under a random split a node with a group-mate in training is predicted
   * by copying the group label (accuracy h); otherwise by its features (accuracy a₀).
   */
  function simulateInflation(K, m, h, a0, nGroups, rng) {
    var size = Math.max(1, Math.round(m)), okR = 0, okG = 0, n = 0, seen = 0;
    for (var g = 0; g < nGroups; g++) {
      var folds = [];
      for (var i = 0; i < size; i++) folds.push(Math.floor(rng.uniform() * K));
      for (i = 0; i < size; i++) {
        var mate = false;
        for (var j = 0; j < size && !mate; j++) if (j !== i && folds[j] !== folds[i]) mate = true;
        if (mate) seen++;
        okR += rng.uniform() < (mate ? h : a0) ? 1 : 0;
        okG += rng.uniform() < a0 ? 1 : 0;
        n++;
      }
    }
    return { random: okR / n, grouped: okG / n, diff: (okR - okG) / n, pSeen: seen / n, n: n, size: size };
  }

  // ------------------------------------------------------------ M4 (statement 2.18.7, definition 2.18.3)
  /** One GCN layer σ(Â H W), Â = D^{−1/2}(A + I)D^{−1/2}; with A = 0, Â = I and the layer is σ(HW) (an MLP layer). */
  function gcnLayer(A, H, W) {
    var n = H.length, deg = [], Ahat = [];
    for (var i = 0; i < n; i++) { var s = 1; for (var j = 0; j < n; j++) s += A[i][j]; deg.push(s); }
    for (i = 0; i < n; i++) {
      Ahat.push([]);
      for (j = 0; j < n; j++) Ahat[i].push(((i === j ? 1 : 0) + A[i][j]) / Math.sqrt(deg[i] * deg[j]));
    }
    var HW = H.map(function (row) { return W[0].map(function (_, c) { return row.reduce(function (acc, v, k) { return acc + v * W[k][c]; }, 0); }); });
    return Ahat.map(function (row) {
      return HW[0].map(function (_, c) { return Math.max(0, row.reduce(function (acc, a, k) { return acc + a * HW[k][c]; }, 0)); });
    });
  }
  /** Nadeau–Bengio corrected t on J = K·R fold differences; df = J − 1; one-sided p for mean > 0. */
  function nadeauBengio(d, nTest, nTrain) {
    var J = d.length, m = sum(d) / J, s2 = variance(d);
    var t = s2 > 0 ? m / Math.sqrt((1 / J + nTest / nTrain) * s2) : (m > 0 ? Infinity : m < 0 ? -Infinity : 0);
    var naive = s2 > 0 ? m / Math.sqrt(s2 / J) : t;
    return { J: J, df: J - 1, mean: m, s2: s2, t: t, p: 1 - studentTcdf(t, J - 1), naiveT: naive, naiveP: 1 - studentTcdf(naive, J - 1) };
  }
  /**
   * Decision rule (a)–(c) on a K×R grid d[k][r] = M_kr(G) − M_kr(∅): (a) mean over seeds > 0, (b) > 0 on every
   * seed, (c) one-sided Nadeau–Bengio p < 0.05 on the K·R fold metrics. Confirmed only if all three hold.
   */
  function decisionRule(dGrid, nTest, nTrain, alpha) {
    alpha = alpha || 0.05;
    var K = dGrid.length, R = dGrid[0].length, flat = [], perSeed = [];
    for (var r = 0; r < R; r++) { var s = 0; for (var k = 0; k < K; k++) { s += dGrid[k][r]; } perSeed.push(s / K); }
    dGrid.forEach(function (row) { row.forEach(function (v) { flat.push(v); }); });
    var nb = nadeauBengio(flat, nTest, nTrain), meanAll = sum(perSeed) / R;
    var a = meanAll > 0, b = perSeed.every(function (v) { return v > 0; }), c = nb.p < alpha;
    return { a: a, b: b, c: c, confirmed: a && b && c, mean: meanAll, perSeed: perSeed, nb: nb };
  }
  /** Toy fold differences: d_kr = Δ̄ + fold effect_k + seed noise_kr. */
  function foldGrid(K, R, meanGain, foldSd, seedSd, rng) {
    var grid = [];
    for (var k = 0; k < K; k++) {
      var fk = foldSd * rng.normal(), row = [];
      for (var r = 0; r < R; r++) row.push(meanGain + fk + seedSd * rng.normal());
      grid.push(row);
    }
    return grid;
  }

  // ------------------------------------------------------------ M5 (statement 2.18.10) and laterality
  function agreeProb(ai, aj) { return ai * aj + (1 - ai) * (1 - aj); }
  function agreeProbCentred(ai, aj) { return 0.5 + 2 * (ai - 0.5) * (aj - 0.5); }
  /** Toy extension: correctness indicators with correlation ρ add 2ρ√(a_i(1−a_i)a_j(1−a_j)), clipped to [0, 1]. */
  function agreeProbDependent(ai, aj, rho) {
    return clamp(agreeProb(ai, aj) + 2 * rho * Math.sqrt(ai * (1 - ai) * aj * (1 - aj)), 0, 1);
  }
  /** LI = (R − L) / (|R| + |L|). */
  function laterality(R, L) { var den = Math.abs(R) + Math.abs(L); return den ? (R - L) / den : 0; }
  /** C_ij = 1[Ŝ_i = Ŝ_j] for sides Ŝ = sign LI (0 counts as its own side). */
  function agreementMatrix(sides) { return sides.map(function (a) { return sides.map(function (b) { return a === b ? 1 : 0; }); }); }

  // ------------------------------------------------------------ graph diagnostics (H2, key quantities)
  function edgeKey(e) { return e[0] < e[1] ? e[0] + "-" + e[1] : e[1] + "-" + e[0]; }
  /** J(E₁, E₂) = |E₁ ∩ E₂| / |E₁ ∪ E₂| for undirected edge lists; J = 1 when both are empty. */
  function jaccard(E1, E2) {
    var a = new Set(E1.map(edgeKey)), b = new Set(E2.map(edgeKey)), inter = 0;
    a.forEach(function (k) { if (b.has(k)) inter++; });
    var uni = a.size + b.size - inter;
    return uni ? inter / uni : 1;
  }
  /** w(E) = share of edges inside a physical group, g[i] = group of node i. */
  function withinGroup(E, g) { return E.length ? E.filter(function (e) { return g[e[0]] === g[e[1]]; }).length / E.length : NaN; }
  /** w_rnd = Σ n_g(n_g − 1) / (n(n − 1)). */
  function wRandom(sizes) { var n = sum(sizes); return sizes.reduce(function (s, k) { return s + k * (k - 1); }, 0) / (n * (n - 1)); }
  /** h(E) = share of edges with equal labels. */
  function homophily(E, y) { return E.length ? E.filter(function (e) { return y[e[0]] === y[e[1]]; }).length / E.length : NaN; }
  /** AUROC = P(score₊ > score₋) + ½ P(tie) (Mann–Whitney). */
  function auroc(scores, labels) {
    var pos = [], neg = [];
    scores.forEach(function (s, i) { (labels[i] ? pos : neg).push(s); });
    if (!pos.length || !neg.length) return NaN;
    var w = 0;
    pos.forEach(function (p) { neg.forEach(function (q) { w += p > q ? 1 : p === q ? 0.5 : 0; }); });
    return w / (pos.length * neg.length);
  }
  /** ROC points (FPR, TPR) for the descending thresholds of the scores. */
  function rocCurve(scores, labels) {
    var idx = scores.map(function (_, i) { return i; }).sort(function (a, b) { return scores[b] - scores[a]; });
    var P = labels.filter(Boolean).length, N = labels.length - P, tp = 0, fp = 0, pts = [[0, 0]];
    for (var k = 0; k < idx.length; k++) {
      if (labels[idx[k]]) tp++; else fp++;
      if (k + 1 === idx.length || scores[idx[k + 1]] !== scores[idx[k]]) pts.push([fp / N, tp / P]);
    }
    return pts;
  }
  /** Pearson correlation matrix of columns X[t][j]. */
  function corrMatrix(X) {
    var T = X.length, p = X[0].length, m = new Array(p).fill(0), C = [];
    X.forEach(function (row) { row.forEach(function (v, j) { m[j] += v / T; }); });
    for (var i = 0; i < p; i++) {
      C.push(new Array(p).fill(0));
      for (var j = 0; j < p; j++) { var s = 0; for (var t = 0; t < T; t++) s += (X[t][i] - m[i]) * (X[t][j] - m[j]); C[i][j] = s; }
    }
    for (i = 0; i < p; i++) for (j = 0; j < p; j++) if (i !== j) C[i][j] /= Math.sqrt(C[i][i] * C[j][j]);
    for (i = 0; i < p; i++) C[i][i] = 1;
    return C;
  }
  function invert(M) {
    var n = M.length, A = M.map(function (row, i) { return row.concat(row.map(function (_, j) { return i === j ? 1 : 0; })); });
    for (var c = 0; c < n; c++) {
      var p = c;
      for (var r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      var tmp = A[c]; A[c] = A[p]; A[p] = tmp;
      var piv = A[c][c];
      for (var k = 0; k < 2 * n; k++) A[c][k] /= piv;
      for (r = 0; r < n; r++) if (r !== c) { var f = A[r][c]; for (k = 0; k < 2 * n; k++) A[r][k] -= f * A[c][k]; }
    }
    return A.map(function (row) { return row.slice(n); });
  }
  /** Partial correlation |−P_ij / √(P_ii P_jj)|, P = (corr X)^{−1}. */
  function partialCorr(C) {
    var P = invert(C);
    return P.map(function (row, i) { return row.map(function (v, j) { return i === j ? 1 : Math.abs(-v / Math.sqrt(P[i][i] * P[j][j])); }); });
  }
  /** Top-k edges: the k strongest partners of every node, union (H2 `topk_edges`). */
  function topkEdges(D, k) {
    var n = D.length, set = new Set(), out = [];
    for (var i = 0; i < n; i++) {
      var order = [];
      for (var j = 0; j < n; j++) if (j !== i) order.push(j);
      order.sort(function (a, b) { return Math.abs(D[i][b]) - Math.abs(D[i][a]) || a - b; });
      order.slice(0, k).forEach(function (j) { var key = edgeKey([i, j]); if (!set.has(key)) { set.add(key); out.push(i < j ? [i, j] : [j, i]); } });
    }
    return out;
  }
  /** Toy 9-node system in 3 groups: a common group factor plus a chain inside each group; T samples. */
  function groupSeries(T, coupling, rng) {
    var X = [];
    for (var t = 0; t < T; t++) {
      var row = [];
      for (var g = 0; g < 3; g++) {
        var f = rng.normal(), prev = f;
        for (var k = 0; k < 3; k++) {
          var v = coupling * prev + Math.sqrt(1 - coupling * coupling) * rng.normal();
          row.push(v); prev = v;
        }
      }
      X.push(row);
    }
    return X;
  }
  /** Gaussian chain a − b − c: corr(a, c) = ρ², partial corr(a, c | b) = 0. */
  function gaussianChain(T, rho, rng) {
    var X = [];
    for (var t = 0; t < T; t++) {
      var a = rng.normal(), b = rho * a + Math.sqrt(1 - rho * rho) * rng.normal(), c = rho * b + Math.sqrt(1 - rho * rho) * rng.normal();
      X.push([a, b, c]);
    }
    return X;
  }
  function randomEdges(n, m, rng) {
    var all = [];
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) all.push([i, j]);
    for (var k = all.length - 1; k > 0; k--) { var r = Math.floor(rng.uniform() * (k + 1)), tmp = all[k]; all[k] = all[r]; all[r] = tmp; }
    return all.slice(0, m);
  }

  // ------------------------------------------------------------ M7: episodes and label provenance
  /** Toy long record: background noise plus nBursts bursts with known onsets and sources (4 candidate sources). */
  function burstRecord(n, nBursts, rng) {
    var x = new Float64Array(n), onsets = [], gap = Math.floor(n / (nBursts + 1));
    for (var t = 0; t < n; t++) x[t] = Math.abs(rng.normal());
    for (var b = 0; b < nBursts; b++) {
      var on = Math.floor(gap * (b + 0.6) + rng.uniform() * gap * 0.6), len = 20 + Math.floor(rng.uniform() * 30), amp = 3 + 3 * rng.uniform();
      for (t = on; t < Math.min(n, on + len); t++) x[t] += amp * Math.sin(Math.PI * (t - on) / len);
      // a small aftershock inside the refractory period (tests declustering)
      var after = on + len + 8;
      for (t = after; t < Math.min(n, after + 6); t++) x[t] += 0.7 * amp * Math.sin(Math.PI * (t - after) / 6);
      onsets.push({ t: on, source: Math.floor(rng.uniform() * 4) });
    }
    return { x: x, episodes: onsets };
  }
  /** Declustered onsets: start of a run of r exceedances; then a refractory period ρ and a wait for I_t ≤ threshold. */
  function findEvents(x, thr, r, refractory) {
    var out = [], run = 0, t = 0;
    while (t < x.length) {
      run = x[t] > thr ? run + 1 : 0;
      if (run >= r) {
        out.push(t - r + 1);
        t = t + refractory;
        while (t < x.length && x[t] > thr) t++;
        run = 0;
      }
      t++;
    }
    return out;
  }
  /** Teacher posterior over 4 sources for an episode (toy): confidence drawn per episode, true source on top with prob. conf. */
  function teacherPosterior(trueSource, rng) {
    var conf = 0.3 + 0.65 * rng.uniform(), top = rng.uniform() < 0.8 ? trueSource : (trueSource + 1 + Math.floor(rng.uniform() * 3)) % 4;
    var rest = (1 - conf), w = [rng.uniform(), rng.uniform(), rng.uniform()], ws = sum(w), P = [], k = 0;
    for (var s = 0; s < 4; s++) P.push(s === top ? conf : rest * w[k++] / ws);
    return P;
  }
  /** manual if |t_k − t_ann| ≤ τ_match; pseudo if P(1) ≥ c_min and P(1) − P(2) ≥ δ_min; else abstained. */
  function labelProvenance(tk, tAnn, P, tauMatch, cMin, dMin) {
    if (tAnn != null && Math.abs(tk - tAnn) <= tauMatch) return "manual";
    var s = P.slice().sort(function (a, b) { return b - a; });
    return s[0] >= cMin && s[0] - s[1] >= dMin ? "pseudo" : "abstained";
  }
  /** Rank of the true source under a posterior (1 = top). */
  function rankOf(P, s) { var v = P[s], r = 1; P.forEach(function (x, i) { if (i !== s && x > v) r++; }); return r; }
  function localisationMetrics(ranks, probs) {
    if (!ranks.length) return { top1: NaN, mrr: NaN, nll: NaN, n: 0 };
    return {
      top1: ranks.filter(function (r) { return r === 1; }).length / ranks.length,
      mrr: sum(ranks.map(function (r) { return 1 / r; })) / ranks.length,
      nll: -sum(probs.map(function (p) { return Math.log(Math.max(p, 1e-12)); })) / probs.length,
      n: ranks.length
    };
  }

  // ------------------------------------------------------------ M8: graph under perturbation (toy)
  /** Two-class 2-D points: "chains" (two interleaved lines), "circles" (two rings), "blobs" (two Gaussian clouds). */
  function toyPoints(kind, n, rng) {
    var pts = [], y = [];
    for (var i = 0; i < n; i++) {
      var c = i % 2, p;
      if (kind === "circles") { var a = rng.uniform() * 2 * Math.PI, rad = c ? 1 : 0.5; p = [rad * Math.cos(a) + 0.04 * rng.normal(), rad * Math.sin(a) + 0.04 * rng.normal()]; }
      else if (kind === "chains") { var s = rng.uniform() * 2 - 1; p = [s, (c ? 0.25 : -0.25) + 0.25 * Math.sin(3 * s) + 0.04 * rng.normal()]; }
      else p = [(c ? 0.35 : -0.35) + 0.45 * rng.normal(), 0.45 * rng.normal()];
      pts.push(p); y.push(c);
    }
    return { pts: pts, y: y };
  }
  function knnEdges(pts, k) {
    var n = pts.length, set = new Set(), out = [];
    for (var i = 0; i < n; i++) {
      var order = [];
      for (var j = 0; j < n; j++) if (j !== i) order.push([Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]), j]);
      order.sort(function (a, b) { return a[0] - b[0]; });
      order.slice(0, k).forEach(function (o) { var key = edgeKey([i, o[1]]); if (!set.has(key)) { set.add(key); out.push(i < o[1] ? [i, o[1]] : [o[1], i]); } });
    }
    return out;
  }
  function dropEdges(E, p, rng) { return E.filter(function () { return rng.uniform() >= p; }); }
  /** Degree-preserving rewiring by double edge swaps (configuration-model sample CM(deg G)). */
  function rewire(E, rng, swaps) {
    var edges = E.map(function (e) { return e.slice(); }), set = new Set(edges.map(edgeKey));
    swaps = swaps || edges.length * 10;
    for (var s = 0; s < swaps && edges.length > 1; s++) {
      var i = Math.floor(rng.uniform() * edges.length), j = Math.floor(rng.uniform() * edges.length);
      if (i === j) continue;
      var a = edges[i][0], b = edges[i][1], c = edges[j][0], d = edges[j][1];
      if (rng.uniform() < 0.5) { var t = c; c = d; d = t; }
      if (a === d || c === b || set.has(edgeKey([a, d])) || set.has(edgeKey([c, b]))) continue;
      set.delete(edgeKey([a, b])); set.delete(edgeKey([c, d]));
      edges[i] = [a, d]; edges[j] = [c, b];
      set.add(edgeKey([a, d])); set.add(edgeKey([c, b]));
    }
    return edges;
  }
  /** Weak node feature f_i = y_i + noise; one-hop mean over the closed neighbourhood; AUROC with and without edges. */
  function nodeFeature(y, noise, rng) { return y.map(function (v) { return v + noise * rng.normal(); }); }
  function meanAggregate(f, E) {
    var s = f.slice(), c = f.map(function () { return 1; });
    E.forEach(function (e) { s[e[0]] += f[e[1]]; c[e[0]]++; s[e[1]] += f[e[0]]; c[e[1]]++; });
    return s.map(function (v, i) { return v / c[i]; });
  }
  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var k = a.length - 1; k > 0; k--) { var r = Math.floor(rng.uniform() * (k + 1)), t = a[k]; a[k] = a[r]; a[r] = t; }
    return a;
  }

  // ------------------------------------------------------------ M9 and H0
  /** ℛ(c) = |Θ|^{−1} Σ 1[c holds at θ]. */
  function robustness(results) { return results.length ? results.filter(Boolean).length / results.length : NaN; }
  /** H0: z by the median/MAD versus z by mean/std, both on the same background. */
  function zScores(x, robust) {
    var arr = Array.prototype.slice.call(x);
    if (robust) {
      var m = O.quantile(arr, 0.5), mad = O.quantile(arr.map(function (v) { return Math.abs(v - m); }), 0.5), sc = Math.max(1.4826 * mad, 1e-9);
      return arr.map(function (v) { return Math.abs(v - m) / sc; });
    }
    var mu0 = O.mean(arr), sd = Math.max(O.std(arr), 1e-9);
    return arr.map(function (v) { return Math.abs(v - mu0) / sd; });
  }

  return {
    clamp: clamp, sum: sum, variance: variance, solve: solve,
    mu: mu, muClosed: muClosed, arl0: arl0, arlBound: arlBound, onsetBias: onsetBias, alarmDelay: alarmDelay,
    arlMarkov: arlMarkov, markovStationary: markovStationary, arlCluster: arlCluster, arlShortBackground: arlShortBackground,
    simulateRunLength: simulateRunLength, simulateRunLengthMarkov: simulateRunLengthMarkov,
    potThreshold: potThreshold, sampleBackground: sampleBackground, kurtosis: kurtosis, potFit: potFit, blockMaximaThreshold: blockMaximaThreshold,
    bfsMetric: bfsMetric, unresolvedPairs: unresolvedPairs, graphPreset: graphPreset, centre: centre, norm: norm,
    rssSources: rssSources, pairError: pairError, arrivalTimes: arrivalTimes, piRandom: piRandom, binomTail: binomTail,
    lgamma: lgamma, normalCdf: normalCdf, ibeta: ibeta, studentTcdf: studentTcdf,
    pSeen: pSeen, expectedRandom: expectedRandom, deltaCopy: deltaCopy, simulateInflation: simulateInflation,
    gcnLayer: gcnLayer, nadeauBengio: nadeauBengio, decisionRule: decisionRule, foldGrid: foldGrid,
    agreeProb: agreeProb, agreeProbCentred: agreeProbCentred, agreeProbDependent: agreeProbDependent, laterality: laterality, agreementMatrix: agreementMatrix,
    edgeKey: edgeKey, jaccard: jaccard, withinGroup: withinGroup, wRandom: wRandom, homophily: homophily, auroc: auroc, rocCurve: rocCurve,
    corrMatrix: corrMatrix, partialCorr: partialCorr, topkEdges: topkEdges, groupSeries: groupSeries, gaussianChain: gaussianChain, randomEdges: randomEdges,
    burstRecord: burstRecord, findEvents: findEvents, teacherPosterior: teacherPosterior, labelProvenance: labelProvenance, rankOf: rankOf, localisationMetrics: localisationMetrics,
    toyPoints: toyPoints, knnEdges: knnEdges, dropEdges: dropEdges, rewire: rewire, nodeFeature: nodeFeature, meanAggregate: meanAggregate, shuffle: shuffle,
    robustness: robustness, zScores: zScores,
    wilson: O.wilson, makeRng: O.makeRng
  };
});
