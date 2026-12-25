// Full-screen light show behind a picture the app already shows (a catch or an evolution). Looks only.
// RevealFX.play(holder, { kind: "catch" | "evolve", at, build, onPeak }) -> { stop }
// evolve: energy spirals in for 1.9 s, then the burst; catch: straight to the burst. onPeak runs when the light
// covers the picture, which is the moment to swap it. at: the element to centre on; build: seconds before the burst.
var RevealFX = (function () {
  "use strict";
  var CALM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var COLS = { catch: ["255,205,90", "255,120,50"], evolve: ["120,220,255", "170,130,255"] };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function out(k) { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); }

  function play(holder, opts) {
    var c = document.createElement("canvas"), g = c.getContext("2d"), col = COLS[opts.kind] || COLS.catch;
    var build = opts.build !== undefined ? opts.build : opts.kind === "evolve" ? 1.9 : 0.25, life = build + 3.2, t0 = 0, raf = 0, peaked = false, over = false;
    c.className = "reveal-fx"; c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;mix-blend-mode:screen";
    holder.appendChild(c);
    var bits = [];
    for (var i = 0; i < 170; i++) bits.push({ a: i * 2.39996, r: 0.45 + (i * 0.618 % 1) * 0.75, v: 0.35 + (i * 0.377 % 1) * 1.1, s: 0.6 + (i * 0.271 % 1) * 1.6 });
    function glow(x, y, r, rgb, a) {
      if (r <= 0 || a <= 0) return;
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,255,255," + a + ")"); gr.addColorStop(0.25, "rgba(" + rgb + "," + a * 0.8 + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function pillar(x, H, w, a) {
      var gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, "rgba(" + col[1] + ",0)"); gr.addColorStop(0.35, "rgba(" + col[0] + "," + a * 0.55 + ")"); gr.addColorStop(0.5, "rgba(255,255,255," + a + ")");
      gr.addColorStop(0.65, "rgba(" + col[0] + "," + a * 0.55 + ")"); gr.addColorStop(1, "rgba(" + col[1] + ",0)");
      g.fillStyle = gr; g.fillRect(x - w, 0, w * 2, H);
    }
    function draw(now) {
      if (over) return;
      t0 = t0 || now;
      var t = (now - t0) / 1000, D = Math.min(window.devicePixelRatio || 1, 2), W = holder.clientWidth, H = holder.clientHeight;
      if (c.width !== Math.round(W * D) || c.height !== Math.round(H * D)) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
      var hr = holder.getBoundingClientRect(), ar = opts.at && opts.at.getBoundingClientRect();
      var x = W / 2, y = ar && ar.height ? ar.top - hr.top + ar.height / 2 : H / 2, R = Math.min(W, H), k = build ? clamp(t / build, 0, 1) : 1, d = t - build;
      if (d < 0) {
        glow(x, y, R * (0.12 + 0.5 * k * k), col[0], 0.25 + 0.75 * k);
        bits.forEach(function (b, n) { // energy spirals into the middle, faster and faster
          var q = (t * b.v * (0.5 + k) + n * 0.137) % 1;
          for (var j = 0; j < 4; j++) { // each spark drags a short tail
            var q2 = Math.max(0, q - j * 0.03), r2 = R * b.r * (1 - q2 * q2), a2 = b.a + q2 * 5 + t * 1.5;
            glow(x + Math.cos(a2) * r2, y + Math.sin(a2) * r2 * 0.8, (5 + b.s * 5) * (1 - j * 0.2), col[n % 2], Math.min(1, q * 1.6) * (0.35 + 0.65 * k) * (1 - j * 0.24));
          }
        });
      } else {
        var f = clamp(1 - d / 3.2, 0, 1);
        pillar(x, H, R * (0.10 + 0.34 * out(d / 0.35)) * f, clamp(1.1 - d / 1.9, 0, 1));
        g.save(); g.translate(x, y); g.rotate(d * 0.25);
        for (var s = 0; s < 14; s++) { // long rays turning behind the picture
          g.rotate(Math.PI * 2 / 14);
          var len = Math.max(W, H) * out(d / 0.5), ray = g.createLinearGradient(0, 0, len || 1, 0);
          ray.addColorStop(0, "rgba(" + col[s % 2] + "," + 0.42 * f + ")"); ray.addColorStop(1, "rgba(" + col[s % 2] + ",0)");
          g.fillStyle = ray; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, -len * 0.05); g.lineTo(len, len * 0.05); g.closePath(); g.fill();
        }
        g.restore();
        [0, 0.16, 0.36].forEach(function (late) { // shock waves
          var w = (d - late) / 0.9;
          if (w <= 0 || w >= 1) return;
          g.strokeStyle = "rgba(" + col[0] + "," + (1 - w) + ")"; g.lineWidth = R * 0.05 * (1 - w) + 1;
          g.beginPath(); g.ellipse(x, y + R * 0.2, R * 1.1 * out(w), R * 0.36 * out(w), 0, 0, 6.283); g.stroke();
        });
        bits.forEach(function (b, n) { // sparks thrown out, then falling
          var q = d / (1.1 + b.r), r = R * 0.95 * b.v * out(q);
          if (q < 1) glow(x + Math.cos(b.a) * r, y + Math.sin(b.a) * r * 0.9 + R * 0.35 * q * q, (3 + b.s * 5) * (1 - q * 0.5), col[n % 2], 1 - q);
        });
        glow(x, y, R * 0.9 * out(d / 0.2), col[0], clamp(1 - d / 0.8, 0, 1) * (CALM ? 0.4 : 1));
        if (!peaked) { peaked = true; if (opts.onPeak) opts.onPeak(); }
      }
      if (t < life) raf = requestAnimationFrame(draw); else stop();
    }
    function stop() { if (over) return; over = true; cancelAnimationFrame(raf); if (c.parentNode) c.parentNode.removeChild(c); }
    raf = requestAnimationFrame(draw);
    return { stop: stop };
  }
  return { play: play, calm: CALM };
})();
