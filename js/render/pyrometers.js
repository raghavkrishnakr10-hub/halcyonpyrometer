(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function renderPyrometerRig(ctx, rig, state) {
    const tempRatio = Math.min(1, rig.coreTemp / CFG.CORE_MELTDOWN_TEMP);
    const isWarning = !rig.stabilized && rig.coreTemp >= CFG.CORE_WARNING_TEMP;
    const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 8);

    ctx.save();

    // Kiln thermal zone disk
    const zoneColor = rig.stabilized
      ? "rgba(16, 185, 129, 0.16)"
      : isWarning
        ? `rgba(239, 68, 68, ${0.15 + 0.12 * pulse})`
        : `rgba(245, 158, 11, ${0.08 + tempRatio * 0.12})`;

    ctx.fillStyle = zoneColor;
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, rig.kilnRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rig.stabilized
      ? "rgba(16, 185, 129, 0.65)"
      : isWarning
        ? "rgba(239, 68, 68, 0.8)"
        : "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = rig.stabilized ? 2.5 : 1.5;
    ctx.setLineDash(rig.stabilized ? [] : [6, 5]);
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, rig.kilnRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Connector spokes from core to filament nodes
    for (let i = 0; i < rig.nodes.length; i++) {
      const node = rig.nodes[i];
      const matched = node.colorIndex === node.targetColorIndex;
      ctx.strokeStyle = matched ? "rgba(16, 185, 129, 0.65)" : "rgba(148, 163, 184, 0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rig.x, rig.y);
      ctx.lineTo(node.x, node.y);
      ctx.stroke();
    }

    // Fragile Core pedestal + heat arc
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, rig.coreRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, rig.coreRadius + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rig.stabilized
      ? "#10b981"
      : tempRatio > 0.72
        ? "#ef4444"
        : "#f59e0b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(
      rig.x,
      rig.y,
      rig.coreRadius + 4,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * tempRatio
    );
    ctx.stroke();

    ctx.fillStyle = rig.stabilized ? "#34d399" : "#f8fafc";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(rig.stabilized ? "OK" : `${Math.round(rig.coreTemp)}%`, rig.x, rig.y);

    // Filament Nodes: outer ring = current color, inner dot = target color
    for (let i = 0; i < rig.nodes.length; i++) {
      const node = rig.nodes[i];
      const curr = CFG.FILAMENTS[node.colorIndex];
      const targ = CFG.FILAMENTS[node.targetColorIndex];
      const isTarget =
        state.nearestNode && state.nearestNode.node === node;

      if (isTarget) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = curr.hex;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#040b17";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Target color ring inside node
      ctx.fillStyle = "#091322";
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.56, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = targ.hex;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius * 0.36, 0, Math.PI * 2);
      ctx.fill();

      if (node.colorIndex === node.targetColorIndex) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius - 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Rig label + target sequence badge below kiln
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = "600 11px Segoe UI, sans-serif";
    ctx.fillText(rig.name, rig.x, rig.y + rig.kilnRadius + 14);

    ctx.restore();
  }

  function renderAllPyrometers(ctx, state) {
    for (let i = 0; i < state.pyrometers.length; i++) {
      renderPyrometerRig(ctx, state.pyrometers[i], state);
    }
  }

  HalcyonGame.PyrometerRenderer = {
    renderAll: renderAllPyrometers
  };
})(window);
