(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function renderBackground(ctx, state) {
    const w = CFG.CANVAS_WIDTH;
    const h = CFG.CANVAS_HEIGHT;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#051124");
    grad.addColorStop(0.5, "#071c36");
    grad.addColorStop(1, "#041020");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle hex/tidepool grid & moonlit caustic rings
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
    ctx.lineWidth = 1;
    const t = state.elapsed * 0.6;
    for (let x = 40; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, CFG.PLAYFIELD_TOP);
      ctx.lineTo(x, CFG.PLAYFIELD_BOTTOM);
      ctx.stroke();
    }
    for (let y = CFG.PLAYFIELD_TOP + 24; y < CFG.PLAYFIELD_BOTTOM; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Moonlit shimmer caustics
    for (let i = 0; i < 6; i++) {
      const cx = (w * (i + 0.5)) / 6 + Math.sin(t + i) * 18;
      const cy = 140 + ((i * 113) % 340) + Math.cos(t * 0.8 + i) * 12;
      const rad = 55 + Math.sin(t + i * 1.4) * 12;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      rg.addColorStop(0, "rgba(56, 189, 248, 0.07)");
      rg.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Playfield shoreline rim
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      CFG.PLAYFIELD_PADDING,
      CFG.PLAYFIELD_TOP + 6,
      w - CFG.PLAYFIELD_PADDING * 2,
      CFG.PLAYFIELD_BOTTOM - CFG.PLAYFIELD_TOP - 12
    );

    // Basalt cove barriers
    const barriers = state.barriers || [];
    for (let i = 0; i < barriers.length; i++) {
      const b = barriers[i];
      ctx.fillStyle = "#16253b";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fillRect(b.x + 4, b.y + 4, Math.max(4, b.w - 8), 4);
    }

    ctx.restore();
  }

  HalcyonGame.BackgroundRenderer = {
    render: renderBackground
  };
})(window);
