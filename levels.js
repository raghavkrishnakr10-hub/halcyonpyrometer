(function (global) {
  "use strict";

  const FILAMENTS = [
    { id: "cyan", name: "CYAN", icon: "◆", hex: "#42E8FF", glow: "rgba(66, 232, 255, 0.55)" },
    { id: "violet", name: "VIOLET", icon: "▲", hex: "#7847FF", glow: "rgba(120, 71, 255, 0.55)" },
    { id: "gold", name: "GOLD", icon: "●", hex: "#FFC96B", glow: "rgba(255, 201, 107, 0.55)" }
  ];

  const LEVELS = [
    {
      id: 1,
      title: "SHELTERED COVE",
      difficulty: "Easy",
      theme: "cove",
      objective: "Match the two-node pyrometer colors and stabilize the kiln before the core overheats.",
      hasTutorial: true,
      availableColors: 3,
      timeLimit: 0,
      parTime: 45,
      ventCharges: 0,
      dashCooldown: 0.45,
      dashCost: 14,
      spawn: { x: 260, y: 360 },
      platforms: [
        { x: 260, y: 360, r: 95, safe: true, recharge: true, label: "COVE DOCK" },
        { x: 560, y: 360, r: 105, safe: true, recharge: true, label: "PYROMETER RIG" },
        { x: 900, y: 360, r: 105, safe: true, recharge: false, label: "STELLAR KILN" }
      ],
      pyrometers: [
        { id: "P1", x: 560, y: 360, initial: [1, 0], label: "RIG ALPHA" }
      ],
      kilns: [
        {
          id: "K1",
          name: "COVE KILN",
          x: 900,
          y: 360,
          target: [0, 1],
          startTemp: 12,
          heatRate: 0.55,
          pyrometerId: "P1"
        }
      ],
      eddies: [],
      hazards: [],
      features: {
        energySurge: false,
        eclipseDarkness: false,
        eclipseRoutes: false,
        bossPhases: false
      }
    },
    {
      id: 2,
      title: "MOON-TIDE CROSSING",
      difficulty: "Easy–Medium",
      theme: "moontide",
      objective: "Stabilize both kiln zones, conserve Battery A & B, and dash clear of moving eddies.",
      hasTutorial: false,
      availableColors: 3,
      timeLimit: 110,
      parTime: 65,
      ventCharges: 0,
      dashCooldown: 0.55,
      dashCost: 20,
      spawn: { x: 185, y: 360 },
      platforms: [
        { x: 185, y: 360, r: 78, safe: true, recharge: true, label: "SAFE HARBOR" },
        { x: 510, y: 360, r: 90, safe: true, recharge: true, label: "PYROMETER" },
        { x: 720, y: 360, r: 50, safe: true, recharge: true, label: "CRYSTAL FERRY", moveAmpX: 0, moveAmpY: 95, moveSpeed: 0.9, movePhase: 0 },
        { x: 930, y: 215, r: 84, safe: true, recharge: false, label: "NORTH KILN" },
        { x: 930, y: 505, r: 84, safe: true, recharge: false, label: "SOUTH KILN" }
      ],
      pyrometers: [
        { id: "P1", x: 510, y: 360, initial: [1, 1], label: "CIRCUIT RIG" }
      ],
      kilns: [
        {
          id: "K1",
          name: "LUNAR KILN N",
          x: 930,
          y: 215,
          target: [0, 1],
          startTemp: 15,
          heatRate: 1.0,
          pyrometerId: "P1"
        },
        {
          id: "K2",
          name: "TIDAL KILN S",
          x: 930,
          y: 505,
          target: [1, 0],
          startTemp: 16,
          heatRate: 1.05,
          pyrometerId: "P1"
        }
      ],
      eddies: [
        { id: "E1", x: 350, y: 360, radius: 42, ampX: 0, ampY: 165, speed: 1.15, phase: 0, push: 260 },
        { id: "E2", x: 720, y: 290, radius: 46, ampX: 35, ampY: 165, speed: 1.25, phase: 1.8, push: 280 },
        { id: "E3", x: 745, y: 450, radius: 42, ampX: 60, ampY: 110, speed: 1.05, phase: 3.3, push: 260 }
      ],
      hazards: [],
      features: {
        energySurge: false,
        eclipseDarkness: false,
        eclipseRoutes: false,
        bossPhases: false
      }
    },
    {
      id: 3,
      title: "NEBULA KILN NETWORK",
      difficulty: "Medium",
      theme: "nebula",
      objective: "Route 3 filament colors to all 3 kilns. Watch for energy surge color reversals!",
      hasTutorial: false,
      availableColors: 3,
      timeLimit: 130,
      parTime: 82,
      ventCharges: 2,
      dashCooldown: 0.6,
      dashCost: 22,
      spawn: { x: 165, y: 360 },
      platforms: [
        { x: 165, y: 360, r: 72, safe: true, recharge: true, label: "DOCK PAD" },
        { x: 465, y: 360, r: 88, safe: true, recharge: true, label: "FORGE RIG" },
        { x: 705, y: 360, r: 48, safe: true, recharge: true, label: "NEBULA RELAY", moveAmpX: 0, moveAmpY: 85, moveSpeed: 0.85, movePhase: 1.1 },
        { x: 895, y: 180, r: 78, safe: true, recharge: false, label: "KILN I" },
        { x: 960, y: 360, r: 78, safe: true, recharge: true, label: "KILN II" },
        { x: 895, y: 540, r: 78, safe: true, recharge: false, label: "KILN III" }
      ],
      pyrometers: [
        { id: "P1", x: 465, y: 360, initial: [0, 0], label: "NEBULA RIG" }
      ],
      kilns: [
        {
          id: "K1",
          name: "AMETHYST KILN",
          x: 895,
          y: 180,
          target: [1, 2],
          startTemp: 16,
          heatRate: 0.92,
          pyrometerId: "P1"
        },
        {
          id: "K2",
          name: "SOLAR CRUCIBLE",
          x: 960,
          y: 360,
          target: [2, 0],
          startTemp: 18,
          heatRate: 0.96,
          pyrometerId: "P1"
        },
        {
          id: "K3",
          name: "CRIMSON HEARTH",
          x: 895,
          y: 540,
          target: [0, 2],
          startTemp: 15,
          heatRate: 0.94,
          pyrometerId: "P1"
        }
      ],
      eddies: [
        { id: "E1", x: 315, y: 360, radius: 42, ampX: 0, ampY: 170, speed: 1.25, phase: 0.4, push: 280 },
        { id: "E2", x: 695, y: 270, radius: 44, ampX: 60, ampY: 135, speed: 1.35, phase: 1.7, push: 290 },
        { id: "E3", x: 695, y: 465, radius: 44, ampX: 60, ampY: 120, speed: 1.35, phase: 4.1, push: 290 }
      ],
      hazards: [
        { id: "H1", x: 645, y: 360, orbitRadius: 72, beamLength: 62, speed: 1.1, angle: 0 }
      ],
      features: {
        energySurge: true,
        surgeInterval: 18,
        eclipseDarkness: false,
        eclipseRoutes: false,
        bossPhases: false
      }
    },
    {
      id: 4,
      title: "ECLIPSE TIDELINE",
      difficulty: "Hard",
      theme: "eclipse",
      objective: "Stabilize 4 kilns through eclipse waves, recharge stations, and fast moon-tide eddies.",
      hasTutorial: false,
      availableColors: 3,
      timeLimit: 145,
      parTime: 95,
      ventCharges: 2,
      dashCooldown: 0.75,
      dashCost: 24,
      spawn: { x: 600, y: 360 },
      platforms: [
        { x: 600, y: 360, r: 92, safe: true, recharge: true, label: "CENTRAL RIG" },
        { x: 240, y: 185, r: 76, safe: true, recharge: false, label: "NW KILN" },
        { x: 960, y: 185, r: 76, safe: true, recharge: false, label: "NE KILN" },
        { x: 240, y: 535, r: 76, safe: true, recharge: false, label: "SW KILN" },
        { x: 960, y: 535, r: 76, safe: true, recharge: false, label: "SE KILN" },
        { x: 600, y: 165, r: 52, safe: true, recharge: true, label: "RECHARGE N" },
        { x: 600, y: 555, r: 52, safe: true, recharge: true, label: "RECHARGE S" }
      ],
      pyrometers: [
        { id: "P1", x: 600, y: 360, initial: [0, 1], label: "ECLIPSE RIG" }
      ],
      kilns: [
        { id: "K1", name: "UMBRA NW", x: 240, y: 185, target: [2, 1], startTemp: 16, heatRate: 0.85, pyrometerId: "P1" },
        { id: "K2", name: "CORONA NE", x: 960, y: 185, target: [0, 2], startTemp: 15, heatRate: 0.85, pyrometerId: "P1" },
        { id: "K3", name: "ABYSS SW", x: 240, y: 535, target: [1, 0], startTemp: 18, heatRate: 0.88, pyrometerId: "P1" },
        { id: "K4", name: "AURORA SE", x: 960, y: 535, target: [2, 0], startTemp: 15, heatRate: 0.88, pyrometerId: "P1" }
      ],
      eddies: [
        { id: "E1", x: 410, y: 245, radius: 44, ampX: 75, ampY: 55, speed: 1.55, phase: 0, push: 310 },
        { id: "E2", x: 790, y: 245, radius: 44, ampX: 75, ampY: 55, speed: 1.55, phase: 2.1, push: 310 },
        { id: "E3", x: 410, y: 475, radius: 44, ampX: 75, ampY: 55, speed: 1.55, phase: 3.4, push: 310 },
        { id: "E4", x: 790, y: 475, radius: 44, ampX: 75, ampY: 55, speed: 1.55, phase: 5.0, push: 310 }
      ],
      hazards: [
        { id: "H1", x: 390, y: 360, orbitRadius: 56, beamLength: 52, speed: 1.35, angle: 0 },
        { id: "H2", x: 810, y: 360, orbitRadius: 56, beamLength: 52, speed: -1.35, angle: 1.5 }
      ],
      features: {
        energySurge: false,
        eclipseDarkness: true,
        eclipseRoutes: true,
        eclipseInterval: 15,
        bossPhases: false
      }
    },
    {
      id: 5,
      title: "HALCYON ASCENSION",
      difficulty: "Expert · Final Boss",
      theme: "ascension",
      objective: "Master all 4 Ascension phases: sync the Master Pyrometer, 4 kilns, surges, and final core!",
      hasTutorial: false,
      availableColors: 3,
      timeLimit: 185,
      parTime: 115,
      ventCharges: 3,
      dashCooldown: 0.7,
      dashCost: 22,
      spawn: { x: 600, y: 475 },
      platforms: [
        { x: 600, y: 360, r: 102, safe: true, recharge: true, label: "MASTER PYROMETER" },
        { x: 225, y: 185, r: 74, safe: true, recharge: false, label: "ZENITH NW" },
        { x: 975, y: 185, r: 74, safe: true, recharge: false, label: "ZENITH NE" },
        { x: 225, y: 535, r: 74, safe: true, recharge: false, label: "ZENITH SW" },
        { x: 975, y: 535, r: 74, safe: true, recharge: false, label: "ZENITH SE" },
        { x: 375, y: 360, r: 50, safe: true, recharge: true, label: "DYNO W" },
        { x: 825, y: 360, r: 50, safe: true, recharge: true, label: "DYNO E" }
      ],
      pyrometers: [
        { id: "P1", x: 600, y: 360, initial: [0, 0], label: "MASTER RIG", masterTarget: [2, 1] }
      ],
      kilns: [
        { id: "K1", name: "SOLAR NW", x: 225, y: 185, target: [0, 2], startTemp: 12, heatRate: 0.72, pyrometerId: "P1", sequenceOrder: 1 },
        { id: "K2", name: "ASTRAL NE", x: 975, y: 185, target: [1, 2], startTemp: 12, heatRate: 0.72, pyrometerId: "P1", sequenceOrder: 2 },
        { id: "K3", name: "TIDAL SW", x: 225, y: 535, target: [2, 0], startTemp: 14, heatRate: 0.75, pyrometerId: "P1", sequenceOrder: 3 },
        { id: "K4", name: "HALCYON SE", x: 975, y: 535, target: [1, 0], startTemp: 14, heatRate: 0.75, pyrometerId: "P1", sequenceOrder: 4 }
      ],
      eddies: [
        { id: "E1", x: 405, y: 235, radius: 44, ampX: 65, ampY: 60, speed: 1.55, phase: 0.2, push: 320 },
        { id: "E2", x: 795, y: 235, radius: 44, ampX: 65, ampY: 60, speed: 1.55, phase: 2.0, push: 320 },
        { id: "E3", x: 405, y: 485, radius: 44, ampX: 65, ampY: 60, speed: 1.55, phase: 3.6, push: 320 },
        { id: "E4", x: 795, y: 485, radius: 44, ampX: 65, ampY: 60, speed: 1.55, phase: 5.1, push: 320 }
      ],
      hazards: [
        { id: "H1", x: 600, y: 175, orbitRadius: 58, beamLength: 50, speed: 1.35, angle: 0 },
        { id: "H2", x: 600, y: 545, orbitRadius: 58, beamLength: 50, speed: -1.35, angle: 2.1 }
      ],
      features: {
        energySurge: true,
        surgeInterval: 17,
        eclipseDarkness: true,
        eclipseRoutes: true,
        eclipseInterval: 16,
        bossPhases: true
      }
    }
  ];

  const STORAGE_KEY = "halcyon_pyrometer_save_v2";

  const LevelManager = {
    FILAMENTS: FILAMENTS,
    LEVELS: LEVELS,

    loadProgress: function () {
      const defaults = {
        unlockedLevel: 1,
        stars: {},
        bestScores: {},
        bestTimes: {},
        settings: {
          muted: false,
          musicVol: 0.7,
          sfxVol: 0.85,
          reducedMotion: false,
          touchMode: "auto"
        },
        savedRun: null
      };
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Math.min(5, Number(parsed.unlockedLevel) || 1)),
          stars: parsed.stars && typeof parsed.stars === "object" ? parsed.stars : {},
          bestScores: parsed.bestScores && typeof parsed.bestScores === "object" ? parsed.bestScores : {},
          bestTimes: parsed.bestTimes && typeof parsed.bestTimes === "object" ? parsed.bestTimes : {},
          settings: Object.assign({}, defaults.settings, parsed.settings || {}),
          savedRun: parsed.savedRun && typeof parsed.savedRun === "object" ? parsed.savedRun : null
        };
      } catch (err) {
        return defaults;
      }
    },

    saveProgress: function (data) {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (err) {
        // Ignore storage quota or private-mode restrictions gracefully
      }
    }
  };

  global.HalcyonLevels = LevelManager;
})(window);
