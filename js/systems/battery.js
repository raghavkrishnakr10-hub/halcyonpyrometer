(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function totalCharge(battery) {
    return battery.cellA + battery.cellB;
  }

  function canDash(battery) {
    if (battery.overheated) {
      return battery.cellB >= 30;
    }
    return totalCharge(battery) > CFG.DASH_MIN_THRESHOLD;
  }

  function drainBattery(battery, amount) {
    let remaining = amount;
    if (battery.cellA > 0) {
      const takeA = Math.min(battery.cellA, remaining);
      battery.cellA -= takeA;
      remaining -= takeA;
    }
    if (remaining > 0 && battery.cellB > 0) {
      const takeB = Math.min(battery.cellB, remaining);
      battery.cellB -= takeB;
    }
    if (totalCharge(battery) <= 1) {
      battery.overheated = true;
    }
  }

  function chargeBattery(battery, amount) {
    let remaining = amount;
    if (battery.cellB < CFG.BATTERY_CELL_MAX) {
      const addB = Math.min(CFG.BATTERY_CELL_MAX - battery.cellB, remaining);
      battery.cellB += addB;
      remaining -= addB;
    }
    if (remaining > 0 && battery.cellA < CFG.BATTERY_CELL_MAX) {
      const addA = Math.min(CFG.BATTERY_CELL_MAX - battery.cellA, remaining);
      battery.cellA += addA;
    }
    if (battery.overheated && battery.cellB >= 35) {
      battery.overheated = false;
    }
  }

  function updateBattery(battery, dt, isDashing, atBuoy, inEddy) {
    battery.isDashing = isDashing;

    if (isDashing) {
      drainBattery(battery, CFG.DASH_DRAIN_PER_SEC * dt);
    } else if (atBuoy) {
      chargeBattery(battery, CFG.BUOY_RECHARGE_PER_SEC * dt);
    } else if (!inEddy) {
      chargeBattery(battery, CFG.PASSIVE_RECHARGE_PER_SEC * dt);
    }

    if (inEddy) {
      drainBattery(battery, CFG.EDDY_BATTERY_DRAIN_PER_SEC * dt);
    }
  }

  HalcyonGame.BatterySystem = {
    totalCharge: totalCharge,
    canDash: canDash,
    drain: drainBattery,
    charge: chargeBattery,
    update: updateBattery
  };
})(window);
