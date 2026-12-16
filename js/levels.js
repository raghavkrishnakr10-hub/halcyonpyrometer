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
    }
  ];
})(window);
