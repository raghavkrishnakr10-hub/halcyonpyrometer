(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  HalcyonGame.CONFIG = {
    CANVAS_WIDTH: 960,
    CANVAS_HEIGHT: 600,
    PLAYFIELD_TOP: 56,
    PLAYFIELD_BOTTOM: 556,
    PLAYFIELD_PADDING: 28,

    PLAYER_RADIUS: 15,
    PLAYER_SPEED: 220,
    DASH_MULTIPLIER: 2.35,
    PLAYER_ACCEL: 14,

    BATTERY_CELL_MAX: 100,
    DASH_DRAIN_PER_SEC: 56,
    PASSIVE_RECHARGE_PER_SEC: 8.5,
    BUOY_RECHARGE_PER_SEC: 46,
    EDDY_BATTERY_DRAIN_PER_SEC: 18,
    DASH_MIN_THRESHOLD: 6,

    CORE_MELTDOWN_TEMP: 100,
    CORE_WARNING_TEMP: 72,
    VENT_COOL_RATE: 32,
    INTERACT_RANGE: 64,

    FILAMENTS: [
      { id: "cyan", label: "CY", name: "Cryo Cyan", hex: "#38bdf8", glow: "rgba(56, 189, 248, 0.55)" },
      { id: "amber", label: "AM", name: "Solar Amber", hex: "#f59e0b", glow: "rgba(245, 158, 11, 0.55)" },
      { id: "magenta", label: "MG", name: "Plasma Magenta", hex: "#ec4899", glow: "rgba(236, 72, 153, 0.55)" },
      { id: "emerald", label: "EM", name: "Ion Emerald", hex: "#10b981", glow: "rgba(16, 185, 129, 0.55)" }
    ]
  };
})(window);
