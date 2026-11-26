/* Pure game rules, shared by browser and Node tests. Coordinates in a 1200×720 world. */
(function (root) {
  'use strict';
  const CONFIG = Object.freeze({ width: 1200, floor: 625, left: 120, right: 1090,
    whistleCooldown: .28,
    playerSpeed: 355, gravity: 1600, jumpSpeed: 720,
    grandmaBaseSpeed: 240, warning: 1.25 });
  const DIFFICULTIES = Object.freeze({
    easy: Object.freeze({ id: 'easy', label: 'Легкий', whistleHold: 2, fallSpeed: .4, grandmaSpeed: CONFIG.grandmaBaseSpeed }),
    medium: Object.freeze({ id: 'medium', label: 'Средний', whistleHold: 1, fallSpeed: .6, grandmaSpeed: CONFIG.grandmaBaseSpeed * 1.5 }),
    hard: Object.freeze({ id: 'hard', label: 'Тяжелый', whistleHold: 0, fallSpeed: .8, grandmaSpeed: CONFIG.grandmaBaseSpeed * 2 })
  });
  function createGame(random = Math.random, difficulty = 'medium') {
    const settings = Object.hasOwn(DIFFICULTIES, difficulty) ? DIFFICULTIES[difficulty] : DIFFICULTIES.medium;
    const s = { phase: 'ready', time: 0, altitude: 1.5, hold: settings.whistleHold, cooldown: 0,
      whistles: 0, dodges: 0, reason: null, pulse: 0,
      player: { x: 650, jump: 0, vy: 0, duck: false, facing: 1 },
      grandma: { x: -110, dir: 1, mode: 'run', stage: 'waiting', wait: 2.5,
        warning: 0, passed: false, runs: 0 } };
    function start() { if (s.phase === 'ready') s.phase = 'playing'; }
    function end(reason) { if (s.phase === 'playing') { s.phase = 'over'; s.reason = reason; } }
    function togglePause() { if (s.phase === 'playing') s.phase = 'paused'; else if (s.phase === 'paused') s.phase = 'playing'; }
    function canWhistle(input = {}) {
      const p = s.player;
      return s.phase === 'playing' && s.cooldown <= 0 && !p.duck && !input.down && p.jump === 0 && p.vy === 0;
    }
    function whistle(input = {}) {
      if (!canWhistle(input)) return false;
      s.altitude = Math.min(3, s.altitude + 1); s.hold = settings.whistleHold;
      s.cooldown = CONFIG.whistleCooldown; s.whistles++; s.pulse = .7; return true;
    }
    function step(dt, input = {}) {
      if (s.phase !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
      // Substeps keep collisions and timed transitions stable at low frame rates.
      let remaining = Math.min(dt, .25);
      while (remaining > 0 && s.phase === 'playing') {
        const h = Math.min(remaining, 1 / 120); remaining -= h;
        s.time += h; s.cooldown = Math.max(0, s.cooldown - h); s.pulse = Math.max(0, s.pulse - h);
        const fallingTime = Math.max(0, h - s.hold);
        s.hold = Math.max(0, s.hold - h);
        s.altitude = Math.max(0, s.altitude - settings.fallSpeed * fallingTime);
        if (s.altitude <= 0) { end('fallen'); break; }
        const p = s.player, b = s.grandma;
        const direction = Number(!!input.right) - Number(!!input.left);
        p.duck = !!input.down && p.jump === 0 && p.vy === 0;
        p.x = Math.max(CONFIG.left, Math.min(CONFIG.right, p.x + direction * CONFIG.playerSpeed * (p.duck ? .48 : 1) * h));
        if (direction) p.facing = direction;
        if (p.jump > 0 || p.vy > 0) {
          p.jump = Math.max(0, p.jump + p.vy * h); p.vy -= CONFIG.gravity * h;
          if (p.jump === 0) p.vy = 0;
        }
        if (b.stage === 'waiting') {
          b.wait -= h;
          if (b.wait <= 0) {
            b.stage = 'warning'; b.warning = CONFIG.warning;
            b.mode = random() < .5 ? 'run' : 'cane';
            b.x = b.dir === 1 ? -90 : 1290; b.passed = false;
          }
        } else if (b.stage === 'warning') {
          b.warning -= h;
          if (b.warning <= 0) b.stage = 'running';
        } else {
          const speed = settings.grandmaSpeed;
          b.x += b.dir * speed * h;
          // High cane passes above a crouched hero; a ground run passes below a jump.
          const gap = b.mode === 'run' ? 49 : 87;
          if (Math.abs(b.x - p.x) < gap) {
            const safe = b.mode === 'run' ? p.jump > 100 : p.duck || p.jump > 155;
            if (!safe) { end('caught'); break; }
            if (!b.passed) { b.passed = true; s.dodges++; }
          }
          if (b.x > 1320 || b.x < -120) {
            b.stage = 'waiting'; b.wait = 1.1 + random() * .9; b.dir *= -1; b.runs++;
          }
        }
      }
    }
    function jump() {
      if (s.phase !== 'playing' || s.player.jump > 0 || s.player.vy > 0) return false;
      s.player.duck = false; s.player.vy = CONFIG.jumpSpeed; return true;
    }
    return { state: s, settings, start, step, canWhistle, whistle, jump, togglePause, end };
  }
  const api = { CONFIG, DIFFICULTIES, createGame };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SoloveyEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
