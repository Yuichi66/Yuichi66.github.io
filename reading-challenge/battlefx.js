// Rendered battle looks (Blender): a 3D stage, move flipbooks, embers, ground light and camera moves.
// Looks only: it never touches the script of the battle (turns, HP, winner). If a picture does not load, or the
// screen is wide, pokebattle.js draws its usual field and moves.
var BattleFX = (function () {
  "use strict";
  var CALM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var COLS = 6, ROWS = 4, FRAMES = COLS * ROWS, BLAST = 1.05;
  var STAGES = {
    volcano: { count: 46, fall: -1, wind: 0.2, size: 1, flicker: 7, light: "255,150,50" },
    snow: { count: 90, fall: 2.2, wind: 2.6, size: 1.15, flicker: 1, light: "235,245,255" },
    sea: { count: 80, fall: 3.2, wind: 4.5, size: 0.8, flicker: 2, light: "170,205,220" },
    forest: { count: 34, fall: -0.3, wind: 0.4, size: 1, flicker: 1.5, light: "255,240,150" }
  };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function load(src) { var im = new Image(); im.src = src; return im; }
  function ok(im) { return im.complete && im.naturalWidth > 0; }

  function create(cfg) {
    // add: drawn as light (on black); from: first frame used in a stream; lift: moves the blast up or down
    function L(file, o) { var d = { way: "stream", add: false, light: "255,150,50", from: 0.3, size: 1, alpha: 0.9, blast: 1, lift: 0, spin: false }; Object.keys(o).forEach(function (k) { d[k] = o[k]; }); d.im = load(cfg.dir + file + ".webp"); return d; }
    var bg = load(cfg.dir + cfg.stage + ".webp"), AIR = STAGES[cfg.stage] || STAGES.volcano, rocks = L("rock", { way: "fall", light: "210,160,100" });
    var LOOKS = {
      Fire: L("fire", { add: true, from: 0.16, alpha: 0.36, spin: true }),
      Water: L("water", { light: "90,180,255", size: 1.25 }),
      Electric: L("bolt", { way: "charge", add: true, light: "255,225,90", sky: true }),
      Ice: L("ice", { light: "140,220,255", from: 0.55, size: 1.2 }),
      Grass: L("leaf", { light: "150,240,90", size: 1.1, spin: true }),
      Rock: rocks, Ground: rocks
    };
    function lookOf(e) { var l = LOOKS[e.mv[4]]; return l && ok(l.im) ? l : null; }
    function ready(W, H) { return ok(bg) && H > W * 1.1; }
    function stage(g, W, H) {
      g.drawImage(bg, 0, 0, W, H);
      var v = g.createRadialGradient(W / 2, H * 0.52, H * 0.25, W / 2, H * 0.52, H * 0.72);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)");
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
    function puff(g, im, k, x, y, size, turn, alpha) {
      var f = clamp(Math.floor(k * FRAMES), 0, FRAMES - 1), s = im.naturalWidth / COLS;
      g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha = clamp(alpha, 0, 1);
      g.drawImage(im, (f % COLS) * s, Math.floor(f / COLS) * s, s, s, -size / 2, -size / 2, size, size);
      g.restore();
    }
    function glow(g, x, y, r, a, rgb) {
      rgb = rgb || "255,150,50";
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(" + rgb + "," + a + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function big(e) { return e.tu.ko || e.tu.crit; }

    // The camera leans in on the attacker, then punches in on the hit; knock-outs punch harder.
    function camera(g, W, H, st, spot, HIT) {
      var z = 1.04, fx = W / 2, fy = H * 0.55, best = 0;
      if (!CALM) st.fx.forEach(function (e) {
        var d = st.t - e.at, a = spot(e.tu.att), b = spot(e.tu.tgt);
        if (d < 0 || d > HIT + 0.7) return;
        var w = d < HIT ? smooth(d / 0.25) * 0.45 : 1 - smooth((d - HIT) / 0.7), p = d < HIT * 0.6 ? a : b;
        if (w > best) { best = w; z = 1.04 + w * (big(e) ? 0.3 : 0.14); fx = W / 2 + (p.x - W / 2) * w; fy = H * 0.55 + (p.y - H * 0.55) * w; }
      });
      g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy);
    }
    // Light from the move on the ground, drawn before the fighters so they stand in front of it.
    function under(g, st, spot, HIT) {
      g.save(); g.globalCompositeOperation = "lighter";
      st.fx.forEach(function (e) {
        var L = lookOf(e), d = st.t - e.at - HIT, p = spot(e.tu.tgt);
        if (!L || d < 0 || d > BLAST) return;
        g.save(); g.translate(p.x, p.y + p.s * 0.42); g.scale(1, 0.32);
        glow(g, 0, 0, p.s * (big(e) ? 2.6 : 1.7), 0.75 * (1 - d / BLAST), L.light);
        g.restore();
      });
      g.restore();
    }
    // The move on its way to the target. Returns true when it drew the move.
    function move(g, e, st, spot, HIT) {
      var L = lookOf(e);
      if (!L) return false;
      var d = st.t - e.at, a = spot(e.tu.att), b = spot(e.tu.tgt), boost = big(e) ? 1.35 : 1;
      if (d < 0.12 || d > HIT + 0.3) return true;
      var head = clamp((d - 0.12) / (HIT - 0.12), 0, 1), tail = clamp((d - HIT) / 0.3, 0, 1);
      g.save();
      if (L.add) g.globalCompositeOperation = "lighter";
      if (L.way === "stream") {
        var n = big(e) ? 30 : 20;
        for (var i = 0; i < n; i++) {
          var u = i / (n - 1);
          if (u > head || u < tail) continue;
          var wob = Math.sin(i * 2.4 + d * 22) * a.s * 0.07 * u, size = a.s * (0.34 + u * 0.75) * boost * L.size;
          puff(g, L.im, L.from + ((i * 0.37 + d * 1.9) % 1) * 0.3, a.x + (b.x - a.x) * u + wob, a.y + (b.y - a.y) * u + wob * 0.6, size, i * 1.7 + d * 3, L.alpha);
        }
      } else if (L.way === "charge") { // sparks gather round the attacker, then the sky answers
        glow(g, a.x, a.y, a.s * (0.7 + 0.25 * Math.sin(d * 40)) * boost, 0.7 * (1 - tail), L.light);
        glow(g, b.x, b.y, b.s * head * 1.2, 0.5 * head, L.light);
      } else { // "fall": rocks drop on the target
        for (var r = 0; r < 5; r++) {
          var q = clamp(head * 1.35 - r * 0.08, 0, 1);
          if (q > 0 && q < 1) puff(g, L.im, 0.1 + r * 0.02, b.x + (r - 2) * b.s * 0.24, b.y - b.s * 2.6 * (1 - q * q), b.s * 0.95 * boost, r * 1.3 + d * 5, 1);
        }
      }
      g.restore();
      return true;
    }
    // In front of everything: the blast, its shock ring, and embers drifting past the camera.
    function over(g, W, H, st, spot, HIT) {
      st.fx.forEach(function (e) {
        var L = lookOf(e), d = st.t - e.at - HIT, p = spot(e.tu.tgt), k = d / BLAST;
        if (!L || d < 0 || k >= 1) return;
        var S = p.s * (big(e) ? 4.4 : 2.7) * L.blast, y = p.y + S * L.lift;
        g.save(); g.globalCompositeOperation = "lighter";
        glow(g, p.x, p.y, S * 0.6, 0.28 * (1 - k), L.light);
        g.restore();
        g.save();
        if (L.add) g.globalCompositeOperation = "lighter";
        var fade = L.add ? 0.85 : 1 - smooth((k - 0.7) / 0.3), turn = L.spin ? e.k * 1.3 : 0;
        if (L.sky) { // tall enough for its top to start above the screen (the strike lands at 0.55 of the picture)
          var tall = Math.max(S, (p.y + p.s * 0.4) / 0.5);
          puff(g, L.im, k, p.x, p.y + p.s * 0.1 - tall * 0.05, tall, 0, 1);
        } else puff(g, L.im, k, p.x, y, S, turn, fade);
        if (big(e) && !L.sky) {
          puff(g, L.im, k * 0.9, p.x - S * 0.24, y - S * 0.08, S * 0.7, L.spin ? 2 + e.k : -0.2, fade * (L.add ? 0.5 : 0.95));
          puff(g, L.im, k * 0.85, p.x + S * 0.25, y - S * 0.05, S * 0.62, L.spin ? 4 + e.k : 0.2, fade * (L.add ? 0.5 : 0.95));
        }
        g.restore();
        if (k < 0.5 && !CALM) {
          var r = S * 0.62 * Math.sqrt(k * 2);
          g.save(); g.globalCompositeOperation = "lighter";
          g.strokeStyle = "rgba(" + L.light + "," + 0.8 * (1 - k * 2) + ")"; g.lineWidth = p.s * 0.09 * (1 - k * 2) + 1;
          g.beginPath(); g.ellipse(p.x, p.y + p.s * 0.4, r, r * 0.32, 0, 0, 6.283); g.stroke();
          g.restore();
        }
      });
      if (CALM) return;
      g.save(); g.globalCompositeOperation = "lighter";
      // what drifts in the air: embers rise, snow and spray blow across, pollen floats
      for (var i = 0; i < AIR.count; i++) {
        var near = i % 6 === 0, v = (0.05 + (i * 0.618 % 1) * 0.1) * (near ? 2 : 1);
        var y = ((st.t * v * AIR.fall + i * 0.377) % 1.1 + 1.1) % 1.1 - 0.05;
        var x = ((i * 0.7549 + Math.sin(st.t * 0.8 + i) * 0.03 + st.t * v * AIR.wind) % 1 + 1) % 1, r2 = W * (near ? 0.007 : 0.0028) * AIR.size;
        g.globalAlpha = (near ? 0.55 : 0.85) * (0.6 + 0.4 * Math.sin(st.t * AIR.flicker + i * 3));
        glow(g, x * W, y * H, r2 * 3, 1, AIR.light);
      }
      g.restore();
    }
    return { ready: ready, stage: stage, camera: camera, under: under, move: move, over: over, has: function (mv) { return !!lookOf({ mv: mv }); } };
  }
  return { create: create };
})();
