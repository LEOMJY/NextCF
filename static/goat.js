/* NextCF -- the progress page's script: the field, and a goat walking it.
 *
 * The page is complete without this file. Its words, its estimate and its
 * reload are HTML, and the blinking square in .progress-cursor says "still
 * working" with no script at all. What this adds, when it runs: the square
 * is replaced by the results page's own field -- every rated problem a dot,
 * lifted into a ridge where rating alone gives the aim -- and a small pixel
 * goat walks it, there and back, for as long as the page is waiting.
 *
 * WHAT IT DOES NOT CLAIM. The goat's walk is a loop, never a measure of how
 * far the fetch has got: a sync is one request, so there is no true moment
 * between "none" and "all" (progress.html, and spec section 4.1). The ridge
 * is the landing page's sample (web.SAMPLE_RATING), not the visitor's: this
 * page does not know their rating yet, which is what the fetch is for.
 *
 * WHY A LOOP THAT SURVIVES A RELOAD. The page reloads itself every 2 to 10
 * seconds (web.py, poll_in). Where the goat is comes from a start time kept
 * in sessionStorage per page address, not from when this copy of the page
 * loaded, so each reload picks the walk up where the last one left it.
 *
 * Somebody whose system asks for less motion gets the field and the goat
 * standing still on the crest. Nothing else changes.
 */
