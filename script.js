(() => {
  'use strict';

  // ==================== DOM ELEMENTS ====================
  const introStage = document.getElementById('introStage');
  const envelopeWrap = document.getElementById('envelopeWrap');
  const openLetterBtn = document.getElementById('openLetterBtn');

  const apologyStage = document.getElementById('apologyStage');
  const celebrationStage = document.getElementById('celebrationStage');
  const playground = document.getElementById('playground');

  const sorryBearImg = document.getElementById('sorryBearImg');
  const sorryBearFallback = document.getElementById('sorryBearFallback');
  const danceDuoStage = document.getElementById('danceDuoStage');

  const bunnyStage = document.getElementById('bunnyStage');
  const bunnyActor = document.getElementById('bunnyActor');
  const bunnyText = document.getElementById('bunnyText');
  const bunnyGifBadge = document.getElementById('bunnyGifBadge');
  const bunnyMoodImg = document.getElementById('bunnyMoodImg');

  const yesHolder = document.getElementById('yesHolder');
  const clickHerePointer = document.getElementById('clickHerePointer');
  const yesBtn = document.getElementById('yesBtn');
  const noSlot = document.getElementById('noSlot');
  const noBtn = document.getElementById('noBtn');
  const hintFooter = document.getElementById('hintFooter');

  const hugBtn = document.getElementById('hugBtn');
  const hugCountEl = document.getElementById('hugCount');
  const replayBtn = document.getElementById('replayBtn');
  const polaroidFrame = document.querySelector('.polaroid-frame');

  const teddyFrame = document.getElementById('teddyFrame');
  const floatingHeartsContainer = document.getElementById('floatingHearts');
  const confettiCanvas = document.getElementById('confettiCanvas');
  const soundToggle = document.getElementById('soundToggle');
  const musicHint = document.getElementById('musicHint');

  // ==================== GIF URLS & MESSAGES ====================
  const BUNNY_PLEAD_GIF = 'https://media.tenor.com/Wxe63y6jAvIAAAAM/cute-animals-baby-bunny.gif';
  const BUNNY_ANGRY_GIF = 'https://media.tenor.com/DvqcQp9zeiAAAAAM/bunny-angry-bunny.gif';

  const PLEADING_LINES = [
    'Pleaseee click Yes? 🥺🐰 Pretty please with a strawberry on top!',
    'Wait nooo, don’t chase that button! Click Yes please~ 🌸💕',
    'Look at my tiny bunny tears... 🥺💧 Please click Yes for the bear!',
    'Pretty pleaseee? 🍓 One tiny click on Yes makes everything sunny!'
  ];

  const ANGRY_LINES = [
    'Hmph!! 😠💢 No more running away! I took the YES button — CLICK HERE!! 👉💖',
    'Hey!! Still trying No?! 😤🐾 Look right here! CLICK YES RIGHT NOW!!',
    'Angry bunny mode!! 😠💢 I’m holding YES hostage — CLICK HERE!! 👇💗',
    'No is cancelled! 🐰💢 I got the YES button right here — CLICK IT!! 👉✨'
  ];

  // ==================== STATE ====================
  let noAttempts = 0;
  let lastTriggerTime = 0;
  let hugCount = 0;
  let soundEnabled = true;
  let audioCtx = null;
  let masterGain = null;
  let bgmTimerId = null;
  let bgmStarted = false;
  let bgmMode = 'apology'; // 'apology' | 'dance'
  let bgmStep = 0;

  // ==================== IMAGE FALLBACKS ====================
  function setupImageFallback(imgEl, fallbackEl, onFailCustom) {
    if (!imgEl) return;
    imgEl.addEventListener('error', () => {
      if (fallbackEl) {
        imgEl.classList.add('hidden');
        fallbackEl.classList.remove('hidden');
      }
      if (onFailCustom) onFailCustom();
    });
  }

  setupImageFallback(sorryBearImg, sorryBearFallback);
  setupImageFallback(bunnyMoodImg, null, () => {
    bunnyGifBadge.classList.add('hidden');
  });

  // ==================== CUTE WEB AUDIO SYNTH & BACKGROUND MUSIC ====================
  function getAudioContext() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.85;
        masterGain.connect(audioCtx.destination);
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = getAudioContext();
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  // Gentle music-box note helper for background music
  function playMusicBoxNote(freq, duration, volume, type = 'sine', detune = 0) {
    const ctx = getAudioContext();
    if (!ctx || !masterGain || !freq) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.03);
    overtone.stop(now + duration + 0.03);
  }

  // Tender heartfelt apology waltz melody (F major / C major warmth)
  const APOLOGY_MELODY = [
    [659.25, 261.63], [523.25, 0], [587.33, 392.0], [659.25, 0],
    [783.99, 261.63], [659.25, 0], [587.33, 392.0], [523.25, 0],
    [587.33, 220.0], [523.25, 0], [440.0, 329.63], [523.25, 0],
    [587.33, 174.61], [659.25, 0], [523.25, 261.63], [0, 0],
    [698.46, 174.61], [659.25, 0], [587.33, 261.63], [523.25, 0],
    [587.33, 196.0], [659.25, 0], [783.99, 293.66], [659.25, 0],
    [523.25, 220.0], [587.33, 0], [659.25, 329.63], [587.33, 0],
    [523.25, 261.63], [0, 0], [392.0, 196.0], [0, 0]
  ];

  // Joyful bouncy kawaii dance melody for Pushkar & Bhumika's happy dance
  const DANCE_MELODY = [
    [523.25, 261.63], [659.25, 0], [783.99, 392.0], [659.25, 0],
    [1046.5, 261.63], [880.0, 0], [783.99, 392.0], [659.25, 0],
    [587.33, 196.0], [659.25, 0], [783.99, 293.66], [880.0, 0],
    [783.99, 196.0], [659.25, 0], [587.33, 0], [0, 0],
    [698.46, 174.61], [880.0, 0], [1046.5, 261.63], [880.0, 0],
    [783.99, 220.0], [659.25, 0], [523.25, 329.63], [659.25, 0],
    [587.33, 196.0], [783.99, 0], [659.25, 246.94], [587.33, 0],
    [523.25, 261.63], [0, 0], [1046.5, 261.63], [0, 0]
  ];

  function scheduleNextBgmStep() {
    if (!soundEnabled || !bgmStarted) return;
    const sequence = bgmMode === 'dance' ? DANCE_MELODY : APOLOGY_MELODY;
    const stepMs = bgmMode === 'dance' ? 235 : 370;

    const [melodyFreq, bassFreq] = sequence[bgmStep % sequence.length];
    bgmStep += 1;

    if (melodyFreq) {
      playMusicBoxNote(melodyFreq, bgmMode === 'dance' ? 0.34 : 0.62, 0.038, 'sine');
    }
    if (bassFreq) {
      playMusicBoxNote(bassFreq, bgmMode === 'dance' ? 0.32 : 0.72, 0.024, 'triangle');
    }

    bgmTimerId = window.setTimeout(scheduleNextBgmStep, stepMs);
  }

  function startBackgroundMusic(mode) {
    if (mode) bgmMode = mode;
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    if (musicHint) musicHint.classList.add('faded');

    if (bgmStarted) return;
    bgmStarted = true;
    scheduleNextBgmStep();
  }

  function switchBgmMode(newMode) {
    if (bgmMode === newMode) return;
    bgmMode = newMode;
    bgmStep = 0;
    if (bgmTimerId) {
      window.clearTimeout(bgmTimerId);
      bgmTimerId = null;
    }
    if (bgmStarted && soundEnabled) {
      scheduleNextBgmStep();
    }
  }

  function stopBackgroundMusic() {
    bgmStarted = false;
    if (bgmTimerId) {
      window.clearTimeout(bgmTimerId);
      bgmTimerId = null;
    }
  }

  function playCutePleadSound() {
    playTone(520, 740, 0.14, 'triangle', 0.065, 0);
    playTone(660, 880, 0.16, 'sine', 0.055, 0.09);
  }

  function playCuteAngrySound() {
    playTone(320, 190, 0.14, 'square', 0.035, 0);
    playTone(260, 170, 0.16, 'triangle', 0.055, 0.1);
  }

  function playCelebrationSound() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      playTone(n, n * 1.02, 0.24, 'triangle', 0.07, idx * 0.08);
    });
  }

  function playHugSound() {
    playTone(587.33, 880, 0.18, 'sine', 0.065, 0);
    playTone(880, 1174.66, 0.2, 'triangle', 0.055, 0.08);
  }

  // Unlock & start background music on first user gesture (mobile + desktop friendly)
  function unlockAudioOnFirstGesture() {
    if (soundEnabled) {
      startBackgroundMusic();
    }
    window.removeEventListener('pointerdown', unlockAudioOnFirstGesture);
    window.removeEventListener('keydown', unlockAudioOnFirstGesture);
  }
  window.addEventListener('pointerdown', unlockAudioOnFirstGesture, { passive: true });
  window.addEventListener('keydown', unlockAudioOnFirstGesture, { passive: true });

  soundToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundToggle.classList.toggle('muted', !soundEnabled);
    soundToggle.querySelector('.sound-icon').textContent = soundEnabled ? '🎵' : '🔇';
    soundToggle.querySelector('.sound-label').textContent = soundEnabled ? 'Music On' : 'Muted';
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(soundEnabled ? 0.85 : 0.0001, audioCtx.currentTime, 0.04);
    }
    if (soundEnabled) {
      startBackgroundMusic();
      playCutePleadSound();
    } else {
      stopBackgroundMusic();
    }
  });

  // ==================== FLOATING AMBIENT HEARTS ====================
  const HEART_SYMBOLS = ['💗', '💖', '💕', '🌸', '✨', '🤍'];

  function spawnFloatingHeart() {
    const el = document.createElement('span');
    el.className = 'float-heart';
    el.textContent = HEART_SYMBOLS[Math.floor(Math.random() * HEART_SYMBOLS.length)];
    el.style.left = `${Math.random() * 96 + 2}%`;
    el.style.fontSize = `${14 + Math.random() * 16}px`;
    const duration = 7 + Math.random() * 6;
    el.style.animationDuration = `${duration}s`;
    floatingHeartsContainer.appendChild(el);
    window.setTimeout(() => el.remove(), duration * 1000);
  }

  for (let i = 0; i < 8; i += 1) {
    window.setTimeout(spawnFloatingHeart, i * 350);
  }
  window.setInterval(spawnFloatingHeart, 950);

  // ==================== MOVE "NO" BUTTON SAFELY ====================
  function moveNoButtonSafely() {
    // Move button directly under #playground so absolute coordinates match playground box
    if (noBtn.parentElement !== playground) {
      playground.appendChild(noBtn);
    }
    noBtn.classList.add('escaped');

    const pad = 12;
    const pgWidth = playground.clientWidth;
    const pgHeight = playground.clientHeight;
    const btnWidth = noBtn.offsetWidth || 96;
    const btnHeight = noBtn.offsetHeight || 44;

    const maxX = Math.max(pad, pgWidth - btnWidth - pad);
    const maxY = Math.max(pad, pgHeight - btnHeight - pad);

    // Measure Yes button & Bunny elements inside playground to avoid overlapping them
    const pgRect = playground.getBoundingClientRect();
    const toLocalBox = (el, margin = 12) => {
      const r = el.getBoundingClientRect();
      return {
        left: r.left - pgRect.left - margin,
        right: r.right - pgRect.left + margin,
        top: r.top - pgRect.top - margin,
        bottom: r.bottom - pgRect.top + margin
      };
    };

    const yesBox = toLocalBox(yesHolder, 14);
    const bunnyBox = toLocalBox(bunnyActor, 8);
    const bubbleBox = toLocalBox(document.getElementById('bunnyBubble'), 8);

    const overlaps = (cx, cy, box) =>
      cx < box.right &&
      cx + btnWidth > box.left &&
      cy < box.bottom &&
      cy + btnHeight > box.top;

    const currentX = parseFloat(noBtn.style.left) || pgWidth / 2;
    const currentY = parseFloat(noBtn.style.top) || pgHeight - 60;

    let bestClearAll = null;
    let bestClearYes = null;
    let bestClearAllScore = -Infinity;
    let bestClearYesScore = -Infinity;

    for (let i = 0; i < 60; i += 1) {
      const cx = pad + Math.random() * (maxX - pad);
      const cy = pad + Math.random() * (maxY - pad);

      if (overlaps(cx, cy, yesBox)) continue;

      const distFromCurrent = Math.hypot(cx - currentX, cy - currentY);
      if (distFromCurrent > bestClearYesScore) {
        bestClearYesScore = distFromCurrent;
        bestClearYes = { x: cx, y: cy };
      }

      if (!overlaps(cx, cy, bunnyBox) && !overlaps(cx, cy, bubbleBox)) {
        if (distFromCurrent > bestClearAllScore) {
          bestClearAllScore = distFromCurrent;
          bestClearAll = { x: cx, y: cy };
        }
      }
    }

    const chosen = bestClearAll || bestClearYes || { x: pad, y: maxY };
    const bestX = chosen.x;
    const bestY = chosen.y;

    const scaleNo = Math.max(0.78, 1 - noAttempts * 0.03);
    noBtn.style.left = `${Math.round(bestX)}px`;
    noBtn.style.top = `${Math.round(bestY)}px`;
    noBtn.style.transform = `scale(${scaleNo.toFixed(2)}) rotate(${(Math.random() * 14 - 7).toFixed(1)}deg)`;
  }

  // ==================== BUNNY CYCLE HANDLER ====================
  function triggerNoDodge(event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const now = Date.now();
    if (now - lastTriggerTime < 260) {
      return;
    }
    lastTriggerTime = now;

    noAttempts += 1;
    moveNoButtonSafely();

    // Gently grow Yes button slightly with each attempt
    const yesScale = Math.min(1.2, 1 + noAttempts * 0.03);
    yesBtn.style.transform = `scale(${yesScale.toFixed(2)})`;

    // Odd attempts (1, 3, 5...): Cute Pleading Bunny asking to click Yes
    // Even attempts (2, 4, 6...): Cute Angry Bunny taking the Yes button & telling to click here!
    const isAngryPhase = noAttempts % 2 === 0;

    if (!isAngryPhase) {
      const idx = Math.floor((noAttempts - 1) / 2) % PLEADING_LINES.length;
      bunnyStage.dataset.mood = 'plead';
      bunnyActor.classList.remove('mood-idle', 'mood-angry');
      bunnyActor.classList.add('mood-plead');
      playground.classList.remove('angry-glow');
      yesHolder.classList.remove('bunny-holding');
      clickHerePointer.classList.add('hidden');

      bunnyText.textContent = PLEADING_LINES[idx];
      bunnyMoodImg.src = BUNNY_PLEAD_GIF;
      bunnyGifBadge.classList.remove('hidden');

      hintFooter.textContent =
        noAttempts === 1
          ? 'The "No" button ran away! Look how nicely the bunny is asking 🥺🐰'
          : 'Bunny is begging again... pretty please click Yes! 🌸💕';

      playCutePleadSound();
    } else {
      const idx = Math.floor((noAttempts - 2) / 2) % ANGRY_LINES.length;
      bunnyStage.dataset.mood = 'angry';
      bunnyActor.classList.remove('mood-idle', 'mood-plead');
      bunnyActor.classList.add('mood-angry');
      playground.classList.add('angry-glow');
      yesHolder.classList.add('bunny-holding');
      clickHerePointer.classList.remove('hidden');

      bunnyText.textContent = ANGRY_LINES[idx];
      bunnyMoodImg.src = BUNNY_ANGRY_GIF;
      bunnyGifBadge.classList.remove('hidden');

      hintFooter.textContent =
        'Uh oh! Cute angry bunny grabbed the YES button for you!! 😠👉💖';

      playCuteAngrySound();
    }
  }

  // ==================== TAP HEARTS & INTERACTIVE PATS ====================
  function spawnTapHeart(x, y, symbol = null) {
    const heart = document.createElement('span');
    heart.className = 'tap-heart';
    heart.textContent = symbol || HEART_SYMBOLS[Math.floor(Math.random() * HEART_SYMBOLS.length)];
    heart.style.left = `${x}px`;
    heart.style.top = `${y}px`;
    document.body.appendChild(heart);
    window.setTimeout(() => heart.remove(), 860);
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    spawnTapHeart(e.clientX, e.clientY);
  }, { passive: true });

  if (teddyFrame) {
    const patBear = (e) => {
      teddyFrame.classList.remove('patted');
      void teddyFrame.offsetWidth;
      teddyFrame.classList.add('patted');
      window.setTimeout(() => teddyFrame.classList.remove('patted'), 280);
      playHugSound();
      const rect = teddyFrame.getBoundingClientRect();
      const cx = e && e.clientX ? e.clientX : rect.left + rect.width / 2;
      const cy = e && e.clientY ? e.clientY : rect.top + rect.height / 2;
      for (let i = 0; i < 4; i += 1) {
        spawnTapHeart(cx + (Math.random() * 50 - 25), cy + (Math.random() * 30 - 15), i % 2 === 0 ? '💗' : '🧸');
      }
    };
    teddyFrame.addEventListener('click', patBear);
    teddyFrame.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        patBear(e);
      }
    });
  }

  bunnyActor.addEventListener('click', (e) => {
    playCutePleadSound();
    spawnTapHeart(e.clientX || 180, e.clientY || 260, '🐰');
  });

  noBtn.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') {
      triggerNoDodge(e);
    }
  });
  noBtn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      startBackgroundMusic();
      triggerNoDodge(e);
    }
  });
  noBtn.addEventListener('click', triggerNoDodge);
  noBtn.addEventListener('focus', () => {
    triggerNoDodge();
    yesBtn.focus();
  });

  // ==================== CONFETTI & HEART BURST ====================
  const confettiPieces = [];
  let confettiAnimId = null;

  function resizeConfettiCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  resizeConfettiCanvas();
  window.addEventListener('resize', resizeConfettiCanvas);

  function launchConfettiBurst(count = 95) {
    const colors = ['#ff5d94', '#ff9ec0', '#ffd166', '#8de4ff', '#cba6ff', '#ff758f'];
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 5 + Math.random() * 9;
      confettiPieces.push({
        x: window.innerWidth * (0.25 + Math.random() * 0.5),
        y: window.innerHeight * 0.55,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 7 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        isHeart: Math.random() > 0.45,
        life: 1
      });
    }
    if (!confettiAnimId) animateConfetti();
  }

  function animateConfetti() {
    const ctx = confettiCanvas.getContext('2d');
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    for (let i = confettiPieces.length - 1; i >= 0; i -= 1) {
      const p = confettiPieces[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24;
      p.vx *= 0.99;
      p.rotation += p.vRot;
      p.life -= 0.0085;

      if (p.life <= 0 || p.y > confettiCanvas.height + 30) {
        confettiPieces.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.isHeart) {
        const s = p.size * 0.6;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(-s, -s * 0.5, -s * 1.2, s * 0.8, 0, s * 1.5);
        ctx.bezierCurveTo(s * 1.2, s * 0.8, s, -s * 0.5, 0, s * 0.4);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      }
      ctx.restore();
    }

    if (confettiPieces.length > 0) {
      confettiAnimId = requestAnimationFrame(animateConfetti);
    } else {
      confettiAnimId = null;
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  // ==================== STAGE 0: OPENING CUTE LETTER ====================
  let isOpeningLetter = false;

  function openCuteLetter() {
    if (isOpeningLetter || !introStage || introStage.classList.contains('hidden')) return;
    isOpeningLetter = true;

    startBackgroundMusic('apology');
    playTone(587.33, 880, 0.2, 'triangle', 0.065, 0);
    playTone(783.99, 1046.5, 0.24, 'sine', 0.065, 0.1);

    if (envelopeWrap) {
      envelopeWrap.classList.add('opening');
      const rect = envelopeWrap.getBoundingClientRect();
      for (let i = 0; i < 6; i += 1) {
        spawnTapHeart(
          rect.left + rect.width * (0.25 + Math.random() * 0.5),
          rect.top + rect.height * 0.45,
          i % 2 === 0 ? '💌' : '💖'
        );
      }
    }

    window.setTimeout(() => {
      introStage.classList.add('hidden');
      apologyStage.classList.remove('hidden');
      isOpeningLetter = false;
    }, 620);
  }

  if (openLetterBtn) {
    openLetterBtn.addEventListener('click', openCuteLetter);
  }
  if (envelopeWrap) {
    envelopeWrap.addEventListener('click', openCuteLetter);
    envelopeWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCuteLetter();
      }
    });
  }

  // ==================== YES CLICK -> CELEBRATION ====================
  yesBtn.addEventListener('click', () => {
    startBackgroundMusic('dance');
    switchBgmMode('dance');
    playCelebrationSound();
    apologyStage.classList.add('hidden');
    celebrationStage.classList.remove('hidden');
    launchConfettiBurst(120);
  });

  // ==================== EXTRA BEAR HUGS BUTTON ====================
  function triggerDuoJump(e) {
    if (danceDuoStage) {
      danceDuoStage.classList.remove('happy-jump');
      void danceDuoStage.offsetWidth;
      danceDuoStage.classList.add('happy-jump');
      window.setTimeout(() => danceDuoStage.classList.remove('happy-jump'), 320);
    }
    playHugSound();
    launchConfettiBurst(30);
    if (e && e.clientX) {
      spawnTapHeart(e.clientX, e.clientY, '💖');
    }
  }

  if (danceDuoStage) {
    danceDuoStage.addEventListener('click', triggerDuoJump);
    danceDuoStage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerDuoJump(e);
      }
    });
  }

  hugBtn.addEventListener('click', () => {
    hugCount += 1;
    hugCountEl.textContent = String(hugCount);
    playHugSound();
    launchConfettiBurst(45);

    polaroidFrame.classList.remove('hug-bounce');
    void polaroidFrame.offsetWidth;
    polaroidFrame.classList.add('hug-bounce');
    window.setTimeout(() => polaroidFrame.classList.remove('hug-bounce'), 320);
  });

  // ==================== REPLAY STORY ====================
  replayBtn.addEventListener('click', () => {
    noAttempts = 0;
    lastTriggerTime = 0;

    if (noBtn.parentElement !== noSlot) {
      noSlot.appendChild(noBtn);
    }
    noBtn.classList.remove('escaped');
    noBtn.style.left = '';
    noBtn.style.top = '';
    noBtn.style.transform = '';
    yesBtn.style.transform = '';

    bunnyStage.dataset.mood = 'idle';
    bunnyActor.classList.remove('mood-plead', 'mood-angry');
    bunnyActor.classList.add('mood-idle');
    playground.classList.remove('angry-glow');
    yesHolder.classList.remove('bunny-holding');
    clickHerePointer.classList.add('hidden');
    bunnyGifBadge.classList.add('hidden');
    bunnyText.textContent = 'Hii! Please forgive this bear & click Yes~ 🐰💕';
    hintFooter.textContent = 'Psst... the bunny is watching carefully 👀🐰';

    if (envelopeWrap) envelopeWrap.classList.remove('opening');
    isOpeningLetter = false;

    celebrationStage.classList.add('hidden');
    apologyStage.classList.add('hidden');
    if (introStage) {
      introStage.classList.remove('hidden');
    } else {
      apologyStage.classList.remove('hidden');
    }
    switchBgmMode('apology');
  });
})();
