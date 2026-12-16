(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  function createEddy(def) {
    return {
      id: def.id,
      baseX: def.x,
      baseY: def.y,
      x: def.x,
      y: def.y,
      radius: def.radius || 46,
      maxRadius: def.maxRadius || (def.radius || 46) + 18,
      moveAmpX: def.moveAmpX || 0,
      moveAmpY: def.moveAmpY || 0,
      moveSpeed: def.moveSpeed || 1.1,
      phase: def.phase || 0,
      spinAngle: 0,
      pullStrength: def.pullStrength || 135,
      blocksRoute: Boolean(def.blocksRoute)
    };
  }

  function updateEddies(eddies, dt, elapsed, tideProgress) {
    for (let i = 0; i < eddies.length; i++) {
      const eddy = eddies[i];
      eddy.spinAngle += dt * (2.4 + tideProgress * 1.8);
      eddy.x = eddy.baseX + Math.sin(elapsed * eddy.moveSpeed + eddy.phase) * eddy.moveAmpX;
      eddy.y = eddy.baseY + Math.cos(elapsed * eddy.moveSpeed * 0.85 + eddy.phase) * eddy.moveAmpY;
      eddy.currentRadius = eddy.radius + (eddy.maxRadius - eddy.radius) * Math.min(1, tideProgress);
    }
  }

  HalcyonGame.EddyEntity = {
    create: createEddy,
    updateAll: updateEddies
  };
})(window);