(function () {
  "use strict";

  var cursor = document.querySelector(".progress-cursor");
  var blob = document.getElementById("goat-data");
  if (!cursor || !blob || !window.fetch) return;
  var DATA;
  try {
    DATA = JSON.parse(blob.textContent);
  } catch (e) {
    return;
  }

  // ---------------------------------------------------------------- data
  // All from the server (web.goat_data): model.site_curve(), web.ridge_band(),
  // model.DEFAULT_TARGET, web.SAMPLE_RATING and web.RARITIES. Nothing about
  // the model is written into this file.
  var CURVE = DATA.curve, BAND = DATA.band, AIM = DATA.aim, RATING = DATA.rating;
  var RANKS = DATA.ranks;
  var LOW = RANKS[0].from, HIGH = RANKS[RANKS.length - 1].to;
  var HALF = (HIGH - LOW + 100) / 200, DEPTH = 12;
  var NARROW = window.matchMedia("(max-width: 640px)");

  var css = getComputedStyle(document.documentElement);
  var INK = css.getPropertyValue("--ink").trim() || "#15130c";
  var COLOUR = {};
  RANKS.forEach(function (r) { COLOUR[r.key] = css.getPropertyValue("--r-" + r.key).trim() || INK; });
  function rankOf(r) {
    for (var i = RANKS.length - 1; i >= 0; i--) if (r >= RANKS[i].from) return RANKS[i].key;
    return RANKS[0].key;
  }

  // model.baseline_probability(), repeated: the chance a visitor rated u
  // solves a problem rated p on the first try, from the rating gap alone.
  function chance(u, p) {
    return 1 / (1 + Math.exp(-(CURVE.intercept + CURVE.slope * (u - p) / CURVE.scale)));
  }
  // How high the field is lifted at rating r: 1 where the chance is exactly
  // the aim, falling away as a bell either side, BAND wide.
  function ridge(r) { var d = (chance(RATING, r) - AIM) / BAND; return Math.exp(-0.5 * d * d); }
  // The rating where the ridge is highest: solve chance(RATING, PEAK) = AIM.
  var PEAK = RATING + CURVE.scale * (CURVE.intercept - Math.log(AIM / (1 - AIM))) / CURVE.slope;

  // ------------------------------------------------------- world and camera
  // x is rating (100 points a unit, 0 in the middle of the axis); z is how
  // far back a contest is (0 the newest, -DEPTH the oldest); y is the lift.
  var TOP = 1;   // the newest contest id, from field.json
  function wx(r) { return (r - (LOW + HIGH) / 2) / 100; }
  function wz(contest) { return -(TOP - contest) / TOP * DEPTH; }

  // Two canvases, one over the other: the field, drawn once per size, and
  // the goat, redrawn every frame. Thousands of dots are not redrawn sixty
  // times a second for one small animal.
  var box = document.createElement("div");
  box.className = "climb";
  box.setAttribute("aria-hidden", "true");
  var field = document.createElement("canvas"), walker = document.createElement("canvas");
  box.appendChild(field);
  box.appendChild(walker);
  var fctx = field.getContext("2d"), gctx = walker.getContext("2d");
  if (!fctx || !gctx) return;

  var w = 0, h = 0, o = null, dpr = 1, points = null;
  // A level camera from above the field's front edge, the same projection
  // as static/strip.js and ridge.js's still, in this box's proportions.
  function lens() {
    var D = 30, f = (w / 2 - 6) * D / HALF, front = h - 10, deep = h * 0.42;
    var E = deep / (f * (1 / D - 1 / (D + DEPTH)));
    return {
      D: D, f: f, E: E, horizon: front - f * E / D,
      lift: (h * 0.26) * D / f,             // the ridge's height, in units
      keep: NARROW.matches ? 0.22 : 0.3     // the share of dots drawn, as strip.js
    };
  }
  function project(x, y, z) {
    var d = o.D - z;
    return { x: w / 2 + o.f * x / d, y: o.horizon + o.f * (o.E - y) / d };
  }

  // The dots, from field.json: per rating, the contests that have a problem
  // at it, as gaps between contest ids. Scattered with a fixed seed, so the
  // field looks the same on every reload -- it is a picture of data, and a
  // picture that reshuffled every few seconds would look like it was moving.
  function scatter(data) {
    var seed = 20261004, out = [];
    function rnd() {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    Object.keys(data.field).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
      var contest = 0;
      data.field[r].split(",").forEach(function (gap, k) {
        contest = k === 0 ? Number(gap) : contest - Number(gap);
        var at = r + (rnd() - 0.5) * 78;
        out.push({ x: wx(at), z: wz(contest) - rnd() * 0.02, rate: at, pick: rnd() });
      });
    });
    return out;
  }

  function size() {
    w = box.clientWidth;
    h = box.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [field, walker].forEach(function (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
    o = lens();
  }

  function drawField() {
    var c = fctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.strokeStyle = INK;
    c.fillStyle = INK;
    c.lineWidth = 1;
    function line(x1, y1, z1, x2, y2, z2) {
      var a = project(x1, y1, z1), b = project(x2, y2, z2);
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
    }
    // The floor's outline and the rank boundaries, faint.
    c.globalAlpha = 0.18;
    c.beginPath();
    line(-HALF, 0, 0, HALF, 0, 0);
    line(-HALF, 0, -DEPTH, HALF, 0, -DEPTH);
    RANKS.forEach(function (r) { var x = wx(r.from) - 0.5; line(x, 0, 0, x, 0, -DEPTH); });
    line(HALF, 0, 0, HALF, 0, -DEPTH);
    c.stroke();
    // The dots: darker and larger on the ridge, fainter further back.
    points.forEach(function (p) {
      if (p.pick > o.keep) return;
      var lift = ridge(p.rate), d = o.D - p.z, far = -p.z / DEPTH, q = project(p.x, lift * o.lift, p.z);
      c.globalAlpha = (1 - 0.6 * far) * (0.16 + 0.74 * lift);
      c.beginPath();
      c.arc(q.x, q.y, Math.max(0.5, 1.05 * (1 + 0.5 * lift) * o.D / d), 0, 6.2832);
      c.fill();
    });
    // The front edge in the rank colours, as under the results page's field.
    c.globalAlpha = 1;
    RANKS.forEach(function (r) {
      var a = project(wx(r.from) - 0.5, 0, 0).x;
      var b = project(wx(r.to) - 0.5 + (r.to === HIGH ? 1 : 0), 0, 0).x;
      c.fillStyle = COLOUR[r.key];
      c.fillRect(a, h - 10, b - a, 4);
    });
  }

  // ------------------------------------------------------------- the goat
  // o = ink outline, w = white, s = the scarf (drawn in the rank colour of
  // the rating the goat stands on), k = ink detail, . = nothing. Facing
  // right, 20 cells wide. The horns curving back, the ear out sideways and
  // the beard are what say goat, and not dog or deer, at this size.
  var WIDE = 20;
  var WALK = [
    "..........kkk.......",
    ".........kk.kk......",
    "........kk...kk.....",
    "........k....kk.....",
    "............oooo....",
    "...........owwwwo...",
    ".........kkowwkwwo..",
    "..........kowwwwwwo.",
    "...o........owwwwwo.",
    "...o........owwoooo.",
    "...ooooooooosssskk..",
    "...owwwwwwwwwwwo.k..",
    "...owwwwwwwwwwwwo...",
    "...owwwwwwwwwwwwo...",
    "....owwwwwwwwwwo....",
    ".....oooooooooo....."
  ];
  // Head down to the dots: the walking head moved down six cells and
  // forward one, so the horns and the beard keep their shape.
  var NIBBLE = [
    "....................",
    "....................",
    "....................",
    "....................",
    "....................",
    "....................",
    "...........kkk......",
    "..........kk.kk.....",
    "...o.....kk...kk....",
    "...o.....k....kk....",
    "...oooooooooooooo...",
    "...owwwwwwwwowwwwo..",
    "...owwwwwwkkowwkwwo.",
    "...owwwwwwwkowwwwwwo",
    "....owwwwwwwwowwwwwo",
    ".....ooooooooowwoooo"
  ];
  // Two steps of walking legs, and the standing legs under a lowered head
  // (the beard hangs between them and the ground).
  var LEGS = [
    ["......o.o...o.o.....", "......o.o...o.o.....", "......o.o...o.o....."],
    [".....o...o.o...o....", ".....o...o.o...o....", ".....o...o.o...o...."]
  ];
  var NIBBLE_LEGS = ["......o.o...o.o..kk.", "......o.o...o.o...k.", "......o.o...o.o....."];

  function sprite(kind, step) {
    return kind === "nibble" ? NIBBLE.concat(NIBBLE_LEGS) : WALK.concat(LEGS[step]);
  }

  // Drawn in device pixels, with a whole number of them per cell, and the
  // corner rounded once: every cell is then an exact offset from it, and
  // the shape does not shimmer a pixel wider and narrower as it moves.
  // `face` is 1 for right, -1 for left (the rows read backwards).
  function goat(px, py, scale, kind, step, scarf, face) {
    var c = gctx, rows = sprite(kind, step);
    var P = Math.max(1, Math.round((w < 600 ? 2.5 : 3.25) * scale * dpr));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, walker.width, walker.height);
    // Centred on px, with the bottom row's top edge on py: feet on the point.
    var left = Math.round(px * dpr - WIDE / 2 * P), top = Math.round(py * dpr) - (rows.length - 1) * P;
    rows.forEach(function (row, y) {
      for (var x = 0; x < WIDE; x++) {
        var ch = row[face > 0 ? x : WIDE - 1 - x];
        if (ch === ".") continue;
        c.fillStyle = ch === "w" ? "#fff" : ch === "s" ? scarf : INK;
        c.fillRect(left + x * P, top + y * P, P, P);
      }
    });
  }

  // ------------------------------------------------------------ the track
  // One path, walked there and back: along the flat in front, up the
  // ridge's front slope, round the top, and back along the crest through
  // older and older contests. The goat turns round at each end, so the loop
  // has no seam: nothing fades out and nothing jumps back to the start.
  var START = PEAK - 650;          // where the walk begins, on the flat
  var ROUND = 40, ZROUND = 0.8;    // how wide the bend over the top is
  var FAR = DEPTH * 0.92;          // how far back the crest walk goes
  var track = null;

  // A point on the path, u from 0 to 3: 0-1 the flat and the slope, 1-2
  // the bend over the top (a quadratic Bezier curve: it starts along the
  // slope and ends along the crest, so the corner has no kink), 2-3 the crest.
  function world(u) {
    if (u < 1) {
      var r = START + (PEAK - ROUND - START) * u;
      return { x: wx(r), y: ridge(r) * o.lift, z: 0, r: r };
    }
    if (u < 2) {
      var k = u - 1;
      var a = { x: wx(PEAK - ROUND), y: ridge(PEAK - ROUND) * o.lift, z: 0 };
      var m = { x: wx(PEAK), y: o.lift, z: 0 };
      var b = { x: wx(PEAK), y: o.lift, z: -ZROUND };
      var bz = function (p, q, s) { return (1 - k) * (1 - k) * p + 2 * k * (1 - k) * q + k * k * s; };
      return { x: bz(a.x, m.x, b.x), y: bz(a.y, m.y, b.y), z: bz(a.z, m.z, b.z), r: PEAK - ROUND * (1 - k) * (1 - k) };
    }
    return { x: wx(PEAK), y: o.lift, z: -ZROUND - (FAR - ZROUND) * Math.min(1, u - 2), r: PEAK };
  }

  // The path sampled on screen. For each sample: where it is, how big the
  // goat is there (perspective), and q, the distance along the path in
  // on-screen pixels divided by that size. Walking at a steady q is walking
  // at a steady pace in the world: far away, the goat is smaller and covers
  // fewer pixels a second, as something far away does.
  var SAMPLES = 600, CREST = 400;   // CREST: the sample where u = 2
  function build() {
    track = [];
    var q = 0, last = null;
    for (var i = 0; i <= SAMPLES; i++) {
      var p = world(3 * i / SAMPLES), scale = o.D / (o.D - p.z), at = project(p.x, p.y, p.z);
      if (last) q += Math.hypot(at.x - last.x, at.y - last.y) / scale;
      last = { x: at.x, y: at.y, scale: scale, r: p.r, q: q };
      track.push(last);
    }
  }
  function sample(q) {
    // Binary search for the samples either side of q, then in between.
    var lo = 0, hi = track.length - 1;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (track[mid].q <= q) lo = mid; else hi = mid;
    }
    var a = track[lo], b = track[hi], k = b.q > a.q ? (q - a.q) / (b.q - a.q) : 0;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, scale: a.scale + (b.scale - a.scale) * k, r: a.r };
  }

  // --------------------------------------------------------- the schedule
  // The loop, as a list of moves and stops. A stop is a nibble; the two at
  // the ends are where the goat turns round. Each move speeds up over its
  // first RAMP ms and slows down over its last, instead of starting and
  // stopping dead.
  var RAMP = 450, NIBBLE_AT = 0.62;   // NIBBLE_AT: the middle stop, as a share of the crest
  var plan = null, LOOP = 0;
  function schedule() {
    var end = track[track.length - 1].q, crest = track[CREST].q;
    var speed = w * 0.075;            // q a second: scaled with the box, so the loop takes as long on a phone
    var mid = crest + (end - crest) * NIBBLE_AT;
    function move(from, to) { return { move: true, from: from, to: to, dur: Math.abs(to - from) / speed * 1000 + RAMP }; }
    function stop(at, dur) { return { move: false, at: at, dur: dur }; }
    plan = [stop(0, 1100), move(0, mid), stop(mid, 800), move(mid, end), stop(end, 1100), move(end, 0)];
    // Which way it faces: the way it is going; at a stop, the way it came
    // in for the first half and the way it will leave for the second.
    plan.forEach(function (seg) { if (seg.move) seg.face = seg.to > seg.from ? 1 : -1; });
    plan.forEach(function (seg, i) {
      if (seg.move) return;
      seg.faceIn = plan[(i + plan.length - 1) % plan.length].face;
      seg.faceOut = plan[(i + 1) % plan.length].face;
    });
    LOOP = plan.reduce(function (n, seg) { return n + seg.dur; }, 0);
  }

  // The share of a move covered t ms into it, if it lasts T ms: the speed
  // rises in a straight line for RAMP ms, holds, and falls for the last
  // RAMP. Distance is the area under that speed, so it is smooth.
  function eased(t, T) {
    var r = Math.min(RAMP, T / 2), v = 1 / (T - r);
    if (t < r) return 0.5 * v * t * t / r;
    if (t > T - r) { var u = T - t; return 1 - 0.5 * v * u * u / r; }
    return v * (t - r / 2);
  }

  // Where the goat is, and what it is doing, t ms into the loop.
  function at(t) {
    for (var i = 0; i < plan.length; i++) {
      var seg = plan[i];
      if (t < seg.dur || i === plan.length - 1) {
        if (seg.move) {
          return { q: seg.from + (seg.to - seg.from) * eased(Math.min(t, seg.dur), seg.dur), kind: "walk", face: seg.face };
        }
        // A stop: stand a moment, head down, head up, stand.
        var kind = t > 180 && t < seg.dur - 180 ? "nibble" : "walk";
        return { q: seg.at, kind: kind, face: t < seg.dur / 2 ? seg.faceIn : seg.faceOut };
      }
      t -= seg.dur;
    }
  }

  // The legs change step every STRIDE of q moved, not on a clock: slowing
  // down, they slow too, and standing, they stand.
  var STRIDE = 9;
  function place(state) {
    var p = sample(state.q);
    var step = state.kind === "walk" ? Math.floor(state.q / STRIDE) % 2 : 0;
    goat(p.x, p.y, p.scale, state.kind, step, COLOUR[rankOf(p.r)], state.face);
  }
  function still() { place({ q: track[CREST].q, kind: "walk", face: 1 }); }

  // --------------------------------------------------------------- start
  var key = "goat-start:" + location.pathname, start = 0;
  try {
    start = Number(sessionStorage.getItem(key)) || 0;
    if (!start) { start = Date.now(); sessionStorage.setItem(key, String(start)); }
  } catch (e) {
    start = Date.now();   // storage refused (a private window, say): the walk restarts on each reload
  }
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function tick() {
    place(at((Date.now() - start) % LOOP));
    requestAnimationFrame(tick);
  }
  function ready() {
    size();
    if (!w || !h) return false;
    drawField();
    build();
    schedule();
    return true;
  }

  fetch(DATA.field).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (data) {
    TOP = data.top;
    points = scatter(data);
    // Only now does the square give way: a field that failed to arrive
    // leaves the page as it was, still saying "still working".
    cursor.replaceWith(box);
    if (!ready()) return;
    if (calm) still(); else requestAnimationFrame(tick);
    window.addEventListener("resize", function () { if (ready() && calm) still(); });
  }).catch(function () {});
})();
