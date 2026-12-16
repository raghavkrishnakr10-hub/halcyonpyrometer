(function (global) {
  "use strict";

  const WORLD_W = 1200;
  const WORLD_H = 720;

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = 16;
      this.angle = 0;
      this.speed = 250;
      this.dashSpeed = 590;
      this.dashDuration = 0.19;
      this.dashTimer = 0;
      this.dashCooldownTimer = 0;
      this.invulnTimer = 0;
      this.onSafeZone = true;
      this.onRechargePad = true;
      this.isStationary = true;
      this.dashDirX = 1;
      this.dashDirY = 0;
    }

    update(dt, axisX, axisY, wantDash, batterySys, dashCooldownMax, dashCost, particles) {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.dashCooldownTimer > 0) this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);

      const hasInput = Math.abs(axisX) > 0.05 || Math.abs(axisY) > 0.05;
      if (hasInput && this.dashTimer <= 0) {
        const len = Math.hypot(axisX, axisY);
        this.dashDirX = axisX / len;
        this.dashDirY = axisY / len;
      }

      if (wantDash && this.dashTimer <= 0 && this.dashCooldownTimer <= 0) {
        if (batterySys.consumeDash(dashCost)) {
          this.dashTimer = this.dashDuration;
          this.dashCooldownTimer = dashCooldownMax;
          if (!hasInput) {
            this.dashDirX = Math.cos(this.angle);
            this.dashDirY = Math.sin(this.angle);
          }
          global.HalcyonAudio.sfxDash();
          particles.burst(this.x, this.y, "#42E8FF", 14, 180, 0.4);
          return true;
        } else {
          global.HalcyonAudio.sfxBatteryWarning();
        }
      }

      if (this.dashTimer > 0) {
        this.dashTimer = Math.max(0, this.dashTimer - dt);
        this.vx = this.dashDirX * this.dashSpeed;
        this.vy = this.dashDirY * this.dashSpeed;
        if (Math.random() < 0.85) {
          particles.spawn(this.x, this.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, "#42E8FF", 3.5, 0.32);
        }
      } else {
        const targetVx = hasInput ? (axisX / Math.hypot(axisX, axisY)) * this.speed : 0;
        const targetVy = hasInput ? (axisY / Math.hypot(axisX, axisY)) * this.speed : 0;
        const accel = hasInput ? 12 : 10;
        const factor = Math.min(1, accel * dt);
        this.vx += (targetVx - this.vx) * factor;
        this.vy += (targetVy - this.vy) * factor;

        if (Math.hypot(this.vx, this.vy) > 35 && Math.random() < 0.35) {
          particles.spawn(this.x, this.y, -this.vx * 0.12, -this.vy * 0.12, "#5CFFD6", 2.2, 0.25);
        }
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      const speedNow = Math.hypot(this.vx, this.vy);
      this.isStationary = speedNow < 22;
      if (speedNow > 15) {
        this.angle = Math.atan2(this.vy, this.vx);
      }

      // Clamp to safe playable arena inside HUD margins
      const padX = 44 + this.radius;
      const topY = 88 + this.radius;
      const botY = WORLD_H - 88 - this.radius;
      if (this.x < padX) { this.x = padX; this.vx = 0; }
      if (this.x > WORLD_W - padX) { this.x = WORLD_W - padX; this.vx = 0; }
      if (this.y < topY) { this.y = topY; this.vy = 0; }
      if (this.y > botY) { this.y = botY; this.vy = 0; }

      return false;
    }
  }

  class Pyrometer {
    constructor(def) {
      this.id = def.id;
      this.label = def.label;
      this.x = def.x;
      this.y = def.y;
      this.radius = 36;
      this.masterTarget = def.masterTarget ? def.masterTarget.slice() : null;
      this.masterSynced = !this.masterTarget;
      this.selectedNodeIndex = 0;
      this.nodes = [
        { index: 0, x: def.x - 42, y: def.y, radius: 18, colorIndex: def.initial[0], flash: 0 },
        { index: 1, x: def.x + 42, y: def.y, radius: 18, colorIndex: def.initial[1], flash: 0 }
      ];
    }

    cycleNode(nodeIdx, availableColors) {
      const node = this.nodes[nodeIdx];
      if (!node) return;
      node.colorIndex = (node.colorIndex + 1) % availableColors;
      node.flash = 0.35;
      this.selectedNodeIndex = nodeIdx;
      global.HalcyonAudio.sfxNodeSwitch(node.colorIndex);
    }

    matchesTarget(targetPair) {
      return (
        this.nodes[0].colorIndex === targetPair[0] &&
        this.nodes[1].colorIndex === targetPair[1]
      );
    }
  }

  class StellarCore {
    constructor(startTemp, heatRate) {
      this.temp = startTemp || 16;
      this.heatRate = heatRate || 1.5;
      this.criticalLimit = 100;
      this.warningThreshold = 75;
      this.graceTimer = 0;
      this.graceDuration = 1.65;
      this.overheating = false;
    }
  }

  class Kiln {
    constructor(def) {
      this.id = def.id;
      this.name = def.name;
      this.x = def.x;
      this.y = def.y;
      this.radius = 48;
      this.pyrometerId = def.pyrometerId;
      this.baseTarget = def.target.slice();
      this.target = def.target.slice();
      this.core = new StellarCore(def.startTemp, def.heatRate);
      this.stabilized = false;
      this.routeDisabled = false;
      this.surgeReversed = false;
      this.pulse = 0;
      this.lockedFlash = 0;
    }

    update(dt, surgeActive) {
      if (this.lockedFlash > 0) this.lockedFlash = Math.max(0, this.lockedFlash - dt);
      this.pulse += dt * 2.5;

      if (this.stabilized) {
        this.core.temp = Math.max(10, this.core.temp - 14 * dt);
        this.core.graceTimer = 0;
        this.core.overheating = false;
        return false;
      }

      const heatMult = surgeActive ? 1.25 : 1.0;
      this.core.temp = Math.min(100, this.core.temp + this.core.heatRate * heatMult * dt);
      this.core.overheating = this.core.temp >= this.core.warningThreshold;

      if (this.core.overheating) {
        global.HalcyonAudio.sfxOverheatWarning();
      }

      if (this.core.temp >= this.core.criticalLimit) {
        this.core.graceTimer += dt;
        if (this.core.graceTimer >= this.core.graceDuration) {
          return true; // Meltdown
        }
      } else {
        this.core.graceTimer = Math.max(0, this.core.graceTimer - dt * 0.5);
      }
      return false;
    }

    spikeHeat(amount) {
      if (this.stabilized) return;
      this.core.temp = Math.min(100, this.core.temp + amount);
    }

    cool(amount) {
      this.core.temp = Math.max(8, this.core.temp - amount);
      this.core.graceTimer = 0;
    }
  }

  class Eddies {
    constructor(def) {
      this.id = def.id;
      this.baseX = def.x;
      this.baseY = def.y;
      this.x = def.x;
      this.y = def.y;
      this.prevX = def.x;
      this.prevY = def.y;
      this.radius = def.radius || 42;
      this.ampX = def.ampX || 0;
      this.ampY = def.ampY || 0;
      this.speed = def.speed || 1.2;
      this.phase = def.phase || 0;
      this.push = def.push || 280;
      this.spin = 0;
      this.dirX = 0;
      this.dirY = 0;
      this.warningAlpha = 0;
    }

    update(dt, elapsed, player) {
      this.prevX = this.x;
      this.prevY = this.y;
      this.spin += dt * 3.1;
      this.x = this.baseX + Math.sin(elapsed * this.speed + this.phase) * this.ampX;
      this.y = this.baseY + Math.cos(elapsed * this.speed * 0.9 + this.phase) * this.ampY;

      const vx = (this.x - this.prevX) / Math.max(0.001, dt);
      const vy = (this.y - this.prevY) / Math.max(0.001, dt);
      const vLen = Math.hypot(vx, vy);
      if (vLen > 1) {
        this.dirX = vx / vLen;
        this.dirY = vy / vLen;
      }

      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      this.warningAlpha = dist < this.radius + 140 ? Math.min(1, (this.radius + 140 - dist) / 140) : 0;
      if (dist < this.radius + 95) {
        global.HalcyonAudio.sfxEddyNearby();
      }
    }
  }

  class BatterySystem {
    constructor() {
      this.batA = 100;
      this.batB = 100;
      this.nextUseA = true;
    }

    total() {
      return this.batA + this.batB;
    }

    isLow() {
      return this.batA < 25 || this.batB < 25;
    }

    consumeDash(cost) {
      if (this.nextUseA && this.batA >= cost) {
        this.batA -= cost;
        this.nextUseA = false;
        return true;
      }
      if (!this.nextUseA && this.batB >= cost) {
        this.batB -= cost;
        this.nextUseA = true;
        return true;
      }
      if (this.batA >= cost) {
        this.batA -= cost;
        return true;
      }
      if (this.batB >= cost) {
        this.batB -= cost;
        return true;
      }
      return false;
    }

    drainHit(amount) {
      if (this.batA > 0) {
        const take = Math.min(this.batA, amount);
        this.batA -= take;
        amount -= take;
      }
      if (amount > 0 && this.batB > 0) {
        this.batB = Math.max(0, this.batB - amount);
      }
    }

    update(dt, player) {
      const rate = player.onRechargePad
        ? (player.isStationary ? 24 : 13)
        : (player.onSafeZone && player.isStationary ? 11 : 1.5);
      this.batA = Math.min(100, this.batA + rate * dt);
      this.batB = Math.min(100, this.batB + rate * dt);
      if (this.isLow()) {
        global.HalcyonAudio.sfxBatteryWarning();
      }
    }
  }

  class ParticleSystem {
    constructor() {
      this.items = [];
      this.beams = [];
    }

    spawn(x, y, vx, vy, color, size, life) {
      this.items.push({ x, y, vx, vy, color, size: size || 3, life: life || 0.5, maxLife: life || 0.5 });
    }

    burst(x, y, color, count, speed, life) {
      const n = count || 12;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.3 + Math.random() * 0.7) * (speed || 140);
        this.spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, color, 2 + Math.random() * 3, life || 0.5);
      }
    }

    addBeam(x1, y1, x2, y2, color, success) {
      this.beams.push({ x1, y1, x2, y2, color, success: Boolean(success), life: 0.45, maxLife: 0.45 });
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= dt;
        if (p.life <= 0) this.items.splice(i, 1);
      }
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
    }
  }

  global.HalcyonEntities = {
    WORLD_W,
    WORLD_H,
    Player,
    Pyrometer,
    Kiln,
    Eddies,
    BatterySystem,
    ParticleSystem
  };
})(window);
