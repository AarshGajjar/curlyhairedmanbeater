(() => {
  "use strict";

  const body = document.body;
  const gate = document.getElementById("gate");
  const continueBtn = document.getElementById("continue-btn");
  const scene = document.getElementById("scene");
  const music = document.getElementById("bg-music");
  const muteBtn = document.getElementById("mute-btn");

  const spotCrimson = document.getElementById("spot-crimson");
  const spotAmber = document.getElementById("spot-amber");
  const avatarParallax = document.getElementById("avatar-parallax");
  const avatarHr1 = document.getElementById("avatar-hr1");
  const avatarHr2 = document.getElementById("avatar-hr2");
  const eyeGlint = document.getElementById("eye-glint");

  const beat1 = document.getElementById("beat-1");
  const beat2 = document.getElementById("beat-2");
  const beat3 = document.getElementById("beat-3");

  const promptModal = document.getElementById("prompt-modal");
  const yesBtn = document.getElementById("yes-btn");
  const noBtn = document.getElementById("no-btn");
  const celebrateModal = document.getElementById("celebrate-modal");
  const waBtn = document.getElementById("wa-btn");
  const toastEl = document.getElementById("toast");

  const embersCanvas = document.getElementById("embers-canvas");
  const confettiCanvas = document.getElementById("confetti-canvas");

  const NO_LABELS = [
    "No",
    "Nice try",
    "Wrong button",
    "Stop chasing me",
    "Be serious rn",
    "My feelings 😭",
    "Give up already",
  ];

  const WHATSAPP_NUMBER = "919998990677";
  const WHATSAPP_TEXT = "yes aarsh!! i want you to have your way with me";
  waBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;

  let audioFadeTimer = null;
  let handrubTimer = null;
  let toastTimer = null;
  let timelineRaf = null;
  let startedAt = 0;
  let started = false;
  let promptActive = false;
  let celebrated = false;
  let dodgeCount = 0;
  let lastDodgeAt = 0;

  // Timeline synced directly to trimmed Chrishan - Sin City.mp3 ("Sin..." drops ~7.8s)
  const CUES = {
    beat1: 0.7,
    beat2: 3.7,
    lookup: 7.8,
    beat3: 7.8,
    prompt: 11.6,
  };
  const cueFired = { beat1: false, lookup: false, beat2: false, beat3: false, prompt: false };

  // ---------- Toast ----------
  function showToast(msg, ms = 2400) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  // ---------- Audio fade-in (verified Chrishan - Sin City.mp3 starts at 0.0s) ----------
  function startMusic() {
    music.volume = 0;
    const playPromise = music.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise.catch(() => {});
    }

    const targetVol = 0.85;
    const startTime = performance.now();
    const fadeMs = 1400;
    clearInterval(audioFadeTimer);
    audioFadeTimer = setInterval(() => {
      const t = Math.min(1, (performance.now() - startTime) / fadeMs);
      music.volume = targetVol * t * t;
      if (t >= 1) clearInterval(audioFadeTimer);
    }, 35);
  }

  muteBtn.addEventListener("click", () => {
    music.muted = !music.muted;
    muteBtn.querySelector(".mute-icon").textContent = music.muted ? "🔇" : "🔊";
    muteBtn.setAttribute("aria-label", music.muted ? "Unmute music" : "Mute music");
    muteBtn.title = music.muted ? "Unmute music" : "Mute music";
  });

  // ---------- Mouse-tracking spotlight & subtle parallax ----------
  const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 };
  const smooth = { x: pointer.x, y: pointer.y };

  window.addEventListener(
    "mousemove",
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (promptActive && !celebrated) {
        checkCursorProximity(e.clientX, e.clientY);
      }
    },
    { passive: true }
  );

  function tickParallax() {
    smooth.x += (pointer.x - smooth.x) * 0.06;
    smooth.y += (pointer.y - smooth.y) * 0.06;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const nx = smooth.x / w - 0.5;
    const ny = smooth.y / h - 0.5;

    spotCrimson.style.left = `${smooth.x - 90 + nx * 36}px`;
    spotCrimson.style.top = `${smooth.y + 10 + ny * 26}px`;
    spotAmber.style.left = `${smooth.x + 130 - nx * 44}px`;
    spotAmber.style.top = `${smooth.y - 30 - ny * 24}px`;
    avatarParallax.style.transform = `translate(${(-nx * 14).toFixed(1)}px, ${(-ny * 8).toFixed(1)}px)`;

    requestAnimationFrame(tickParallax);
  }
  requestAnimationFrame(tickParallax);

  // ---------- Subtle drifting embers ----------
  const emberCtx = embersCanvas.getContext("2d");
  const embers = [];

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [embersCanvas, confettiCanvas]) {
      c.width = Math.floor(window.innerWidth * dpr);
      c.height = Math.floor(window.innerHeight * dpr);
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  window.addEventListener("resize", () => {
    resizeCanvases();
    if (noBtn.classList.contains("runaway") && !celebrated) {
      dodgeNoButton(true);
    }
  });
  resizeCanvases();

  function spawnEmber(randomY = false) {
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : window.innerHeight + 12,
      r: 0.9 + Math.random() * 2.1,
      vy: 0.28 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.25,
      wobble: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.48,
      hue: Math.random() > 0.42 ? 32 : 352, // amber or crimson
    };
  }

  for (let i = 0; i < 42; i++) embers.push(spawnEmber(true));

  function tickEmbers() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    emberCtx.clearRect(0, 0, w, h);

    if (started) {
      for (let i = 0; i < embers.length; i++) {
        const p = embers[i];
        p.wobble += 0.012;
        p.y -= p.vy;
        p.x += p.vx + Math.sin(p.wobble) * 0.22;
        const fade = Math.max(0, Math.min(1, p.y / (h * 0.85)));
        emberCtx.beginPath();
        emberCtx.fillStyle = `hsla(${p.hue}, 96%, 64%, ${(p.alpha * fade).toFixed(3)})`;
        emberCtx.shadowBlur = 10;
        emberCtx.shadowColor = `hsla(${p.hue}, 100%, 58%, 0.6)`;
        emberCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        emberCtx.fill();
        if (p.y < -16 || p.x < -20 || p.x > w + 20) embers[i] = spawnEmber(false);
      }
      emberCtx.shadowBlur = 0;
    }
    requestAnimationFrame(tickEmbers);
  }
  requestAnimationFrame(tickEmbers);

  // ---------- Choreographed reveal synced to song lyrics ----------
  function syncTimeline() {
    if (celebrated) return;
    // Prefer real audio playback clock so Beat 3 hits right on "Sin..."; fallback if audio is blocked
    const t = music.currentTime > 0 ? music.currentTime : (performance.now() - startedAt) / 1000;

    if (!cueFired.beat1 && t >= CUES.beat1) {
      cueFired.beat1 = true;
      beat1.classList.add("show");
    }
    if (!cueFired.lookup && t >= CUES.lookup) {
      cueFired.lookup = true;
      clearInterval(handrubTimer);
      body.classList.remove("phase-handrub");
      body.classList.add("phase-lookup");
      eyeGlint.classList.remove("play");
      void eyeGlint.offsetWidth;
      eyeGlint.classList.add("play");
    }
    if (!cueFired.beat2 && t >= CUES.beat2) {
      cueFired.beat2 = true;
      beat2.classList.add("show");
    }
    if (!cueFired.beat3 && t >= CUES.beat3) {
      cueFired.beat3 = true;
      beat3.classList.add("show");
    }
    if (!cueFired.prompt && t >= CUES.prompt) {
      cueFired.prompt = true;
      promptActive = true;
      document.title = "😈 let me hit";
      body.classList.remove("phase-lookup");
      body.classList.add("phase-prompt");
      promptModal.setAttribute("aria-hidden", "false");
      return;
    }

    timelineRaf = requestAnimationFrame(syncTimeline);
  }

  function startExperience() {
    if (started) return;
    started = true;
    startedAt = performance.now();

    body.classList.remove("state-gate");
    body.classList.add("state-cinema", "phase-handrub");
    scene.setAttribute("aria-hidden", "false");
    gate.setAttribute("aria-hidden", "true");

    startMusic();

    // Alternate handrub frames smoothly until lookup cue
    let showFrame2 = false;
    avatarHr1.classList.add("active");
    avatarHr2.classList.remove("active");
    handrubTimer = setInterval(() => {
      showFrame2 = !showFrame2;
      avatarHr1.classList.toggle("active", !showFrame2);
      avatarHr2.classList.toggle("active", showFrame2);
    }, 270);

    timelineRaf = requestAnimationFrame(syncTimeline);
  }

  continueBtn.addEventListener("click", startExperience);

  // ---------- Runaway "No" physics (stays teasingly near cursor, never reachable) ----------
  const RADAR_RADIUS = 82;

  function rectsOverlap(a, b, pad = 20) {
    return !(
      a.right + pad < b.left ||
      a.left - pad > b.right ||
      a.bottom + pad < b.top ||
      a.top - pad > b.bottom
    );
  }

  function distanceToRect(cx, cy, rect) {
    const dx = Math.max(rect.left - cx, 0, cx - rect.right);
    const dy = Math.max(rect.top - cy, 0, cy - rect.bottom);
    return Math.hypot(dx, dy);
  }

  function checkCursorProximity(mx, my) {
    const now = performance.now();
    if (now - lastDodgeAt < 120) return;
    const rect = noBtn.getBoundingClientRect();
    if (rect.width === 0) return;
    if (distanceToRect(mx, my, rect) < RADAR_RADIUS) {
      dodgeNoButton(false, mx, my);
    }
  }

  function promoteNoToFixed() {
    if (noBtn.classList.contains("runaway")) return;
    const rect = noBtn.getBoundingClientRect();
    scene.appendChild(noBtn);
    noBtn.classList.add("runaway");
    noBtn.style.left = `${rect.left}px`;
    noBtn.style.top = `${rect.top}px`;
    void noBtn.offsetWidth;
  }

  function dodgeNoButton(silentClamp = false, cursorX = pointer.x, cursorY = pointer.y) {
    if (celebrated || !promptActive) return;
    lastDodgeAt = performance.now();
    promoteNoToFixed();

    if (!silentClamp) {
      dodgeCount += 1;
      const labelIdx = Math.min(dodgeCount, NO_LABELS.length - 1);
      noBtn.textContent = NO_LABELS[labelIdx];

      const noScale = Math.max(0.76, 1 - dodgeCount * 0.04);
      const yesScale = Math.min(1.42, 1 + dodgeCount * 0.065);
      const yesGlow = Math.min(0.82, 0.38 + dodgeCount * 0.07);
      noBtn.style.setProperty("--no-scale", noScale.toFixed(3));
      yesBtn.style.setProperty("--yes-scale", yesScale.toFixed(3));
      yesBtn.style.setProperty("--yes-glow", yesGlow.toFixed(2));
    }

    const noRect = noBtn.getBoundingClientRect();
    const yesRect = yesBtn.getBoundingClientRect();
    const letterbox = parseFloat(getComputedStyle(document.querySelector(".letterbox-top")).height) || 52;
    const margin = 24;
    const minX = margin;
    const maxX = Math.max(minX, window.innerWidth - noRect.width - margin);
    const minY = letterbox + margin;
    const maxY = Math.max(minY, window.innerHeight - letterbox - noRect.height - margin);

    const halfW = noRect.width / 2;
    const halfH = noRect.height / 2;
    const baseAngle = Math.atan2(noRect.top + halfH - cursorY, noRect.left + halfW - cursorX);
    let bestX = minX;
    let bestY = minY;
    let bestEdgeDist = -1;

    // Sample an elliptical ring right outside the radar radius so it stays close but unreachable
    for (let i = 0; i < 36; i++) {
      const spread = (Math.random() - 0.5) * Math.PI * 1.45;
      const angle = baseAngle + (i < 24 ? Math.PI * 0.45 * (Math.random() > 0.5 ? 1 : -1) + spread * 0.35 : (i / 12) * Math.PI * 2);
      const padDist = 26 + Math.random() * 48;
      const rx = RADAR_RADIUS + halfW + padDist;
      const ry = RADAR_RADIUS + halfH + padDist;
      const cx = Math.min(maxX, Math.max(minX, cursorX + Math.cos(angle) * rx - halfW));
      const cy = Math.min(maxY, Math.max(minY, cursorY + Math.sin(angle) * ry - halfH));
      const candidate = {
        left: cx,
        top: cy,
        right: cx + noRect.width,
        bottom: cy + noRect.height,
      };
      if (rectsOverlap(candidate, yesRect, 24)) continue;
      const edgeDist = distanceToRect(cursorX, cursorY, candidate);
      if (edgeDist >= RADAR_RADIUS + 14) {
        bestX = cx;
        bestY = cy;
        bestEdgeDist = edgeDist;
        break;
      }
      if (edgeDist > bestEdgeDist) {
        bestEdgeDist = edgeDist;
        bestX = cx;
        bestY = cy;
      }
    }

    noBtn.style.left = `${Math.round(bestX)}px`;
    noBtn.style.top = `${Math.round(bestY)}px`;
  }

  noBtn.addEventListener("mouseenter", (e) => dodgeNoButton(false, e.clientX, e.clientY));
  noBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    dodgeNoButton(false, e.clientX, e.clientY);
  });
  noBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dodgeNoButton(false, pointer.x, pointer.y);
  });

  // Keyboard anti-cheat: intercept Tab / Enter / Space targeting No
  document.addEventListener("keydown", (e) => {
    if (!promptActive || celebrated) return;

    const targetIsNo = e.target === noBtn || document.activeElement === noBtn;
    if (e.key === "Tab") {
      // Prevent Tab from ever navigating onto the No button
      const nextIsNo = document.activeElement === yesBtn && !e.shiftKey;
      if (nextIsNo || targetIsNo) {
        e.preventDefault();
        yesBtn.focus();
        showToast("Nice try using the keyboard. Still no.");
        dodgeNoButton(false);
      }
    } else if (targetIsNo && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      yesBtn.focus();
      showToast("Nice try using the keyboard. Still no.");
      dodgeNoButton(false);
    }
  });

  noBtn.addEventListener("focus", () => {
    if (!promptActive || celebrated) return;
    noBtn.blur();
    yesBtn.focus();
    showToast("Nice try using the keyboard. Still no.");
    dodgeNoButton(false);
  });

  // ---------- Confetti + Floating Emojis ----------
  const confCtx = confettiCanvas.getContext("2d");
  const particles = [];
  let confettiRunning = false;

  function fireBurst(originX, originY, count = 48) {
    const palette = ["#e11d38", "#fb7185", "#f59e0b", "#fde68a", "#ffffff", "#ff6b6b"];
    const emojis = ["🔥", "😈", "🎉"];
    for (let i = 0; i < count; i++) {
      const isEmoji = i % 7 === 0;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 5 + Math.random() * 11;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isEmoji ? 2 : 0),
        gravity: isEmoji ? 0.14 : 0.24,
        drag: 0.985,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        size: isEmoji ? 22 + Math.random() * 14 : 6 + Math.random() * 7,
        color: palette[i % palette.length],
        emoji: isEmoji ? emojis[Math.floor(Math.random() * emojis.length)] : null,
        life: 1,
        decay: 0.0065 + Math.random() * 0.006,
      });
    }
    if (!confettiRunning) {
      confettiRunning = true;
      requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    confCtx.clearRect(0, 0, w, h);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > h + 60) {
        particles.splice(i, 1);
        continue;
      }

      confCtx.save();
      confCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
      confCtx.translate(p.x, p.y);
      confCtx.rotate(p.rot);
      if (p.emoji) {
        confCtx.font = `${p.size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        confCtx.textAlign = "center";
        confCtx.textBaseline = "middle";
        confCtx.fillText(p.emoji, 0, 0);
      } else {
        confCtx.fillStyle = p.color;
        confCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      }
      confCtx.restore();
    }

    if (particles.length > 0) {
      requestAnimationFrame(tickConfetti);
    } else {
      confettiRunning = false;
      confCtx.clearRect(0, 0, w, h);
    }
  }

  // ---------- "Yes" payoff ----------
  yesBtn.addEventListener("click", () => {
    if (celebrated) return;
    celebrated = true;
    promptActive = false;

    document.title = "🎉 Saturday it is";
    noBtn.style.display = "none";
    toastEl.classList.remove("show");

    body.classList.remove("phase-prompt", "phase-lookup", "phase-handrub");
    body.classList.add("phase-celebrate");
    promptModal.setAttribute("aria-hidden", "true");
    celebrateModal.setAttribute("aria-hidden", "false");

    const w = window.innerWidth;
    const h = window.innerHeight;
    fireBurst(w * 0.5, h * 0.62, 68);
    setTimeout(() => fireBurst(w * 0.24, h * 0.68, 42), 240);
    setTimeout(() => fireBurst(w * 0.76, h * 0.68, 42), 420);
  });
})();
