(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  function renderBuoys(ctx, buoys, atBuoy) {
    for (let i = 0; i < buoys.length; i++) {
      const b = buoys[i];
      const pulse = 0.5 + 0.5 * Math.sin(b.chargePulse);

      ctx.save();
      ctx.fillStyle = `rgba(16, 185, 129, ${0.12 + pulse * 0.12})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 6 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = atBuoy ? "#6ee7b7" : "rgba(52, 211, 153, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#064e3b";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#34d399";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CHG", b.x, b.y);
      ctx.restore();
    }
  }

  function renderPlayer(ctx, state) {
    const p = state.player;
    if (!p) return;

    const mouse = HalcyonGame.Input.mouse;
    if (mouse.targetActive) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(mouse.targetX, mouse.targetY, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Interaction tether to nearest filament node
    if (state.nearestNode) {
      const node = state.nearestNode.node;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(node.x, node.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    // High-speed dash wake aura
    if (state.battery.isDashing) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      ctx.beginPath();
      ctx.ellipse(-8, 0, p.radius + 10, p.radius + 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Skimmer hull
    ctx.fillStyle = state.battery.isDashing ? "#38bdf8" : "#0ea5e9";
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.radius + 3, 0);
    ctx.lineTo(-p.radius + 2, -p.radius * 0.78);
    ctx.lineTo(-p.radius * 0.55, 0);
    ctx.lineTo(-p.radius + 2, p.radius * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Canopy core
    ctx.fillStyle = p.venting ? "#34d399" : "#f8fafc";
    ctx.beginPath();
    ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  HalcyonGame.EntityRenderer = {
    renderBuoys: renderBuoys,
    renderPlayer: renderPlayer
  };
})(window);
