(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function createInitialState() {
    return {
      screen: "menu", // menu | playing | paused | won | lost
      levelIndex: 0,
      maxUnlockedLevel: 4, // All 5 levels accessible for immediate testing and play
      elapsed: 0,
      totalScore: 0,
      levelScore: 0,
      loseReason: "",
      statusBanner: "",
      statusBannerTimer: 0,
      tideProgress: 0, // 0 -> 1 as receding moon-tide eddies advance
      tideDuration: 75,
      player: null,
      pyrometers: [],
      eddies: [],
      buoys: [],
      barriers: [],
      particles: [],
      battery: {
        cellA: CFG.BATTERY_CELL_MAX,
        cellB: CFG.BATTERY_CELL_MAX,
        isDashing: false,
        overheated: false
      },
      hoveredNode: null,
      nearestPyrometer: null,
      nearestNode: null
    };
  }

  HalcyonGame.State = {
    data: createInitialState(),
    resetForLevel: function (levelDef, levelIndex) {
      const s = this.data;
      s.screen = "playing";
      s.levelIndex = levelIndex;
      s.elapsed = 0;
      s.levelScore = 0;
      s.loseReason = "";
      s.statusBanner = levelDef.subtitle || "";
      s.statusBannerTimer = 3.5;
      s.tideProgress = 0;
      s.tideDuration = levelDef.tideDuration || 75;
      s.particles = [];
      s.battery = {
        cellA: CFG.BATTERY_CELL_MAX,
        cellB: CFG.BATTERY_CELL_MAX,
        isDashing: false,
        overheated: false
      };
      s.hoveredNode = null;
      s.nearestPyrometer = null;
      s.nearestNode = null;
      return s;
    }
  };
})(window);
