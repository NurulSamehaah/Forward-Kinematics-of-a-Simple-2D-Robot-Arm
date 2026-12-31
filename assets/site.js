/* Shared Apple/SpaceX navigation controller, hairline scroll progress,
   and 2D planar robot arm forward/inverse kinematics math helper. */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Solid opaque full-screen mobile navigation overlay
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    function setOpen(open, restoreFocus) {
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-locked", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      if (!open && restoreFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"), false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false, true);
      }
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (nav.classList.contains("is-open")) {
          setOpen(false, false);
        }
      });
    });
  }

  // 2. Minimal 2px scroll progress hairline inside sticky navbar
  var progressBar = document.querySelector(".scroll-progress");
  if (progressBar) {
    var scrollRaf = false;
    function updateProgress() {
      var doc = document.documentElement;
      var maxScroll = doc.scrollHeight - window.innerHeight;
      var ratio = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
      progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      scrollRaf = false;
    }
    window.addEventListener("scroll", function () {
      if (!scrollRaf) {
        scrollRaf = true;
        requestAnimationFrame(updateProgress);
      }
    }, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    updateProgress();
  }

  // 3. One-shot animation re-trigger helper
  function triggerAnimate(el, className) {
    if (!el || reduceMotion) return;
    var cls = className || "is-firing";
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  // 4. Shared 2D planar robot arm kinematics math (a1, a2 lengths, q1, q2 degrees)
  function degToRad(deg) {
    return deg * Math.PI / 180;
  }

  function radToDeg(rad) {
    return rad * 180 / Math.PI;
  }

  function fmt(n, digits) {
    var d = typeof digits === "number" ? digits : 4;
    var eps = Math.pow(10, -d) * 0.5;
    return (Math.abs(n) < eps ? 0 : n).toFixed(d);
  }

  function normalizeDeg(deg) {
    var a = deg % 360;
    if (a > 180) a -= 360;
    if (a < -180) a += 360;
    return a;
  }

  function linkTransform(length, deg) {
    var r = degToRad(deg);
    var c = Math.cos(r);
    var s = Math.sin(r);
    return [
      [c, -s, length * c],
      [s,  c, length * s],
      [0,  0, 1]
    ];
  }

  function matMul3(A, B) {
    var out = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        out[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
      }
    }
    return out;
  }

  function solveFK(a1, a2, q1Deg, q2Deg) {
    var T01 = linkTransform(a1, q1Deg);
    var T12 = linkTransform(a2, q2Deg);
    var T02 = matMul3(T01, T12);
    return {
      T01: T01,
      T12: T12,
      T02: T02,
      j2x: T01[0][2],
      j2y: T01[1][2],
      eex: T02[0][2],
      eey: T02[1][2],
      reach: Math.hypot(T02[0][2], T02[1][2]),
      heading: q1Deg + q2Deg
    };
  }

  function solveIK(a1, a2, tx, ty, elbowUp) {
    var rRaw = Math.hypot(tx, ty);
    var rMin = Math.abs(a1 - a2) + 0.05;
    var rMax = a1 + a2 - 0.05;
    var clamped = rRaw < rMin || rRaw > rMax;
    var r = Math.min(Math.max(rRaw, rMin), rMax);
    var angle = rRaw > 1e-6 ? Math.atan2(ty, tx) : 0;
    var cx = r * Math.cos(angle);
    var cy = r * Math.sin(angle);

    var cosQ2 = (cx * cx + cy * cy - a1 * a1 - a2 * a2) / (2 * a1 * a2);
    cosQ2 = Math.min(Math.max(cosQ2, -1), 1);
    var q2Rad = Math.acos(cosQ2) * (elbowUp ? -1 : 1);
    var q1Rad = Math.atan2(cy, cx) - Math.atan2(a2 * Math.sin(q2Rad), a1 + a2 * Math.cos(q2Rad));

    return {
      q1: normalizeDeg(radToDeg(q1Rad)),
      q2: normalizeDeg(radToDeg(q2Rad)),
      clamped: clamped,
      targetX: cx,
      targetY: cy,
      rawDist: rRaw
    };
  }

  window.FKMath = {
    degToRad: degToRad,
    radToDeg: radToDeg,
    fmt: fmt,
    normalizeDeg: normalizeDeg,
    linkTransform: linkTransform,
    matMul3: matMul3,
    solveFK: solveFK,
    solveIK: solveIK,
    triggerAnimate: triggerAnimate
  };
})();
