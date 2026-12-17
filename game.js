(function (global) {
  "use strict";

  const {
    WORLD_W,
    WORLD_H,
    Player,
    Pyrometer,
    Kiln,
    Eddies,
    Platform,
    BatterySystem,
    ParticleSystem
  } = global.HalcyonEntities;

  const { FILAMENTS, LEVELS, loadProgress, saveProgress } = global.HalcyonLevels;
  const Audio = global.HalcyonAudio;
  const Renderer = global.HalcyonRenderer;

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  class HalcyonGameApp {
    constructor() {
      this.canvas = document.getElementById("gameCanvas");
      this.ctx = this.canvas.getContext("2d");
      this.renderer = new Renderer();
      this.progress = loadProgress();
      Audio.init(this.progress.settings);

      this.viewScale = 1;
      this.viewOffsetX = 0;
      this.viewOffsetY = 0;

      this.keys = Object.create(null);
      this.touchAxes = { x: 0, y: 0 };
      this.touchDash = false;
      this.isTouchDevice = "ontouchstart" in global || navigator.maxTouchPoints > 0;

      this.state = {
        screen: "menu", // menu | playing | paused | victory | defeat
        returnScreenFromSettings: "menu",
        globalTime: 0,
        levelDef: null,
        levelIndex: 0,
        elapsed: 0,
        score: 0,
        player: null,
        platforms: [],
        pyrometers: [],
        kilns: [],
        eddies: [],
        hazards: [],
        battery: new BatterySystem(),
        particles: new ParticleSystem(),
        selectedKilnId: null,
        ventCharges: 0,
        shake: 0,
        timeScale: 1,
        constellationAnim: 0,
        reducedMotion: Boolean(this.progress.settings.reducedMotion),
        // Mechanics timers
        surgeTimer: 0,
        surgeWarnTimer: 0,
        surgeActiveTimer: 0,
        surgeTargetKiln: null,
        eclipseTimer: 0,
        eclipseWarnTimer: 0,
        eclipseActiveTimer: 0,
        eclipseDarknessAlpha: 0,
        eclipseTargetKiln: null,
        // Boss state (Level 5)
        bossPhase: 1,
        bossHoldTimer: 0,
        tutorialStep: 0,
        contextMessage: ""
      };

      this.cacheDom();
      this.bindEvents();
      this.resizeCanvas();
      this.refreshMenuUi();
      this.applyTouchVisibility();

      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop.bind(this));
    }

    cacheDom() {
      const $ = (id) => document.getElementById(id);
      this.dom = {
        hud: $("hud-layer"),
        touch: $("touch-controls"),
        fade: $("fade-curtain"),
        menu: $("screen-menu"),
        levels: $("screen-levels"),
        howto: $("screen-howto"),
        settings: $("screen-settings"),
        pause: $("screen-pause"),
        confirmRestart: $("screen-confirm-restart"),
        victory: $("screen-victory"),
        defeat: $("screen-defeat"),

        btnPlay: $("btn-play"),
        btnResume: $("btn-resume"),
        btnLevelSelect: $("btn-level-select"),
        btnHowTo: $("btn-how-to-play"),
        btnSettings: $("btn-settings"),
        btnMenuSound: $("btn-menu-sound"),
        menuSummary: $("menu-progress-summary"),
        levelsGrid: $("levels-grid"),

        hudBadge: $("hud-level-badge"),
        hudTitle: $("hud-level-title"),
        hudObjective: $("hud-objective"),
        hudKilnProg: $("hud-kiln-progress"),
        hudKilnBar: $("hud-kiln-bar"),
        hudTimer: $("hud-timer-label"),
        hudAlert: $("hud-alert-pill"),
        hudBatA: $("hud-bat-a"),
        hudBatALabel: $("hud-bat-a-label"),
        hudBatATxt: $("hud-bat-a-txt"),
        hudBatB: $("hud-bat-b"),
        hudBatBLabel: $("hud-bat-b-label"),
        hudBatBTxt: $("hud-bat-b-txt"),
        hudBatWarn: $("hud-bat-warning"),
        hudDashCd: $("hud-dash-cd"),
        hudDashTxt: $("hud-dash-txt"),
        hudHint: $("hud-context-hint"),
        hudNode0: $("hud-node-0"),
        hudNode1: $("hud-node-1"),
        hudTargetLabel: $("hud-target-label"),
        hudTarget0: $("hud-target-0"),
        hudTarget1: $("hud-target-1"),
        hudCoreLabel: $("hud-core-label"),
        hudCoreBar: $("hud-core-bar"),
        hudCorePct: $("hud-core-pct"),
        hudCoreWarn: $("hud-core-warning"),
        hudCharges: $("hud-charges-badge"),
        hudKilnList: $("hud-kiln-list"),
        hudBtnSound: $("hud-btn-sound"),

        setMuteBtn: $("set-mute-btn"),
        setMusicSlider: $("set-music-slider"),
        setMusicVal: $("set-music-val"),
        setSfxSlider: $("set-sfx-slider"),
        setSfxVal: $("set-sfx-val"),
        setMotionBtn: $("set-motion-btn"),
        setTouchBtn: $("set-touch-btn"),

        vicEyebrow: $("vic-eyebrow"),
        vicTitle: $("vic-title"),
        vicSubtitle: $("vic-subtitle"),
        vicStars: $("vic-stars"),
        vicStats: $("vic-stats"),
        btnVicNext: $("btn-vic-next"),
        defReason: $("def-reason")
      };
    }

    bindEvents() {
      global.addEventListener("resize", () => this.resizeCanvas());

      // Button hover & click audio feedback (event delegation covers dynamic buttons)
      document.addEventListener("pointerover", (e) => {
        const btn = e.target.closest("button");
        if (btn && !btn.disabled && (!e.relatedTarget || !btn.contains(e.relatedTarget))) {
          Audio.sfxHover();
        }
      });
      document.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (btn && !btn.disabled) Audio.sfxClick();
      });

      this.dom.btnPlay.addEventListener("click", () => this.startLevelWithFade(0));
      this.dom.btnResume.addEventListener("click", () => {
        if (this.progress.savedRun && this.progress.savedRun.levelIndex >= 0) {
          this.resumeSavedRun();
        } else {
          this.startLevelWithFade(0);
        }
      });
      this.dom.btnLevelSelect.addEventListener("click", () => this.openOverlay("levels"));
      this.dom.btnHowTo.addEventListener("click", () => this.openOverlay("howto"));
      this.dom.btnSettings.addEventListener("click", () => {
        this.state.returnScreenFromSettings = "menu";
        this.openOverlay("settings");
      });
      this.dom.btnMenuSound.addEventListener("click", () => this.toggleSound());

      document.getElementById("btn-levels-back").addEventListener("click", () => this.openOverlay("menu"));
      document.getElementById("btn-howto-back").addEventListener("click", () => this.openOverlay("menu"));
      document.getElementById("btn-settings-back").addEventListener("click", () => {
        this.openOverlay(this.state.returnScreenFromSettings);
      });

      // HUD buttons
      document.getElementById("hud-btn-pause").addEventListener("click", () => this.togglePause());
      document.getElementById("hud-btn-settings").addEventListener("click", () => {
        if (this.state.screen === "playing") this.state.screen = "paused";
        this.state.returnScreenFromSettings = "pause";
        this.openOverlay("settings");
      });
      this.dom.hudBtnSound.addEventListener("click", () => this.toggleSound());

      // Pause & Restart confirmation
      document.getElementById("btn-pause-resume").addEventListener("click", () => this.togglePause());
      document.getElementById("btn-pause-restart").addEventListener("click", () => this.openOverlay("confirmRestart"));
      document.getElementById("btn-pause-settings").addEventListener("click", () => {
        this.state.returnScreenFromSettings = "pause";
        this.openOverlay("settings");
      });
      document.getElementById("btn-pause-menu").addEventListener("click", () => this.returnToMenu());

      document.getElementById("btn-confirm-restart-yes").addEventListener("click", () => {
        this.startLevelWithFade(this.state.levelIndex);
      });
      document.getElementById("btn-confirm-restart-no").addEventListener("click", () => {
        if (this.state.screen === "paused") {
          this.openOverlay("pause");
        } else {
          this.hideAllOverlays();
        }
      });

      // Victory & Defeat actions
      this.dom.btnVicNext.addEventListener("click", () => {
        if (this.state.levelIndex + 1 < LEVELS.length) {
          this.startLevelWithFade(this.state.levelIndex + 1);
        } else {
          this.startLevelWithFade(0);
        }
      });
      document.getElementById("btn-vic-replay").addEventListener("click", () => {
        this.startLevelWithFade(this.state.levelIndex);
      });
      document.getElementById("btn-vic-levels").addEventListener("click", () => {
        this.state.screen = "menu";
        this.dom.hud.classList.add("hidden");
        this.openOverlay("levels");
      });
      document.getElementById("btn-vic-menu").addEventListener("click", () => this.returnToMenu());
      document.getElementById("btn-def-retry").addEventListener("click", () => {
        this.startLevelWithFade(this.state.levelIndex);
      });
      document.getElementById("btn-def-levels").addEventListener("click", () => {
        this.state.screen = "menu";
        this.dom.hud.classList.add("hidden");
        this.openOverlay("levels");
      });
      document.getElementById("btn-def-menu").addEventListener("click", () => this.returnToMenu());

      // HUD clickable filament nodes
      this.dom.hudNode0.addEventListener("click", () => this.cyclePyrometerNode(0));
      this.dom.hudNode1.addEventListener("click", () => this.cyclePyrometerNode(1));

      // Settings controls
      this.dom.setMuteBtn.addEventListener("click", () => this.toggleSound());
      this.dom.setMusicSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value) / 100;
        Audio.setMusicVolume(val);
        this.progress.settings.musicVol = val;
        this.dom.setMusicVal.textContent = `${e.target.value}%`;
        saveProgress(this.progress);
      });
      this.dom.setSfxSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value) / 100;
        Audio.setSfxVolume(val);
        this.progress.settings.sfxVol = val;
        this.dom.setSfxVal.textContent = `${e.target.value}%`;
        saveProgress(this.progress);
      });
      this.dom.setMotionBtn.addEventListener("click", () => {
        this.state.reducedMotion = !this.state.reducedMotion;
        this.progress.settings.reducedMotion = this.state.reducedMotion;
        this.syncSettingsUi();
        saveProgress(this.progress);
      });
      this.dom.setTouchBtn.addEventListener("click", () => {
        const modes = ["auto", "on", "off"];
        const next = modes[(modes.indexOf(this.progress.settings.touchMode) + 1) % modes.length];
        this.progress.settings.touchMode = next;
        this.applyTouchVisibility();
        this.syncSettingsUi();
        saveProgress(this.progress);
      });
      document.getElementById("set-reset-btn").addEventListener("click", () => {
        this.progress.unlockedLevel = 1;
        this.progress.stars = {};
        this.progress.bestScores = {};
        this.progress.bestTimes = {};
        this.progress.savedRun = null;
        saveProgress(this.progress);
        this.refreshMenuUi();
        this.renderLevelSelect();
      });

      // Keyboard input
      global.addEventListener("keydown", (e) => {
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)) {
          e.preventDefault();
        }
        Audio.unlock();
        if (!this.keys[e.code]) {
          this.handleKeyPress(e.code);
        }
        this.keys[e.code] = true;
      });
      global.addEventListener("keyup", (e) => {
        this.keys[e.code] = false;
      });

      // Canvas mouse interaction
      this.canvas.addEventListener("pointerdown", (e) => {
        Audio.unlock();
        if (this.state.screen !== "playing") return;
        const pt = this.screenToWorld(e.clientX, e.clientY);
        this.handleWorldClick(pt.x, pt.y);
      });

      this.bindTouchControls();
    }

    bindTouchControls() {
      const joy = document.getElementById("touch-joystick");
      const knob = document.getElementById("touch-knob");
      let activeId = null;

      const updateStick = (clientX, clientY) => {
        const rect = joy.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.touchAxes.x = dx / maxR;
        this.touchAxes.y = dy / maxR;
      };

      joy.addEventListener("pointerdown", (e) => {
        activeId = e.pointerId;
        joy.setPointerCapture(activeId);
        updateStick(e.clientX, e.clientY);
      });
      joy.addEventListener("pointermove", (e) => {
        if (e.pointerId === activeId) updateStick(e.clientX, e.clientY);
      });
      const resetStick = (e) => {
        if (e.pointerId === activeId) {
          activeId = null;
          knob.style.transform = "translate(0px, 0px)";
          this.touchAxes.x = 0;
          this.touchAxes.y = 0;
        }
      };
      joy.addEventListener("pointerup", resetStick);
      joy.addEventListener("pointercancel", resetStick);

      document.getElementById("touch-btn-cycle").addEventListener("click", () => {
        if (this.state.screen === "playing" && this.state.pyrometers[0]) {
          const pyro = this.state.pyrometers[0];
          this.cyclePyrometerNode(pyro.selectedNodeIndex);
        }
      });
      document.getElementById("touch-btn-transfer").addEventListener("click", () => {
        if (this.state.screen === "playing") this.attemptTransferAction();
      });
      const dashBtn = document.getElementById("touch-btn-dash");
      dashBtn.addEventListener("pointerdown", () => {
        this.touchDash = true;
      });
      dashBtn.addEventListener("pointerup", () => {
        this.touchDash = false;
      });
      dashBtn.addEventListener("pointercancel", () => {
        this.touchDash = false;
      });
      document.getElementById("touch-btn-vent").addEventListener("click", () => {
        if (this.state.screen === "playing") this.useVentCharge();
      });
    }

    cyclePyrometerNode(nodeIdx) {
      if (this.state.screen !== "playing") return;
      const pyro = this.state.pyrometers[0];
      if (!pyro) return;
      const node = pyro.nodes[nodeIdx];
      if (!node) return;
      pyro.cycleNode(nodeIdx, this.state.levelDef.availableColors);
      this.state.particles.burst(node.x, node.y, FILAMENTS[node.colorIndex].hex, 10, 120, 0.35);
      if (this.state.levelDef.hasTutorial && this.state.tutorialStep < 1) {
        this.state.tutorialStep = 1;
      }
      this.updateHud();
    }

    cycleTargetKiln() {
      const s = this.state;
      const remaining = s.kilns.filter((k) => !k.stabilized);
      if (remaining.length === 0) return;
      const curIdx = remaining.findIndex((k) => k.id === s.selectedKilnId);
      const next = remaining[(curIdx + 1) % remaining.length];
      s.selectedKilnId = next.id;
      Audio.sfxTargetSelect();
      s.contextMessage = `Targeted ${next.name} (${FILAMENTS[next.target[0]].icon} + ${FILAMENTS[next.target[1]].icon})`;
      this.updateHud();
    }

    handleKeyPress(code) {
      if (code === "KeyM") {
        this.toggleSound();
        return;
      }
      if (code === "Escape") {
        if (!this.dom.confirmRestart.classList.contains("hidden")) {
          this.openOverlay("pause");
          return;
        }
        if (!this.dom.settings.classList.contains("hidden") && this.state.screen === "paused") {
          this.openOverlay("pause");
          return;
        }
        if (this.state.screen === "playing" || this.state.screen === "paused") {
          this.togglePause();
        }
        return;
      }
      if (code === "KeyR" && (this.state.screen === "playing" || this.state.screen === "paused")) {
        this.state.screen = "paused";
        this.openOverlay("confirmRestart");
        return;
      }
      if (this.state.screen !== "playing") return;

      if (code === "KeyE") {
        this.attemptTransferAction();
      } else if (code === "KeyC") {
        this.useVentCharge();
      } else if (code === "Tab") {
        this.cycleTargetKiln();
      } else if (code === "Digit1") {
        this.cyclePyrometerNode(0);
      } else if (code === "Digit2") {
        this.cyclePyrometerNode(1);
      }
    }

    handleWorldClick(wx, wy) {
      const pyro = this.state.pyrometers[0];
      if (pyro) {
        for (const node of pyro.nodes) {
          if (Math.hypot(wx - node.x, wy - node.y) <= node.radius + 18) {
            this.cyclePyrometerNode(node.index);
            return;
          }
        }
      }

      for (const kiln of this.state.kilns) {
        if (Math.hypot(wx - kiln.x, wy - kiln.y) <= kiln.radius + 16) {
          const alreadySelected = this.state.selectedKilnId === kiln.id;
          this.state.selectedKilnId = kiln.id;
          if (alreadySelected || this.state.kilns.length === 1) {
            this.attemptTransferAction();
          } else {
            Audio.sfxTargetSelect();
            this.state.contextMessage = `Selected ${kiln.name}. Pilot close and press [E] or click again to transfer.`;
            this.updateHud();
          }
          return;
        }
      }
    }

    resizeCanvas() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));

      const scaleX = rect.width / WORLD_W;
      const scaleY = rect.height / WORLD_H;
      this.viewScale = Math.min(scaleX, scaleY);
      this.viewOffsetX = (rect.width - WORLD_W * this.viewScale) / 2;
      this.viewOffsetY = (rect.height - WORLD_H * this.viewScale) / 2;
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left - this.viewOffsetX) / this.viewScale,
        y: (clientY - rect.top - this.viewOffsetY) / this.viewScale
      };
    }

    applyTouchVisibility() {
      const mode = this.progress.settings.touchMode;
      const show = mode === "on" || (mode === "auto" && this.isTouchDevice);
      this.dom.touch.classList.toggle("hidden", !show || this.state.screen !== "playing");
    }

    toggleSound() {
      const next = Audio.setMuted(!Audio.muted);
      this.progress.settings.muted = next;
      saveProgress(this.progress);
      this.syncSoundLabels();
    }

    syncSoundLabels() {
      const label = Audio.muted ? "SOUND: OFF" : "SOUND: ON";
      const icon = Audio.muted ? "🔇" : "🔊";
      this.dom.btnMenuSound.innerHTML = `<span class="btn-icon">${icon}</span> ${label}`;
      this.dom.hudBtnSound.textContent = label;
      this.dom.setMuteBtn.textContent = Audio.muted ? "OFF" : "ON";
    }

    syncSettingsUi() {
      this.syncSoundLabels();
      const s = this.progress.settings;
      this.dom.setMusicSlider.value = Math.round(s.musicVol * 100);
      this.dom.setMusicVal.textContent = `${Math.round(s.musicVol * 100)}%`;
      this.dom.setSfxSlider.value = Math.round(s.sfxVol * 100);
      this.dom.setSfxVal.textContent = `${Math.round(s.sfxVol * 100)}%`;
      this.dom.setMotionBtn.textContent = this.state.reducedMotion ? "ON" : "OFF";
      this.dom.setTouchBtn.textContent = s.touchMode.toUpperCase();
    }

    refreshMenuUi() {
      this.syncSettingsUi();
      const totalStars = Object.values(this.progress.stars).reduce((a, b) => a + Number(b || 0), 0);
      this.dom.menuSummary.textContent =
        `Progress: ${this.progress.unlockedLevel} / ${LEVELS.length} Sectors Unlocked · ${totalStars} / 15 ★`;
      if (this.progress.savedRun && this.progress.savedRun.levelIndex >= 0) {
        this.dom.btnResume.classList.remove("hidden");
        this.dom.btnResume.innerHTML = `<span class="btn-icon">⏯</span> RESUME GAME (SECTOR ${this.progress.savedRun.levelIndex + 1})`;
      } else {
        this.dom.btnResume.classList.add("hidden");
      }
    }

    renderLevelSelect() {
      const grid = this.dom.levelsGrid;
      grid.innerHTML = "";
      LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.progress.unlockedLevel;
        const stars = Number(this.progress.stars[lvl.id] || 0);
        const bestScore = this.progress.bestScores[lvl.id] || 0;
        const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);

        const card = document.createElement("div");
        card.className = "level-card" + (unlocked ? "" : " locked");
        card.innerHTML = `
          <div class="level-card-top">
            <span>SECTOR 0${lvl.id}</span>
            <span>${lvl.difficulty}</span>
          </div>
          <h3>${lvl.title}</h3>
          <p>${lvl.objective}</p>
          <div class="level-stars">${starStr}</div>
          <div class="level-card-top">
            <span>Best: ${bestScore}</span>
            <span>${unlocked ? "UNLOCKED" : "LOCKED"}</span>
          </div>
        `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sci-btn small" + (unlocked ? " primary" : "");
        btn.textContent = unlocked ? "LAUNCH" : "LOCKED";
        btn.disabled = !unlocked;
        btn.addEventListener("click", () => {
          Audio.sfxClick();
          this.startLevelWithFade(idx);
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
    }

    hideAllOverlays() {
      [
        this.dom.menu,
        this.dom.levels,
        this.dom.howto,
        this.dom.settings,
        this.dom.pause,
        this.dom.confirmRestart,
        this.dom.victory,
        this.dom.defeat
      ].forEach((el) => el.classList.add("hidden"));
    }

    openOverlay(name) {
      this.hideAllOverlays();
      if (name === "menu") {
        this.refreshMenuUi();
        this.dom.menu.classList.remove("hidden");
      } else if (name === "levels") {
        this.renderLevelSelect();
        this.dom.levels.classList.remove("hidden");
      } else if (name === "howto") {
        this.dom.howto.classList.remove("hidden");
      } else if (name === "settings") {
        this.syncSettingsUi();
        this.dom.settings.classList.remove("hidden");
      } else if (name === "pause") {
        this.dom.pause.classList.remove("hidden");
      } else if (name === "confirmRestart") {
        this.dom.confirmRestart.classList.remove("hidden");
      } else if (name === "victory") {
        this.dom.victory.classList.remove("hidden");
      } else if (name === "defeat") {
        this.dom.defeat.classList.remove("hidden");
      }
    }

    startLevelWithFade(levelIndex) {
      this.dom.fade.classList.add("active");
      setTimeout(() => {
        this.loadLevel(levelIndex);
        this.dom.fade.classList.remove("active");
      }, 220);
    }

    resumeSavedRun() {
      const saved = this.progress.savedRun;
      if (!saved || typeof saved.levelIndex !== "number") {
        this.startLevelWithFade(0);
        return;
      }
      this.dom.fade.classList.add("active");
      setTimeout(() => {
        this.loadLevel(saved.levelIndex, saved);
        this.dom.fade.classList.remove("active");
      }, 220);
    }

    saveRunSnapshot() {
      const s = this.state;
      if (!s.levelDef || !s.player) return;
      const pyro = s.pyrometers[0];
      this.progress.savedRun = {
        levelIndex: s.levelIndex,
        elapsed: s.elapsed,
        score: s.score,
        ventCharges: s.ventCharges,
        bossPhase: s.bossPhase,
        bossHoldTimer: s.bossHoldTimer,
        selectedKilnId: s.selectedKilnId,
        player: { x: s.player.x, y: s.player.y },
        batA: s.battery.batA,
        batB: s.battery.batB,
        nextUseA: s.battery.nextUseA,
        nodes: pyro ? [pyro.nodes[0].colorIndex, pyro.nodes[1].colorIndex] : [0, 1],
        masterSynced: pyro ? pyro.masterSynced : true,
        kilns: s.kilns.map((k) => ({
          id: k.id,
          temp: k.core.temp,
          stabilized: k.stabilized,
          target: k.target.slice(),
          surgeReversed: k.surgeReversed
        }))
      };
      saveProgress(this.progress);
    }

    loadLevel(levelIndex, snapshot) {
      const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
      const def = LEVELS[idx];
      const s = this.state;

      s.levelIndex = idx;
      s.levelDef = def;
      s.screen = "playing";
      s.elapsed = snapshot && typeof snapshot.elapsed === "number" ? snapshot.elapsed : 0;
      s.score = snapshot && typeof snapshot.score === "number" ? snapshot.score : 0;
      s.shake = 0;
      s.timeScale = 1;
      s.constellationAnim = 0;
      const px = snapshot && snapshot.player ? snapshot.player.x : def.spawn.x;
      const py = snapshot && snapshot.player ? snapshot.player.y : def.spawn.y;
      s.player = new Player(px, py);
      s.platforms = def.platforms.map((p) => new Platform(p));
      s.pyrometers = def.pyrometers.map((p) => new Pyrometer(p));
      s.kilns = def.kilns.map((k) => new Kiln(k));
      s.eddies = def.eddies.map((e) => new Eddies(e));
      s.hazards = def.hazards.map((h) => Object.assign({}, h));
      s.battery = new BatterySystem();
      s.particles = new ParticleSystem();
      s.selectedKilnId = (snapshot && snapshot.selectedKilnId) || (s.kilns[0] ? s.kilns[0].id : null);
      s.ventCharges = snapshot && typeof snapshot.ventCharges === "number" ? snapshot.ventCharges : (def.ventCharges || 0);

      if (snapshot && Array.isArray(snapshot.nodes) && s.pyrometers[0]) {
        s.pyrometers[0].nodes[0].colorIndex = snapshot.nodes[0] % def.availableColors;
        s.pyrometers[0].nodes[1].colorIndex = snapshot.nodes[1] % def.availableColors;
        if (typeof snapshot.masterSynced === "boolean") {
          s.pyrometers[0].masterSynced = snapshot.masterSynced;
        }
      }
      if (snapshot && typeof snapshot.batA === "number") {
        s.battery.batA = snapshot.batA;
        s.battery.batB = snapshot.batB;
        s.battery.nextUseA = Boolean(snapshot.nextUseA);
      }
      if (snapshot && Array.isArray(snapshot.kilns)) {
        snapshot.kilns.forEach((sk) => {
          const targetKiln = s.kilns.find((k) => k.id === sk.id);
          if (targetKiln) {
            targetKiln.core.temp = sk.temp;
            targetKiln.stabilized = Boolean(sk.stabilized);
            if (Array.isArray(sk.target)) targetKiln.target = sk.target.slice();
            targetKiln.surgeReversed = Boolean(sk.surgeReversed);
          }
        });
      }

      s.surgeTimer = def.features.surgeInterval || 18;
      s.surgeWarnTimer = 0;
      s.surgeActiveTimer = 0;
      s.surgeTargetKiln = null;

      s.eclipseTimer = def.features.eclipseInterval || 15;
      s.eclipseWarnTimer = 0;
      s.eclipseActiveTimer = 0;
      s.eclipseDarknessAlpha = 0;
      s.eclipseTargetKiln = null;

      s.bossPhase = snapshot && snapshot.bossPhase ? snapshot.bossPhase : 1;
      s.bossHoldTimer = snapshot && snapshot.bossHoldTimer ? snapshot.bossHoldTimer : 0;
      s.tutorialStep = 0;
      s.contextMessage = def.hasTutorial ? "Select a filament node." : "";

      if (!snapshot) {
        this.progress.savedRun = { levelIndex: idx };
        saveProgress(this.progress);
      }

      this.hideAllOverlays();
      this.dom.hud.classList.remove("hidden");
      this.applyTouchVisibility();
      Audio.setMusicIntensity(def.id);
      Audio.sfxLevelStart();
      this.updateHud();
    }

    togglePause() {
      if (this.state.screen === "playing") {
        this.state.screen = "paused";
        this.saveRunSnapshot();
        this.openOverlay("pause");
      } else if (this.state.screen === "paused") {
        this.state.screen = "playing";
        this.hideAllOverlays();
      }
      this.applyTouchVisibility();
    }

    returnToMenu() {
      if (this.state.screen === "playing" || this.state.screen === "paused") {
        this.saveRunSnapshot();
      }
      this.state.screen = "menu";
      this.dom.hud.classList.add("hidden");
      this.applyTouchVisibility();
      Audio.setMusicIntensity(1);
      this.openOverlay("menu");
    }

    useVentCharge() {
      const s = this.state;
      if (s.ventCharges <= 0) return;
      const hottest = s.kilns
        .filter((k) => !k.stabilized)
        .sort((a, b) => b.core.temp - a.core.temp)[0];
      if (!hottest) return;
      s.ventCharges--;
      hottest.cool(32);
      Audio.sfxEnergyTransfer();
      s.particles.burst(hottest.x, hottest.y, "#5CFFD6", 22, 160, 0.55);
      s.contextMessage = `Emergency vent cooled ${hottest.name}!`;
    }

    attemptTransferAction() {
      const s = this.state;
      const pyro = s.pyrometers[0];
      if (!pyro || !s.player) return;

      // Boss Level 5 Phase 1 or Phase 4 Master Synchronization
      if (s.levelDef.features.bossPhases && (s.bossPhase === 1 || s.bossPhase === 4)) {
        const distPyro = Math.hypot(s.player.x - pyro.x, s.player.y - pyro.y);
        if (distPyro > pyro.interactRadius) {
          s.contextMessage = "Pilot onto the MASTER PYROMETER platform to synchronize [E]!";
          Audio.sfxBatteryWarning();
          return;
        }
        if (pyro.matchesTarget(pyro.masterTarget)) {
          Audio.sfxCorrectMatch();
          Audio.sfxEnergyTransfer();
          s.particles.burst(pyro.x, pyro.y, "#FFC96B", 28, 200, 0.6);
          s.particles.addRing(pyro.x, pyro.y, 130, "#FFC96B", 0.7, 3);
          if (s.bossPhase === 1) {
            pyro.masterSynced = true;
            s.bossPhase = 2;
            s.score += 300;
            s.contextMessage = "Phase 2: Stabilize Zenith kilns in sequence (1 → 2 → 3 → 4)!";
          } else if (s.bossPhase === 4 && s.bossHoldTimer <= 0) {
            pyro.masterSynced = true;
            s.bossHoldTimer = 8.0;
            s.contextMessage = "Final Core locked! Survive the final surge until countdown ends!";
          }
        } else {
          Audio.sfxIncorrectMatch();
          s.shake = 0.3;
          s.kilns.forEach((k) => k.spikeHeat(8));
          s.contextMessage = "Master Pyrometer mismatch! Match the required filament ring!";
        }
        return;
      }

      // Prefer a nearby unstabilized kiln within interaction range, else fall back to selected kiln
      let kiln = s.kilns.find((k) => !k.stabilized && Math.hypot(s.player.x - k.x, s.player.y - k.y) <= k.interactRadius);
      if (!kiln) {
        kiln = s.kilns.find((k) => k.id === s.selectedKilnId && !k.stabilized) ||
          s.kilns.find((k) => !k.stabilized && pyro.matchesTarget(k.target)) ||
          s.kilns.find((k) => !k.stabilized);
      }
      if (!kiln) return;
      s.selectedKilnId = kiln.id;

      // Require player rig within transfer range of the kiln
      const distKiln = Math.hypot(s.player.x - kiln.x, s.player.y - kiln.y);
      if (distKiln > kiln.interactRadius) {
        s.contextMessage = `Pilot close to ${kiln.name} to transfer energy [E]!`;
        Audio.sfxTargetSelect();
        return;
      }

      // Level 5 Phase 2 sequence enforcement
      if (s.levelDef.features.bossPhases && s.bossPhase === 2 && kiln.sequenceOrder) {
        const nextExpected = s.kilns
          .filter((k) => !k.stabilized)
          .sort((a, b) => a.sequenceOrder - b.sequenceOrder)[0];
        if (nextExpected && nextExpected.id !== kiln.id) {
          Audio.sfxIncorrectMatch();
          s.selectedKilnId = nextExpected.id;
          s.contextMessage = `Sequence Lock: Stabilize #${nextExpected.sequenceOrder} (${nextExpected.name}) first!`;
          return;
        }
      }

      if (kiln.routeDisabled) {
        Audio.sfxIncorrectMatch();
        s.contextMessage = `${kiln.name} route eclipsed! Wait or target another kiln.`;
        return;
      }

      if (pyro.matchesTarget(kiln.target)) {
        kiln.stabilized = true;
        kiln.lockedFlash = 1.0;
        kiln.cool(28);
        s.score += 250;
        s.particles.addBeam(pyro.x, pyro.y, kiln.x, kiln.y, "#5CFFD6", true);
        s.particles.burst(kiln.x, kiln.y, "#42E8FF", 26, 180, 0.65);
        s.particles.addRing(kiln.x, kiln.y, 95, "#5CFFD6", 0.65, 3);
        Audio.sfxCorrectMatch();
        Audio.sfxEnergyTransfer();
        Audio.sfxKilnStabilized();
        s.contextMessage = `${kiln.name} stabilized!`;
        if (s.levelDef.hasTutorial) s.tutorialStep = 3;

        const nextUnstab = s.kilns.find((k) => !k.stabilized);
        if (nextUnstab) s.selectedKilnId = nextUnstab.id;
      } else {
        kiln.spikeHeat(15);
        s.shake = 0.28;
        s.particles.addBeam(pyro.x, pyro.y, kiln.x, kiln.y, "#FF5577", false);
        s.particles.burst(kiln.x, kiln.y, "#FF5577", 14, 130, 0.4);
        Audio.sfxIncorrectMatch();
        s.contextMessage = `Mismatch on ${kiln.name}! Core temperature spiked!`;
      }
    }

    loop(now) {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      this.state.globalTime += dt;
      this.renderer.updateAmbient(dt, this.state.reducedMotion);

      if (this.state.screen === "playing") {
        this.update(dt * this.state.timeScale);
        this.updateHud();
      } else if (this.state.constellationAnim > 0 && this.state.constellationAnim < 1) {
        this.state.constellationAnim = Math.min(1, this.state.constellationAnim + dt * 1.1);
      }

      this.render();
      this.rafId = requestAnimationFrame(this.loop.bind(this));
    }

    update(dt) {
      const s = this.state;
      const def = s.levelDef;
      s.elapsed += dt;
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 1.8);

      // Time limit check
      if (def.timeLimit > 0 && s.elapsed >= def.timeLimit) {
        this.triggerDefeat("Tidal convergence window expired — energy management failed before all stellar cores were stabilized.");
        return;
      }

      // Update platforms (moving crystalline ferries)
      for (const plat of s.platforms) {
        plat.update(s.elapsed);
      }

      // Movement input
      let ax = this.touchAxes.x;
      let ay = this.touchAxes.y;
      if (this.keys.KeyW || this.keys.ArrowUp) ay -= 1;
      if (this.keys.KeyS || this.keys.ArrowDown) ay += 1;
      if (this.keys.KeyA || this.keys.ArrowLeft) ax -= 1;
      if (this.keys.KeyD || this.keys.ArrowRight) ax += 1;
      const wantDash = Boolean(this.keys.ShiftLeft || this.keys.ShiftRight || this.keys.Space || this.touchDash);

      // Safe zone & recharge pad check (carry player on moving platforms)
      let onSafe = false;
      let onRecharge = false;
      for (const plat of s.platforms) {
        if (Math.hypot(s.player.x - plat.x, s.player.y - plat.y) <= plat.r) {
          if (plat.safe) onSafe = true;
          if (plat.recharge) onRecharge = true;
          if (plat.isMoving && s.player.dashTimer <= 0) {
            s.player.x += plat.dx;
            s.player.y += plat.dy;
          }
        }
      }
      s.player.onSafeZone = onSafe;
      s.player.onRechargePad = onRecharge;

      s.player.update(dt, ax, ay, wantDash, s.battery, def.dashCooldown, def.dashCost, s.particles);
      s.battery.update(dt, s.player);
      for (const pyro of s.pyrometers) pyro.update(dt);

      // Update eddies & collision knockback
      for (const eddy of s.eddies) {
        eddy.update(dt, s.elapsed, s.player, s.pyrometers, s.kilns);
        const dist = Math.hypot(s.player.x - eddy.x, s.player.y - eddy.y);
        if (dist < eddy.radius + s.player.radius) {
          if (s.player.invulnTimer <= 0 && s.player.dashTimer <= 0) {
            const nx = (s.player.x - eddy.x) / Math.max(1, dist);
            const ny = (s.player.y - eddy.y) / Math.max(1, dist);
            s.player.vx = nx * eddy.push;
            s.player.vy = ny * eddy.push;
            s.player.invulnTimer = 0.65;
            s.battery.drainHit(16);
            const unstab = s.kilns.filter((k) => !k.stabilized);
            if (unstab.length > 0) {
              unstab.sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0].spikeHeat(5);
            }
            s.shake = 0.25;
            s.particles.burst(s.player.x, s.player.y, "#42E8FF", 16, 170, 0.45);
            s.contextMessage = "EDDY IMPACT! Pushed back, battery drained & core destabilized!";
            Audio.sfxIncorrectMatch();
          }
        }
      }

      // Update rotating hazards
      for (const h of s.hazards) {
        h.angle += h.speed * dt;
        const hx1 = h.x - Math.cos(h.angle) * h.beamLength;
        const hy1 = h.y - Math.sin(h.angle) * h.beamLength;
        const hx2 = h.x + Math.cos(h.angle) * h.beamLength;
        const hy2 = h.y + Math.sin(h.angle) * h.beamLength;
        if (this.pointToSegmentDist(s.player.x, s.player.y, hx1, hy1, hx2, hy2) < s.player.radius + 7) {
          if (s.player.invulnTimer <= 0 && s.player.dashTimer <= 0) {
            s.player.invulnTimer = 0.7;
            s.battery.drainHit(18);
            s.shake = 0.3;
            s.particles.burst(s.player.x, s.player.y, "#FF5577", 16, 160, 0.4);
            Audio.sfxIncorrectMatch();
          }
        }
      }

      // Level 3 / 5 Energy Surge reversal mechanic
      if (def.features.energySurge) {
        this.updateEnergySurge(dt);
      }

      // Level 4 / 5 Eclipse waves & darkness
      if (def.features.eclipseRoutes) {
        this.updateEclipseWaves(dt);
      }

      // Update Kilns & check meltdown
      for (const kiln of s.kilns) {
        const melted = kiln.update(dt, s.surgeActiveTimer > 0);
        if (melted) {
          this.triggerDefeat(`${kiln.name} fragile stellar core exceeded critical temperature and melted.`);
          return;
        }
      }

      s.particles.update(dt);

      // Level 1 Tutorial Progression
      if (def.hasTutorial) {
        const pyro = s.pyrometers[0];
        const kiln = s.kilns[0];
        if (s.tutorialStep === 0 && !pyro.matchesTarget(kiln.target)) {
          s.contextMessage = "Step 1: Click Pyrometer orbs (or press [1]/[2]) to cycle colors.";
        } else if (!pyro.matchesTarget(kiln.target)) {
          s.contextMessage = "Step 2: Match the kiln requirement (Cyan ◆ + Violet ▲).";
        } else if (!kiln.stabilized) {
          const nearKiln = Math.hypot(s.player.x - kiln.x, s.player.y - kiln.y) <= kiln.interactRadius;
          s.contextMessage = nearKiln
            ? "Step 3: Press [E] or click COVE KILN to stabilize the stellar core!"
            : "Step 3: Pilot right (WASD/Arrows) onto COVE KILN, then press [E]!";
        }
      }

      // Win condition / Boss Phases
      if (def.features.bossPhases) {
        this.updateBossProgression(dt);
      } else if (s.kilns.every((k) => k.stabilized)) {
        this.triggerVictory();
      }
    }

    updateEnergySurge(dt) {
      const s = this.state;
      if (s.surgeActiveTimer > 0) {
        s.surgeActiveTimer -= dt;
        if (s.surgeActiveTimer <= 0 && s.surgeTargetKiln) {
          s.surgeTargetKiln.target = s.surgeTargetKiln.baseTarget.slice();
          s.surgeTargetKiln.surgeReversed = false;
          s.surgeTargetKiln = null;
          s.surgeTimer = s.levelDef.features.surgeInterval;
        }
      } else if (s.surgeWarnTimer > 0) {
        s.surgeWarnTimer -= dt;
        if (s.surgeWarnTimer <= 0) {
          const candidates = s.kilns.filter((k) => !k.stabilized);
          if (candidates.length > 0) {
            const k = candidates[Math.floor(Math.random() * candidates.length)];
            s.surgeTargetKiln = k;
            k.target = [k.baseTarget[1], k.baseTarget[0]];
            k.surgeReversed = true;
            s.surgeActiveTimer = 7.5;
          } else {
            s.surgeTimer = s.levelDef.features.surgeInterval;
          }
        }
      } else {
        s.surgeTimer -= dt;
        if (s.surgeTimer <= 0) {
          s.surgeWarnTimer = 4.0;
        }
      }
    }

    updateEclipseWaves(dt) {
      const s = this.state;
      if (s.eclipseActiveTimer > 0) {
        s.eclipseActiveTimer -= dt;
        s.eclipseDarknessAlpha = Math.min(0.55, s.eclipseDarknessAlpha + dt * 0.8);
        if (s.eclipseActiveTimer <= 0) {
          if (s.eclipseTargetKiln) {
            s.eclipseTargetKiln.routeDisabled = false;
            s.eclipseTargetKiln = null;
          }
          s.eclipseTimer = s.levelDef.features.eclipseInterval;
        }
      } else if (s.eclipseWarnTimer > 0) {
        s.eclipseWarnTimer -= dt;
        if (s.eclipseWarnTimer <= 0) {
          const candidates = s.kilns.filter((k) => !k.stabilized);
          if (candidates.length > 1) {
            const k = candidates[Math.floor(Math.random() * candidates.length)];
            k.routeDisabled = true;
            s.eclipseTargetKiln = k;
          }
          s.eclipseActiveTimer = 5.5;
        }
      } else {
        s.eclipseDarknessAlpha = Math.max(0, s.eclipseDarknessAlpha - dt * 0.6);
        s.eclipseTimer -= dt;
        if (s.eclipseTimer <= 0) {
          s.eclipseWarnTimer = 3.5;
        }
      }
    }

    updateBossProgression(dt) {
      const s = this.state;
      const pyro = s.pyrometers[0];
      if (s.bossPhase === 2 && s.kilns.every((k) => k.stabilized)) {
        // Trigger Phase 3 short surge & reroute
        s.bossPhase = 3;
        s.kilns[0].stabilized = false;
        s.kilns[0].core.temp = 42;
        s.kilns[0].target = [1, 2];
        s.kilns[3].stabilized = false;
        s.kilns[3].core.temp = 42;
        s.kilns[3].target = [2, 1];
        s.selectedKilnId = s.kilns[0].id;
        s.contextMessage = "Phase 3: Energy surge! Reroute filaments to NW & SE kilns!";
        Audio.sfxOverheatWarning();
      } else if (s.bossPhase === 3 && s.kilns.every((k) => k.stabilized)) {
        s.bossPhase = 4;
        pyro.masterTarget = [0, 2]; // Cyan + Gold final sync
        pyro.masterSynced = false;
        s.contextMessage = "Phase 4: Match Master Rig (Cyan ◆ + Gold ●) and press [E]!";
        Audio.sfxCorrectMatch();
      } else if (s.bossPhase === 4 && pyro.masterSynced) {
        s.bossHoldTimer -= dt;
        if (s.bossHoldTimer <= 0) {
          this.triggerVictory();
        }
      }
    }

    pointToSegmentDist(px, py, x1, y1, x2, y2) {
      const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      if (l2 === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
      return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
    }

    computeStarRating() {
      const s = this.state;
      const maxTemp = Math.max(...s.kilns.map((k) => k.core.temp));
      const underPar = s.elapsed <= s.levelDef.parTime;
      let stars = 1;
      if (maxTemp < 80) stars++;
      if (underPar && s.battery.total() >= 60) stars++;
      return Math.max(1, Math.min(3, stars));
    }

    triggerVictory() {
      const s = this.state;
      const lvl = s.levelDef;
      s.screen = "victory";
      s.constellationAnim = 0.05;
      s.timeScale = s.reducedMotion ? 1 : 0.4;

      const timeBonus = Math.max(0, Math.round((lvl.parTime - s.elapsed) * 18));
      const batBonus = Math.round(s.battery.total() * 2);
      const finalScore = s.score + timeBonus + batBonus + 300;
      const stars = this.computeStarRating();

      if (lvl.id >= this.progress.unlockedLevel && lvl.id < LEVELS.length) {
        this.progress.unlockedLevel = lvl.id + 1;
      }
      this.progress.stars[lvl.id] = Math.max(stars, this.progress.stars[lvl.id] || 0);
      this.progress.bestScores[lvl.id] = Math.max(finalScore, this.progress.bestScores[lvl.id] || 0);
      const prevTime = this.progress.bestTimes[lvl.id];
      this.progress.bestTimes[lvl.id] = prevTime ? Math.min(prevTime, s.elapsed) : s.elapsed;
      this.progress.savedRun = null;
      saveProgress(this.progress);

      const isFinalBoss = lvl.id === LEVELS.length;
      if (isFinalBoss) {
        Audio.sfxFinalVictory();
        s.particles.burst(WORLD_W / 2, WORLD_H / 2, "#FFC96B", 75, 310, 1.5);
        s.particles.burst(WORLD_W / 2, WORLD_H / 2, "#42E8FF", 65, 270, 1.4);
        s.particles.addRing(WORLD_W / 2, WORLD_H / 2, 340, "#FFC96B", 1.1, 4);
        s.particles.addRing(WORLD_W / 2, WORLD_H / 2, 260, "#42E8FF", 0.9, 3);
        this.dom.vicEyebrow.textContent = "SYSTEM SYNCHRONIZED";
        this.dom.vicTitle.textContent = "HALCYON RESTORED";
        this.dom.vicSubtitle.textContent = "You preserved the light between the tides.";
        this.dom.btnVicNext.textContent = "PLAY AGAIN";
      } else {
        Audio.sfxLevelComplete();
        if (s.kilns[0]) {
          s.particles.addRing(s.kilns[0].x, s.kilns[0].y, 150, "#42E8FF", 0.85, 3);
        }
        this.dom.vicEyebrow.textContent = `SECTOR 0${lvl.id} COMPLETE`;
        this.dom.vicTitle.textContent = lvl.title;
        this.dom.vicSubtitle.textContent = "All stellar cores stabilized within safe thermal boundaries.";
        this.dom.btnVicNext.textContent = `CONTINUE TO LEVEL ${lvl.id + 1}`;
      }

      const totalStars = Object.values(this.progress.stars).reduce((a, b) => a + Number(b || 0), 0);
      this.dom.vicStars.textContent = "★ ".repeat(stars) + "☆ ".repeat(3 - stars);
      this.dom.vicStats.innerHTML = `
        <div class="stat-box">SCORE<strong>${finalScore}</strong></div>
        <div class="stat-box">TIME<strong>${formatTime(s.elapsed)}</strong></div>
        <div class="stat-box">LEVELS<strong>${this.progress.unlockedLevel} / 5</strong></div>
        <div class="stat-box">TOTAL STARS<strong>${totalStars} / 15 ★</strong></div>
      `;

      setTimeout(() => {
        if (this.state.screen === "victory") {
          this.applyTouchVisibility();
          this.openOverlay("victory");
        }
      }, isFinalBoss ? 1100 : 750);
    }

    triggerDefeat(reason) {
      const s = this.state;
      s.screen = "defeat";
      Audio.sfxFailure();
      this.dom.defReason.textContent = reason;
      this.applyTouchVisibility();
      this.openOverlay("defeat");
    }

    updateHud() {
      const s = this.state;
      const lvl = s.levelDef;
      if (!lvl) return;

      this.dom.hudBadge.textContent = `LEVEL ${lvl.id} · ${lvl.difficulty.toUpperCase()}`;
      this.dom.hudTitle.textContent = lvl.title;
      this.dom.hudObjective.textContent = lvl.objective;

      const stabilizedCount = s.kilns.filter((k) => k.stabilized).length;
      this.dom.hudKilnProg.textContent = `${stabilizedCount} / ${s.kilns.length}`;
      this.dom.hudKilnBar.style.width = `${(stabilizedCount / s.kilns.length) * 100}%`;

      if (lvl.timeLimit > 0) {
        const rem = Math.max(0, lvl.timeLimit - s.elapsed);
        this.dom.hudTimer.textContent = `TIDE WINDOW: ${formatTime(rem)}`;
      } else {
        this.dom.hudTimer.textContent = `ELAPSED: ${formatTime(s.elapsed)}`;
      }

      // Alerts for surges / eclipses / boss phases
      let alertText = "";
      if (s.surgeWarnTimer > 0) alertText = `SURGE REVERSAL IN ${s.surgeWarnTimer.toFixed(1)}s`;
      else if (s.surgeActiveTimer > 0) alertText = `SURGE ACTIVE (${s.surgeActiveTimer.toFixed(1)}s)`;
      else if (s.eclipseWarnTimer > 0) alertText = `ECLIPSE WAVE IN ${s.eclipseWarnTimer.toFixed(1)}s`;
      else if (s.eclipseActiveTimer > 0) alertText = `ROUTE ECLIPSED (${s.eclipseActiveTimer.toFixed(1)}s)`;
      else if (lvl.features.bossPhases) {
        alertText = s.bossPhase === 4 && s.bossHoldTimer > 0
          ? `FINAL LOCK: ${s.bossHoldTimer.toFixed(1)}s`
          : `ASCENSION PHASE ${s.bossPhase} / 4`;
      }
      this.dom.hudAlert.classList.toggle("hidden", !alertText);
      if (alertText) this.dom.hudAlert.textContent = alertText;

      // Dual battery & dash cooldown
      this.dom.hudBatA.style.width = `${s.battery.batA}%`;
      this.dom.hudBatATxt.textContent = `${Math.round(s.battery.batA)}%`;
      this.dom.hudBatB.style.width = `${s.battery.batB}%`;
      this.dom.hudBatBTxt.textContent = `${Math.round(s.battery.batB)}%`;
      this.dom.hudBatALabel.classList.toggle("active-bat", s.battery.nextUseA);
      this.dom.hudBatBLabel.classList.toggle("active-bat", !s.battery.nextUseA);
      this.dom.hudBatWarn.classList.toggle("hidden", !s.battery.isLow());

      const cdPct = lvl.dashCooldown > 0
        ? Math.max(0, Math.min(1, 1 - s.player.dashCooldownTimer / lvl.dashCooldown))
        : 1;
      this.dom.hudDashCd.style.width = `${cdPct * 100}%`;
      this.dom.hudDashTxt.textContent = s.player.dashCooldownTimer > 0 ? `${s.player.dashCooldownTimer.toFixed(1)}s` : "READY";

      // Filament comparison chips
      const pyro = s.pyrometers[0];
      const activeKiln = s.kilns.find((k) => k.id === s.selectedKilnId) || s.kilns[0];
      if (pyro) {
        const f0 = FILAMENTS[pyro.nodes[0].colorIndex];
        const f1 = FILAMENTS[pyro.nodes[1].colorIndex];
        this.dom.hudNode0.className = `node-chip ${f0.id} clickable`;
        this.dom.hudNode0.textContent = `${f0.icon} ${f0.name}`;
        this.dom.hudNode1.className = `node-chip ${f1.id} clickable`;
        this.dom.hudNode1.textContent = `${f1.icon} ${f1.name}`;
      }

      const isMasterPhase = lvl.features.bossPhases && !pyro.masterSynced;
      this.dom.hudTargetLabel.textContent = isMasterPhase ? "MASTER RIG" : (activeKiln ? activeKiln.name : "TARGET KILN");
      const targetPair = isMasterPhase
        ? pyro.masterTarget
        : (activeKiln ? activeKiln.target : [0, 1]);
      const t0 = FILAMENTS[targetPair[0]];
      const t1 = FILAMENTS[targetPair[1]];
      this.dom.hudTarget0.className = `node-chip ${t0.id}`;
      this.dom.hudTarget0.textContent = `${t0.icon} ${t0.name}`;
      this.dom.hudTarget1.className = `node-chip ${t1.id}`;
      this.dom.hudTarget1.textContent = `${t1.icon} ${t1.name}`;

      this.dom.hudHint.textContent = s.contextMessage || "Click nodes or [1]/[2] to cycle · [Tab] Target · [E] Transfer";

      // Highest core temperature gauge + multi-kiln status pills
      const hottest = s.kilns.reduce((max, k) => (k.core.temp > max.core.temp ? k : max), s.kilns[0]);
      const tempVal = hottest ? hottest.core.temp : 0;
      this.dom.hudCoreLabel.textContent = lvl.features.bossPhases ? "MASTER CORE" : "CORE TEMP";
      this.dom.hudCoreBar.style.width = `${Math.min(100, tempVal)}%`;
      this.dom.hudCoreBar.className = `meter-fill ${tempVal >= 75 ? "danger" : "gold"}`;
      this.dom.hudCorePct.textContent = `${Math.round(tempVal)}%`;

      const isCrit = tempVal >= 75;
      this.dom.hudCoreWarn.className = `warn-badge ${isCrit ? "critical" : "safe"}`;
      this.dom.hudCoreWarn.textContent = isCrit ? "⚠ CRITICAL HEAT" : "NOMINAL";

      this.dom.hudCharges.classList.toggle("hidden", lvl.ventCharges <= 0);
      if (lvl.ventCharges > 0) {
        this.dom.hudCharges.textContent = `VENT [C]: ${s.ventCharges}`;
      }

      if (s.kilns.length > 1) {
        this.dom.hudKilnList.innerHTML = s.kilns.map((k) => {
          const cls = [
            "kiln-pill",
            k.stabilized ? "ok" : (k.core.temp >= 75 ? "crit" : ""),
            k.id === s.selectedKilnId ? "selected" : ""
          ].filter(Boolean).join(" ");
          const label = k.stabilized ? "OK" : `${Math.round(k.core.temp)}%`;
          return `<span class="${cls}">${k.id}: ${label}</span>`;
        }).join("");
      } else {
        this.dom.hudKilnList.innerHTML = "";
      }
    }

    render() {
      const ctx = this.ctx;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#070B1F";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      ctx.setTransform(
        this.viewScale * dpr,
        0,
        0,
        this.viewScale * dpr,
        this.viewOffsetX * dpr,
        this.viewOffsetY * dpr
      );
      this.renderer.render(ctx, this.state);
      ctx.restore();
    }
  }

  global.addEventListener("DOMContentLoaded", () => {
    global.HalcyonApp = new HalcyonGameApp();
  });
})(window);
