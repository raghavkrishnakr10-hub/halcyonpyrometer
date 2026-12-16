(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  function findNearestTarget(player, pyrometers) {
    let bestRig = null;
    let bestNode = null;
    let bestNodeDist = Infinity;
    let bestRigDist = Infinity;

    for (let i = 0; i < pyrometers.length; i++) {
      const rig = pyrometers[i];
      const rigDist = Math.hypot(player.x - rig.x, player.y - rig.y);
      if (rigDist < bestRigDist) {
        bestRigDist = rigDist;
        bestRig = rig;
      }

      if (rig.stabilized) continue;
      for (let j = 0; j < rig.nodes.length; j++) {
        const node = rig.nodes[j];
        const dist = Math.hypot(player.x - node.x, player.y - node.y);
        if (dist <= CFG.INTERACT_RANGE && dist < bestNodeDist) {
          bestNodeDist = dist;
          bestNode = { rig: rig, node: node };
        }
      }
    }

    return {
      nearestPyrometer: bestRigDist <= 110 ? bestRig : null,
      nearestNode: bestNode
    };
  }

  function findClickedNode(mouseX, mouseY, pyrometers) {
    for (let i = 0; i < pyrometers.length; i++) {
      const rig = pyrometers[i];
      if (rig.stabilized) continue;
      for (let j = 0; j < rig.nodes.length; j++) {
        const node = rig.nodes[j];
        if (Math.hypot(mouseX - node.x, mouseY - node.y) <= node.radius + 8) {
          return { rig: rig, node: node };
        }
      }
    }
    return null;
  }

  function cycleNodeColor(rig, node, step, paletteSize) {
    if (!rig || !node || rig.stabilized) return { changed: false, stabilizedNow: false };

    const count = paletteSize || CFG.FILAMENTS.length;
    node.colorIndex = (node.colorIndex + step + count) % count;

    const matched = HalcyonGame.PyrometerEntity.isMatched(rig);
    if (matched) {
      rig.stabilized = true;
      rig.stabilizedFlash = 1.2;
      return { changed: true, stabilizedNow: true };
    }
    return { changed: true, stabilizedNow: false };
  }

  HalcyonGame.MatchingSystem = {
    findNearestTarget: findNearestTarget,
    findClickedNode: findClickedNode,
    cycleNode: cycleNodeColor
  };
})(window);
