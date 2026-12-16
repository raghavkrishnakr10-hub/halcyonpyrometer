(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function createPlayer(x, y) {
    return {
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      radius: CFG.PLAYER_RADIUS,
      angle: 0,
      dashTrailTimer: 0,
      inEddy: false,
      atBuoy: false,
      venting: false
    };
  }

  function updatePlayer(player, dt, axis, mouse, canDash, wantDash) {
    let dirX = axis.x;
    let dirY = axis.y;

    if (dirX === 0 && dirY === 0 && mouse.targetActive) {
      const dx = mouse.targetX - player.x;
      const dy = mouse.targetY - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        dirX = dx / dist;
        dirY = dy / dist;
      } else {
        mouse.targetActive = false;
      }
    }

    const activeDash = Boolean(wantDash && canDash && (dirX !== 0 || dirY !== 0));
    const speed = CFG.PLAYER_SPEED * (activeDash ? CFG.DASH_MULTIPLIER : 1);

    const targetVx = dirX * speed;
    const targetVy = dirY * speed;
    const blend = Math.min(1, CFG.PLAYER_ACCEL * dt);

    player.vx += (targetVx - player.vx) * blend;
    player.vy += (targetVy - player.vy) * blend;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if (Math.hypot(player.vx, player.vy) > 12) {
      player.angle = Math.atan2(player.vy, player.vx);
    }

    const minX = CFG.PLAYFIELD_PADDING + player.radius;
    const maxX = CFG.CANVAS_WIDTH - CFG.PLAYFIELD_PADDING - player.radius;
    const minY = CFG.PLAYFIELD_TOP + player.radius + 8;
    const maxY = CFG.PLAYFIELD_BOTTOM - player.radius - 8;

    if (player.x < minX) { player.x = minX; player.vx = 0; }
    if (player.x > maxX) { player.x = maxX; player.vx = 0; }
    if (player.y < minY) { player.y = minY; player.vy = 0; }
    if (player.y > maxY) { player.y = maxY; player.vy = 0; }

    return activeDash;
  }

  HalcyonGame.PlayerEntity = {
    create: createPlayer,
    update: updatePlayer
  };
})(window);
