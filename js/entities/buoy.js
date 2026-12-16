(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  function createBuoy(def) {
    return {
      id: def.id,
      x: def.x,
      y: def.y,
      radius: def.radius || 28,
      chargePulse: Math.random() * Math.PI * 2,
      active: true
    };
  }

  function updateBuoy(buoy, dt, player) {
    buoy.chargePulse += dt * 3.2;
    const dist = Math.hypot(player.x - buoy.x, player.y - buoy.y);
    return dist <= buoy.radius + player.radius + 8;
  }

  HalcyonGame.BuoyEntity = {
    create: createBuoy,
    update: updateBuoy
  };
})(window);
