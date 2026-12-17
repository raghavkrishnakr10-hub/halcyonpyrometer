(function (global) {
  "use strict";

  const { WORLD_W, WORLD_H } = global.HalcyonEntities;
  const FILAMENTS = global.HalcyonLevels.FILAMENTS;

  const THEME_COLORS = {
    cove: { top: "#06142C", mid: "#0C2B4E", bot: "#071630", neb1: "rgba(120,71,255,0.24)", neb2: "rgba(66,232,255,0.20)", mist: "rgba(92,255,214,0.12)" },
    moontide: { top: "#060D26", mid: "#0F2254", bot: "#071230", neb1: "rgba(66,232,255,0.22)", neb2: "rgba(138,92,255,0.22)", mist: "rgba(180,225,255,0.10)" },
    nebula: { top: "#13072B", mid: "#2E1054", bot: "#110828", neb1: "rgba(217,70,239,0.22)", neb2: "rgba(255,201,107,0.17)", mist: "rgba(168,85,247,0.12)" },
    eclipse: { top: "#04050F", mid: "#170929", bot: "#070716", neb1: "rgba(255,85,119,0.22)", neb2: "rgba(66,232,255,0.16)", mist: "rgba(255,85,119,0.09)" },
    ascension: { top: "#080A24", mid: "#1B1952", bot: "#0A1132", neb1: "rgba(255,201,107,0.22)", neb2: "rgba(66,232,255,0.24)", mist: "rgba(192,132,252,0.12)" }
  };

  class CosmicRenderer {
    constructor() {
      this.stars = Array.from({ length: 145 }, () => ({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 0.6 + Math.random() * 2.0,
        depth: 0.2 + Math.random() * 0.8,
        twinkle: Math.random() * Math.PI * 2
      }));
      this.dust = Array.from({ length: 48 }, () => ({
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
        vx: 7 + (i % 3) * 4,
        r: 9 + (i % 4) * 4,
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
        a.rot += dt * 0.38;
        if (a.x - a.r > WORLD_W) a.x = -a.r;
      }
    }

    render(ctx, state) {
      const lvl = state.levelDef;
      const theme = lvl ? lvl.theme : "ascension";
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

      this.drawTideChannels(ctx, state);
      this.drawPlatforms(ctx, state.platforms, state);
      this.drawEnergyRoutes(ctx, state);
      this.drawBeams(ctx, state.particles.beams);
      this.drawRings(ctx, state.particles.rings);
      this.drawHazards(ctx, state.hazards, state);
      this.drawEddies(ctx, state.eddies, state);
      this.drawKilns(ctx, state.kilns, state);
      this.drawPyrometers(ctx, state.pyrometers, state);
      this.drawParticles(ctx, state.particles.items);
      this.drawPlayer(ctx, state.player, state);

      if (state.eclipseDarknessAlpha > 0.02) {
        this.drawEclipseVeil(ctx, state);
      }

      if (lvl.hasTutorial && state.screen === "playing") {
        this.drawTutorialBanner(ctx, state);
      }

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

      const px = state.player ? (state.player.x - WORLD_W / 2) * 0.03 : Math.sin(state.globalTime * 0.2) * 12;
      const py = state.player ? (state.player.y - WORLD_H / 2) * 0.03 : Math.cos(state.globalTime * 0.16) * 8;
      const t = state.globalTime;

      // Purple & magenta nebula clouds + cosmic mist
      for (let i = 0; i < 4; i++) {
        const cx = 180 + i * 290 - px * 0.6 + Math.sin(t * 0.14 + i) * 22;
        const cy = 175 + (i % 2) * 260 - py * 0.6;
        const rad = 250 + (i % 2) * 55;
        const rg = ctx.createRadialGradient(cx, cy, 18, cx, cy, rad);
        rg.addColorStop(0, i % 3 === 0 ? pal.neb1 : i % 3 === 1 ? pal.neb2 : pal.mist);
        rg.addColorStop(1, "rgba(7, 11, 31, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax stars
      for (const s of this.stars) {
        const sx = (s.x - px * s.depth + WORLD_W) % WORLD_W;
        const sy = (s.y - py * s.depth + WORLD_H) % WORLD_H;
        const alpha = 0.38 + 0.55 * Math.sin(t * 1.8 + s.twinkle);
        ctx.fillStyle = `rgba(234, 246, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Aurora ribbons
      this.drawAurora(ctx, theme, t);

      // Theme-specific celestial landmarks & floating crystal islands
      this.drawThemeLandmark(ctx, theme, t, px, py);

      // Slow-moving distant asteroids / crystal shards
      ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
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

      // Celestial ocean ripples across the tidepool floor
      ctx.strokeStyle = theme === "eclipse" ? "rgba(255, 85, 119, 0.08)" : "rgba(66, 232, 255, 0.09)";
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 5; row++) {
        const baseY = 530 + row * 38;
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
        ctx.fillStyle = theme === "nebula"
          ? `rgba(255, 201, 107, ${alpha})`
          : `rgba(92, 255, 214, ${alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawAurora(ctx, theme, t) {
      ctx.save();
      const c1 = theme === "eclipse"
        ? "rgba(66, 232, 255, 0.14)"
        : theme === "nebula"
          ? "rgba(217, 70, 239, 0.12)"
          : "rgba(92, 255, 214, 0.12)";
      const c2 = theme === "ascension"
        ? "rgba(255, 201, 107, 0.11)"
        : "rgba(120, 71, 255, 0.11)";

      for (let band = 0; band < 2; band++) {
        const g = ctx.createLinearGradient(0, 60 + band * 45, WORLD_W, 180 + band * 45);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.3, band === 0 ? c1 : c2);
        g.addColorStop(0.7, band === 0 ? c2 : c1);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 22;
        ctx.beginPath();
        for (let x = 0; x <= WORLD_W; x += 60) {
          const y = 95 + band * 42 + Math.sin(x * 0.006 + t * 0.5 + band * 1.4) * 26;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    drawFloatingCrystalIsland(ctx, x, y, scale, tint, t) {
      ctx.save();
      const bob = Math.sin(t * 1.1 + x * 0.01) * 4;
      ctx.translate(x, y + bob);
      ctx.scale(scale, scale);

      // Rock base
      ctx.fillStyle = "rgba(14, 24, 58, 0.72)";
      ctx.strokeStyle = "rgba(66, 232, 255, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(42, 0);
      ctx.lineTo(22, 22);
      ctx.lineTo(-18, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing crystal spires
      const spires = [[-16, 0, 11, -34], [2, 0, 14, -48], [20, 0, 10, -28]];
      for (const [sx, sy, w, h] of spires) {
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.5, sy);
        ctx.lineTo(sx, sy + h);
        ctx.lineTo(sx + w * 0.5, sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawRingedPlanet(ctx, x, y, r, bodyColor, ringColor) {
      ctx.save();
      ctx.translate(x, y);
      // Back ring
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.1, r * 0.45, -0.24, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Planet sphere
      const pg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
      pg.addColorStop(0, bodyColor);
      pg.addColorStop(1, "rgba(7, 11, 31, 0.95)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Front ring
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.1, r * 0.45, -0.24, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    drawThemeLandmark(ctx, theme, t, px, py) {
      ctx.save();
      if (theme === "cove") {
        // Distant luminous moon + sheltered turquoise tidepool islands
        const g = ctx.createRadialGradient(990 - px, 130 - py, 8, 990 - px, 130 - py, 82);
        g.addColorStop(0, "rgba(92, 255, 214, 0.42)");
        g.addColorStop(1, "rgba(92, 255, 214, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(990 - px, 130 - py, 82, 0, Math.PI * 2);
        ctx.fill();

        this.drawRingedPlanet(ctx, 185 - px * 0.5, 135 - py * 0.5, 34, "rgba(66,232,255,0.45)", "rgba(120,71,255,0.28)");
        this.drawFloatingCrystalIsland(ctx, 130 - px * 0.3, 600, 0.9, "rgba(66, 232, 255, 0.35)", t);
        this.drawFloatingCrystalIsland(ctx, 1055 - px * 0.3, 595, 1.05, "rgba(92, 255, 214, 0.32)", t + 1.5);
      } else if (theme === "moontide") {
        // Giant silver moon + glowing crescent moon + crystal buoys
        const mg = ctx.createRadialGradient(980 - px, 145 - py, 16, 980 - px, 145 - py, 110);
        mg.addColorStop(0, "rgba(234, 246, 255, 0.34)");
        mg.addColorStop(0.6, "rgba(66, 232, 255, 0.14)");
        mg.addColorStop(1, "rgba(7, 11, 31, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(980 - px, 145 - py, 110, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(234, 246, 255, 0.22)";
        ctx.beginPath();
        ctx.arc(980 - px, 145 - py, 58, 0, Math.PI * 2);
        ctx.fill();

        this.drawFloatingCrystalIsland(ctx, 150 - px * 0.3, 140, 0.85, "rgba(165, 216, 255, 0.34)", t);
        this.drawFloatingCrystalIsland(ctx, 1060 - px * 0.3, 610, 0.95, "rgba(66, 232, 255, 0.32)", t + 2);
      } else if (theme === "nebula") {
        // Golden machinery conduits & floating amethyst/gold crystal monoliths
        this.drawRingedPlanet(ctx, 1010 - px * 0.4, 130 - py * 0.4, 40, "rgba(255, 201, 107, 0.45)", "rgba(217, 70, 239, 0.3)");
        this.drawFloatingCrystalIsland(ctx, 135 - px * 0.3, 145, 0.95, "rgba(255, 201, 107, 0.34)", t);
        this.drawFloatingCrystalIsland(ctx, 1065 - px * 0.3, 585, 1.0, "rgba(192, 132, 252, 0.34)", t + 1);
      } else if (theme === "eclipse") {
        // Giant eclipsed star corona + crimson space cracks
        const ex = 600 - px * 0.5;
        const ey = 145 - py * 0.5;
        const corona = ctx.createRadialGradient(ex, ey, 34, ex, ey, 128);
        corona.addColorStop(0, "rgba(255, 85, 119, 0.55)");
        corona.addColorStop(0.5, "rgba(255, 201, 107, 0.2)");
        corona.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(ex, ey, 128, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#04050F";
        ctx.beginPath();
        ctx.arc(ex, ey, 40, 0, Math.PI * 2);
        ctx.fill();

        // Crimson energy fissures
        ctx.strokeStyle = "rgba(255, 85, 119, 0.16)";
        ctx.lineWidth = 2;
        [150, 1040].forEach((fx) => {
          ctx.beginPath();
          ctx.moveTo(fx, 110);
          ctx.lineTo(fx - 18, 170);
          ctx.lineTo(fx + 14, 225);
          ctx.lineTo(fx - 8, 285);
          ctx.stroke();
        });
      } else if (theme === "ascension") {
        // Radiant central Halcyon star + giant ringed planet + crystal sanctuaries
        const sx = 600 - px * 0.4;
        const sy = 360 - py * 0.4;
        const sun = ctx.createRadialGradient(sx, sy, 18, sx, sy, 250);
        sun.addColorStop(0, "rgba(255, 201, 107, 0.28)");
        sun.addColorStop(0.45, "rgba(66, 232, 255, 0.12)");
        sun.addColorStop(1, "rgba(7, 11, 31, 0)");
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(sx, sy, 250, 0, Math.PI * 2);
        ctx.fill();

        this.drawRingedPlanet(ctx, 205 - px * 0.45, 125 - py * 0.45, 42, "rgba(66, 232, 255, 0.55)", "rgba(255, 201, 107, 0.34)");
        this.drawRingedPlanet(ctx, 1015 - px * 0.45, 595 - py * 0.45, 32, "rgba(168, 85, 247, 0.48)", "rgba(92, 255, 214, 0.3)");

        ctx.strokeStyle = `rgba(120, 71, 255, ${0.15 + 0.07 * Math.sin(t)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 278, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawMenuShowcase(ctx, state) {
      const t = state.globalTime;
      const cx = WORLD_W / 2;
      const cy = WORLD_H / 2;
      ctx.save();

      // Orbiting celestial rings
      [205, 285, 365].forEach((r, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (idx % 2 === 0 ? 0.16 : -0.12));
        ctx.strokeStyle = idx === 1 ? "rgba(120, 71, 255, 0.24)" : "rgba(66, 232, 255, 0.22)";
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 18]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Three orbiting filament satellites around the menu card
      FILAMENTS.forEach((f, idx) => {
        const angle = t * 0.45 + (idx * Math.PI * 2) / 3;
        const ox = cx + Math.cos(angle) * 335;
        const oy = cy + Math.sin(angle) * 235;
        ctx.fillStyle = f.hex;
        ctx.shadowColor = f.hex;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(ox, oy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      ctx.restore();
    }

    drawTideChannels(ctx, state) {
      const platforms = state.platforms;
      if (!platforms || platforms.length < 2) return;
      ctx.save();
      ctx.strokeStyle = "rgba(66, 232, 255, 0.08)";
      ctx.lineWidth = 26;
      ctx.lineCap = "round";
      const hub = platforms[1] || platforms[0];
      for (let i = 0; i < platforms.length; i++) {
        if (platforms[i] === hub) continue;
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y);
        ctx.lineTo(platforms[i].x, platforms[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawPlatforms(ctx, platforms, state) {
      for (const plat of platforms) {
        ctx.save();
        // Moving ferry track guide
        if (plat.isMoving) {
          ctx.strokeStyle = "rgba(92, 255, 214, 0.25)";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(plat.baseX - plat.moveAmpX, plat.baseY - plat.moveAmpY);
          ctx.lineTo(plat.baseX + plat.moveAmpX, plat.baseY + plat.moveAmpY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const rg = ctx.createRadialGradient(plat.x, plat.y, plat.r * 0.2, plat.x, plat.y, plat.r + 18);
        rg.addColorStop(0, plat.recharge ? "rgba(92, 255, 214, 0.2)" : "rgba(66, 232, 255, 0.13)");
        rg.addColorStop(1, "rgba(7, 11, 31, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(plat.x, plat.y, plat.r + 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = plat.isMoving ? "rgba(22, 42, 82, 0.78)" : "rgba(16, 26, 61, 0.74)";
        ctx.strokeStyle = plat.recharge ? "rgba(92, 255, 214, 0.58)" : "rgba(66, 232, 255, 0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plat.x, plat.y, plat.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (plat.recharge) {
          const pulse = 0.22 + 0.14 * Math.sin(state.globalTime * 3.5);
          ctx.strokeStyle = `rgba(92, 255, 214, ${pulse})`;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.arc(plat.x, plat.y, plat.r - 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = plat.recharge ? "rgba(92, 255, 214, 0.78)" : "rgba(234, 246, 255, 0.58)";
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(plat.recharge ? `${plat.label} ⚡` : plat.label, plat.x, plat.y + plat.r - 12);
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
          ctx.strokeStyle = "rgba(255, 85, 119, 0.55)";
          ctx.setLineDash([6, 10]);
          ctx.lineWidth = 2.5;
        } else if (kiln.stabilized) {
          ctx.strokeStyle = "rgba(92, 255, 214, 0.58)";
          ctx.lineWidth = 3;
        } else {
          ctx.strokeStyle = isSelected ? "rgba(66, 232, 255, 0.72)" : "rgba(120, 71, 255, 0.32)";
          ctx.setLineDash([8, 8]);
          ctx.lineDashOffset = -state.globalTime * 28;
          ctx.lineWidth = isSelected ? 2.8 : 1.6;
        }
        ctx.beginPath();
        ctx.moveTo(pyro.x, pyro.y);
        ctx.lineTo(kiln.x, kiln.y);
        ctx.stroke();

        // Draw eclipse wave blockage barrier midpoint
        if (kiln.routeDisabled) {
          const mx = (pyro.x + kiln.x) / 2;
          const my = (pyro.y + kiln.y) / 2;
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(255, 85, 119, 0.25)";
          ctx.strokeStyle = "#FF5577";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(mx, my, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#EAF6FF";
          ctx.font = "900 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("✕", mx, my);
        }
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

    drawRings(ctx, rings) {
      for (const ring of rings) {
        const alpha = Math.max(0, ring.life / ring.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth;
        ctx.shadowColor = ring.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawHazards(ctx, hazards, state) {
      for (const h of hazards) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.angle);
        ctx.strokeStyle = "rgba(255, 85, 119, 0.72)";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#FF5577";
        ctx.shadowBlur = 10;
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
        // Route-crossing or proximity warning arc
        if (eddy.warningAlpha > 0.08) {
          ctx.strokeStyle = eddy.routeWarning
            ? `rgba(255, 85, 119, ${eddy.warningAlpha * 0.78})`
            : `rgba(255, 201, 107, ${eddy.warningAlpha * 0.7})`;
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(eddy.x, eddy.y);
          ctx.lineTo(eddy.x + eddy.dirX * 85, eddy.y + eddy.dirY * 85);
          ctx.stroke();
          ctx.setLineDash([]);

          if (eddy.routeWarning) {
            ctx.fillStyle = "rgba(255, 201, 107, 0.85)";
            ctx.font = "800 9px Segoe UI, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("⚠ EDDY", eddy.x, eddy.y - eddy.radius - 8);
          }
        }

        ctx.translate(eddy.x, eddy.y);
        const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, eddy.radius);
        rg.addColorStop(0, "rgba(120, 71, 255, 0.58)");
        rg.addColorStop(0.65, "rgba(66, 232, 255, 0.26)");
        rg.addColorStop(1, "rgba(66, 232, 255, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, eddy.radius, 0, Math.PI * 2);
        ctx.fill();

        // Swirling current particles
        for (const sp of eddy.swirlParticles) {
          const sx = Math.cos(sp.angle) * eddy.radius * sp.dist;
          const sy = Math.sin(sp.angle) * eddy.radius * sp.dist;
          ctx.fillStyle = "rgba(92, 255, 214, 0.75)";
          ctx.beginPath();
          ctx.arc(sx, sy, sp.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.rotate(eddy.spin);
        ctx.strokeStyle = "rgba(66, 232, 255, 0.75)";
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
      const p = state.player;
      for (const pyro of pyrometers) {
        const inRange = p ? Math.hypot(p.x - pyro.x, p.y - pyro.y) <= pyro.interactRadius : false;
        ctx.save();

        // Interaction range boundary
        ctx.strokeStyle = inRange ? "rgba(92, 255, 214, 0.38)" : "rgba(66, 232, 255, 0.14)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.arc(pyro.x, pyro.y, pyro.interactRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated rotating rig housing
        ctx.save();
        ctx.translate(pyro.x, pyro.y);
        ctx.rotate(state.globalTime * 0.6);
        ctx.strokeStyle = inRange ? "rgba(92, 255, 214, 0.7)" : "rgba(66, 232, 255, 0.45)";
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
        ctx.lineWidth = 4.5;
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
          if (isSel || node.flash > 0) {
            ctx.strokeStyle = node.flash > 0 ? "#FFFFFF" : "#EAF6FF";
            ctx.lineWidth = node.flash > 0 ? 3 : 2;
            ctx.beginPath();
            ctx.arc(node.x, node.y, node.radius + 6 + node.flash * 8, 0, Math.PI * 2);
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

          ctx.fillStyle = "rgba(234, 246, 255, 0.7)";
          ctx.font = "700 9px Segoe UI, sans-serif";
          ctx.fillText(`[${node.index + 1}]`, node.x, node.y + 28);
        }

        // Boss Phase 1 / Phase 4 Master Sync requirement badge
        if (pyro.masterTarget && !pyro.masterSynced) {
          const t0 = FILAMENTS[pyro.masterTarget[0]];
          const t1 = FILAMENTS[pyro.masterTarget[1]];
          ctx.fillStyle = "rgba(7, 11, 31, 0.9)";
          ctx.strokeStyle = "#FFC96B";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(pyro.x - 68, pyro.y - 82, 136, 24, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#FFC96B";
          ctx.font = "800 11px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`SYNC: ${t0.icon} ${t0.name} + ${t1.icon}`, pyro.x, pyro.y - 70);
        }

        ctx.restore();
      }
    }

    drawKilns(ctx, kilns, state) {
      const p = state.player;
      for (const kiln of kilns) {
        const tempRatio = Math.min(1, kiln.core.temp / 100);
        const isSelected = state.selectedKilnId === kiln.id;
        const isCrit = !kiln.stabilized && kiln.core.temp >= 75;
        const inRange = p ? Math.hypot(p.x - kiln.x, p.y - kiln.y) <= kiln.interactRadius : false;

        ctx.save();
        // Outer halo
        ctx.strokeStyle = kiln.stabilized
          ? "#5CFFD6"
          : isCrit
            ? "#FF5577"
            : kiln.surgeReversed
              ? "#FFC96B"
              : isSelected
                ? "#42E8FF"
                : "rgba(255, 201, 107, 0.45)";
        ctx.lineWidth = isSelected || inRange ? 3 : 2;
        ctx.beginPath();
        ctx.arc(kiln.x, kiln.y, kiln.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Surge reversal pulsing ring
        if (kiln.surgeReversed && !kiln.stabilized) {
          ctx.strokeStyle = `rgba(255, 85, 119, ${0.45 + 0.35 * Math.sin(state.globalTime * 8)})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(kiln.x, kiln.y, kiln.radius + 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Transparent protective chamber dome around stellar core
        ctx.fillStyle = "rgba(66, 232, 255, 0.08)";
        ctx.strokeStyle = kiln.stabilized ? "rgba(92, 255, 214, 0.65)" : "rgba(234, 246, 255, 0.32)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + state.globalTime * 0.25;
          const vx = kiln.x + Math.cos(a) * 32;
          const vy = kiln.y + Math.sin(a) * 32;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Core temperature ring
        ctx.strokeStyle = kiln.stabilized ? "#5CFFD6" : isCrit ? "#FF5577" : "#FFC96B";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(kiln.x, kiln.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * tempRatio);
        ctx.stroke();

        // Fragile stellar core orb inside protective chamber
        const orbColor = kiln.stabilized ? "#42E8FF" : isCrit ? "#FF5577" : "#FFC96B";
        ctx.fillStyle = orbColor;
        ctx.shadowColor = orbColor;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(kiln.x, kiln.y, 15 + Math.sin(kiln.pulse) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Glass specular highlight on protective chamber
        ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(kiln.x, kiln.y, 20, -2.3, -1.2);
        ctx.stroke();

        ctx.fillStyle = "#070B1F";
        ctx.font = "800 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(kiln.stabilized ? "OK" : `${Math.round(kiln.core.temp)}%`, kiln.x, kiln.y);

        // Target color pair pills above kiln
        const f0 = FILAMENTS[kiln.target[0]];
        const f1 = FILAMENTS[kiln.target[1]];
        ctx.fillStyle = "rgba(7, 11, 31, 0.88)";
        ctx.strokeStyle = kiln.surgeReversed ? "#FF5577" : isSelected ? "#42E8FF" : "rgba(66, 232, 255, 0.4)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(kiln.x - 46, kiln.y - 74, 92, 22, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = f0.hex;
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.fillText(`${f0.icon}`, kiln.x - 18, kiln.y - 63);
        ctx.fillStyle = "#EAF6FF";
        ctx.fillText("+", kiln.x, kiln.y - 63);
        ctx.fillStyle = f1.hex;
        ctx.fillText(`${f1.icon}`, kiln.x + 18, kiln.y - 63);

        // Sequence number badge in Level 5 Phase 2
        if (state.levelDef.features.bossPhases && state.bossPhase === 2 && kiln.sequenceOrder && !kiln.stabilized) {
          ctx.fillStyle = "#FFC96B";
          ctx.beginPath();
          ctx.arc(kiln.x - 46, kiln.y - 63, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#070B1F";
          ctx.font = "900 11px Segoe UI, sans-serif";
          ctx.fillText(String(kiln.sequenceOrder), kiln.x - 46, kiln.y - 62);
        }

        if (kiln.routeDisabled) {
          ctx.fillStyle = "#FF5577";
          ctx.font = "800 10px Segoe UI, sans-serif";
          ctx.fillText(`ROUTE ECLIPSED (${state.eclipseActiveTimer.toFixed(1)}s)`, kiln.x, kiln.y + 62);
        } else if (kiln.surgeReversed && !kiln.stabilized) {
          ctx.fillStyle = "#FFC96B";
          ctx.font = "800 10px Segoe UI, sans-serif";
          ctx.fillText(`SURGE REVERSAL (${state.surgeActiveTimer.toFixed(1)}s)`, kiln.x, kiln.y + 62);
        } else if (inRange && !kiln.stabilized) {
          ctx.fillStyle = "#5CFFD6";
          ctx.font = "800 10px Segoe UI, sans-serif";
          ctx.fillText("[E] TRANSFER", kiln.x, kiln.y + 62);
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

      if (player.dashTimer > 0) {
        ctx.fillStyle = "rgba(66, 232, 255, 0.38)";
        ctx.beginPath();
        ctx.ellipse(-6, 0, player.radius + 14, player.radius + 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Thruster glow
      ctx.fillStyle = "rgba(92, 255, 214, 0.55)";
      ctx.beginPath();
      ctx.arc(-player.radius * 0.75, 0, 5 + Math.sin(state.globalTime * 22) * 1.5, 0, Math.PI * 2);
      ctx.fill();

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
      const rg = ctx.createRadialGradient(p.x, p.y, 110, p.x, p.y, 440);
      rg.addColorStop(0, "rgba(5, 6, 18, 0)");
      rg.addColorStop(1, `rgba(5, 6, 18, ${state.eclipseDarknessAlpha})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    }

    drawTutorialBanner(ctx, state) {
      if (!state.contextMessage) return;
      ctx.save();
      ctx.fillStyle = "rgba(7, 11, 31, 0.82)";
      ctx.strokeStyle = "rgba(92, 255, 214, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(WORLD_W / 2 - 270, 96, 540, 36, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5CFFD6";
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.contextMessage, WORLD_W / 2, 114);
      ctx.restore();
    }

    drawConstellationWin(ctx, state) {
      const progress = Math.min(1, state.constellationAnim);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 201, 107, ${progress * 0.88})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = "#FFC96B";
      ctx.shadowBlur = 12;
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
        ctx.arc(pt.x, pt.y, 7 * progress, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  global.HalcyonRenderer = CosmicRenderer;
})(window);
