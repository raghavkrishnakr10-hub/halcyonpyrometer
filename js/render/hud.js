(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function drawGaugeBar(ctx, x, y, w, h, ratio, fill, label, pctText) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.stroke();

    const clamped = Math.max(0, Math.min(1, ratio));
    if (clamped > 0) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, (w - 4) * clamped, h - 4, 3);
      ctx.fill();
    }

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + 6, y + h / 2);

    ctx.textAlign = "right";
    ctx.fillText(pctText, x + w - 6, y + h / 2);
  }

  function renderHud(ctx, state, levelDef) {
    const w = CFG.CANVAS_WIDTH;
    const h = CFG.CANVAS_HEIGHT;

    ctx.save();

    // Top HUD bar background
    ctx.fillStyle = "rgba(6, 15, 31, 0.88)";
    ctx.fillRect(0, 0, w, CFG.PLAYFIELD_TOP);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, CFG.PLAYFIELD_TOP);
    ctx.lineTo(w, CFG.PLAYFIELD_TOP);
    ctx.stroke();

    // Dual-Battery Gauge (Cell A + Cell B)
    const bat = state.battery;
    const cellAColor = bat.cellA > 35 ? "#38bdf8" : "#f59e0b";
    const cellBColor = bat.overheated ? "#ef4444" : bat.cellB > 35 ? "#10b981" : "#f59e0b";

    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(bat.overheated ? "DUAL BATTERY (RECHARGING...)" : "DUAL-BATTERY GAUGE", 18, 12);

    drawGaugeBar(ctx, 18, 22, 130, 22, bat.cellA / 100, cellAColor, "CELL A", `${Math.round(bat.cellA)}%`);
    drawGaugeBar(ctx, 156, 22, 130, 22, bat.cellB / 100, cellBColor, "CELL B", `${Math.round(bat.cellB)}%`);

    // Moon-Tide Eddy Gauge (Center)
    if (levelDef.hasMoonTide) {
      const remain = Math.max(0, state.tideDuration - state.elapsed);
      const tideColor = state.tideProgress > 0.75 ? "#ef4444" : "#818cf8";
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.fillText("MOON-TIDE EDDY ROUTE CLOSURE", 340, 12);
      drawGaugeBar(
        ctx,
        340,
        22,
        280,
        22,
        1 - state.tideProgress,
        tideColor,
        "ROUTE OPEN",
        `${remain.toFixed(1)}s`
      );
    } else {
      ctx.fillStyle = "#34d399";
      ctx.font = "700 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SHELTERED COVE · NO ACTIVE MOON-TIDE EDDIES", 480, 28);
    }

    // Score & Level Tag (Right)
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(levelDef.tag, w - 18, 14);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 14px Segoe UI, sans-serif";
    ctx.fillText(`SCORE ${state.totalScore + state.levelScore}`, w - 18, 34);

    // Bottom HUD bar (Kiln statuses + contextual action hint)
    ctx.fillStyle = "rgba(6, 15, 31, 0.9)";
    ctx.fillRect(0, CFG.PLAYFIELD_BOTTOM, w, h - CFG.PLAYFIELD_BOTTOM);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.beginPath();
    ctx.moveTo(0, CFG.PLAYFIELD_BOTTOM);
    ctx.lineTo(w, CFG.PLAYFIELD_BOTTOM);
    ctx.stroke();

    const kilnCount = state.pyrometers.length;
    const chipWidth = 112;
    const startX = 16;
    for (let i = 0; i < kilnCount; i++) {
      const rig = state.pyrometers[i];
      const cx = startX + i * (chipWidth + 8);
      const cy = CFG.PLAYFIELD_BOTTOM + 10;
      const color = rig.stabilized
        ? "#10b981"
        : rig.coreTemp >= CFG.CORE_WARNING_TEMP
          ? "#ef4444"
          : "#f59e0b";

      drawGaugeBar(
        ctx,
        cx,
        cy,
        chipWidth,
        24,
        rig.stabilized ? 1 : rig.coreTemp / 100,
        color,
        rig.id,
        rig.stabilized ? "LOCK" : `${Math.round(rig.coreTemp)}%`
      );
    }

    // Contextual prompt on bottom right
    let prompt = "Move: WASD/Click · Dash: Shift/Space";
    if (state.nearestNode) {
      prompt = "[E / Q] or Click Node to Match Color · [F] Vent Core";
    } else if (state.nearestPyrometer && !state.nearestPyrometer.stabilized) {
      prompt = "Approach Filament Node · Hold [F] to Vent Fragile Core";
    } else if (state.player && state.player.atBuoy) {
      prompt = "Dynamo Buoy Connected — Rapid Dual-Battery Recharge!";
    }

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 12px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(prompt, w - 16, CFG.PLAYFIELD_BOTTOM + 22);

    // Level intro banner
    if (state.statusBannerTimer > 0 && state.statusBanner) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.beginPath();
      ctx.roundRect(w / 2 - 265, CFG.PLAYFIELD_TOP + 12, 530, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.statusBanner, w / 2, CFG.PLAYFIELD_TOP + 28);
    }

    ctx.restore();
  }

  HalcyonGame.HudRenderer = {
    render: renderHud
  };
})(window);
