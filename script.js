/* ==========================================================================
   Happy Girlfriends' Day - Interactive Engine (JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // --- AUDIO SYNTHESIZER (Web Audio API) ---
  class SoundManager {
    constructor() {
      this.audioCtx = null;
      this.enabled = true;
    }

    init() {
      if (!this.audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
    }

    playCatchSound(combo = 1) {
      if (!this.enabled) return;
      this.init();

      const baseFreq = 440; // A4
      const freq = baseFreq * Math.pow(1.05946, (combo % 12)); // Musical scale step

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, this.audioCtx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.15);
    }

    playDodgeSound() {
      if (!this.enabled) return;
      this.init();

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, this.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(150, this.audioCtx.currentTime + 0.2);

      gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.2);
    }

    playVictorySound() {
      if (!this.enabled) return;
      this.init();

      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        setTimeout(() => {
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

          gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.4);

          osc.connect(gain);
          gain.connect(this.audioCtx.destination);

          osc.start();
          osc.stop(this.audioCtx.currentTime + 0.4);
        }, idx * 120);
      });
    }
  }

  const sounds = new SoundManager();

  // Sound toggle button
  const soundToggle = document.getElementById('sound-toggle');
  const soundIcon = document.getElementById('sound-icon');
  soundToggle.addEventListener('click', () => {
    sounds.enabled = !sounds.enabled;
    soundIcon.textContent = sounds.enabled ? '🔊' : '🔇';
  });

  // --- FLOATING BACKGROUND HEARTS ---
  function initBgHearts() {
    const bgContainer = document.getElementById('bg-floating-hearts');
    const heartSymbols = ['💖', '💕', '💗', '🌸', '✨'];
    for (let i = 0; i < 18; i++) {
      const heart = document.createElement('div');
      heart.className = 'bg-heart';
      heart.textContent = heartSymbols[Math.floor(Math.random() * heartSymbols.length)];
      heart.style.left = `${Math.random() * 100}%`;
      heart.style.animationDuration = `${8 + Math.random() * 10}s`;
      heart.style.animationDelay = `${Math.random() * 5}s`;
      heart.style.fontSize = `${1.2 + Math.random() * 1.5}rem`;
      bgContainer.appendChild(heart);
    }
  }
  initBgHearts();

  // --- STAGE NAVIGATION ---
  const stages = {
    intro: document.getElementById('intro-stage'),
    game: document.getElementById('game-stage'),
    proposal: document.getElementById('proposal-stage')
  };

  function switchStage(stageName) {
    Object.values(stages).forEach(stage => {
      stage.classList.remove('active');
    });
    setTimeout(() => {
      stages[stageName].classList.add('active');
      if (stageName === 'game') {
        startGame();
      }
    }, 200);
  }

  document.getElementById('start-btn').addEventListener('click', () => {
    sounds.init();
    switchStage('game');
  });

  // --- HEART CATCHER GAME ENGINE ---
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const canvasWrapper = document.getElementById('game-canvas-wrapper');
  
  const scoreCounter = document.getElementById('score-counter');
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  const comboCounter = document.getElementById('combo-counter');

  let animationFrameId = null;
  let score = 0;
  const TARGET_SCORE = 25;
  let combo = 0;
  let isGameOver = false;

  // Bowl properties
  const bowl = {
    x: 0,
    y: 0,
    width: 100,
    height: 45,
    targetX: 0
  };

  // Game objects
  let items = [];
  let particles = [];
  const itemTypes = [
    { symbol: '💖', pts: 1, speedMult: 1.0 },
    { symbol: '💕', pts: 1, speedMult: 1.1 },
    { symbol: '💗', pts: 1, speedMult: 0.9 },
    { symbol: '🌸', pts: 1, speedMult: 1.2 },
    { symbol: '💛', pts: 2, speedMult: 1.4 } // Bonus gold heart!
  ];

  function resizeCanvas() {
    canvas.width = canvasWrapper.clientWidth;
    canvas.height = canvasWrapper.clientHeight;
    bowl.y = canvas.height - bowl.height - 15;
    if (bowl.x === 0) bowl.x = canvas.width / 2;
  }

  window.addEventListener('resize', resizeCanvas);

  // Mouse / Touch Controls
  function updateTargetX(clientX) {
    const rect = canvas.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    bowl.targetX = Math.max(bowl.width / 2, Math.min(canvas.width - bowl.width / 2, relativeX));
  }

  window.addEventListener('mousemove', (e) => {
    if (stages.game.classList.contains('active')) {
      updateTargetX(e.clientX);
    }
  });

  window.addEventListener('touchmove', (e) => {
    if (stages.game.classList.contains('active') && e.touches.length > 0) {
      updateTargetX(e.touches[0].clientX);
    }
  }, { passive: true });

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (!stages.game.classList.contains('active')) return;
    const step = 35;
    if (e.key === 'ArrowLeft' || e.key === 'a') {
      bowl.targetX = Math.max(bowl.width / 2, bowl.targetX - step);
    } else if (e.key === 'ArrowRight' || e.key === 'd') {
      bowl.targetX = Math.min(canvas.width - bowl.width / 2, bowl.targetX + step);
    }
  });

  function spawnItem() {
    if (isGameOver) return;
    const type = itemTypes[Math.floor(Math.random() * itemTypes.length)];
    const size = 32 + Math.random() * 8;
    items.push({
      x: Math.random() * (canvas.width - 40) + 20,
      y: -40,
      size: size,
      symbol: type.symbol,
      pts: type.pts,
      speed: (2.5 + Math.random() * 2.5) * type.speedMult,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.03 + Math.random() * 0.03
    });
  }

  function createParticles(x, y, color = '#ff4b72') {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        size: 4 + Math.random() * 6,
        alpha: 1,
        color: color
      });
    }
  }

  function startGame() {
    resizeCanvas();
    score = 0;
    combo = 0;
    items = [];
    particles = [];
    isGameOver = false;
    bowl.targetX = canvas.width / 2;
    bowl.x = canvas.width / 2;
    updateHUD();

    let spawnInterval = setInterval(() => {
      if (isGameOver) {
        clearInterval(spawnInterval);
        return;
      }
      spawnItem();
    }, 650);

    gameLoop();
  }

  function updateHUD() {
    scoreCounter.textContent = `${score} / ${TARGET_SCORE}`;
    const pct = Math.min(100, Math.round((score / TARGET_SCORE) * 100));
    progressFill.style.width = `${pct}%`;
    progressText.textContent = `${pct}%`;
    comboCounter.textContent = `x${Math.max(1, combo)}`;
  }

  function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Smooth bowl movement
    bowl.x += (bowl.targetX - bowl.x) * 0.2;

    // Draw Bowl (Porcelain Pink Ribbon Bowl)
    ctx.save();
    ctx.translate(bowl.x, bowl.y);

    // Shadow
    ctx.fillStyle = 'rgba(74, 32, 44, 0.15)';
    ctx.beginPath();
    ctx.ellipse(0, bowl.height + 4, bowl.width / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bowl Outer Gradient
    const bowlGrad = ctx.createLinearGradient(-bowl.width / 2, 0, bowl.width / 2, bowl.height);
    bowlGrad.addColorStop(0, '#ffffff');
    bowlGrad.addColorStop(0.5, '#ffe3eb');
    bowlGrad.addColorStop(1, '#ffb7c5');

    ctx.fillStyle = bowlGrad;
    ctx.strokeStyle = '#ff4b72';
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(-bowl.width / 2, 0);
    ctx.quadraticCurveTo(-bowl.width / 2, bowl.height, 0, bowl.height);
    ctx.quadraticCurveTo(bowl.width / 2, bowl.height, bowl.width / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim Highlight
    ctx.fillStyle = '#ff758c';
    ctx.beginPath();
    ctx.ellipse(0, 0, bowl.width / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Decorative Bow / Ribbon
    ctx.font = '20px serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎀', 0, bowl.height / 2 + 5);

    ctx.restore();

    // Update & Draw Items
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      item.sway += item.swaySpeed;
      item.x += Math.sin(item.sway) * 1.5;
      item.y += item.speed;

      // Draw Item
      ctx.font = `${item.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(item.symbol, item.x, item.y);

      // Check Collision with Bowl
      const dx = Math.abs(item.x - bowl.x);
      const dy = item.y - bowl.y;

      if (dx < bowl.width / 2 + 10 && dy >= -10 && dy <= bowl.height / 2) {
        // CAUGHT!
        score += item.pts;
        combo++;
        sounds.playCatchSound(combo);
        createParticles(item.x, item.y, item.symbol === '💛' ? '#ffd700' : '#ff4b72');
        items.splice(i, 1);
        updateHUD();

        // Check WIN Condition
        if (score >= TARGET_SCORE && !isGameOver) {
          isGameOver = true;
          handleWin();
        }
        continue;
      }

      // Remove off-screen items
      if (item.y > canvas.height + 40) {
        items.splice(i, 1);
        combo = 0; // Reset combo on miss
        updateHUD();
      }
    }

    // Update & Draw Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.03;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p.alpha <= 0) {
        particles.splice(i, 1);
      }
    }

    if (!isGameOver) {
      animationFrameId = requestAnimationFrame(gameLoop);
    }
  }

  function handleWin() {
    sounds.playVictorySound();

    // Burst Confetti
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });
    }

    // Transition to Proposal Stage
    setTimeout(() => {
      switchStage('proposal');
    }, 1200);
  }

  // --- PROPOSAL STAGE: COMICALLY IMPOSSIBLE NO BUTTON ---
  const noBtn = document.getElementById('no-btn');
  const yesBtn = document.getElementById('yes-btn');
  const proposalCard = document.querySelector('.proposal-card');

  const funnyExcuses = [
    "Nice try! 😜",
    "Wrong button! 🙈",
    "Are you sure? 🥺",
    "Think again! 💖",
    "Oops, too slow! 🏃‍♀️",
    "Click YES instead! 😉",
    "Not an option! 🌷",
    "Button 404 Not Found! 🤖",
    "YES is right there 👉"
  ];

  let excuseIdx = 0;
  let yesScale = 1.0;

  function dodgeNoButton(e) {
    if (e) e.preventDefault();

    sounds.playDodgeSound();
    noBtn.classList.add('dodging');

    // Calculate safe viewport random position
    const padding = 20;
    const btnWidth = noBtn.offsetWidth || 100;
    const btnHeight = noBtn.offsetHeight || 40;

    const maxLeft = window.innerWidth - btnWidth - padding;
    const maxTop = window.innerHeight - btnHeight - padding;

    const randomLeft = Math.max(padding, Math.floor(Math.random() * maxLeft));
    const randomTop = Math.max(padding, Math.floor(Math.random() * maxTop));

    noBtn.style.left = `${randomLeft}px`;
    noBtn.style.top = `${randomTop}px`;

    // Change text funny excuse
    excuseIdx = (excuseIdx + 1) % funnyExcuses.length;
    noBtn.querySelector('span').textContent = funnyExcuses[excuseIdx];

    // Grow YES button to make it irresistible!
    yesScale += 0.08;
    yesBtn.style.transform = `scale(${Math.min(1.6, yesScale)})`;
  }

  // Trigger dodge on hover / touch / click
  ['mouseenter', 'mousemove', 'touchstart', 'pointerdown', 'click'].forEach(evt => {
    noBtn.addEventListener(evt, dodgeNoButton);
  });

  // --- YES BUTTON & WHATSAPP REDIRECT ---
  const successModal = document.getElementById('success-modal');
  const whatsappBtn = document.getElementById('whatsapp-btn');
  const replayBtn = document.getElementById('replay-btn');

  yesBtn.addEventListener('click', () => {
    sounds.playVictorySound();

    // Massive Confetti Explosion
    if (typeof confetti === 'function') {
      const duration = 3 * 1000;
      const end = Date.now() + duration;

      (function frame() {
        confetti({
          particleCount: 7,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#ff4b72', '#ff758c', '#ffffff', '#ffd700']
        });
        confetti({
          particleCount: 7,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#ff4b72', '#ff758c', '#ffffff', '#ffd700']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      }());
    }

    successModal.classList.add('show');
  });

  whatsappBtn.addEventListener('click', () => {
    const phoneInput = document.getElementById('whatsapp-num').value.trim();
    const cleanPhone = phoneInput.replace(/[^0-9]/g, '');

    const message = encodeURIComponent("YES! I caught all 25 hearts and I would love to be your girlfriend! 💖🌷 Happy Girlfriends' Day! 🤍");

    let whatsappUrl = `https://wa.me/?text=${message}`;
    if (cleanPhone.length > 0) {
      whatsappUrl = `https://wa.me/${cleanPhone}?text=${message}`;
    }

    window.open(whatsappUrl, '_blank');
  });

  replayBtn.addEventListener('click', () => {
    successModal.classList.remove('show');
    noBtn.classList.remove('dodging');
    noBtn.style.left = 'auto';
    noBtn.style.top = 'auto';
    noBtn.querySelector('span').textContent = 'No 😢';
    yesScale = 1.0;
    yesBtn.style.transform = 'scale(1)';
    switchStage('intro');
  });

});
