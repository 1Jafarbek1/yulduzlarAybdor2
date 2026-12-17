(() => {
  "use strict";

  /* ---------- Video play overlay ---------- */

  const player = document.getElementById("player");
  const video = document.getElementById("film");
  const playBtn = document.getElementById("playBtn");

  if (player && video && playBtn) {
    const syncPlayer = () => {
      const playing = !video.paused && !video.ended;
      player.classList.toggle("is-playing", playing);
      player.classList.toggle("is-ended", video.ended);
      playBtn.setAttribute(
        "aria-label",
        video.ended ? "Videoni qayta ijro etish" : playing ? "Videoni to‘xtatish" : "Videoni ijro etish"
      );
    };

    playBtn.addEventListener("click", () => {
      const started = video.play();
      if (started && typeof started.catch === "function") {
        started.catch(() => syncPlayer());
      }
    });

    video.addEventListener("play", syncPlayer);
    video.addEventListener("playing", syncPlayer);
    video.addEventListener("pause", syncPlayer);
    video.addEventListener("ended", syncPlayer);
    syncPlayer();
  }

  /* ---------- Twinkling stars and rare shooting stars ---------- */

  const canvas = document.getElementById("stars");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let stars = [];
  let meteor = null;
  let nextMeteorAt = 0;
  let rafId = 0;

  const rand = (min, max) => min + Math.random() * (max - min);

  function buildStars() {
    const count = Math.round(Math.min(120, Math.max(36, width / 14)));
    stars = Array.from({ length: count }, () => {
      const tintRoll = Math.random();
      const tint = tintRoll < 0.2 ? "255, 226, 186" : tintRoll < 0.48 ? "204, 214, 255" : "255, 255, 255";
      return {
        x: rand(0, width),
        y: Math.pow(Math.random(), 1.4) * height * 0.72,
        radius: rand(0.35, 1.3),
        alpha: rand(0.25, 0.8),
        speed: rand(0.0009, 0.0027),
        phase: rand(0, Math.PI * 2),
        tint,
      };
    });
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    draw(performance.now());
  }

  function drawMeteor(time) {
    if (!meteor && time > nextMeteorAt) {
      meteor = {
        x: rand(width * 0.14, width * 0.86),
        y: rand(height * 0.08, height * 0.3),
        vx: rand(0.34, 0.48),
        vy: rand(0.16, 0.22),
        bornAt: time,
        life: rand(680, 920),
      };
      nextMeteorAt = time + rand(4600, 8800);
    }

    if (!meteor) return;

    const age = time - meteor.bornAt;
    if (age > meteor.life) {
      meteor = null;
      return;
    }

    const progress = age / meteor.life;
    const fade = Math.sin(Math.PI * progress);
    const x = meteor.x + meteor.vx * age;
    const y = meteor.y + meteor.vy * age;
    const tail = 115;
    const tailX = x - meteor.vx * tail;
    const tailY = y - meteor.vy * tail;

    const trail = ctx.createLinearGradient(x, y, tailX, tailY);
    trail.addColorStop(0, `rgba(255, 242, 218, ${0.9 * fade})`);
    trail.addColorStop(0.35, `rgba(255, 226, 186, ${0.35 * fade})`);
    trail.addColorStop(1, "rgba(255, 226, 186, 0)");

    ctx.strokeStyle = trail;
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 248, 234, ${0.95 * fade})`;
    ctx.fill();
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);

    const calm = motionQuery.matches;

    for (const star of stars) {
      const twinkle = calm ? 0.82 : 0.68 + 0.32 * Math.sin(time * star.speed + star.phase);
      const alpha = star.alpha * twinkle;

      if (star.radius > 1.05) {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius * 2.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${star.tint}, ${alpha * 0.1})`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${star.tint}, ${alpha})`;
      ctx.fill();
    }

    if (!calm) drawMeteor(time);
  }

  function loop(time) {
    draw(time);
    rafId = window.requestAnimationFrame(loop);
  }

  function start() {
    if (rafId) return;
    if (motionQuery.matches) {
      draw(performance.now());
      return;
    }
    nextMeteorAt = performance.now() + rand(2400, 4600);
    rafId = window.requestAnimationFrame(loop);
  }

  function stop() {
    if (!rafId) return;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 120);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  const onMotionChange = () => {
    stop();
    start();
  };
  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", onMotionChange);
  } else if (typeof motionQuery.addListener === "function") {
    motionQuery.addListener(onMotionChange);
  }

  resize();
  start();
})();
