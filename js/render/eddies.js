(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  function renderEddy(ctx, eddy, tideProgress) {
    const r = eddy.currentRadius || eddy.radius;

    ctx.save();
    ctx.translate(eddy.x, eddy.y);

    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, r);
    grad.addColorStop(0, "rgba(129, 140, 248, 0.42)");
    grad.addColorStop(0.6, "rgba(56, 189, 248, 0.22)");
    grad.addColorStop(1, "rgba(14, 165, 233, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Swirl spiral arcs
    ctx.rotate(eddy.spinAngle);
    ctx.strokeStyle = tideProgress > 0.72
      ? "rgba(244, 114, 182, 0.72)"
      : "rgba(125, 211, 252, 0.65)";
    ctx.lineWidth = 2;

    for (let arm = 0; arm < 3; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(r * 0.22, 0, r * 0.45, 0, Math.PI * 1.15);
      ctx.stroke();
      ctx.restore();
    }

    // Outer receding-tide danger ring
    ctx.strokeStyle = eddy.blocksRoute
      ? "rgba(167, 139, 250, 0.48)"
      : "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function renderAllEddies(ctx, state) {
    for (let i = 0; i < state.eddies.length; i++) {
      renderEddy(ctx, state.eddies[i], state.tideProgress);
    }
  }

  HalcyonGame.EddyRenderer = {
    renderAll: renderAllEddies
  };
})(window);
