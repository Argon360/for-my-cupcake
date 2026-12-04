/* Interactive Application Loop, Touch/Swipe Gestures, and Letter Modal */

(function () {
  "use strict";

  const { WebAsciiCanvas, WebAmbientAudio } = window.AsciiEngine;
  const chapters = window.AsciiChapters;

  const canvasEl = document.getElementById("ascii-canvas");
  const canvas = new WebAsciiCanvas(canvasEl);
  const audio = new WebAmbientAudio();

  const headerTitle = document.getElementById("chapter-title");
  const headerCouplet = document.getElementById("chapter-couplet");
  const quoteLine = document.getElementById("quote-line");
  const progressFill = document.getElementById("progress-fill");
  const dotsContainer = document.getElementById("chapter-dots");

  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnLetter = document.getElementById("btn-letter");
  const btnPause = document.getElementById("btn-pause");
  const btnMute = document.getElementById("btn-mute");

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

  let chapterIdx = 0;
  let chapterTime = 0;
  let globalTime = 0;
  let paused = false;
  let lastFrameMs = performance.now();
  let ripples = [];
  let letterOpen = false;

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

  function syncChapterChrome() {
    const meta = chapters[chapterIdx].meta;
    document.documentElement.style.setProperty("--accent", meta.accent);
    headerTitle.textContent = `${meta.number} · ${meta.title}`;
    headerCouplet.textContent = meta.couplet;

    dotButtons.forEach((btn, idx) => {
      btn.classList.toggle("active", idx === chapterIdx);
    });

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
      populateLetterModal();
      letterModal.classList.remove("hidden");
      btnLetter.classList.add("is-active");
    } else {
      letterModal.classList.add("hidden");
      btnLetter.classList.remove("is-active");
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

  letterModal.addEventListener("click", (ev) => {
    if (ev.target === letterModal) toggleLetter(false);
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
    } else if (ev.key === "Escape" && letterOpen) {
      toggleLetter(false);
    } else if (ev.key === " " || ev.key === "p" || ev.key === "P") {
      if (!letterOpen) {
        ev.preventDefault();
        togglePause();
      }
    } else if (ev.key === "m" || ev.key === "M") {
      toggleMute();
    }
  });

  // Pointer ripples + horizontal swipe gesture
  let dragActive = false;
  let swipeStartX = 0;
  let swipeStartY = 0;
  let lastTrailMs = 0;

  canvasEl.addEventListener("pointerdown", (ev) => {
    dragActive = true;
    swipeStartX = ev.clientX;
    swipeStartY = ev.clientY;
    spawnRipple(ev.clientX, ev.clientY);
  });

  canvasEl.addEventListener("pointermove", (ev) => {
    if (!dragActive) return;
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
    }
  });

  window.addEventListener("resize", () => canvas.resize());

  // Main animation loop
  function frame(nowMs) {
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    const current = chapters[chapterIdx];
    if (!paused) {
      globalTime += dt;
      chapterTime += dt;
      if (chapterTime >= current.duration) {
        selectChapter(chapterIdx + 1);
      }
    }

    ripples.forEach((rp) => {
      rp.age += dt;
    });
    ripples = ripples.filter((rp) => rp.age < rp.life);

    current.render(canvas, globalTime);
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
