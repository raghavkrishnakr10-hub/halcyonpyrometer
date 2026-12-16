(function (global) {
  "use strict";

  const { WORLD_W, WORLD_H } = global.HalcyonEntities;
  const FILAMENTS = global.HalcyonLevels.FILAMENTS;

  const THEME_COLORS = {
    cove: { top: "#071329", mid: "#0C2747", bot: "#07152D", neb1: "rgba(120,71,255,0.22)", neb2: "rgba(92,255,214,0.18)" },
    moontide: { top: "#070D26", mid: "#0E1E4A", bot: "#07112B", neb1: "rgba(66,232,255,0.2)", neb2: "rgba(120,71,255,0.18)" },
    nebula: { top: "#120726", mid: "#2A0F4D", bot: "#100824", neb1: "rgba(255,85,119,0.22)", neb2: "rgba(255,201,107,0.15)" },
    eclipse: { top: "#050612", mid: "#150A29", bot: "#060814", neb1: "rgba(255,85,119,0.2)", neb2: "rgba(120,71,255,0.2)" },
    ascension: { top: "#090B24", mid: "#1A194D", bot: "#0A102E", neb1: "rgba(255,201,107,0.2)", neb2: "rgba(66,232,255,0.22)" }
  };

  class CosmicRenderer {
    constructor() {
      this.stars = Array.from({ length: 130 }, () => ({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 0.6 + Math.random() * 1.9,
        depth: 0.2 + Math.random() * 0.8,
        twinkle: Math.random() * Math.PI * 2
      }));
      this.dust = Array.from({ length: 42 }, () => ({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: (Math.random() - 0.5) * 14,
        vy: -4 - Math.random() * 10,
        r: 1 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2
      }));
      this.asteroids = Array.from({ length: 6 }, (_, i) => ({
        x: (i * 230) % WORLD_W,
        y: 95 + ((i * 117) % 520),
        vx: 8 + (i % 3) * 4,
        r: 10 + (i % 4) * 5,
        rot: i * 0.9
      }));
    }

    updateAmbient(dt, reducedMotion) {
      if (reducedMotion) return;
      for (const d of this.dust) {
        d.x = (d.x + d.vx * dt + WORLD_W) % WORLD_W;
        d.y = (d.y + d.vy * dt + WORLD_H) % WORLD_H;
        d.phase += dt * 2;
      }
      for (const a of this.asteroids) {
        a.x += a.vx * dt;
        a.rot += dt * 0.4;
        if (a.x - a.r > WORLD_W) a.x = -a.r;
      }
    }

    render(ctx, state) {
      const lvl = state.levelDef;
      const theme = lvl ? lvl.theme : "cove";
      const pal = THEME_COLORS[theme] || THEME_COLORS.cove;

      ctx.save();
      if (state.shake > 0 && !state.reducedMotion) {
        const mag = state.shake * 8;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      this.drawBackground(ctx, pal, theme, state);
      if (state.screen === "menu" || !lvl) {
        this.drawMenuShowcase(ctx, state);
        ctx.restore();
        return;
      }

      this.drawPlatforms(ctx, lvl.platforms, state);
      this.drawEnergyRoutes(ctx, state);
      this.drawBeams(ctx, state.particles.beams);
      this.drawHazards(ctx, state.hazards, state);
      this.drawEddies(ctx, state.eddies, state);
      this.drawKilns(ctx, state.kilns, state);
      this.drawPyrometers(ctx, state.pyrometers, state);
      this.drawParticles(ctx, state.particles.items);
      this.drawPlayer(ctx, state.player, state);

      // Eclipse darkness veil (Level 4/5) without hiding HUD or core warning markers
      if (state.eclipseDarknessAlpha > 0.02) {
        this.drawEclipseVeil(ctx, state);
      }

      // Level 1 Tutorial Callout or Constellation Win Overlay
      if (state.constellationAnim > 0) {
        this.drawConstellationWin(ctx, state);
      }

      ctx.restore();
    }

    drawBackground(ctx, pal, theme, state) {
      const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      grad.addColorStop(0, pal.top);
      grad.addColorStop(0.55, pal.mid);
      grad.addColorStop(1, pal.bot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      const px = state.player ? (state.player.x - WORLD_W / 2) * 0.03 : 0;
      const py = state.player ? (state.player.y - WORLD_H / 2) * 0.03 : 0;
      const t = state.globalTime;

      // Nebula clouds
      for (let i = 0; i < 3; i++) {
        const cx = 240 + i * 360 - px * 0.6 + Math.sin(t * 0.15 + i) * 20;
        const cy = 190 + (i % 2) * 240 - py * 0.6;
        const rg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 280);
        rg.addColorStop(0, i % 2 === 0 ? pal.neb1 : pal.neb2);
        rg.addColorStop(1, "rgba(7, 11, 31, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, cy, 280, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax stars
      for (const s of this.stars) {
        const sx = (s.x - px * s.depth + WORLD_W) % WORLD_W;
        const sy = (s.y - py * s.depth + WORLD_H) % WORLD_H;
        const alpha = 0.4 + 0.55 * Math.sin(t * 1.8 + s.twinkle);
        ctx.fillStyle = `rgba(234, 246, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Theme-specific celestial landmarks
      this.drawThemeLandmark(ctx, theme, t, px, py);

      // Slow-moving distant asteroids
      ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
      for (const a of this.asteroids) {
        ctx.save();
        ctx.translate(a.x - px * 0.4, a.y - py * 0.4);
        ctx.rotate(a.rot);
        ctx.beginPath();
        ctx.moveTo(-a.r, -a.r * 0.4);
        ctx.lineTo(0, -a.r);
        ctx.lineTo(a.r * 0.9, -a.r * 0.2);
        ctx.lineTo(a.r * 0.6, a.r * 0.8);
        ctx.lineTo(-a.r * 0.7, a.r * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Celestial ocean ripples along bottom horizon
      ctx.strokeStyle = "rgba(66, 232, 255, 0.08)";
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 4; row++) {
        const baseY = 580 + row * 34;
        ctx.beginPath();
        for (let x = 0; x <= WORLD_W; x += 40) {
          const wy = baseY + Math.sin(x * 0.015 + t * 1.4 + row) * 6;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }

      // Luminous dust motes
      for (const d of this.dust) {
        const alpha = 0.25 + 0.4 * Math.sin(d.phase);
        ctx.fillStyle = `rgba(92, 255, 214, ${alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawThemeLandmark(ctx, theme, t, px, py) {
      ctx.save();
      if (theme === "cove") {
        // Distant moon + floating teal cove islands
        const g = ctx.createRadialGradient(980 - px, 130 - py, 8, 980 - px, 130 - py, 75);
        g.addColorStop(0, "rgba(92, 255, 214, 0.42)");
        g.addColorStop(1, "rgba(92, 255, 214, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(980 - px, 130 - py, 75, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme === "moontide") {
        // Giant silver moon
        ctx.fillStyle = "rgba(234, 246, 255, 0.14)";
        ctx.beginPath();
        ctx.arc(990 - px, 145 - py, 64, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme === "nebula") {
        // Floating crystal silhouettes
        ctx.fillStyle = "rgba(255, 201, 107, 0.12)";
        [150, 1060].forEach((cx, idx) => {
          ctx.beginPath();
          ctx.moveTo(cx, 120 + idx * 30);
          ctx.lineTo(cx + 22, 165 + idx * 30);
          ctx.lineTo(cx, 215 + idx * 30);
          ctx.lineTo(cx - 22, 165 + idx * 30);
          ctx.closePath();
          ctx.fill();
        });
      } else if (theme === "eclipse") {
        // Eclipsed star corona + planetary ring
        const ex = 600 - px * 0.5;
        const ey = 140 - py * 0.5;
        const corona = ctx.createRadialGradient(ex, ey, 34, ex, ey, 110);
        corona.addColorStop(0, "rgba(255, 85, 119, 0.5)");
        corona.addColorStop(0.5, "rgba(255, 201, 107, 0.18)");
        corona.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(ex, ey, 110, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#050612";
        ctx.beginPath();
        ctx.arc(ex, ey, 38, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme === "ascension") {
        // Giant ringed planet + radiant sun + aurora ribbons
        const sx = 600 - px * 0.4;
        const sy = 360 - py * 0.4;
        const sun = ctx.createRadialGradient(sx, sy, 18, sx, sy, 230);
        sun.addColorStop(0, "rgba(255, 201, 107, 0.25)");
        sun.addColorStop(0.5, "rgba(66, 232, 255, 0.1)");
        sun.addColorStop(1, "rgba(7, 11, 31, 0)");
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(sx, sy, 230, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(92, 255, 214, 0.18)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.ellipse(220, 120, 150, 28, -0.25, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(120, 71, 255, ${0.14 + 0.06 * Math.sin(t)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 270, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawMenuShowcase(ctx, state) {
      const t = state.globalTime;
      const cx = WORLD_W / 2;
      const cy = WORLD_H / 2;
      ctx.save();
      ctx.strokeStyle = "rgba(66, 232, 255, 0.2)";
      ctx.lineWidth = 2;
      [190, 260, 340].forEach((r, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (idx % 2 === 0 ? 0.18 : -0.14));
        ctx.setLineDash([12, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    }

    drawPlatforms(ctx, platforms, state) {
      for (const plat of platforms) {
        ctx.save();
        const rg = ctx.createRadialGradient(plat.x, plat.y, plat.r * 0.2, plat.x, plat.y, plat.r + 16);
        rg.addColorStop(0, plat.recharge ? "rgba(92, 255, 214, 0.18)" : "rgba(66, 232, 255, 0.12)");
        rg.addColorStop(1, "rgba(7, 11, 31, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(plat.x, plat.y, plat.r + 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(16, 26, 61, 0.72)";
        ctx.strokeStyle = plat.recharge ? "rgba(92, 255, 214, 0.52)" : "rgba(66, 232, 255, 0.36)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plat.x, plat.y, plat.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (plat.recharge) {
          ctx.strokeStyle = "rgba(92, 255, 214, 0.25)";
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.arc(plat.x, plat.y, plat.r - 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = "rgba(234, 246, 255, 0.55)";
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(plat.label, plat.x, plat.y + plat.r - 12);
        ctx.restore();
      }
    }

    drawEnergyRoutes(ctx, state) {
      const pyro = state.pyrometers[0];
      if (!pyro) return;
      for (const kiln of state.kilns) {
        ctx.save();
        const isSelected = state.selectedKilnId === kiln.id;
        if (kiln.routeDisabled) {
          ctx.strokeStyle = "rgba(255, 85, 119, 0.45)";
          ctx.setLineDash([6, 10]);
          ctx.lineWidth = 2;
        } else if (kiln.stabilized) {
          ctx.strokeStyle = "rgba(92, 255, 214, 0.55)";
          ctx.lineWidth = 3;
        } else {
          ctx.strokeStyle = isSelected ? "rgba(66, 232, 255, 0.65)" : "rgba(120, 71, 255, 0.28)";
          ctx.setLineDash([8, 8]);
          ctx.lineDashOffset = -state.globalTime * 28;
          ctx.lineWidth = isSelected ? 2.8 : 1.6;
        }
        ctx.beginPath();
        ctx.moveTo(pyro.x, pyro.y);
        ctx.lineTo(kiln.x, kiln.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawBeams(ctx, beams) {
      for (const b of beams) {
        const alpha = Math.max(0, b.life / b.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.success ? 7 : 4;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawHazards(ctx, hazards, state) {
      for (const h of hazards) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.angle);
        ctx.strokeStyle = "rgba(255, 85, 119, 0.65)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-h.beamLength, 0);
        ctx.lineTo(h.beamLength, 0);
        ctx.stroke();

        ctx.fillStyle = "#FF5577";
        ctx.beginPath();
        ctx.arc(-h.beamLength, 0, 7, 0, Math.PI * 2);
        ctx.arc(h.beamLength, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawEddies(ctx, eddies, state) {
      for (const eddy of eddies) {
        ctx.save();
        // Route-crossing warning arrow when eddy approaches player
        if (eddy.warningAlpha > 0.08) {
          ctx.strokeStyle = `rgba(255, 201, 107, ${eddy.warningAlpha * 0.7})`;
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(eddy.x, eddy.y);
          ctx.lineTo(eddy.x + eddy.dirX * 85, eddy.y + eddy.dirY * 85);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.translate(eddy.x, eddy.y);
        const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, eddy.radius);
        rg.addColorStop(0, "rgba(120, 71, 255, 0.55)");
        rg.addColorStop(0.65, "rgba(66, 232, 255, 0.24)");
        rg.addColorStop(1, "rgba(66, 232, 255, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, eddy.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(eddy.spin);
        ctx.strokeStyle = "rgba(66, 232, 255, 0.72)";
        ctx.lineWidth = 2;
        for (let arm = 0; arm < 3; arm++) {
          ctx.save();
          ctx.rotate((arm * Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.arc(eddy.radius * 0.22, 0, eddy.radius * 0.48, 0, Math.PI * 1.15);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    drawPyrometers(ctx, pyrometers, state) {
      for (const pyro of pyrometers) {
        ctx.save();
        // Animated rotating rig housing
        ctx.save();
        ctx.translate(pyro.x, pyro.y);
        ctx.rotate(state.globalTime * 0.6);
        ctx.strokeStyle = "rgba(66, 232, 255, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Filament arc connecting the two nodes
        const c0 = FILAMENTS[pyro.nodes[0].colorIndex].hex;
        const c1 = FILAMENTS[pyro.nodes[1].colorIndex].hex;
        const fGrad = ctx.createLinearGradient(pyro.nodes[0].x, pyro.nodes[0].y, pyro.nodes[1].x, pyro.nodes[1].y);
        fGrad.addColorStop(0, c0);
        fGrad.addColorStop(1, c1);
        ctx.strokeStyle = fGrad;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pyro.nodes[0].x, pyro.nodes[0].y);
        ctx.lineTo(pyro.nodes[1].x, pyro.nodes[1].y);
        ctx.stroke();

        // Central core hub
        ctx.fillStyle = "#0B1430";
        ctx.strokeStyle = "#42E8FF";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pyro.x, pyro.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Energy nodes
        for (const node of pyro.nodes) {
          const f = FILAMENTS[node.colorIndex];
          const isSel = pyro.selectedNodeIndex === node.index;
          if (isSel) {
            ctx.strokeStyle = "#EAF6FF";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = f.hex;
          ctx.shadowColor = f.hex;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.fillStyle = "#070B1F";
          ctx.font = "900 13px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(f.icon, node.x, node.y + 1);
        }

        // Boss Phase 1 Master Sync requirement badge
        if (pyro.masterTarget && !pyro.masterSynced) {
          const t0 = FILAMENTS[pyro.masterTarget[0]];
          const t1 = FILAMENTS[pyro.masterTarget[1]];
          ctx.fillStyle = "rgba(7, 11, 31, 0.88)";
          ctx.strokeStyle = "#FFC96B";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(pyro.x - 62, pyro.y - 78, 124, 24, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#FFC96B";
          ctx.font = "800 11px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`SYNC: ${t0.icon} ${t0.name} + ${t1.icon}`, pyro.x, pyro.y - 66);
        }

        ctx.restore();
      }
    }

    drawKilns(ctx, kilns, state) {
      for (const kiln of kilns) {
        const tempRatio = Math.min(1, kiln.core.temp / 100);
        const isSelected = state.selectedKilnId === kiln.id;
        const isCrit = !kiln.stabilized && kiln.core.temp >= 75;

        ctx.save();
        // Outer halo
        ctx.strokeStyle = kiln.stabilized
          ? "#5CFFD6"
          : isCrit
            ? "#FF5577"
            : isSelected
              ? "#42E8FF"
              : "rgba(255, 201, 107, 0.45)";
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.beginPath();
        ctx.arc(kiln.x, kiln.y, kiln.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Core temperature ring
        ctx.strokeStyle = kiln.stabilized ? "#5CFFD6" : isCrit ? "#FF5577" : "#FFC96B";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(kiln.x, kiln.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * tempRatio);
        ctx.stroke();

        // Stellar core orb
        const orbColor = kiln.stabilized ? "#42E8FF" : isCrit ? "#FF5577" : "#FFC96B";
        ctx.fillStyle = orbColor;
        ctx.shadowColor = orbColor;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(kiln.x, kiln.y, 16 + Math.sin(kiln.pulse) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = "#070B1F";
        ctx.font = "800 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(kiln.stabilized ? "OK" : `${Math.round(kiln.core.temp)}%`, kiln.x, kiln.y);

        // Target color pair pills above kiln
        const f0 = FILAMENTS[kiln.target[0]];
        const f1 = FILAMENTS[kiln.target[1]];
        ctx.fillStyle = "rgba(7, 11, 31, 0.85)";
        ctx.strokeStyle = kiln.surgeReversed ? "#FF5577" : "rgba(66, 232, 255, 0.4)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(kiln.x - 42, kiln.y - 72, 84, 22, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = f0.hex;
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.fillText(`${f0.icon}`, kiln.x - 16, kiln.y - 61);
        ctx.fillStyle = "#EAF6FF";
        ctx.fillText("+", kiln.x, kiln.y - 61);
        ctx.fillStyle = f1.hex;
        ctx.fillText(`${f1.icon}`, kiln.x + 16, kiln.y - 61);

        if (kiln.routeDisabled) {
          ctx.fillStyle = "#FF5577";
          ctx.font = "800 10px Segoe UI, sans-serif";
          ctx.fillText("ROUTE ECLIPSED", kiln.x, kiln.y + 62);
        }
        ctx.restore();
      }
    }

    drawParticles(ctx, items) {
      for (const p of items) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawPlayer(ctx, player, state) {
      if (!player) return;
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);

      if (player.invulnTimer > 0 && Math.floor(state.globalTime * 16) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      // Dash halo
      if (player.dashTimer > 0) {
        ctx.fillStyle = "rgba(66, 232, 255, 0.35)";
        ctx.beginPath();
        ctx.ellipse(-6, 0, player.radius + 12, player.radius + 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Skimmer vessel
      ctx.fillStyle = "#42E8FF";
      ctx.strokeStyle = "#EAF6FF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(player.radius + 4, 0);
      ctx.lineTo(-player.radius + 2, -player.radius * 0.8);
      ctx.lineTo(-player.radius * 0.5, 0);
      ctx.lineTo(-player.radius + 2, player.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#070B1F";
      ctx.beginPath();
      ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawEclipseVeil(ctx, state) {
      const p = state.player;
      ctx.save();
      const rg = ctx.createRadialGradient(p.x, p.y, 95, p.x, p.y, 430);
      rg.addColorStop(0, "rgba(5, 6, 18, 0)");
      rg.addColorStop(1, `rgba(5, 6, 18, ${state.eclipseDarknessAlpha})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    }

    drawConstellationWin(ctx, state) {
      const progress = Math.min(1, state.constellationAnim);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 201, 107, ${progress * 0.85})`;
      ctx.lineWidth = 2.5;
      const pts = state.kilns.map((k) => ({ x: k.x, y: k.y }));
      if (state.pyrometers[0]) pts.unshift({ x: state.pyrometers[0].x, y: state.pyrometers[0].y });
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      for (const pt of pts) {
        ctx.fillStyle = "#FFC96B";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6 * progress, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  global.HalcyonRenderer = CosmicRenderer;
})(window);
