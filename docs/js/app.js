/* Interactive Application Loop, Mini-Interactions, Secret Keepsake & Fireworks */

(function () {
  "use strict";

  const { WebAsciiCanvas, WebAmbientAudio } = window.AsciiEngine;
  const chapters = window.AsciiChapters;

  const STORAGE_KEY = "for_cupcake_moments_v1";

  const QUEST_PROMPTS = [
    {
      todo: (n) => `Tap the heart to feel it beat (${n}/3)`,
      done: "Moment I collected: You stayed ♥",
      toast: "Moment I unlocked — \"You quietly became a habit ♥\"",
    },
    {
      todo: (n) => `Tap the waves to float 3 glowing diyas (${n}/3)`,
      done: "Moment II collected: Stability. Peace. Home. ♥",
      toast: "Moment II unlocked — \"Stability. Peace. Home. ♥\"",
    },
    {
      todo: (n) => `Tap to water the plant & bloom the rose (${n}/3)`,
      done: "Moment III collected: Growing together, unhurried ♥",
      toast: "Moment III unlocked — \"Patiently waiting for it to bloom ♥\"",
    },
    {
      todo: (n) => `Tap the cupcake for Bub's 15% meter (${n * 5}%/15%)`,
      done: "Moment IV collected: Two absolute idiots ♥",
      toast: "Moment IV unlocked — \"15% irritation limit reached! ♥\"",
    },
    {
      todo: (n) => `Tap to pull Shruti & Dhiraj's stars closer (${n}/3)`,
      done: "Moment V collected: Every single day ♥",
      toast: "Moment V unlocked — \"I'd still choose you. Every single day. ♥\"",
    },
  ];

  const canvasEl = document.getElementById("ascii-canvas");
  const canvas = new WebAsciiCanvas(canvasEl);
  const audio = new WebAmbientAudio();

  const headerTitle = document.getElementById("chapter-title");
  const headerCouplet = document.getElementById("chapter-couplet");
  const questHint = document.getElementById("quest-hint");
  const jarBtn = document.getElementById("btn-memory-jar");
  const jarCount = document.getElementById("jar-count");
  const quoteLine = document.getElementById("quote-line");
  const progressFill = document.getElementById("progress-fill");
  const dotsContainer = document.getElementById("chapter-dots");

  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnLetter = document.getElementById("btn-letter");
  const btnPause = document.getElementById("btn-pause");
  const btnMute = document.getElementById("btn-mute");
  const btnSecret = document.getElementById("btn-secret");

  const welcomeCurtain = document.getElementById("welcome-curtain");
  const btnEnter = document.getElementById("btn-enter");

  const letterModal = document.getElementById("letter-modal");
  const letterKicker = document.getElementById("letter-modal-kicker");
  const letterTitle = document.getElementById("letter-modal-title");
  const letterCouplet = document.getElementById("letter-modal-couplet");
  const letterBody = document.getElementById("letter-body");
  const btnCloseLetter = document.getElementById("btn-close-letter");
  const btnLetterPrev = document.getElementById("btn-letter-prev");
  const btnLetterNext = document.getElementById("btn-letter-next");

  const secretModal = document.getElementById("secret-modal");
  const btnCloseSecret = document.getElementById("btn-close-secret");
  const btnFireworks = document.getElementById("btn-fireworks");
  const btnReplayGame = document.getElementById("btn-replay-game");
  const momentToast = document.getElementById("moment-toast");

  let chapterIdx = 0;
  let chapterTime = 0;
  let globalTime = 0;
  let paused = false;
  let lastFrameMs = performance.now();
  let lastInteractionTime = -99;
  let ripples = [];
  let fireworks = [];
  let letterOpen = false;
  let secretOpen = false;
  let toastTimer = null;

  const gameState = {
    progress: loadProgress(),
    heartBoost: 0,
    cupcakeBounce: 0,
    harmonyBoost: 0,
    lanterns: [],
    waterDrops: [],
  };

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === chapters.length) {
          return parsed.map((v) => Math.max(0, Math.min(3, Number(v) || 0)));
        }
      }
    } catch (_) {
      // Ignore storage errors in private browsing.
    }
    return new Array(chapters.length).fill(0);
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState.progress));
    } catch (_) {
      // Ignore storage errors.
    }
  }

  function unlockedCount() {
    return gameState.progress.filter((v) => v >= 3).length;
  }

  function showToast(msg) {
    momentToast.textContent = msg;
    momentToast.classList.remove("hidden");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      momentToast.classList.add("hidden");
    }, 3400);
  }

  // Build chapter indicator dots
  const dotButtons = chapters.map((ch, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dot-btn";
    btn.title = ch.meta.title;
    btn.setAttribute("aria-label", `Chapter ${idx + 1}: ${ch.meta.title}`);
    btn.addEventListener("click", () => selectChapter(idx));
    dotsContainer.appendChild(btn);
    return btn;
  });

  function syncGameHud() {
    const totalDone = unlockedCount();
    jarCount.textContent = `${totalDone} / 5 ♥`;
    jarBtn.classList.toggle("complete", totalDone === 5);
    btnSecret.classList.toggle("hidden", totalDone < 5);

    const p = gameState.progress[chapterIdx];
    const q = QUEST_PROMPTS[chapterIdx];
    if (p >= 3) {
      questHint.textContent = q.done;
      questHint.classList.add("done");
    } else {
      questHint.textContent = q.todo(p);
      questHint.classList.remove("done");
    }
  }

  function syncChapterChrome() {
    const meta = chapters[chapterIdx].meta;
    document.documentElement.style.setProperty("--accent", meta.accent);
    headerTitle.textContent = `${meta.number} · ${meta.title}`;
    headerCouplet.textContent = meta.couplet;

    dotButtons.forEach((btn, idx) => {
      btn.classList.toggle("active", idx === chapterIdx);
    });

    syncGameHud();
    if (letterOpen) {
      populateLetterModal();
    }
  }

  function populateLetterModal() {
    const meta = chapters[chapterIdx].meta;
    letterKicker.textContent = meta.number;
    letterTitle.textContent = meta.letterTitle;
    letterCouplet.textContent = meta.couplet;
    letterBody.innerHTML = "";
    meta.letterParagraphs.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      letterBody.appendChild(p);
    });
    const sign = document.createElement("p");
    sign.className = "letter-sign";
    sign.textContent = meta.letterSign;
    letterBody.appendChild(sign);
    letterBody.scrollTop = 0;
  }

  function selectChapter(idx) {
    chapterIdx = ((idx % chapters.length) + chapters.length) % chapters.length;
    chapterTime = 0;
    syncChapterChrome();
  }

  function toggleLetter(force) {
    letterOpen = typeof force === "boolean" ? force : !letterOpen;
    if (letterOpen) {
      toggleSecret(false);
      populateLetterModal();
      letterModal.classList.remove("hidden");
      btnLetter.classList.add("is-active");
    } else {
      letterModal.classList.add("hidden");
      btnLetter.classList.remove("is-active");
    }
  }

  function toggleSecret(force) {
    secretOpen = typeof force === "boolean" ? force : !secretOpen;
    if (secretOpen) {
      secretModal.classList.remove("hidden");
      btnSecret.classList.add("is-active");
    } else {
      secretModal.classList.add("hidden");
      btnSecret.classList.remove("is-active");
    }
  }

  function togglePause() {
    paused = !paused;
    btnPause.textContent = paused ? "▶" : "⏸";
    btnPause.classList.toggle("is-active", paused);
  }

  function toggleMute() {
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? "♪̸" : "♪";
    btnMute.classList.toggle("is-active", muted);
  }

  function spawnRipple(clientX, clientY) {
    const nx = ((clientX / canvas.width) * 2.0 - 1.0) * canvas.aspect;
    const ny = (clientY / canvas.height) * 2.0 - 1.0;
    ripples.push({
      x: nx,
      y: ny,
      age: 0,
      life: 1.05,
      color: chapters[chapterIdx].meta.accentRgb,
    });
    if (ripples.length > 10) ripples.shift();
    return [nx, ny];
  }

  function launchFireworksBurst(count = 5) {
    const palette = [
      [255, 118, 152],
      [255, 208, 162],
      [142, 206, 245],
      [244, 134, 168],
      [255, 232, 180],
    ];
    for (let b = 0; b < count; b++) {
      const cx = (Math.random() - 0.5) * 1.1 * canvas.aspect;
      const cy = -0.55 + Math.random() * 0.7;
      const col = palette[b % palette.length];
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const speed = 0.25 + Math.random() * 0.35;
        fireworks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          age: -b * 0.18,
          life: 1.35,
          color: col,
          ch: i % 3 === 0 ? "♥" : i % 2 === 0 ? "*" : "+",
        });
      }
    }
  }

  function drawFireworks(dt) {
    if (fireworks.length === 0) return;
    fireworks.forEach((fw) => {
      fw.age += dt;
      if (fw.age < 0 || fw.age >= fw.life) return;
      const px = fw.x + fw.vx * fw.age;
      const py = fw.y + fw.vy * fw.age + 0.14 * fw.age * fw.age;
      const fade = 1.0 - fw.age / fw.life;
      const col = Math.round(((px / canvas.aspect + 1.0) * 0.5) * canvas.cols);
      const row = Math.round(((py + 1.0) * 0.5) * canvas.rows);
      const rgb = `rgb(${Math.round(fw.color[0] * fade)},${Math.round(fw.color[1] * fade)},${Math.round(fw.color[2] * fade)})`;
      canvas.setCell(row, col, fw.ch, rgb);
    });
    fireworks = fireworks.filter((fw) => fw.age < fw.life);
  }

  function handleChapterTap(nx, ny) {
    lastInteractionTime = globalTime;

    // Visual response for each chapter
    if (chapterIdx === 0) {
      gameState.heartBoost = 1.0;
    } else if (chapterIdx === 1) {
      gameState.lanterns.push({
        x: nx,
        y: Math.max(0.0, ny),
        age: 0,
        life: 6.5,
        seed: Math.random() * 10,
      });
      if (gameState.lanterns.length > 10) gameState.lanterns.shift();
    } else if (chapterIdx === 2) {
      for (let i = 0; i < 8; i++) {
        gameState.waterDrops.push({
          x: nx + (Math.random() - 0.5) * 0.16,
          y: ny - 0.12 + Math.random() * 0.08,
          vy: 0.75 + Math.random() * 0.4,
          age: 0,
          life: 0.85,
        });
      }
    } else if (chapterIdx === 3) {
      gameState.cupcakeBounce = 1.0;
    } else if (chapterIdx === 4) {
      gameState.harmonyBoost = 1.0;
    }

    const prev = gameState.progress[chapterIdx];
    if (prev < 3) {
      gameState.progress[chapterIdx] = prev + 1;
      saveProgress();
      const justUnlocked = gameState.progress[chapterIdx] === 3;
      audio.playChime(chapterIdx + prev, justUnlocked);
      syncGameHud();

      if (justUnlocked) {
        showToast(QUEST_PROMPTS[chapterIdx].toast);
        if (unlockedCount() === 5) {
          launchFireworksBurst(6);
          window.setTimeout(() => {
            showToast("All 5 Moments Unlocked! Tap 'Secret ♥' to open your promise ✨");
            toggleSecret(true);
          }, 900);
        }
      }
    } else {
      audio.playChime(chapterIdx, false);
    }
  }

  // Welcome curtain entrance
  btnEnter.addEventListener("click", () => {
    welcomeCurtain.classList.add("hidden");
    audio.start();
  });

  // Control buttons
  btnPrev.addEventListener("click", () => selectChapter(chapterIdx - 1));
  btnNext.addEventListener("click", () => selectChapter(chapterIdx + 1));
  btnLetter.addEventListener("click", () => toggleLetter());
  btnCloseLetter.addEventListener("click", () => toggleLetter(false));
  btnLetterPrev.addEventListener("click", () => selectChapter(chapterIdx - 1));
  btnLetterNext.addEventListener("click", () => selectChapter(chapterIdx + 1));
  btnPause.addEventListener("click", togglePause);
  btnMute.addEventListener("click", toggleMute);

  btnSecret.addEventListener("click", () => toggleSecret());
  btnCloseSecret.addEventListener("click", () => toggleSecret(false));
  btnFireworks.addEventListener("click", () => {
    toggleSecret(false);
    launchFireworksBurst(7);
    audio.playChime(4, true);
  });
  btnReplayGame.addEventListener("click", () => {
    gameState.progress = new Array(chapters.length).fill(0);
    saveProgress();
    syncGameHud();
    toggleSecret(false);
    showToast("Moments reset — tap through each chapter again ♥");
  });

  jarBtn.addEventListener("click", () => {
    if (unlockedCount() === 5) {
      toggleSecret(true);
    } else {
      const nextTodo = gameState.progress.findIndex((v) => v < 3);
      if (nextTodo >= 0 && nextTodo !== chapterIdx) {
        selectChapter(nextTodo);
        showToast(`Chapter ${nextTodo + 1} has a little moment waiting ♥`);
      } else {
        showToast(QUEST_PROMPTS[chapterIdx].todo(gameState.progress[chapterIdx]));
      }
    }
  });

  letterModal.addEventListener("click", (ev) => {
    if (ev.target === letterModal) toggleLetter(false);
  });
  secretModal.addEventListener("click", (ev) => {
    if (ev.target === secretModal) toggleSecret(false);
  });

  // Keyboard navigation
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowRight" || ev.key === "n" || ev.key === "N") {
      selectChapter(chapterIdx + 1);
    } else if (ev.key === "ArrowLeft" || ev.key === "b" || ev.key === "B") {
      selectChapter(chapterIdx - 1);
    } else if (ev.key >= "1" && ev.key <= "5") {
      selectChapter(Number(ev.key) - 1);
    } else if (ev.key === "l" || ev.key === "L") {
      toggleLetter();
    } else if (ev.key === "Escape") {
      if (letterOpen) toggleLetter(false);
      else if (secretOpen) toggleSecret(false);
    } else if (ev.key === " " || ev.key === "p" || ev.key === "P") {
      if (!letterOpen && !secretOpen) {
        ev.preventDefault();
        togglePause();
      }
    } else if (ev.key === "m" || ev.key === "M") {
      toggleMute();
    }
  });

  // Pointer ripples + mini-interaction taps + horizontal swipe gesture
  let dragActive = false;
  let swipeStartX = 0;
  let swipeStartY = 0;
  let movedFar = false;
  let lastTrailMs = 0;

  canvasEl.addEventListener("pointerdown", (ev) => {
    dragActive = true;
    movedFar = false;
    swipeStartX = ev.clientX;
    swipeStartY = ev.clientY;
    spawnRipple(ev.clientX, ev.clientY);
  });

  canvasEl.addEventListener("pointermove", (ev) => {
    if (!dragActive) return;
    if (Math.hypot(ev.clientX - swipeStartX, ev.clientY - swipeStartY) > 20) {
      movedFar = true;
    }
    const now = performance.now();
    if (now - lastTrailMs > 120) {
      lastTrailMs = now;
      spawnRipple(ev.clientX, ev.clientY);
    }
  });

  window.addEventListener("pointerup", (ev) => {
    if (!dragActive) return;
    dragActive = false;
    const dx = ev.clientX - swipeStartX;
    const dy = ev.clientY - swipeStartY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) selectChapter(chapterIdx + 1);
      else selectChapter(chapterIdx - 1);
      return;
    }
    if (!movedFar && ev.target === canvasEl) {
      const [nx, ny] = spawnRipple(ev.clientX, ev.clientY);
      handleChapterTap(nx, ny);
    }
  });

  window.addEventListener("resize", () => canvas.resize());

  // Main animation loop
  function frame(nowMs) {
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    const current = chapters[chapterIdx];
    const activelyPlaying = globalTime - lastInteractionTime < 9.0;
    if (!paused) {
      globalTime += dt;
      chapterTime += dt;
      if (chapterTime >= current.duration) {
        if (activelyPlaying) {
          chapterTime = current.duration - 2.5;
        } else {
          selectChapter(chapterIdx + 1);
        }
      }
    }

    // Decay transient interactive effects
    gameState.heartBoost = Math.max(0, gameState.heartBoost - dt * 1.8);
    gameState.cupcakeBounce = Math.max(0, gameState.cupcakeBounce - dt * 2.4);
    gameState.harmonyBoost = Math.max(0, gameState.harmonyBoost - dt * 0.7);
    gameState.lanterns.forEach((ln) => { ln.age += dt; });
    gameState.lanterns = gameState.lanterns.filter((ln) => ln.age < ln.life);
    gameState.waterDrops.forEach((wd) => { wd.age += dt; });
    gameState.waterDrops = gameState.waterDrops.filter((wd) => wd.age < wd.life);

    ripples.forEach((rp) => { rp.age += dt; });
    ripples = ripples.filter((rp) => rp.age < rp.life);

    current.render(canvas, globalTime, gameState);
    drawFireworks(dt);
    if (ripples.length > 0) {
      canvas.addRipples(ripples);
    }
    canvas.render();

    // Update bottom typewriter quote and progress bar
    const quotes = current.meta.quotes;
    const slotLen = current.duration / quotes.length;
    const qIdx = Math.min(quotes.length - 1, Math.floor(chapterTime / slotLen));
    const localT = chapterTime - qIdx * slotLen;
    const quote = quotes[qIdx];
    const charsShown = Math.min(quote.length, Math.max(1, Math.floor(localT * 36)));
    quoteLine.textContent = quote.slice(0, charsShown);

    const fade = Math.min(1, localT / 0.45) * Math.min(1, Math.max(0, (slotLen - localT) / 0.5));
    quoteLine.style.opacity = fade.toFixed(2);
    progressFill.style.width = `${Math.min(100, (chapterTime / current.duration) * 100).toFixed(1)}%`;

    window.requestAnimationFrame(frame);
  }

  const params = new URLSearchParams(window.location.search);
  const initialChapter = Number(params.get("chapter"));
  if (initialChapter >= 1 && initialChapter <= chapters.length) {
    chapterIdx = initialChapter - 1;
  }
  if (params.get("open") === "1") {
    welcomeCurtain.classList.add("hidden");
    welcomeCurtain.style.display = "none";
  }

  syncChapterChrome();
  window.requestAnimationFrame(frame);
})();
