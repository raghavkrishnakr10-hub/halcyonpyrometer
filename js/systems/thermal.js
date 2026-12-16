(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function updateKilnThermal(rig, dt, elapsed) {
    if (rig.stabilized) {
      rig.coreTemp = Math.max(12, rig.coreTemp - 18 * dt);
      if (rig.stabilizedFlash > 0) {
        rig.stabilizedFlash = Math.max(0, rig.stabilizedFlash - dt);
      }
      return false;
    }

    const mismatchCount = rig.nodes.reduce((acc, n) => (
      acc + (n.colorIndex !== n.targetColorIndex ? 1 : 0)
    ), 0);

    const surgeMultiplier = rig.surgeAmp > 0
      ? 1 + rig.surgeAmp * Math.max(0, Math.sin(elapsed * rig.surgeFreq))
      : 1;

    const mismatchFactor = 0.65 + (mismatchCount / rig.nodes.length) * 0.75;
    rig.coreTemp += rig.heatRate * mismatchFactor * surgeMultiplier * dt;

    if (rig.coreTemp >= CFG.CORE_MELTDOWN_TEMP) {
      rig.coreTemp = CFG.CORE_MELTDOWN_TEMP;
      return true;
    }
    return false;
  }

  function updateAllThermal(pyrometers, dt, elapsed) {
    for (let i = 0; i < pyrometers.length; i++) {
      const melted = updateKilnThermal(pyrometers[i], dt, elapsed);
      if (melted) {
        return pyrometers[i];
      }
    }
    return null;
  }

  function ventKiln(rig, player, dt) {
    if (!rig || rig.stabilized) return false;
    const dist = Math.hypot(player.x - rig.x, player.y - rig.y);
    if (dist <= rig.kilnRadius + 36) {
      rig.coreTemp = Math.max(8, rig.coreTemp - CFG.VENT_COOL_RATE * dt);
      return true;
    }
    return false;
  }

  HalcyonGame.ThermalSystem = {
    updateAll: updateAllThermal,
    ventKiln: ventKiln
  };
})(window);
