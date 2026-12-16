(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  HalcyonGame.Engine = {
    canvas: null,
    ctx: null,
    lastTime: 0,
    rafId: null,
    ui: {},
    selectedLevel: 0,

    init: function () {
      this.canvas = document.getElementById("gameCanvas");
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d");

      HalcyonGame.Input.init(this.canvas);
      this.bindUi();
      this.loadLevel(0, "menu");

      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop.bind(this));
    },

    bindUi: function () {
      this.ui = {
        hudLevel: document.getElementById("hud-level"),
        hudKilns: document.getElementById("hud-kilns"),
        btnMute: document.getElementById("btn-mute"),
        btnPause: document.getElementById("btn-pause"),
        btnRestart: document.getElementById("btn-restart"),
        overlay: document.getElementById("overlay-screen"),
        overlayTag: document.getElementById("overlay-tag"),
        overlayTitle: document.getElementById("overlay-title"),
        overlayDesc: document.getElementById("overlay-desc"),
        levelSelector: document.getElementById("level-selector"),
        overlayStats: document.getElementById("overlay-stats"),
        btnPrimary: document.getElementById("btn-primary"),
        btnSecondary: document.getElementById("btn-secondary")
      };

      this.renderLevelButtons();

      this.ui.btnMute.addEventListener("click", () => {
        const muted = HalcyonGame.AudioSystem.toggleMute();
        this.ui.btnMute.textContent = muted ? "Audio: OFF" : "Audio: ON";
      });

      this.ui.btnPause.addEventListener("click", () => this.togglePause());
      this.ui.btnRestart.addEventListener("click", () => {
        this.loadLevel(HalcyonGame.State.data.levelIndex, "playing");
      });

      this.ui.btnPrimary.addEventListener("click", () => {
        const s = HalcyonGame.State.data;
        if (s.screen === "menu") {
          this.loadLevel(this.selectedLevel, "playing");
        } else if (s.screen === "paused") {
          this.togglePause();
        } else if (s.screen === "won") {
          const next = s.levelIndex + 1;
          if (next < HalcyonGame.LEVELS.length) {
            this.loadLevel(next, "playing");
          } else {
            this.loadLevel(0, "menu");
          }
        } else if (s.screen === "lost") {
          this.loadLevel(s.levelIndex, "playing");
        }
      });

      this.ui.btnSecondary.addEventListener("click", () => {
        this.loadLevel(HalcyonGame.State.data.levelIndex, "menu");
      });
    },

    renderLevelButtons: function () {
      const container = this.ui.levelSelector;
      if (!container) return;
      container.innerHTML = "";
      HalcyonGame.LEVELS.forEach((lvl, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-btn" + (idx === this.selectedLevel ? " active" : "");
        btn.innerHTML = `<strong>LVL ${lvl.id}</strong><span>${lvl.name}</span>`;
        btn.addEventListener("click", () => {
          this.selectedLevel = idx;
          this.ui.overlayTag.textContent = lvl.tag;
          this.ui.overlayDesc.textContent = lvl.subtitle;
          this.ui.btnPrimary.textContent = `Launch Level ${lvl.id}`;
          this.renderLevelButtons();
        });
        container.appendChild(btn);
      });
    },

    loadLevel: function (levelIndex, targetScreen) {
      const levels = HalcyonGame.LEVELS;
      const idx = Math.max(0, Math.min(levelIndex, levels.length - 1));
      this.selectedLevel = idx;
      const def = levels[idx];

      const s = HalcyonGame.State.resetForLevel(def, idx);
      s.screen = targetScreen || "playing";
      s.player = HalcyonGame.PlayerEntity.create(def.spawn.x, def.spawn.y);
      s.barriers = (def.barriers || []).map((b) => Object.assign({}, b));
      s.buoys = (def.buoys || []).map((b) => HalcyonGame.BuoyEntity.create(b));
      s.pyrometers = (def.pyrometers || []).map((p) => HalcyonGame.PyrometerEntity.create(p));
      s.eddies = (def.eddies || []).map((e) => HalcyonGame.EddyEntity.create(e));

      HalcyonGame.Input.mouse.targetActive = false;
      this.syncTopBar();
      this.syncOverlay();
    },

    togglePause: function () {
      const s = HalcyonGame.State.data;
      if (s.screen === "playing") {
        s.screen = "paused";
      } else if (s.screen === "paused") {
        s.screen = "playing";
      }
      this.syncOverlay();
    },

    syncTopBar: function () {
      const s = HalcyonGame.State.data;
      const stabilized = s.pyrometers.filter((r) => r.stabilized).length;
      if (this.ui.hudLevel) {
        this.ui.hudLevel.textContent = `Level ${s.levelIndex + 1} / ${HalcyonGame.LEVELS.length}`;
      }
      if (this.ui.hudKilns) {
        this.ui.hudKilns.textContent = `Kilns: ${stabilized} / ${s.pyrometers.length}`;
      }
    },

    syncOverlay: function () {
      const s = HalcyonGame.State.data;
      const lvl = HalcyonGame.LEVELS[s.levelIndex];
      const ui = this.ui;

      if (s.screen === "playing") {
        ui.overlay.classList.add("hidden");
        return;
      }

      ui.overlay.classList.remove("hidden");
      ui.levelSelector.style.display = s.screen === "menu" ? "grid" : "none";
      ui.overlayStats.classList.add("hidden");
      ui.btnSecondary.classList.add("hidden");

      if (s.screen === "menu") {
        ui.overlayTag.textContent = "G0687 · TIDEPOOL PYROMETRY";
        ui.overlayTitle.textContent = "Halcyon Pyrometer";
        ui.overlayDesc.textContent =
          "Match each filament node's outer color to its inner target ring and regulate kiln zones before fragile cores melt or receding moon-tide eddies block the route.";
        ui.btnPrimary.textContent = `Launch Level ${this.selectedLevel + 1}`;
        this.renderLevelButtons();
      } else if (s.screen === "paused") {
        ui.overlayTag.textContent = lvl.tag;
        ui.overlayTitle.textContent = "Rig Paused";
        ui.overlayDesc.textContent = lvl.subtitle;
        ui.btnPrimary.textContent = "Resume";
        ui.btnSecondary.classList.remove("hidden");
      } else if (s.screen === "won") {
        const isFinal = s.levelIndex === HalcyonGame.LEVELS.length - 1;
        ui.overlayTag.textContent = lvl.tag;
        ui.overlayTitle.textContent = isFinal ? "Campaign Mastered!" : "Kiln Zones Regulated!";
        ui.overlayDesc.textContent = isFinal
          ? "All five sheltered cove sectors stabilized ahead of moon-tide lock."
          : `All ${s.pyrometers.length} pyrometer rigs stabilized safely in ${s.elapsed.toFixed(1)}s.`;
        ui.overlayStats.innerHTML =
          `<div class="stat-chip">Time: <strong>${s.elapsed.toFixed(1)}s</strong></div>` +
          `<div class="stat-chip">Total Score: <strong>${s.totalScore}</strong></div>`;
        ui.overlayStats.classList.remove("hidden");
        ui.btnPrimary.textContent = isFinal ? "Return to Menu" : `Next: Level ${s.levelIndex + 2}`;
        ui.btnSecondary.classList.remove("hidden");
      } else if (s.screen === "lost") {
        ui.overlayTag.textContent = "CRITICAL FAILURE";
        ui.overlayTitle.textContent = "Route / Core Lost";
        ui.overlayDesc.textContent = s.loseReason;
        ui.overlayStats.innerHTML =
          `<div class="stat-chip">Elapsed: <strong>${s.elapsed.toFixed(1)}s</strong></div>` +
          `<div class="stat-chip">Score: <strong>${s.totalScore}</strong></div>`;
        ui.overlayStats.classList.remove("hidden");
        ui.btnPrimary.textContent = "Instant Restart (R)";
        ui.btnSecondary.classList.remove("hidden");
      }
    },

    loop: function (timestamp) {
      const rawDt = (timestamp - this.lastTime) / 1000;
      this.lastTime = timestamp;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();
      HalcyonGame.Input.endFrame();

      this.rafId = requestAnimationFrame(this.loop.bind(this));
    },

    update: function (dt) {
      const s = HalcyonGame.State.data;
      const input = HalcyonGame.Input;

      if (input.consumePress("KeyR") && s.screen !== "menu") {
        this.loadLevel(s.levelIndex, "playing");
        return;
      }

      if (input.consumePress("Enter") && s.screen === "menu") {
        this.loadLevel(this.selectedLevel, "playing");
        return;
      }

      if (input.consumePress("KeyP") || input.consumePress("Escape")) {
        if (s.screen === "playing" || s.screen === "paused") {
          this.togglePause();
        }
      }

      if (s.screen !== "playing") return;

      const levelDef = HalcyonGame.LEVELS[s.levelIndex];
      s.elapsed += dt;
      if (s.statusBannerTimer > 0) {
        s.statusBannerTimer = Math.max(0, s.statusBannerTimer - dt);
      }

      if (levelDef.hasMoonTide) {
        s.tideProgress = Math.min(1, s.elapsed / s.tideDuration);
        if (s.tideProgress >= 1) {
          s.screen = "lost";
          s.loseReason = "Receding moon-tide eddies sealed the cove routes before all kilns were regulated.";
          HalcyonGame.AudioSystem.playLose();
          this.syncOverlay();
          return;
        }
      }

      // Mouse interaction (click node if nearby, else navigate)
      if (input.mouse.clicked) {
        const clicked = HalcyonGame.MatchingSystem.findClickedNode(
          input.mouse.x,
          input.mouse.y,
          s.pyrometers
        );
        if (clicked && Math.hypot(s.player.x - clicked.node.x, s.player.y - clicked.node.y) <= CFG.INTERACT_RANGE + 24) {
          this.applyNodeCycle(clicked.rig, clicked.node, 1, levelDef.paletteSize);
        } else {
          input.mouse.targetActive = true;
          input.mouse.targetX = input.mouse.x;
          input.mouse.targetY = input.mouse.y;
        }
      }

      const axis = input.getMoveAxis();
      const wantDash = input.isDashing();
      const canDash = HalcyonGame.BatterySystem.canDash(s.battery);
      const wasDashing = s.battery.isDashing;
      const isDashing = HalcyonGame.PlayerEntity.update(
        s.player,
        dt,
        axis,
        input.mouse,
        canDash,
        wantDash
      );

      if (isDashing && !wasDashing) {
        HalcyonGame.AudioSystem.playDash();
      }
      if (isDashing && Math.random() < 0.65) {
        HalcyonGame.ParticleSystem.spawnBurst(s.particles, s.player.x, s.player.y, "#38bdf8", 2, 65, 0.25);
      }

      // Update eddies & buoys
      HalcyonGame.EddyEntity.updateAll(s.eddies, dt, s.elapsed, s.tideProgress);

      let atBuoy = false;
      for (let i = 0; i < s.buoys.length; i++) {
        if (HalcyonGame.BuoyEntity.update(s.buoys[i], dt, s.player)) {
          atBuoy = true;
        }
      }
      s.player.atBuoy = atBuoy;

      // Collisions
      const inEddy = HalcyonGame.CollisionSystem.resolve(s, dt, isDashing);
      HalcyonGame.BatterySystem.update(s.battery, dt, isDashing, atBuoy, inEddy);

      // Nearest targets for keyboard tuning & venting
      const targets = HalcyonGame.MatchingSystem.findNearestTarget(s.player, s.pyrometers);
      s.nearestPyrometer = targets.nearestPyrometer;
      s.nearestNode = targets.nearestNode;

      if (s.nearestNode) {
        if (input.consumePress("KeyE")) {
          this.applyNodeCycle(s.nearestNode.rig, s.nearestNode.node, 1, levelDef.paletteSize);
        } else if (input.consumePress("KeyQ")) {
          this.applyNodeCycle(s.nearestNode.rig, s.nearestNode.node, -1, levelDef.paletteSize);
        }
      }

      // Manual venting
      s.player.venting = false;
      if (input.isVenting() && s.nearestPyrometer) {
        if (HalcyonGame.ThermalSystem.ventKiln(s.nearestPyrometer, s.player, dt)) {
          s.player.venting = true;
          if (Math.random() < 0.5) {
            HalcyonGame.ParticleSystem.spawnBurst(
              s.particles,
              s.nearestPyrometer.x,
              s.nearestPyrometer.y,
              "#34d399",
              2,
              80,
              0.35
            );
          }
        }
      }

      // Thermal update & meltdown check
      const meltedRig = HalcyonGame.ThermalSystem.updateAll(s.pyrometers, dt, s.elapsed);
      if (meltedRig) {
        s.screen = "lost";
        s.loseReason = `${meltedRig.name} fragile core melted down at 100% thermal load!`;
        HalcyonGame.AudioSystem.playLose();
        this.syncOverlay();
        return;
      }

      HalcyonGame.ParticleSystem.update(s.particles, dt);

      // Win condition check
      if (s.pyrometers.every((rig) => rig.stabilized)) {
        const timeBonus = Math.max(0, Math.round((s.tideDuration - s.elapsed) * 15));
        s.levelScore += 250 + timeBonus;
        s.totalScore += s.levelScore;
        s.screen = "won";
        HalcyonGame.AudioSystem.playWin();
        this.syncTopBar();
        this.syncOverlay();
      }
    },

    applyNodeCycle: function (rig, node, step, paletteSize) {
      const s = HalcyonGame.State.data;
      const result = HalcyonGame.MatchingSystem.cycleNode(rig, node, step, paletteSize);
      if (!result.changed) return;

      const colorHex = CFG.FILAMENTS[node.colorIndex].hex;
      HalcyonGame.ParticleSystem.spawnBurst(s.particles, node.x, node.y, colorHex, 10, 110, 0.4);

      if (result.stabilizedNow) {
        s.levelScore += 150;
        HalcyonGame.ParticleSystem.spawnBurst(s.particles, rig.x, rig.y, "#10b981", 24, 150, 0.65);
        HalcyonGame.AudioSystem.playStabilized();
        this.syncTopBar();
      } else {
        HalcyonGame.AudioSystem.playFilamentTune(node.colorIndex);
      }
    },

    render: function () {
      const ctx = this.ctx;
      if (!ctx) return;
      const s = HalcyonGame.State.data;
      const levelDef = HalcyonGame.LEVELS[s.levelIndex];

      HalcyonGame.BackgroundRenderer.render(ctx, s);
      HalcyonGame.EddyRenderer.renderAll(ctx, s);
      HalcyonGame.EntityRenderer.renderBuoys(ctx, s.buoys, s.player && s.player.atBuoy);
      HalcyonGame.PyrometerRenderer.renderAll(ctx, s);
      HalcyonGame.ParticleSystem.render(ctx, s.particles);
      HalcyonGame.EntityRenderer.renderPlayer(ctx, s);
      HalcyonGame.HudRenderer.render(ctx, s, levelDef);
    }
  };

  global.addEventListener("DOMContentLoaded", () => {
    HalcyonGame.Engine.init();
  });
})(window);
