(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  function computeNodePositions(rigX, rigY, count, radius) {
    const nodes = [];
    const orbit = radius || 34;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / count;
      nodes.push({
        offsetX: Math.cos(angle) * orbit,
        offsetY: Math.sin(angle) * orbit
      });
    }
    return nodes;
  }

  function createPyrometer(def) {
    const count = def.targets.length;
    const offsets = computeNodePositions(def.x, def.y, count, def.nodeOrbit || 34);

    const nodes = def.targets.map((targetColorIndex, idx) => ({
      index: idx,
      x: def.x + offsets[idx].offsetX,
      y: def.y + offsets[idx].offsetY,
      radius: 13,
      colorIndex: def.initial[idx],
      targetColorIndex: targetColorIndex,
      pulse: idx * 0.8
    }));

    return {
      id: def.id,
      name: def.name,
      x: def.x,
      y: def.y,
      kilnRadius: def.kilnRadius || 64,
      coreRadius: 20,
      coreTemp: def.startTemp || 18,
      heatRate: def.heatRate || 3.4,
      surgeAmp: def.surgeAmp || 0,
      surgeFreq: def.surgeFreq || 0,
      stabilized: false,
      stabilizedFlash: 0,
      nodes: nodes
    };
  }

  function isPyrometerMatched(rig) {
    return rig.nodes.every((node) => node.colorIndex === node.targetColorIndex);
  }

  HalcyonGame.PyrometerEntity = {
    create: createPyrometer,
    isMatched: isPyrometerMatched
  };
})(window);
