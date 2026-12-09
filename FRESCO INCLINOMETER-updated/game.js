(() => {
  'use strict';

  // ============================================================================
  // CONSTANTS & GAME STATES
  // ============================================================================
  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 720;
  const STORAGE_KEY = 'g0678_fresco_progress_v1';

  const GAME_STATES = Object.freeze({
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY',
  });

  const PALETTE = {
    navyDeep: '#070a18',
    navyMid: '#0e1530',
    purpleRoyal: '#2e1a47',
    purpleGlow: '#5c348d',
    blueCelestial: '#1e4e8c',
    blueBright: '#4ea8de',
    cyanCrystal: '#8ef6ff',
    goldBright: '#f6d365',
    goldMid: '#d4af37',
    goldDark: '#8c6b15',
    plasterLight: '#eadfc8',
    plasterMid: '#cbb89d',
    plasterDark: '#8f7b62',
    danger: '#ff5d73',
    perfect: '#7ef9ff',
  };

  const LEVEL_THEMES = {
    1: {
      skyTop: '#060917',
      skyMid: '#111638',
      skyBottom: '#1f1742',
      nebulaA: 'rgba(78, 168, 222, 0.2)',
      nebulaB: 'rgba(212, 175, 55, 0.1)',
    },
    2: {
      skyTop: '#050b1c',
      skyMid: '#0d2247',
      skyBottom: '#1c1845',
      nebulaA: 'rgba(142, 246, 255, 0.18)',
      nebulaB: 'rgba(92, 52, 141, 0.22)',
    },
    3: {
      skyTop: '#0b071c',
      skyMid: '#231347',
      skyBottom: '#321740',
      nebulaA: 'rgba(157, 78, 221, 0.22)',
      nebulaB: 'rgba(246, 211, 101, 0.11)',
    },
    4: {
      skyTop: '#120718',
      skyMid: '#2b1236',
      skyBottom: '#3c182a',
      nebulaA: 'rgba(255, 93, 115, 0.16)',
      nebulaB: 'rgba(92, 52, 141, 0.24)',
    },
    5: {
      skyTop: '#050819',
      skyMid: '#181348',
      skyBottom: '#2d1c54',
      nebulaA: 'rgba(246, 211, 101, 0.18)',
      nebulaB: 'rgba(78, 168, 222, 0.24)',
    },
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function distSq(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  }

  // ============================================================================
  // AUDIO SYSTEM (Web Audio API SFX + Ambient Renaissance Background Music)
  // ============================================================================
  class AudioSystem {
    constructor() {
      this.enabled = true;
      this.musicEnabled = true;
      this.ctx = null;
      this.userInteracted = false;
      this.musicStep = 0;
      this.musicInterval = null;
      this.isPlayingState = false;
    }

    unlock() {
      this.userInteracted = true;
      this.ensureContext();
      this.startMusicLoopIfReady();
    }

    ensureContext() {
      if (!this.enabled || !this.userInteracted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    startMusicLoopIfReady() {
      if (this.musicInterval || !this.userInteracted) return;
      const arpeggio = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];
      this.musicInterval = setInterval(() => {
        if (!this.enabled || !this.musicEnabled || !this.isPlayingState) return;
        const freq = arpeggio[this.musicStep % arpeggio.length];
        this.musicStep++;
        this.playTone(freq, 0.42, 'sine', 0.028);
      }, 520);
    }

    setPlayingState(active) {
      this.isPlayingState = active;
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.unlock();
        this.playTone(523.25, 0.08, 'sine', 0.08);
      }
      return this.enabled;
    }

    toggleMusic() {
      this.musicEnabled = !this.musicEnabled;
      if (this.musicEnabled) {
        this.unlock();
        this.playClick();
      }
      return this.musicEnabled;
    }

    playTone(freq, duration = 0.15, type = 'sine', volume = 0.1, slideTo = null, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.playTone(640, 0.06, 'triangle', 0.06, 480);
    }

    playCrystalSlide() {
      this.playTone(720, 0.07, 'sine', 0.024, 860);
    }

    playScaffoldTick() {
      this.playTone(360, 0.06, 'triangle', 0.05, 420);
    }

    playConfirm() {
      this.playTone(523.25, 0.16, 'triangle', 0.1, null, 0);
      this.playTone(783.99, 0.22, 'sine', 0.09, null, 0.06);
    }

    playDeny() {
      this.playTone(210, 0.14, 'sawtooth', 0.06, 160);
    }

    playReposition() {
      this.playTone(440, 0.14, 'sine', 0.08, 680);
    }

    playWarning() {
      this.playTone(310, 0.12, 'triangle', 0.06, 260);
    }

    playHurt() {
      this.playTone(185, 0.28, 'sawtooth', 0.09, 75);
      this.playTone(130, 0.3, 'triangle', 0.09, 60, 0.05);
    }

    playGameOver() {
      const notes = [329.63, 293.66, 246.94, 196.0];
      notes.forEach((n, i) => {
        this.playTone(n, 0.32, 'triangle', 0.09, null, i * 0.11);
      });
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.34, 'triangle', 0.1, null, i * 0.09);
      });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => {
        this.playTone(n, 0.42, 'sine', 0.11, null, i * 0.1);
      });
    }
  }

  // ============================================================================
  // PARTICLE SYSTEM
  // ============================================================================
  class ParticleSystem {
    constructor() {
      this.particles = [];
    }

    clear() {
      this.particles.length = 0;
    }

    emit(x, y, count, opts = {}) {
      const {
        colors = [PALETTE.goldBright, PALETTE.cyanCrystal],
        speedMin = 30,
        speedMax = 150,
        sizeMin = 2,
        sizeMax = 5,
        lifeMin = 0.35,
        lifeMax = 0.85,
        gravity = 160,
        angleMin = 0,
        angleMax = Math.PI * 2,
      } = opts;

      for (let i = 0; i < count; i++) {
        const angle = lerp(angleMin, angleMax, Math.random());
        const speed = lerp(speedMin, speedMax, Math.random());
        const life = lerp(lifeMin, lifeMax, Math.random());
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: lerp(sizeMin, sizeMax, Math.random()),
          life,
          maxLife: life,
          gravity,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    draw(ctx) {
      for (const p of this.particles) {
        const alpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // ============================================================================
  // RENAISSANCE SPACE ENVIRONMENT RENDERER
  // ============================================================================
  class SpaceEnvironment {
    constructor() {
      this.stars = [];
      for (let i = 0; i < 160; i++) {
        const layer = Math.random();
        this.stars.push({
          x: Math.random() * CANVAS_WIDTH,
          y: Math.random() * CANVAS_HEIGHT,
          radius: 0.7 + layer * 1.7,
          twinkleSpeed: 1 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          parallax: 0.02 + layer * 0.06,
          color: i % 5 === 0 ? '#f6d365' : i % 3 === 0 ? '#9be7ff' : '#e9e4ff',
        });
      }

      this.structures = [
        { type: 'dome', x: 200, y: 175, scale: 0.9, drift: 0.6 },
        { type: 'column', x: 470, y: 525, scale: 0.85, drift: 0.8 },
        { type: 'arch', x: 870, y: 200, scale: 0.9, drift: 0.5 },
        { type: 'column', x: 1100, y: 500, scale: 0.95, drift: 0.7 },
      ];
    }

    draw(ctx, time, camOffsetX = 0, levelId = 1) {
      const theme = LEVEL_THEMES[levelId] || LEVEL_THEMES[1];
      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      sky.addColorStop(0, theme.skyTop);
      sky.addColorStop(0.45, theme.skyMid);
      sky.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      this.drawNebula(ctx, 280, 180, 320, theme.nebulaA);
      this.drawNebula(ctx, 980, 260, 360, theme.nebulaB);
      this.drawNebula(ctx, 640, 560, 420, 'rgba(212, 175, 55, 0.08)');

      ctx.save();
      ctx.translate(CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.44);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.12)';
      ctx.lineWidth = 1.5;
      for (let r = 0; r < 3; r++) {
        ctx.save();
        ctx.rotate(time * (0.04 + r * 0.025) * (r % 2 === 0 ? 1 : -1));
        ctx.beginPath();
        ctx.arc(0, 0, 170 + r * 85, 0, Math.PI * 2);
        ctx.stroke();

        const radius = 170 + r * 85;
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (radius - 6), Math.sin(ang) * (radius - 6));
          ctx.lineTo(Math.cos(ang) * (radius + 6), Math.sin(ang) * (radius + 6));
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();

      for (const s of this.stars) {
        const sx = (s.x - camOffsetX * s.parallax + CANVAS_WIDTH) % CANVAS_WIDTH;
        const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.twinkleSpeed + s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const st of this.structures) {
        const bob = Math.sin(time * st.drift + st.x * 0.01) * 8;
        ctx.save();
        ctx.translate(st.x, st.y + bob);
        ctx.scale(st.scale, st.scale);
        ctx.globalAlpha = 0.3;
        if (st.type === 'dome') this.drawFloatingDome(ctx);
        else if (st.type === 'column') this.drawAncientColumn(ctx);
        else this.drawRenaissanceArch(ctx);
        ctx.restore();
      }
    }

    drawNebula(ctx, x, y, r, color) {
      const grad = ctx.createRadialGradient(x, y, 10, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawFloatingDome(ctx) {
      ctx.strokeStyle = PALETTE.goldMid;
      ctx.fillStyle = '#1b2248';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 74, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.abs(i) * 22 + 10, 74, 0, Math.PI, 0);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillRect(-8, -86, 16, 12);
      ctx.beginPath();
      ctx.moveTo(0, -104);
      ctx.lineTo(-9, -86);
      ctx.lineTo(9, -86);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.plasterDark;
      ctx.fillRect(-82, 0, 164, 14);
      ctx.strokeRect(-82, 0, 164, 14);
    }

    drawAncientColumn(ctx) {
      ctx.fillStyle = '#25294d';
      ctx.strokeStyle = PALETTE.goldMid;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-16, -90, 32, 165);
      ctx.strokeRect(-16, -90, 32, 165);
      for (let x = -8; x <= 8; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, -85);
        ctx.lineTo(x, 70);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.plasterDark;
      ctx.fillRect(-24, -102, 48, 12);
      ctx.strokeRect(-24, -102, 48, 12);
      ctx.fillRect(-24, 75, 48, 14);
      ctx.strokeRect(-24, 75, 48, 14);
    }

    drawRenaissanceArch(ctx) {
      ctx.strokeStyle = PALETTE.goldMid;
      ctx.fillStyle = '#1b1d40';
      ctx.lineWidth = 2;
      ctx.fillRect(-70, -20, 22, 110);
      ctx.strokeRect(-70, -20, 22, 110);
      ctx.fillRect(48, -20, 22, 110);
      ctx.strokeRect(48, -20, 22, 110);
      ctx.beginPath();
      ctx.arc(0, -20, 70, Math.PI, 0);
      ctx.arc(0, -20, 48, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // ============================================================================
  // PLATFORM SYSTEM (Mosaic, Moving, Adjustable Scaffold)
  // ============================================================================
  class Platform {
    constructor(cfg) {
      this.baseX = cfg.x;
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w || 150;
      this.h = cfg.h || 22;
      this.type = cfg.type || 'mosaic';

      this.endX = cfg.endX !== undefined ? cfg.endX : cfg.x;
      this.endY = cfg.endY !== undefined ? cfg.endY : cfg.y;
      this.startY = cfg.y;
      this.moveSpeed = cfg.moveSpeed || 1.3;
      this.phase = cfg.phase || 0;

      this.minY = cfg.minY !== undefined ? cfg.minY : cfg.y - 75;
      this.maxY = cfg.maxY !== undefined ? cfg.maxY : cfg.y + 45;
      this.targetY = cfg.targetY !== undefined ? cfg.targetY : cfg.y - 30;
      this.tolerance = cfg.tolerance || 24;
      this.confirmed = false;
      this.adjustDir = -1;
      this.moveRangeX = cfg.moveRangeX || 0;
    }

    update(time) {
      if (this.type === 'moving') {
        const t = 0.5 + 0.5 * Math.sin(time * this.moveSpeed + this.phase);
        this.x = lerp(this.baseX, this.endX, t);
        this.y = lerp(this.startY, this.endY, t);
      } else if (this.type === 'adjustable' && this.moveRangeX > 0 && !this.confirmed) {
        this.x = this.baseX + Math.sin(time * this.moveSpeed + this.phase) * this.moveRangeX;
      }
    }

    isAligned() {
      return Math.abs(this.y - this.targetY) <= this.tolerance;
    }

    adjust(step = 16) {
      if (this.confirmed) return;
      this.y += this.adjustDir * step;
      if (this.y <= this.minY) {
        this.y = this.minY;
        this.adjustDir = 1;
      } else if (this.y >= this.maxY) {
        this.y = this.maxY;
        this.adjustDir = -1;
      }
    }

    draw(ctx, time, isActive = false, adjustTimerLeft = null) {
      ctx.save();

      if (this.type === 'adjustable') {
        const railX = this.x + this.w * 0.5;
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(railX, this.minY - 12);
        ctx.lineTo(railX, this.maxY + this.h + 12);
        ctx.stroke();
        ctx.setLineDash([]);

        const aligned = this.isAligned();
        ctx.strokeStyle = this.confirmed
          ? '#6ee7b7'
          : aligned
          ? PALETTE.cyanCrystal
          : PALETTE.goldBright;
        ctx.lineWidth = aligned ? 2.5 : 1.6;
        ctx.fillStyle = this.confirmed
          ? 'rgba(110, 231, 183, 0.16)'
          : aligned
          ? 'rgba(142, 246, 255, 0.18)'
          : 'rgba(246, 211, 101, 0.1)';
        ctx.fillRect(this.x - 6, this.targetY - 4, this.w + 12, this.h + 8);
        ctx.strokeRect(this.x - 6, this.targetY - 4, this.w + 12, this.h + 8);

        if (isActive && !this.confirmed) {
          const timerSuffix =
            adjustTimerLeft !== null ? ` (${adjustTimerLeft.toFixed(1)}s)` : '';
          ctx.fillStyle =
            adjustTimerLeft !== null && adjustTimerLeft <= 3
              ? PALETTE.danger
              : aligned
              ? PALETTE.cyanCrystal
              : PALETTE.goldBright;
          ctx.font = 'bold 11px Segoe UI, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            (aligned ? 'ALIGNED! PRESS SPACE TO CONFIRM' : 'ADJUST WITH W / ↑') + timerSuffix,
            railX,
            this.targetY - 10
          );
        }
      }

      ctx.translate(this.x, this.y);
      const grad = ctx.createLinearGradient(0, 0, 0, this.h);
      if (this.type === 'adjustable') {
        grad.addColorStop(0, this.confirmed ? '#3a6b6c' : '#4a5a96');
        grad.addColorStop(1, '#1b2347');
      } else if (this.type === 'moving') {
        grad.addColorStop(0, '#4f6ea8');
        grad.addColorStop(1, '#20315c');
      } else {
        grad.addColorStop(0, PALETTE.plasterLight);
        grad.addColorStop(1, PALETTE.plasterDark);
      }

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);

      ctx.strokeStyle = 'rgba(60, 42, 28, 0.35)';
      ctx.lineWidth = 1;
      for (let tx = 24; tx < this.w; tx += 24) {
        ctx.beginPath();
        ctx.moveTo(tx, 0);
        ctx.lineTo(tx, this.h);
        ctx.stroke();
      }

      ctx.fillStyle = this.confirmed ? '#6ee7b7' : PALETTE.goldMid;
      ctx.fillRect(0, 0, this.w, 4);
      ctx.strokeStyle = this.confirmed ? '#6ee7b7' : PALETTE.goldBright;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(0, 0, this.w, this.h);

      if (this.type === 'adjustable' || this.type === 'moving') {
        const pulse = 0.65 + 0.35 * Math.sin(time * 4);
        ctx.fillStyle = this.confirmed
          ? '#6ee7b7'
          : this.type === 'moving'
          ? `rgba(142, 246, 255, ${pulse})`
          : `rgba(246, 211, 101, ${pulse})`;
        ctx.beginPath();
        ctx.arc(10, this.h * 0.5, 4, 0, Math.PI * 2);
        ctx.arc(this.w - 10, this.h * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // ============================================================================
  // AUXILIARY NETWORK BALANCE BEAMS (Level 5 Multi-Beam Network)
  // ============================================================================
  class NetworkBeam {
    constructor(cfg) {
      this.cx = cfg.cx;
      this.cy = cfg.cy;
      this.length = cfg.length || 170;
      this.speed = cfg.speed || 1.2;
      this.phase = cfg.phase || 0;
      this.angle = 0;
    }

    update(time, rigAngle) {
      this.angle = Math.sin(time * this.speed + this.phase) * 0.24 + rigAngle * 0.35;
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.rotate(this.angle);
      ctx.fillStyle = '#2d1c4d';
      ctx.strokeStyle = PALETTE.goldMid;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-this.length * 0.5, -6, this.length, 12);
      ctx.strokeRect(-this.length * 0.5, -6, this.length, 12);
      ctx.fillStyle = PALETTE.cyanCrystal;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ============================================================================
  // OBSTACLE SYSTEM (Astrolabe Saws, Pendulums)
  // ============================================================================
  class Obstacle {
    constructor(cfg) {
      this.type = cfg.type || 'astrolabe';
      this.x = cfg.x;
      this.y = cfg.y;
      this.radius = cfg.radius || 20;

      this.startX = cfg.x;
      this.startY = cfg.y;
      this.endX = cfg.endX !== undefined ? cfg.endX : cfg.x;
      this.endY = cfg.endY !== undefined ? cfg.endY : cfg.y;
      this.speed = cfg.speed || 1.6;
      this.phase = cfg.phase || 0;

      this.pivotX = cfg.pivotX || cfg.x;
      this.pivotY = cfg.pivotY || cfg.y;
      this.ropeLen = cfg.ropeLen || 120;
      this.swingArc = cfg.swingArc || 0.7;
    }

    update(time) {
      if (this.type === 'astrolabe') {
        const t = 0.5 + 0.5 * Math.sin(time * this.speed + this.phase);
        this.x = lerp(this.startX, this.endX, t);
        this.y = lerp(this.startY, this.endY, t);
      } else if (this.type === 'pendulum') {
        const ang = Math.sin(time * this.speed + this.phase) * this.swingArc;
        this.x = this.pivotX + Math.sin(ang) * this.ropeLen;
        this.y = this.pivotY + Math.cos(ang) * this.ropeLen;
      }
    }

    collidesWithCircle(cx, cy, r) {
      const hitR = this.radius + r - 6;
      return distSq(this.x, this.y, cx, cy) < hitR * hitR;
    }

    draw(ctx, time) {
      if (this.type === 'pendulum') {
        ctx.save();
        ctx.strokeStyle = PALETTE.goldMid;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.pivotX, this.pivotY);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
        ctx.fillStyle = PALETTE.goldBright;
        ctx.beginPath();
        ctx.arc(this.pivotX, this.pivotY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(time * 3.8);
      ctx.shadowColor = PALETTE.danger;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#240b2c';
      ctx.strokeStyle = PALETTE.danger;
      ctx.lineWidth = 2;

      const teeth = 8;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const r = i % 2 === 0 ? this.radius : this.radius * 0.62;
        const a = (i / (teeth * 2)) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ============================================================================
  // INCLINOMETER RIG (Tilting Balance Beam + Player + Fragile Crystal)
  // ============================================================================
  class InclinometerRig {
    constructor(x, y, cfg = {}) {
      this.x = x;
      this.y = y;
      this.beamLength = cfg.beamLength || 220;
      this.beamThickness = 16;
      this.angle = 0;
      this.angularVel = 0;
      this.maxAngle = 0.56;
      this.crystalGravity = cfg.crystalGravity || 680;
      this.crystalFriction = cfg.crystalFriction || 2.4;

      this.crystalOffset = 0;
      this.crystalVel = 0;
      this.crystalRadius = 15;
      this.invulnTimer = 0;
    }

    resetAt(x, y) {
      this.x = x;
      this.y = y;
      this.angle = 0;
      this.angularVel = 0;
      this.crystalOffset = 0;
      this.crystalVel = 0;
      this.invulnTimer = 1.4;
    }

    getBalancePercent() {
      return Math.round(clamp(1 - Math.abs(this.angle) / this.maxAngle, 0, 1) * 100);
    }

    getCrystalStability() {
      const half = this.beamLength * 0.5;
      return Math.round(clamp(1 - Math.abs(this.crystalOffset) / half, 0, 1) * 100);
    }

    getStatus() {
      const stab = this.getCrystalStability();
      if (stab >= 80 && Math.abs(this.angle) <= 0.14) return 'PERFECT';
      if (stab <= 35) return 'DANGER';
      return 'STABLE';
    }

    getCrystalWorldPos() {
      const c = Math.cos(this.angle);
      const s = Math.sin(this.angle);
      const localY = -this.beamThickness * 0.5 - this.crystalRadius - 2;
      return {
        x: this.x + this.crystalOffset * c - localY * s,
        y: this.y + this.crystalOffset * s + localY * c,
      };
    }

    update(dt, tiltInput, slopeTorque, plasterDried) {
      if (this.invulnTimer > 0) this.invulnTimer -= dt;

      const playerTorque = tiltInput * 4.4;
      const crystalTorque = (this.crystalOffset / (this.beamLength * 0.5)) * 1.55;
      const crackJitter = plasterDried ? Math.sin(performance.now() * 0.025) * 1.9 : 0;
      const restoring = -this.angle * 0.85;

      const netTorque = playerTorque + slopeTorque + crystalTorque + crackJitter + restoring;
      this.angularVel += netTorque * dt;
      this.angularVel *= Math.exp(-3.6 * dt);
      this.angle = clamp(this.angle + this.angularVel * dt, -this.maxAngle, this.maxAngle);

      const gravitySlide = this.crystalGravity * Math.sin(this.angle);
      const friction = -this.crystalFriction * this.crystalVel;
      this.crystalVel += (gravitySlide + friction) * dt;
      this.crystalOffset += this.crystalVel * dt;
    }

    hasCrystalFallen() {
      return Math.abs(this.crystalOffset) > this.beamLength * 0.5 + 4;
    }

    draw(ctx, time, plasterProgress, plasterDried) {
      const status = this.getStatus();
      const halfL = this.beamLength * 0.5;
      const halfT = this.beamThickness * 0.5;

      ctx.save();
      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      this.drawArtisan(ctx, time);

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.strokeStyle = status === 'DANGER' ? PALETTE.danger : 'rgba(246, 211, 101, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(142, 246, 255, 0.65)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 52);
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.moveTo(0, 58);
      ctx.lineTo(-4, 50);
      ctx.lineTo(4, 50);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      if (status === 'PERFECT') {
        ctx.shadowColor = PALETTE.perfect;
        ctx.shadowBlur = 16;
      } else if (status === 'DANGER' || plasterDried) {
        ctx.shadowColor = PALETTE.danger;
        ctx.shadowBlur = 18;
      }

      // Fading plaster color as it dries
      const dryRatio = clamp(plasterProgress, 0, 1);
      const topR = Math.round(lerp(234, 166, dryRatio));
      const topG = Math.round(lerp(223, 107, dryRatio));
      const topB = Math.round(lerp(200, 99, dryRatio));
      const grad = ctx.createLinearGradient(0, -halfT, 0, halfT);
      grad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
      grad.addColorStop(1, plasterDried ? '#5c2d31' : '#8f7b62');
      ctx.fillStyle = grad;
      ctx.fillRect(-halfL, -halfT, this.beamLength, this.beamThickness);

      ctx.fillStyle =
        status === 'PERFECT' ? 'rgba(126, 249, 255, 0.35)' : 'rgba(246, 211, 101, 0.22)';
      ctx.fillRect(-24, -halfT, 48, this.beamThickness);

      ctx.fillStyle = 'rgba(255, 93, 115, 0.35)';
      ctx.fillRect(-halfL, -halfT, 24, this.beamThickness);
      ctx.fillRect(halfL - 24, -halfT, 24, this.beamThickness);

      // Plaster drying cracks appear progressively after 45% dry
      if (dryRatio > 0.45) {
        const crackAlpha = clamp((dryRatio - 0.45) / 0.55, 0, 1);
        ctx.strokeStyle = `rgba(45, 16, 22, ${crackAlpha * 0.85})`;
        ctx.lineWidth = 1.4;
        const crackCount = Math.floor(2 + crackAlpha * 5);
        for (let i = 0; i < crackCount; i++) {
          const cx = -halfL * 0.75 + (i / Math.max(1, crackCount - 1)) * halfL * 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, -halfT);
          ctx.lineTo(cx + 5, 0);
          ctx.lineTo(cx - 3, halfT);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = status === 'DANGER' ? PALETTE.danger : PALETTE.goldBright;
      ctx.lineWidth = 2;
      ctx.strokeRect(-halfL, -halfT, this.beamLength, this.beamThickness);

      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      const cy = -halfT - this.crystalRadius - 2;
      ctx.save();
      ctx.translate(this.crystalOffset, cy);

      const haloColor =
        status === 'DANGER'
          ? 'rgba(255, 93, 115, 0.55)'
          : status === 'PERFECT'
          ? 'rgba(126, 249, 255, 0.65)'
          : 'rgba(78, 168, 222, 0.45)';
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      halo.addColorStop(0, haloColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(time * 1.5);
      ctx.strokeStyle = 'rgba(246, 211, 101, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 6, 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const cGrad = ctx.createLinearGradient(-10, -16, 10, 16);
      cGrad.addColorStop(0, '#e0fcff');
      cGrad.addColorStop(0.5, PALETTE.blueBright);
      cGrad.addColorStop(1, '#7b2cbf');
      ctx.fillStyle = cGrad;
      ctx.strokeStyle = status === 'DANGER' ? PALETTE.danger : PALETTE.goldBright;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(11, -3);
      ctx.lineTo(7, 13);
      ctx.lineTo(0, 16);
      ctx.lineTo(-7, 13);
      ctx.lineTo(-11, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      if (plasterDried) {
        ctx.fillStyle = PALETTE.danger;
        ctx.font = 'bold 13px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PLASTER DRIED! PRESS SPACE TO REPOSITION!', this.x, this.y - 54);
      } else if (status === 'PERFECT') {
        ctx.fillStyle = PALETTE.perfect;
        ctx.font = 'bold 12px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦ PERFECT BALANCE ✦', this.x, this.y - 52);
      } else if (status === 'DANGER') {
        ctx.fillStyle = PALETTE.danger;
        ctx.font = 'bold 12px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠ DANGER: CRYSTAL TIPPING!', this.x, this.y - 52);
      }

      ctx.save();
      ctx.strokeStyle = plasterDried ? PALETTE.danger : PALETTE.goldBright;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        this.x,
        this.y,
        24,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * clamp(plasterProgress, 0, 1)
      );
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    drawArtisan(ctx, time) {
      const bob = Math.sin(time * 5) * 1.6;
      ctx.save();
      ctx.translate(this.x, this.y + 22 + bob);
      ctx.fillStyle = '#3c2163';
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11, -4);
      ctx.lineTo(11, -4);
      ctx.lineTo(14, 16);
      ctx.lineTo(-14, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.plasterLight;
      ctx.beginPath();
      ctx.arc(0, -11, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ============================================================================
  // FIVE COMPLETE PLAYABLE LEVELS
  // ============================================================================
  const LEVELS = [
    {
      id: 1,
      roman: 'I',
      title: 'CALM SCAFFOLD',
      difficulty: 'Tutorial',
      objective: 'Learn tilting & balance one crystal across an easy switchback',
      lives: 3,
      beamLength: 240,
      crystalGravity: 540,
      crystalFriction: 2.7,
      plasterDryDuration: 18,
      adjustTimeLimit: null,
      traverseSpeed: 88,
      waypoints: [
        { x: 140, y: 205, slopeTorque: 1.2 },
        { x: 640, y: 315, slopeTorque: -1.3, scaffoldIndex: 0 },
        { x: 1125, y: 430, slopeTorque: 1.1 },
      ],
      scaffolds: [
        { x: 565, y: 375, w: 150, minY: 295, maxY: 430, targetY: 345, type: 'adjustable' },
      ],
      platforms: [
        { x: 60, y: 240, w: 160, type: 'mosaic' },
        { x: 1040, y: 465, w: 170, type: 'mosaic' },
      ],
      networkBeams: [],
      obstacles: [],
    },
    {
      id: 2,
      roman: 'II',
      title: 'CRYSTAL BALANCE',
      difficulty: 'Easy',
      objective: 'Keep crystal centered across 2 scaffolds & moving platforms',
      lives: 3,
      beamLength: 195,
      crystalGravity: 630,
      crystalFriction: 2.4,
      plasterDryDuration: 14,
      adjustTimeLimit: null,
      traverseSpeed: 102,
      waypoints: [
        { x: 135, y: 175, slopeTorque: 1.85 },
        { x: 960, y: 265, slopeTorque: -2.05, scaffoldIndex: 0 },
        { x: 310, y: 405, slopeTorque: 1.95, scaffoldIndex: 1 },
        { x: 1130, y: 525, slopeTorque: 1.6 },
      ],
      scaffolds: [
        { x: 885, y: 340, w: 145, minY: 255, maxY: 385, targetY: 295, type: 'adjustable' },
        { x: 235, y: 475, w: 145, minY: 390, maxY: 515, targetY: 435, type: 'adjustable' },
      ],
      platforms: [
        { x: 55, y: 210, w: 160, type: 'mosaic' },
        { x: 500, y: 270, w: 135, endX: 640, endY: 270, moveSpeed: 1.2, type: 'moving' },
        { x: 640, y: 510, w: 135, endX: 790, endY: 485, moveSpeed: 1.35, type: 'moving' },
        { x: 1045, y: 560, w: 170, type: 'mosaic' },
      ],
      networkBeams: [],
      obstacles: [
        { type: 'astrolabe', x: 630, y: 345, startX: 545, endX: 715, startY: 300, endY: 390, speed: 1.55, radius: 18 },
      ],
    },
    {
      id: 3,
      roman: 'III',
      title: 'RENAISSANCE SWITCHBACK',
      difficulty: 'Medium',
      objective: 'Beat 3 timed adjustment nodes on steep switchbacks',
      lives: 3,
      beamLength: 185,
      crystalGravity: 710,
      crystalFriction: 2.2,
      plasterDryDuration: 12,
      adjustTimeLimit: 10.0,
      traverseSpeed: 112,
      waypoints: [
        { x: 135, y: 155, slopeTorque: 2.25 },
        { x: 985, y: 225, slopeTorque: -2.4, scaffoldIndex: 0 },
        { x: 255, y: 345, slopeTorque: 2.35, scaffoldIndex: 1 },
        { x: 970, y: 460, slopeTorque: -2.3, scaffoldIndex: 2 },
        { x: 1140, y: 545, slopeTorque: 1.8 },
      ],
      scaffolds: [
        { x: 910, y: 300, w: 145, minY: 215, maxY: 345, targetY: 255, type: 'adjustable' },
        { x: 180, y: 420, w: 145, minY: 330, maxY: 460, targetY: 375, type: 'adjustable' },
        { x: 895, y: 530, w: 145, minY: 445, maxY: 565, targetY: 490, type: 'adjustable' },
      ],
      platforms: [
        { x: 55, y: 190, w: 155, type: 'mosaic' },
        { x: 520, y: 335, w: 130, endX: 660, endY: 315, moveSpeed: 1.4, type: 'moving' },
        { x: 1055, y: 580, w: 170, type: 'mosaic' },
      ],
      networkBeams: [],
      obstacles: [
        { type: 'astrolabe', x: 560, y: 190, startX: 460, endX: 660, startY: 180, endY: 205, speed: 1.9, radius: 19 },
        { type: 'pendulum', pivotX: 615, pivotY: 235, ropeLen: 150, swingArc: 0.72, speed: 1.95, radius: 19 },
      ],
    },
    {
      id: 4,
      roman: 'IV',
      title: 'FADING FRESCO',
      difficulty: 'Hard',
      objective: 'Survive fast-drying lime plaster & moving scaffolds (2 Lives)',
      lives: 2,
      beamLength: 170,
      crystalGravity: 780,
      crystalFriction: 2.0,
      plasterDryDuration: 9.5,
      adjustTimeLimit: 8.5,
      traverseSpeed: 120,
      waypoints: [
        { x: 135, y: 545, slopeTorque: -2.55 },
        { x: 1010, y: 455, slopeTorque: 2.6, scaffoldIndex: 0 },
        { x: 245, y: 345, slopeTorque: -2.6, scaffoldIndex: 1 },
        { x: 1010, y: 235, slopeTorque: 2.55, scaffoldIndex: 2 },
        { x: 135, y: 145, slopeTorque: -2.1 },
      ],
      scaffolds: [
        { x: 935, y: 530, w: 140, minY: 440, maxY: 565, targetY: 485, moveRangeX: 28, moveSpeed: 1.5, type: 'adjustable' },
        { x: 170, y: 420, w: 140, minY: 330, maxY: 455, targetY: 375, moveRangeX: 28, moveSpeed: 1.6, type: 'adjustable' },
        { x: 935, y: 310, w: 140, minY: 220, maxY: 345, targetY: 265, moveRangeX: 28, moveSpeed: 1.7, type: 'adjustable' },
      ],
      platforms: [
        { x: 55, y: 580, w: 155, type: 'mosaic' },
        { x: 520, y: 430, w: 125, endX: 655, endY: 405, moveSpeed: 1.65, type: 'moving' },
        { x: 55, y: 180, w: 160, type: 'mosaic' },
      ],
      networkBeams: [],
      obstacles: [
        { type: 'astrolabe', x: 610, y: 500, startX: 500, endX: 720, startY: 495, endY: 505, speed: 2.1, radius: 19 },
        { type: 'pendulum', pivotX: 620, pivotY: 165, ropeLen: 155, swingArc: 0.76, speed: 2.05, radius: 19 },
        { type: 'astrolabe', x: 520, y: 185, startX: 430, endX: 610, startY: 175, endY: 195, speed: 2.15, radius: 18 },
      ],
    },
    {
      id: 5,
      roman: 'V',
      title: 'GRAND DOME CHALLENGE',
      difficulty: 'Master',
      objective: 'Stabilize the Grand Dome network & deliver the fragile crystal',
      lives: 2,
      beamLength: 160,
      crystalGravity: 840,
      crystalFriction: 1.9,
      plasterDryDuration: 8.5,
      adjustTimeLimit: 7.5,
      traverseSpeed: 126,
      waypoints: [
        { x: 125, y: 560, slopeTorque: -2.7 },
        { x: 1060, y: 495, slopeTorque: 2.75, scaffoldIndex: 0 },
        { x: 215, y: 395, slopeTorque: -2.8, scaffoldIndex: 1 },
        { x: 1055, y: 295, slopeTorque: 2.75, scaffoldIndex: 2 },
        { x: 260, y: 195, slopeTorque: -2.6, scaffoldIndex: 3 },
        { x: 640, y: 125, slopeTorque: 2.2 },
      ],
      scaffolds: [
        { x: 985, y: 565, w: 135, minY: 480, maxY: 600, targetY: 525, moveRangeX: 32, moveSpeed: 1.6, type: 'adjustable' },
        { x: 140, y: 465, w: 135, minY: 380, maxY: 500, targetY: 425, moveRangeX: 32, moveSpeed: 1.7, type: 'adjustable' },
        { x: 980, y: 365, w: 135, minY: 280, maxY: 400, targetY: 325, moveRangeX: 32, moveSpeed: 1.8, type: 'adjustable' },
        { x: 185, y: 265, w: 135, minY: 180, maxY: 300, targetY: 225, moveRangeX: 30, moveSpeed: 1.85, type: 'adjustable' },
      ],
      platforms: [
        { x: 45, y: 595, w: 155, type: 'mosaic' },
        { x: 560, y: 160, w: 160, type: 'mosaic' },
      ],
      networkBeams: [
        { cx: 640, cy: 465, length: 180, speed: 1.3, phase: 0 },
        { cx: 640, cy: 365, length: 180, speed: 1.5, phase: 1.2 },
        { cx: 640, cy: 265, length: 180, speed: 1.7, phase: 2.4 },
      ],
      obstacles: [
        { type: 'astrolabe', x: 590, y: 525, startX: 460, endX: 720, startY: 515, endY: 535, speed: 2.25, radius: 19 },
        { type: 'pendulum', pivotX: 640, pivotY: 225, ropeLen: 150, swingArc: 0.8, speed: 2.2, radius: 19 },
        { type: 'astrolabe', x: 690, y: 245, startX: 560, endX: 820, startY: 230, endY: 260, speed: 2.3, radius: 18 },
      ],
    },
  ];

  // ============================================================================
  // MAIN GAME CONTROLLER
  // ============================================================================
  class Game {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');

      this.audio = new AudioSystem();
      this.particles = new ParticleSystem();
      this.spaceEnv = new SpaceEnvironment();

      this.state = GAME_STATES.MENU;
      this.currentLevelIndex = 0;
      this.score = 0;
      this.lives = 3;
      this.levelTime = 0;
      this.globalTime = 0;
      this.lastFrameTime = 0;
      this.transitionAlpha = 0;

      this.progress = this.loadProgress();

      this.input = {
        tiltLeft: false,
        tiltRight: false,
        mouseDragging: false,
        lastMouseX: 0,
        mouseTiltBias: 0,
      };

      this.rig = new InclinometerRig(140, 210);
      this.platforms = [];
      this.scaffolds = [];
      this.networkBeams = [];
      this.obstacles = [];
      this.waypoints = [];
      this.segmentIndex = 0;
      this.segmentProgress = 0;
      this.waitingAtScaffold = null;
      this.adjustTimerLeft = null;

      this.plasterTimer = 0;
      this.plasterDryDuration = 14;
      this.plasterDried = false;
      this.repositionGraceTimer = 4.0;
      this.screenShake = 0;
      this.warningCooldown = 0;
      this.slideSoundCooldown = 0;
      this.wasInDanger = false;

      this.cacheDOM();
      this.bindEvents();
      this.renderLevelSelect();
      this.updateSoundButtons();
      this.syncUI();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    loadProgress() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            unlockedLevel: clamp(Number(parsed.unlockedLevel) || 1, 1, LEVELS.length),
            completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
            bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
          };
        }
      } catch (_) {}
      return { unlockedLevel: 1, completedLevels: [], bestScores: {} };
    }

    saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
      } catch (_) {}
    }

    resetAllProgress() {
      this.progress = { unlockedLevel: 1, completedLevels: [], bestScores: {} };
      this.score = 0;
      this.saveProgress();
      this.renderLevelSelect();
    }

    cacheDOM() {
      this.hud = document.getElementById('hud');
      this.hudLevel = document.getElementById('hudLevel');
      this.hudBalance = document.getElementById('hudBalance');
      this.hudStability = document.getElementById('hudStability');
      this.hudStabilityBar = document.getElementById('hudStabilityBar');
      this.hudPlaster = document.getElementById('hudPlaster');
      this.hudPlasterBar = document.getElementById('hudPlasterBar');
      this.hudObjective = document.getElementById('hudObjective');
      this.hudTimer = document.getElementById('hudTimer');
      this.hudScore = document.getElementById('hudScore');
      this.hudLives = document.getElementById('hudLives');

      this.screens = {
        menu: document.getElementById('menuScreen'),
        levels: document.getElementById('levelSelectScreen'),
        instructions: document.getElementById('instructionsScreen'),
        settings: document.getElementById('settingsScreen'),
        pause: document.getElementById('pauseScreen'),
        complete: document.getElementById('levelCompleteScreen'),
        gameOver: document.getElementById('gameOverScreen'),
        victory: document.getElementById('victoryScreen'),
      };

      this.soundButtons = [
        document.getElementById('btnHudSound'),
        document.getElementById('btnMenuSound'),
        document.getElementById('btnPauseSound'),
        document.getElementById('btnSettingsSound'),
      ];
      this.musicButton = document.getElementById('btnSettingsMusic');
      this.resetConfirmBox = document.getElementById('resetConfirmBox');
    }

    bindEvents() {
      const unlockAudio = () => this.audio.unlock();
      window.addEventListener('pointerdown', unlockAudio, { once: true });
      window.addEventListener('keydown', unlockAudio, { once: true });

      document.getElementById('btnStartGame').addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.startLevel(this.progress.unlockedLevel - 1);
      });
      document.getElementById('btnLevelSelect').addEventListener('click', () => {
        this.audio.playClick();
        this.renderLevelSelect();
        this.showOverlay('levels');
      });
      document.getElementById('btnInstructions').addEventListener('click', () => {
        this.audio.playClick();
        this.showOverlay('instructions');
      });
      document.getElementById('btnSettings').addEventListener('click', () => {
        this.audio.playClick();
        this.resetConfirmBox.classList.add('hidden');
        this.showOverlay('settings');
      });
      document.getElementById('btnBackFromLevels').addEventListener('click', () => {
        this.audio.playClick();
        this.showOverlay(this.state === GAME_STATES.PAUSED ? 'pause' : 'menu');
      });
      document.getElementById('btnBackFromInstructions').addEventListener('click', () => {
        this.audio.playClick();
        this.showOverlay('menu');
      });
      document.getElementById('btnBackFromSettings').addEventListener('click', () => {
        this.audio.playClick();
        this.resetConfirmBox.classList.add('hidden');
        this.showOverlay('menu');
      });

      document.getElementById('btnRequestReset').addEventListener('click', () => {
        this.audio.playClick();
        this.resetConfirmBox.classList.remove('hidden');
      });
      document.getElementById('btnCancelReset').addEventListener('click', () => {
        this.audio.playClick();
        this.resetConfirmBox.classList.add('hidden');
      });
      document.getElementById('btnConfirmReset').addEventListener('click', () => {
        this.audio.playClick();
        this.resetAllProgress();
        this.resetConfirmBox.classList.add('hidden');
      });

      document.getElementById('btnHudPause').addEventListener('click', () => this.togglePause());
      document.getElementById('btnHudRestart').addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.currentLevelIndex);
      });

      this.soundButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.toggle();
          this.updateSoundButtons();
        });
      });

      this.musicButton.addEventListener('click', () => {
        this.audio.toggleMusic();
        this.updateSoundButtons();
      });

      document.getElementById('btnResume').addEventListener('click', () => this.togglePause());
      document.getElementById('btnPauseRestart').addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById('btnPauseLevels').addEventListener('click', () => {
        this.audio.playClick();
        this.renderLevelSelect();
        this.showOverlay('levels');
      });
      document.getElementById('btnPauseMenu').addEventListener('click', () => {
        this.audio.playClick();
        this.goToMenu();
      });

      document.getElementById('btnNextLevel').addEventListener('click', () => {
        this.audio.playClick();
        if (this.currentLevelIndex + 1 < LEVELS.length) {
          this.startLevel(this.currentLevelIndex + 1);
        }
      });
      document.getElementById('btnReplayLevel').addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById('btnCompleteMenu').addEventListener('click', () => {
        this.audio.playClick();
        this.goToMenu();
      });

      document.getElementById('btnRetryLevel').addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.currentLevelIndex);
      });
      document.getElementById('btnGameOverLevels').addEventListener('click', () => {
        this.audio.playClick();
        this.renderLevelSelect();
        this.showOverlay('levels');
      });
      document.getElementById('btnGameOverMenu').addEventListener('click', () => {
        this.audio.playClick();
        this.goToMenu();
      });

      document.getElementById('btnVictoryReplay').addEventListener('click', () => {
        this.audio.playClick();
        this.score = 0;
        this.startLevel(0);
      });
      document.getElementById('btnVictoryLevels').addEventListener('click', () => {
        this.audio.playClick();
        this.renderLevelSelect();
        this.showOverlay('levels');
      });
      document.getElementById('btnVictoryMenu').addEventListener('click', () => {
        this.audio.playClick();
        this.goToMenu();
      });

      window.addEventListener('keydown', (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.tiltLeft = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.tiltRight = true;

        if ((e.code === 'ArrowUp' || e.code === 'KeyW') && this.state === GAME_STATES.PLAYING) {
          e.preventDefault();
          this.handleAdjustScaffold();
        }

        if (e.code === 'Space' && !e.repeat && this.state === GAME_STATES.PLAYING) {
          e.preventDefault();
          this.handleConfirmOrReposition();
        }

        if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
          if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
            this.togglePause();
          }
        }
        if (e.code === 'KeyR' && !e.repeat) {
          if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.GAME_OVER) {
            this.startLevel(this.currentLevelIndex);
          }
        }
        if (e.code === 'KeyM' && !e.repeat) {
          this.audio.toggle();
          this.updateSoundButtons();
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.tiltLeft = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.tiltRight = false;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (this.state !== GAME_STATES.PLAYING || e.button !== 0) return;
        const pt = this.clientToCanvas(e.clientX, e.clientY);
        this.input.mouseDragging = true;
        this.input.lastMouseX = pt.x;
        this.input.mouseTiltBias = 0;
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.input.mouseDragging || this.state !== GAME_STATES.PLAYING) return;
        const pt = this.clientToCanvas(e.clientX, e.clientY);
        const dx = pt.x - this.input.lastMouseX;
        this.input.lastMouseX = pt.x;
        this.input.mouseTiltBias = clamp(dx * 0.085, -1.35, 1.35);
      });

      window.addEventListener('mouseup', () => {
        this.input.mouseDragging = false;
        this.input.mouseTiltBias = 0;
      });
    }

    clientToCanvas(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const canvasAspect = CANVAS_WIDTH / CANVAS_HEIGHT;
      const rectAspect = rect.width / rect.height;
      let drawW = rect.width;
      let drawH = rect.height;
      let offsetX = 0;
      let offsetY = 0;

      if (rectAspect > canvasAspect) {
        drawW = rect.height * canvasAspect;
        offsetX = (rect.width - drawW) * 0.5;
      } else {
        drawH = rect.width / canvasAspect;
        offsetY = (rect.height - drawH) * 0.5;
      }

      return {
        x: clamp(((clientX - rect.left - offsetX) / drawW) * CANVAS_WIDTH, 0, CANVAS_WIDTH),
        y: clamp(((clientY - rect.top - offsetY) / drawH) * CANVAS_HEIGHT, 0, CANVAS_HEIGHT),
      };
    }

    updateSoundButtons() {
      const label = this.audio.enabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
      this.soundButtons.forEach((b) => {
        if (b) b.textContent = label;
      });
      if (this.musicButton) {
        this.musicButton.textContent = this.audio.musicEnabled ? '🎵 Music: ON' : '🎵 Music: OFF';
      }
    }

    renderLevelSelect() {
      const grid = document.getElementById('levelGrid');
      grid.innerHTML = '';
      LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.progress.unlockedLevel;
        const completed = this.progress.completedLevels.includes(lvl.id);
        const best = this.progress.bestScores[lvl.id] || 0;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `level-card ${unlocked ? '' : 'locked'}`;
        card.disabled = !unlocked;

        const diffClass = lvl.difficulty.toLowerCase();
        card.innerHTML = `
          <div class="level-card-header">
            <span class="level-card-num">LEVEL ${lvl.id} ${completed ? '★' : unlocked ? '' : '🔒'}</span>
            <span class="difficulty-badge ${diffClass}">${lvl.difficulty}</span>
          </div>
          <span class="level-card-title">${lvl.title}</span>
          <span class="level-card-desc">${unlocked ? lvl.objective : `Complete Level ${lvl.id - 1} to unlock`}</span>
          <div class="level-card-meta">
            <span>🧱 ${lvl.scaffolds.length} Scaffolds</span>
            <span>${best > 0 ? `🏆 ${best}` : `♦ ${lvl.lives} Lives`}</span>
          </div>
        `;
        if (unlocked) {
          card.addEventListener('click', () => {
            this.audio.playClick();
            this.startLevel(idx);
          });
        }
        grid.appendChild(card);
      });
    }

    showOverlay(name) {
      Object.values(this.screens).forEach((el) => el.classList.remove('active'));
      if (name && this.screens[name]) {
        this.screens[name].classList.add('active');
      }
    }

    syncUI() {
      const inGame = this.state !== GAME_STATES.MENU;
      this.hud.classList.toggle('hidden', !inGame);
      this.audio.setPlayingState(this.state === GAME_STATES.PLAYING);

      if (this.state === GAME_STATES.MENU) this.showOverlay('menu');
      else if (this.state === GAME_STATES.PLAYING) this.showOverlay(null);
      else if (this.state === GAME_STATES.PAUSED) this.showOverlay('pause');
      else if (this.state === GAME_STATES.LEVEL_COMPLETE) this.showOverlay('complete');
      else if (this.state === GAME_STATES.GAME_OVER) this.showOverlay('gameOver');
      else if (this.state === GAME_STATES.VICTORY) this.showOverlay('victory');
    }

    goToMenu() {
      this.state = GAME_STATES.MENU;
      this.syncUI();
    }

    togglePause() {
      if (this.state === GAME_STATES.PLAYING) {
        this.state = GAME_STATES.PAUSED;
        this.audio.playClick();
        this.syncUI();
      } else if (this.state === GAME_STATES.PAUSED) {
        this.state = GAME_STATES.PLAYING;
        this.audio.playClick();
        this.syncUI();
      }
    }

    startLevel(index) {
      this.currentLevelIndex = clamp(index, 0, LEVELS.length - 1);
      const lvl = LEVELS[this.currentLevelIndex];

      this.waypoints = lvl.waypoints.map((w) => ({ ...w }));
      this.scaffolds = lvl.scaffolds.map((s) => new Platform(s));
      this.platforms = lvl.platforms.map((p) => new Platform(p));
      this.networkBeams = (lvl.networkBeams || []).map((b) => new NetworkBeam(b));
      this.obstacles = lvl.obstacles.map((o) => new Obstacle(o));

      this.segmentIndex = 0;
      this.segmentProgress = 0;
      this.waitingAtScaffold = null;
      this.adjustTimerLeft = null;

      this.plasterDryDuration = lvl.plasterDryDuration;
      this.resetPlaster();

      this.rig = new InclinometerRig(this.waypoints[0].x, this.waypoints[0].y, {
        beamLength: lvl.beamLength,
        crystalGravity: lvl.crystalGravity,
        crystalFriction: lvl.crystalFriction,
      });
      this.particles.clear();
      this.lives = lvl.lives;
      this.levelTime = 0;
      this.screenShake = 0;
      this.transitionAlpha = 0.85;
      this.wasInDanger = false;
      this.score = 0;

      this.state = GAME_STATES.PLAYING;
      this.syncUI();
      this.updateHUD();
    }

    resetPlaster() {
      this.plasterTimer = 0;
      this.plasterDried = false;
      this.repositionGraceTimer = 4.0;
    }

    getActiveScaffold() {
      if (this.waitingAtScaffold !== null) {
        return this.scaffolds[this.waitingAtScaffold];
      }
      const nextWp = this.waypoints[this.segmentIndex + 1];
      if (nextWp && nextWp.scaffoldIndex !== undefined) {
        return this.scaffolds[nextWp.scaffoldIndex];
      }
      return null;
    }

    handleAdjustScaffold() {
      const scaf = this.getActiveScaffold();
      if (!scaf || scaf.confirmed) return;
      scaf.adjust(16);
      this.audio.playScaffoldTick();
      this.particles.emit(scaf.x + scaf.w * 0.5, scaf.y, 6, {
        colors: [PALETTE.goldBright],
        speedMin: 20,
        speedMax: 70,
        lifeMin: 0.2,
        lifeMax: 0.4,
      });
    }

    handleConfirmOrReposition() {
      if (this.waitingAtScaffold !== null) {
        const scaf = this.scaffolds[this.waitingAtScaffold];
        if (scaf.isAligned()) {
          scaf.confirmed = true;
          this.waitingAtScaffold = null;
          this.adjustTimerLeft = null;
          this.score += 300;
          if (!this.plasterDried) this.score += 120;
          this.resetPlaster();
          this.audio.playConfirm();
          this.particles.emit(scaf.x + scaf.w * 0.5, scaf.y, 24, {
            colors: ['#6ee7b7', PALETTE.goldBright, PALETTE.cyanCrystal],
          });
          return;
        } else {
          this.audio.playDeny();
          this.screenShake = 0.16;
          return;
        }
      }

      if (this.plasterDried || this.plasterTimer / this.plasterDryDuration >= 0.65) {
        this.resetPlaster();
        this.segmentProgress = Math.min(1, this.segmentProgress + 0.12);
        this.score += 100;
        this.audio.playReposition();
        this.particles.emit(this.rig.x, this.rig.y, 16, {
          colors: [PALETTE.plasterLight, PALETTE.goldBright],
        });
      }
    }

    loop(timestamp) {
      if (!this.lastFrameTime) this.lastFrameTime = timestamp;
      const dt = Math.min(0.033, (timestamp - this.lastFrameTime) / 1000);
      this.lastFrameTime = timestamp;
      this.globalTime += dt;

      if (this.transitionAlpha > 0) {
        this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.9);
      }

      if (this.state === GAME_STATES.PLAYING) {
        this.updatePlaying(dt);
      }

      this.render();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    updatePlaying(dt) {
      const lvl = LEVELS[this.currentLevelIndex];
      this.levelTime += dt;
      if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);
      if (this.warningCooldown > 0) this.warningCooldown -= dt;
      if (this.slideSoundCooldown > 0) this.slideSoundCooldown -= dt;

      for (const plat of this.platforms) plat.update(this.globalTime);
      for (const scaf of this.scaffolds) scaf.update(this.globalTime);
      for (const nb of this.networkBeams) nb.update(this.globalTime, this.rig.angle);
      for (const obs of this.obstacles) obs.update(this.globalTime);

      if (this.waitingAtScaffold !== null && this.adjustTimerLeft !== null) {
        this.adjustTimerLeft -= dt;
        if (this.adjustTimerLeft <= 0) {
          this.loseLife('Adjustment window expired before confirming the scaffold!');
          return;
        }
      }

      if (!this.plasterDried) {
        this.plasterTimer += dt;
        if (this.plasterTimer >= this.plasterDryDuration) {
          this.plasterTimer = this.plasterDryDuration;
          this.plasterDried = true;
          this.repositionGraceTimer = 4.0;
          this.audio.playWarning();
        }
      } else {
        this.repositionGraceTimer -= dt;
        if (this.repositionGraceTimer <= 0) {
          this.loseLife('Plaster dried and fractured before repositioning!');
          return;
        }
      }

      const currWp = this.waypoints[this.segmentIndex];
      const nextWp = this.waypoints[this.segmentIndex + 1];

      if (nextWp && this.waitingAtScaffold === null) {
        const segLen = Math.hypot(nextWp.x - currWp.x, nextWp.y - currWp.y);
        this.segmentProgress += (lvl.traverseSpeed * dt) / Math.max(1, segLen);

        if (this.segmentProgress >= 1) {
          this.segmentProgress = 0;
          this.segmentIndex += 1;
          this.score += 150;
          this.rig.x = nextWp.x;
          this.rig.y = nextWp.y;

          if (nextWp.scaffoldIndex !== undefined && !this.scaffolds[nextWp.scaffoldIndex].confirmed) {
            this.waitingAtScaffold = nextWp.scaffoldIndex;
            this.adjustTimerLeft = lvl.adjustTimeLimit;
          } else if (this.segmentIndex >= this.waypoints.length - 1) {
            this.completeLevel();
            return;
          }
        } else {
          this.rig.x = lerp(currWp.x, nextWp.x, this.segmentProgress);
          this.rig.y = lerp(currWp.y, nextWp.y, this.segmentProgress);
        }
      }

      let tiltInput = 0;
      if (this.input.tiltLeft) tiltInput -= 1;
      if (this.input.tiltRight) tiltInput += 1;
      if (this.input.mouseDragging) {
        tiltInput += this.input.mouseTiltBias;
      }
      this.input.mouseTiltBias *= Math.exp(-8 * dt);

      const slopeTorque = currWp ? currWp.slopeTorque : 0;
      this.rig.update(dt, clamp(tiltInput, -1.4, 1.4), slopeTorque, this.plasterDried);

      if (Math.abs(this.rig.crystalVel) > 65 && this.slideSoundCooldown <= 0) {
        this.audio.playCrystalSlide();
        this.slideSoundCooldown = 0.28;
      }

      const status = this.rig.getStatus();
      if (status === 'PERFECT') {
        this.score += Math.round(50 * dt);
        this.wasInDanger = false;
        if (Math.random() < 0.16) {
          const cPos = this.rig.getCrystalWorldPos();
          this.particles.emit(cPos.x, cPos.y, 1, {
            colors: [PALETTE.perfect, PALETTE.goldBright],
            speedMin: 12,
            speedMax: 35,
            gravity: -20,
            lifeMin: 0.3,
            lifeMax: 0.6,
          });
        }
      } else if (status === 'DANGER') {
        if (!this.wasInDanger) {
          this.score = Math.max(0, this.score - 25);
          this.wasInDanger = true;
        }
        if (this.warningCooldown <= 0) {
          this.audio.playWarning();
          this.warningCooldown = 0.9;
        }
      } else {
        this.wasInDanger = false;
      }

      if (this.rig.hasCrystalFallen()) {
        const cPos = this.rig.getCrystalWorldPos();
        this.particles.emit(cPos.x, cPos.y, 26, {
          colors: [PALETTE.cyanCrystal, PALETTE.danger, '#ffffff'],
          speedMin: 60,
          speedMax: 210,
        });
        this.loseLife('The fragile crystal payload tipped off the beam!');
        return;
      }

      if (this.rig.invulnTimer <= 0) {
        const cPos = this.rig.getCrystalWorldPos();
        for (const obs of this.obstacles) {
          if (
            obs.collidesWithCircle(cPos.x, cPos.y, this.rig.crystalRadius) ||
            obs.collidesWithCircle(this.rig.x, this.rig.y, 24)
          ) {
            this.particles.emit(obs.x, obs.y, 20, {
              colors: [PALETTE.danger, PALETTE.goldBright],
            });
            this.loseLife('Collided with a celestial astrolabe hazard!');
            return;
          }
        }
      }

      this.particles.update(dt);
      this.updateHUD();
    }

    loseLife(reason) {
      this.lives -= 1;
      this.score = Math.max(0, this.score - 100);
      this.audio.playHurt();
      this.screenShake = 0.35;

      if (this.lives <= 0) {
        this.triggerGameOver(reason);
        return;
      }

      const wp = this.waypoints[this.segmentIndex];
      this.segmentProgress = 0;
      this.waitingAtScaffold = null;
      this.adjustTimerLeft = null;
      this.rig.resetAt(wp.x, wp.y);
      this.resetPlaster();
      this.updateHUD();
    }

    getPerformanceRating(score, lives, maxLives) {
      if (lives === maxLives && score >= 1400) return 'S · Grand Master';
      if (score >= 1050) return 'A · Master Artisan';
      if (score >= 700) return 'B · Skilled Builder';
      return 'C · Apprentice';
    }

    completeLevel() {
      const lvl = LEVELS[this.currentLevelIndex];
      const timeBonus = Math.max(0, Math.round((75 - this.levelTime) * 14));
      const plasterBonus = this.plasterDried ? 0 : 120;
      this.score += 600 + timeBonus + plasterBonus;

      if (!this.progress.completedLevels.includes(lvl.id)) {
        this.progress.completedLevels.push(lvl.id);
      }
      if (lvl.id < LEVELS.length && this.progress.unlockedLevel < lvl.id + 1) {
        this.progress.unlockedLevel = lvl.id + 1;
      }
      const prevBest = this.progress.bestScores[lvl.id] || 0;
      if (this.score > prevBest) {
        this.progress.bestScores[lvl.id] = this.score;
      }
      this.saveProgress();
      this.renderLevelSelect();

      if (this.currentLevelIndex === LEVELS.length - 1) {
        this.audio.playVictory();
        this.state = GAME_STATES.VICTORY;
        document.getElementById('victoryScore').textContent = String(this.score);
        document.getElementById('victoryTime').textContent = `${this.levelTime.toFixed(1)}s`;
        document.getElementById('victoryStability').textContent = `${this.rig.getCrystalStability()}%`;
        this.syncUI();
        return;
      }

      this.audio.playLevelComplete();
      this.state = GAME_STATES.LEVEL_COMPLETE;
      document.getElementById('completeEyebrow').textContent = `LEVEL ${lvl.id} COMPLETE`;
      document.getElementById('completeTitle').textContent = `${lvl.title} Cleared!`;
      document.getElementById('completeSummary').textContent = `Level ${lvl.id + 1} unlocked! Time Bonus: +${timeBonus} · Wet Plaster: +${plasterBonus}`;
      document.getElementById('completeRating').textContent = this.getPerformanceRating(
        this.score,
        this.lives,
        lvl.lives
      );
      document.getElementById('completeScore').textContent = String(this.score);
      document.getElementById('completeBest').textContent = String(this.progress.bestScores[lvl.id]);
      document.getElementById('completeTime').textContent = `${this.levelTime.toFixed(1)}s`;
      document.getElementById('completeCrystals').textContent = `${this.rig.getCrystalStability()}%`;
      document.getElementById('btnNextLevel').textContent = `Next: Level ${lvl.id + 1} →`;
      this.syncUI();
    }

    triggerGameOver(reason) {
      this.audio.playGameOver();
      this.state = GAME_STATES.GAME_OVER;
      document.getElementById('gameOverReason').textContent = reason;
      document.getElementById('gameOverScore').textContent = String(this.score);
      document.getElementById('gameOverCrystals').textContent = `${this.rig.getCrystalStability()}%`;
      this.syncUI();
    }

    updateHUD() {
      const lvl = LEVELS[this.currentLevelIndex];
      const balancePct = this.rig.getBalancePercent();
      const stabilityPct = this.rig.getCrystalStability();
      const plasterPct = Math.round((this.plasterTimer / this.plasterDryDuration) * 100);

      this.hudLevel.textContent = `${lvl.roman} · ${lvl.title}`;
      this.hudBalance.textContent = `${balancePct}%`;
      this.hudStability.textContent = `${stabilityPct}%`;
      this.hudStabilityBar.style.width = `${stabilityPct}%`;
      this.hudStabilityBar.classList.toggle('danger', stabilityPct <= 35);

      this.hudPlaster.textContent = this.plasterDried ? 'DRY!' : `${plasterPct}%`;
      this.hudPlasterBar.style.width = `${plasterPct}%`;
      this.hudPlasterBar.classList.toggle('danger', plasterPct >= 80 || this.plasterDried);

      this.hudTimer.textContent = `${this.levelTime.toFixed(1)}s`;
      this.hudScore.textContent = String(this.score);
      this.hudLives.textContent =
        '♦'.repeat(Math.max(0, this.lives)) + '♢'.repeat(Math.max(0, lvl.lives - this.lives));

      if (this.plasterDried) {
        this.hudObjective.textContent = `REPOSITION! Press Space (${this.repositionGraceTimer.toFixed(1)}s)`;
      } else if (this.waitingAtScaffold !== null) {
        const scaf = this.scaffolds[this.waitingAtScaffold];
        const tStr = this.adjustTimerLeft !== null ? ` (${this.adjustTimerLeft.toFixed(1)}s)` : '';
        this.hudObjective.textContent = scaf.isAligned()
          ? `Press Space to confirm!${tStr}`
          : `Align scaffold with W / ↑${tStr}`;
      } else {
        this.hudObjective.textContent = lvl.objective;
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.save();

      if (this.screenShake > 0) {
        const mag = this.screenShake * 16;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const lvl = LEVELS[this.currentLevelIndex];
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      this.spaceEnv.draw(ctx, this.globalTime, this.rig.x * 0.25, lvl ? lvl.id : 1);

      if (this.state === GAME_STATES.MENU) {
        ctx.restore();
        return;
      }

      this.drawSwitchbackTrack(ctx);

      for (const nb of this.networkBeams) nb.draw(ctx);
      for (const plat of this.platforms) plat.draw(ctx, this.globalTime, false);
      this.drawAltar(ctx);

      const activeScaf = this.getActiveScaffold();
      for (const scaf of this.scaffolds) {
        scaf.draw(
          ctx,
          this.globalTime,
          scaf === activeScaf,
          scaf === activeScaf ? this.adjustTimerLeft : null
        );
      }

      for (const obs of this.obstacles) obs.draw(ctx, this.globalTime);

      const plasterProgress = this.plasterTimer / this.plasterDryDuration;
      this.rig.draw(ctx, this.globalTime, plasterProgress, this.plasterDried);
      this.particles.draw(ctx);

      if (this.state === GAME_STATES.PLAYING) {
        this.drawMouseBalanceWheel(ctx);
      }

      if (this.transitionAlpha > 0) {
        ctx.fillStyle = `rgba(7, 10, 24, ${this.transitionAlpha})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      ctx.restore();
    }

    drawSwitchbackTrack(ctx) {
      if (this.waypoints.length < 2) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.32)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(this.waypoints[0].x, this.waypoints[0].y + 20);
      for (let i = 1; i < this.waypoints.length; i++) {
        ctx.lineTo(this.waypoints[i].x, this.waypoints[i].y + 20);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      this.waypoints.forEach((wp, i) => {
        ctx.fillStyle = i <= this.segmentIndex ? PALETTE.goldBright : 'rgba(78, 168, 222, 0.45)';
        ctx.beginPath();
        ctx.arc(wp.x, wp.y + 20, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    drawAltar(ctx) {
      const endWp = this.waypoints[this.waypoints.length - 1];
      if (!endWp) return;
      const x = endWp.x;
      const y = endWp.y + 12;

      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -14, 24, Math.PI, 0);
      ctx.lineTo(24, 20);
      ctx.lineTo(-24, 20);
      ctx.closePath();
      ctx.fillStyle = 'rgba(78, 168, 222, 0.25)';
      ctx.fill();
      ctx.stroke();

      const pulse = 0.6 + 0.4 * Math.sin(this.globalTime * 4);
      const portal = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      portal.addColorStop(0, `rgba(246, 211, 101, ${pulse})`);
      portal.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = portal;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawMouseBalanceWheel(ctx) {
      const cx = CANVAS_WIDTH * 0.5;
      const cy = CANVAS_HEIGHT - 44;
      ctx.save();
      ctx.translate(cx, cy);

      ctx.fillStyle = 'rgba(10, 14, 34, 0.78)';
      ctx.strokeStyle = this.input.mouseDragging ? PALETTE.cyanCrystal : 'rgba(212, 175, 55, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-130, -22, 260, 44, 22);
      ctx.fill();
      ctx.stroke();

      const needleX = clamp((this.rig.angle / this.rig.maxAngle) * 95, -95, 95);
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(needleX, 0, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(244, 239, 230, 0.78)';
      ctx.font = '600 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DRAG TO TILT · A / D', 0, -28);
      ctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.frescoGame = new Game();
  });
})();
