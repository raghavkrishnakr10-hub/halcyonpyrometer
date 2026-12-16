(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  function resolveCircleRect(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= circle.radius * circle.radius) return false;

    const dist = Math.sqrt(distSq);
    if (dist > 0.0001) {
      const overlap = circle.radius - dist;
      circle.x += (dx / dist) * overlap;
      circle.y += (dy / dist) * overlap;
    } else {
      circle.y = rect.y - circle.radius;
    }
    return true;
  }

  function resolveCircleCircle(a, bx, by, bRadius) {
    const dx = a.x - bx;
    const dy = a.y - by;
    const minDist = a.radius + bRadius;
    const dist = Math.hypot(dx, dy);
    if (dist < minDist && dist > 0.0001) {
      const overlap = minDist - dist;
      a.x += (dx / dist) * overlap;
      a.y += (dy / dist) * overlap;
      return true;
    }
    return false;
  }

  function resolveCollisions(state, dt, isDashing) {
    const player = state.player;
    const barriers = state.barriers || [];

    for (let i = 0; i < barriers.length; i++) {
      resolveCircleRect(player, barriers[i]);
    }

    for (let i = 0; i < state.pyrometers.length; i++) {
      const rig = state.pyrometers[i];
      resolveCircleCircle(player, rig.x, rig.y, rig.coreRadius);
    }

    let inEddy = false;
    for (let i = 0; i < state.eddies.length; i++) {
      const eddy = state.eddies[i];
      const rad = eddy.currentRadius || eddy.radius;
      const dx = eddy.x - player.x;
      const dy = eddy.y - player.y;
      const dist = Math.hypot(dx, dy);

      if (dist < rad + player.radius) {
        inEddy = true;
        const resist = isDashing ? 0.28 : 1.0;
        if (dist > 4) {
          const nx = dx / dist;
          const ny = dy / dist;
          // Tangential swirl + inward pull
          const tx = -ny;
          const ty = nx;
          const pull = eddy.pullStrength * resist * dt;
          player.x += (nx * 0.45 + tx * 0.85) * pull;
          player.y += (ny * 0.45 + ty * 0.85) * pull;
        }
      }
    }

    player.inEddy = inEddy;
    return inEddy;
  }

  HalcyonGame.CollisionSystem = {
    resolve: resolveCollisions
  };
})(window);
