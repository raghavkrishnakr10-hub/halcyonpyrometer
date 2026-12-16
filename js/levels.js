(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  HalcyonGame.LEVELS = [
    {
      id: 1,
      name: "Sheltered Cove",
      tag: "LEVEL 1 · INTRO CALIBRATION",
      subtitle: "Match filament colors inside each two-node pyrometer before cores overheat.",
      hasMoonTide: false,
      tideDuration: 180,
      paletteSize: 3,
      spawn: { x: 480, y: 470 },
      barriers: [
        { x: 430, y: 270, w: 100, h: 28 }
      ],
      buoys: [
        { id: "B1", x: 480, y: 170, radius: 28 }
      ],
      pyrometers: [
        {
          id: "K1",
          name: "West Tide Kiln",
          x: 245,
          y: 285,
          kilnRadius: 68,
          startTemp: 18,
          heatRate: 2.0,
          initial: [1, 2],
          targets: [0, 1]
        },
        {
          id: "K2",
          name: "East Tide Kiln",
          x: 715,
          y: 285,
          kilnRadius: 68,
          startTemp: 22,
          heatRate: 2.1,
          initial: [2, 0],
          targets: [1, 2]
        }
      ],
      eddies: []
    },
    {
      id: 2,
      name: "Moon-Tide Crossing",
      tag: "LEVEL 2 · EDDY FINALE",
      subtitle: "Dash past receding moon-tide eddies before they seal the kiln routes.",
      hasMoonTide: true,
      tideDuration: 72,
      paletteSize: 4,
      spawn: { x: 480, y: 490 },
      barriers: [
        { x: 300, y: 245, w: 34, h: 120 },
        { x: 626, y: 245, w: 34, h: 120 }
      ],
      buoys: [
        { id: "B1", x: 480, y: 310, radius: 28 },
        { id: "B2", x: 140, y: 465, radius: 26 }
      ],
      pyrometers: [
        {
          id: "K1",
          name: "Basalt West Kiln",
          x: 165,
          y: 195,
          kilnRadius: 64,
          startTemp: 24,
          heatRate: 2.6,
          initial: [2, 0],
          targets: [0, 3]
        },
        {
          id: "K2",
          name: "Zenith Reef Kiln",
          x: 480,
          y: 155,
          kilnRadius: 66,
          startTemp: 20,
          heatRate: 2.5,
          initial: [1, 3, 0],
          targets: [3, 2, 1]
        },
        {
          id: "K3",
          name: "Basalt East Kiln",
          x: 795,
          y: 195,
          kilnRadius: 64,
          startTemp: 28,
          heatRate: 2.7,
          initial: [0, 1],
          targets: [2, 3]
        }
      ],
      eddies: [
        { id: "E1", x: 335, y: 185, radius: 44, maxRadius: 64, moveAmpX: 0, moveAmpY: 65, moveSpeed: 1.3, phase: 0.2, pullStrength: 145, blocksRoute: true },
        { id: "E2", x: 625, y: 185, radius: 44, maxRadius: 64, moveAmpX: 0, moveAmpY: 65, moveSpeed: 1.3, phase: 2.4, pullStrength: 145, blocksRoute: true },
        { id: "E3", x: 480, y: 395, radius: 42, maxRadius: 58, moveAmpX: 115, moveAmpY: 0, moveSpeed: 1.15, phase: 1.1, pullStrength: 130, blocksRoute: false }
      ]
    },
    {
      id: 3,
      name: "Eddy Confluence",
      tag: "LEVEL 3 · CHANNEL SURGE",
      subtitle: "Navigate counter-rotating moon-tide channels across three 3-node kilns.",
      hasMoonTide: true,
      tideDuration: 70,
      paletteSize: 4,
      spawn: { x: 110, y: 310 },
      barriers: [
        { x: 255, y: 120, w: 28, h: 145 },
        { x: 255, y: 350, w: 28, h: 145 },
        { x: 645, y: 185, w: 28, h: 245 }
      ],
      buoys: [
        { id: "B1", x: 455, y: 305, radius: 28 },
        { id: "B2", x: 825, y: 485, radius: 26 }
      ],
      pyrometers: [
        {
          id: "K1",
          name: "North Basin Kiln",
          x: 425,
          y: 145,
          kilnRadius: 64,
          startTemp: 24,
          heatRate: 2.75,
          initial: [0, 2, 1],
          targets: [3, 0, 2]
        },
        {
          id: "K2",
          name: "South Basin Kiln",
          x: 425,
          y: 465,
          kilnRadius: 64,
          startTemp: 26,
          heatRate: 2.75,
          initial: [3, 1, 2],
          targets: [1, 2, 0]
        },
        {
          id: "K3",
          name: "Outer Spire Kiln",
          x: 810,
          y: 250,
          kilnRadius: 66,
          startTemp: 20,
          heatRate: 2.9,
          initial: [2, 3, 0],
          targets: [0, 1, 3]
        }
      ],
      eddies: [
        { id: "E1", x: 268, y: 305, radius: 44, maxRadius: 64, moveAmpX: 70, moveAmpY: 0, moveSpeed: 1.4, phase: 0, pullStrength: 155, blocksRoute: true },
        { id: "E2", x: 560, y: 210, radius: 42, maxRadius: 62, moveAmpX: 55, moveAmpY: 50, moveSpeed: 1.5, phase: 1.5, pullStrength: 150, blocksRoute: true },
        { id: "E3", x: 660, y: 485, radius: 45, maxRadius: 65, moveAmpX: 75, moveAmpY: 0, moveSpeed: 1.35, phase: 3.1, pullStrength: 160, blocksRoute: true }
      ]
    },
    {
      id: 4,
      name: "Kiln Surge",
      tag: "LEVEL 4 · THERMAL ARCHIPELAGO",
      subtitle: "Vent surging fragile cores while dashing across four tidal islands.",
      hasMoonTide: true,
      tideDuration: 76,
      paletteSize: 4,
      spawn: { x: 480, y: 310 },
      barriers: [
        { x: 350, y: 270, w: 30, h: 80 },
        { x: 580, y: 270, w: 30, h: 80 }
      ],
      buoys: [
        { id: "B1", x: 480, y: 120, radius: 26 },
        { id: "B2", x: 480, y: 495, radius: 26 }
      ],
      pyrometers: [
        {
          id: "K1",
          name: "NW Surge Kiln",
          x: 185,
          y: 165,
          kilnRadius: 62,
          startTemp: 26,
          heatRate: 2.5,
          surgeAmp: 0.65,
          surgeFreq: 1.1,
          initial: [1, 0, 2],
          targets: [3, 2, 1]
        },
        {
          id: "K2",
          name: "NE Surge Kiln",
          x: 775,
          y: 165,
          kilnRadius: 62,
          startTemp: 22,
          heatRate: 2.5,
          surgeAmp: 0.65,
          surgeFreq: 1.1,
          initial: [0, 3, 1],
          targets: [2, 1, 0]
        },
        {
          id: "K3",
          name: "SW Surge Kiln",
          x: 185,
          y: 455,
          kilnRadius: 62,
          startTemp: 24,
          heatRate: 2.5,
          surgeAmp: 0.65,
          surgeFreq: 1.3,
          initial: [2, 1, 3],
          targets: [0, 3, 2]
        },
        {
          id: "K4",
          name: "SE Surge Kiln",
          x: 775,
          y: 455,
          kilnRadius: 62,
          startTemp: 28,
          heatRate: 2.6,
          surgeAmp: 0.65,
          surgeFreq: 1.3,
          initial: [3, 2, 0],
          targets: [1, 0, 3]
        }
      ],
      eddies: [
        { id: "E1", x: 315, y: 175, radius: 42, maxRadius: 60, moveAmpX: 65, moveAmpY: 35, moveSpeed: 1.45, phase: 0.4, pullStrength: 165, blocksRoute: true },
        { id: "E2", x: 645, y: 175, radius: 42, maxRadius: 60, moveAmpX: 65, moveAmpY: 35, moveSpeed: 1.45, phase: 2.1, pullStrength: 165, blocksRoute: true },
        { id: "E3", x: 315, y: 445, radius: 42, maxRadius: 60, moveAmpX: 65, moveAmpY: 35, moveSpeed: 1.45, phase: 3.6, pullStrength: 165, blocksRoute: true },
        { id: "E4", x: 645, y: 445, radius: 42, maxRadius: 60, moveAmpX: 65, moveAmpY: 35, moveSpeed: 1.45, phase: 5.0, pullStrength: 165, blocksRoute: true }
      ]
    },
    {
      id: 5,
      name: "Halcyon Zenith",
      tag: "LEVEL 5 · MASTER PROTOCOL",
      subtitle: "Regulate all five kiln zones including the 4-node Zenith Core before tide lock.",
      hasMoonTide: true,
      tideDuration: 84,
      paletteSize: 4,
      spawn: { x: 480, y: 505 },
      barriers: [
        { x: 255, y: 245, w: 26, h: 120 },
        { x: 679, y: 245, w: 26, h: 120 }
      ],
      buoys: [
        { id: "B1", x: 335, y: 310, radius: 26 },
        { id: "B2", x: 625, y: 310, radius: 26 }
      ],
      pyrometers: [
        {
          id: "K1",
          name: "Zenith Core",
          x: 480,
          y: 280,
          kilnRadius: 72,
          nodeOrbit: 38,
          startTemp: 24,
          heatRate: 2.35,
          surgeAmp: 0.55,
          surgeFreq: 1.0,
          initial: [1, 3, 0, 2],
          targets: [3, 0, 2, 1]
        },
        {
          id: "K2",
          name: "West Rim Kiln",
          x: 135,
          y: 165,
          kilnRadius: 58,
          startTemp: 20,
          heatRate: 2.25,
          surgeAmp: 0.4,
          surgeFreq: 1.2,
          initial: [0, 2, 1],
          targets: [2, 1, 3]
        },
        {
          id: "K3",
          name: "East Rim Kiln",
          x: 825,
          y: 165,
          kilnRadius: 58,
          startTemp: 22,
          heatRate: 2.25,
          surgeAmp: 0.4,
          surgeFreq: 1.2,
          initial: [3, 1, 0],
          targets: [1, 3, 2]
        },
        {
          id: "K4",
          name: "SW Reef Kiln",
          x: 135,
          y: 455,
          kilnRadius: 58,
          startTemp: 25,
          heatRate: 2.3,
          initial: [2, 0],
          targets: [0, 3]
        },
        {
          id: "K5",
          name: "SE Reef Kiln",
          x: 825,
          y: 455,
          kilnRadius: 58,
          startTemp: 25,
          heatRate: 2.3,
          initial: [1, 3],
          targets: [3, 2]
        }
      ],
      eddies: [
        { id: "E1", x: 325, y: 175, radius: 42, maxRadius: 62, moveAmpX: 45, moveAmpY: 45, moveSpeed: 1.55, phase: 0.2, pullStrength: 170, blocksRoute: true },
        { id: "E2", x: 635, y: 175, radius: 42, maxRadius: 62, moveAmpX: 45, moveAmpY: 45, moveSpeed: 1.55, phase: 1.9, pullStrength: 170, blocksRoute: true },
        { id: "E3", x: 250, y: 465, radius: 40, maxRadius: 58, moveAmpX: 60, moveAmpY: 0, moveSpeed: 1.4, phase: 3.4, pullStrength: 160, blocksRoute: true },
        { id: "E4", x: 710, y: 465, radius: 40, maxRadius: 58, moveAmpX: 60, moveAmpY: 0, moveSpeed: 1.4, phase: 4.8, pullStrength: 160, blocksRoute: true }
      ]
    }
  ];
})(window);
