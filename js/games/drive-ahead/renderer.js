/**
 * Honeycat Arcade — Drive Ahead! Renderer
 * High-contrast vector arena, suspension/wheel cars, seesaw fulcrum,
 * animated water, spinning sawblades, fireball warnings, detached helmets.
 */
window.MiniArcadeDriveAheadModules =
    window.MiniArcadeDriveAheadModules || {};

window.MiniArcadeDriveAheadModules.Renderer = (() => {
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const num = (value, fallback = 0) =>
        Number.isFinite(Number(value)) ? Number(value) : fallback;

    function isDark(canvas) {
        const node = canvas.closest("[data-theme]") || document.documentElement;
        const theme = node.getAttribute("data-theme");
        return theme === "dark" ||
            (!theme &&
                window.matchMedia &&
                window.matchMedia("(prefers-color-scheme: dark)").matches);
    }

    function getThemeColors(dark, themeName) {
        if (dark) {
            const skyMap = {
                stadium: ["#101827", "#1e2e47", "#2b3e58"],
                canyon: ["#1a1625", "#2d2136", "#45303f"],
                bridge: ["#0d1f2d", "#18384c", "#275366"],
                sky: ["#0f1d38", "#1d355e", "#2d5282"],
                neon: ["#120f24", "#24183b", "#3a2254"]
            };
            const sky = skyMap[themeName] || skyMap.stadium;
            return {
                dark: true,
                skyTop: sky[0],
                skyMid: sky[1],
                skyBottom: sky[2],
                mountainFar: "rgba(18, 28, 42, 0.55)",
                mountainNear: "rgba(24, 38, 54, 0.72)",
                groundFill: "#2a3540",
                groundDeep: "#182028",
                groundEdge: "#67b7ad",
                groundBevel: "#3d505e",
                platformFill: "#3e4d5c",
                platformTop: "#7bd3c8",
                platformStripe: "#f59e0b",
                woodTop: "#d99b52",
                woodBody: "#965f2a",
                woodDark: "#5e3814",
                steel: "#8fa1b3",
                steelDark: "#4b5a68",
                waterTop: "#38bdf8",
                waterDeep: "rgba(14, 116, 144, 0.85)",
                danger: "#ff5a5f",
                dangerGlow: "rgba(255, 90, 95, 0.42)",
                ink: "#f1f5f9",
                muted: "#94a3b8",
                shadow: "rgba(0, 0, 0, 0.36)"
            };
        }
        return {
            dark: false,
            skyTop: "#7dd3fc",
            skyMid: "#bae6fd",
            skyBottom: "#fef3c7",
            mountainFar: "rgba(100, 142, 168, 0.28)",
            mountainNear: "rgba(74, 116, 128, 0.34)",
            groundFill: "#64748b",
            groundDeep: "#3f4c59",
            groundEdge: "#4ea87f",
            groundBevel: "#8899a8",
            platformFill: "#6c7a89",
            platformTop: "#3b8278",
            platformStripe: "#eab308",
            woodTop: "#d99b52",
            woodBody: "#a66a2e",
            woodDark: "#693f17",
            steel: "#cbd5e1",
            steelDark: "#64748b",
            waterTop: "#38bdf8",
            waterDeep: "rgba(2, 132, 199, 0.78)",
            danger: "#ef4444",
            dangerGlow: "rgba(239, 68, 68, 0.34)",
            ink: "#0f172a",
            muted: "#475569",
            shadow: "rgba(15, 23, 42, 0.22)"
        };
    }

    function poly(ctx, points, close = true) {
        if (!Array.isArray(points) || points.length < 2) return false;
        ctx.beginPath();
        points.forEach((pt, idx) => {
            const x = Array.isArray(pt) ? pt[0] : pt.x;
            const y = Array.isArray(pt) ? pt[1] : pt.y;
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        if (close) ctx.closePath();
        return true;
    }

    function drawBackground(ctx, width, height, colors, elapsed) {
        const g = ctx.createLinearGradient(0, 0, 0, height);
        g.addColorStop(0, colors.skyTop);
        g.addColorStop(0.62, colors.skyMid);
        g.addColorStop(1, colors.skyBottom);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);

        // Stars (dark) or Sun + clouds (light)
        if (colors.dark) {
            for (let i = 0; i < 28; i += 1) {
                const sx = (i * 137 + 41) % width;
                const sy = (i * 61 + 23) % (height * 0.52);
                const r = (i % 3 === 0) ? 1.8 : 1.1;
                const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + i));
                ctx.fillStyle = `rgba(248, 250, 252, ${twinkle.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(sx, sy, r, 0, Math.PI * 2);
                ctx.fill();
            }
            // Stadium floodlight glows
            [width * 0.14, width * 0.86].forEach(lx => {
                const lg = ctx.createRadialGradient(lx, 54, 4, lx, 54, 150);
                lg.addColorStop(0, "rgba(254, 249, 195, 0.22)");
                lg.addColorStop(1, "rgba(254, 249, 195, 0)");
                ctx.fillStyle = lg;
                ctx.beginPath();
                ctx.arc(lx, 54, 150, 0, Math.PI * 2);
                ctx.fill();
                // Pole & lamp housing
                ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
                ctx.fillRect(lx - 3, 54, 6, height - 54);
                ctx.fillStyle = "#fef9c3";
                ctx.fillRect(lx - 14, 46, 28, 10);
            });
        } else {
            // Sun
            const sg = ctx.createRadialGradient(690, 86, 14, 690, 86, 95);
            sg.addColorStop(0, "rgba(255, 251, 235, 0.95)");
            sg.addColorStop(0.35, "rgba(254, 240, 138, 0.55)");
            sg.addColorStop(1, "rgba(254, 240, 138, 0)");
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(690, 86, 95, 0, Math.PI * 2);
            ctx.fill();

            // Drifting soft clouds
            ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
            [[130, 84, 44], [380, 112, 34], [610, 138, 28]].forEach(([bx, by, br], idx) => {
                const cx = (bx + elapsed * (8 + idx * 3)) % (width + 120) - 60;
                ctx.beginPath();
                ctx.arc(cx, by, br, 0, Math.PI * 2);
                ctx.arc(cx + br * 0.72, by + 6, br * 0.72, 0, Math.PI * 2);
                ctx.arc(cx - br * 0.68, by + 8, br * 0.62, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // Far mountain silhouette
        ctx.fillStyle = colors.mountainFar;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * 0.64);
        ctx.lineTo(140, height * 0.50);
        ctx.lineTo(290, height * 0.62);
        ctx.lineTo(445, height * 0.46);
        ctx.lineTo(615, height * 0.60);
        ctx.lineTo(740, height * 0.51);
        ctx.lineTo(width, height * 0.62);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Near hill silhouette
        ctx.fillStyle = colors.mountainNear;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * 0.72);
        ctx.quadraticCurveTo(190, height * 0.58, 390, height * 0.72);
        ctx.quadraticCurveTo(610, height * 0.80, width, height * 0.66);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
    }

    function drawWater(ctx, waterY, width, height, elapsed, colors) {
        if (!Number.isFinite(waterY) || waterY >= height + 20) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, waterY);
        for (let x = 0; x <= width; x += 20) {
            const wy = waterY + Math.sin(x * 0.04 + elapsed * 3.6) * 4 + Math.cos(x * 0.02 - elapsed * 2.1) * 2;
            ctx.lineTo(x, wy);
        }
        ctx.lineTo(width, height);
        ctx.closePath();

        const wg = ctx.createLinearGradient(0, waterY, 0, height);
        wg.addColorStop(0, "rgba(56, 189, 248, 0.72)");
        wg.addColorStop(0.28, colors.waterDeep);
        wg.addColorStop(1, "rgba(8, 47, 73, 0.94)");
        ctx.fillStyle = wg;
        ctx.fill();

        // Foam wave crest
        ctx.beginPath();
        for (let x = 0; x <= width; x += 16) {
            const wy = waterY + Math.sin(x * 0.04 + elapsed * 3.6) * 4 + Math.cos(x * 0.02 - elapsed * 2.1) * 2;
            if (x === 0) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
        }
        ctx.strokeStyle = "rgba(224, 242, 254, 0.85)";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
    }

    function drawSeesaw(ctx, seesaw, colors) {
        if (!seesaw) return;
        const x = seesaw.x;
        const y = seesaw.y;
        const w = seesaw.width;
        const h = seesaw.height;

        // Sturdy steel triangular fulcrum pedestal down to water/floor
        ctx.save();
        ctx.fillStyle = colors.steelDark;
        ctx.beginPath();
        ctx.moveTo(x - 34, 495);
        ctx.lineTo(x - 18, y + 6);
        ctx.lineTo(x + 18, y + 6);
        ctx.lineTo(x + 34, 495);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = colors.steel;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x - 24, 460);
        ctx.lineTo(x + 20, y + 36);
        ctx.moveTo(x + 24, 460);
        ctx.lineTo(x - 20, y + 36);
        ctx.stroke();

        // Rotating wooden truss plank
        ctx.translate(x, y);
        ctx.rotate(num(seesaw.angle, 0));

        // Shadow under plank
        ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        ctx.fillRect(-w / 2, -h / 2 + 5, w, h);

        // Main plank body
        ctx.fillStyle = colors.woodBody;
        ctx.strokeStyle = colors.woodDark;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 5);
        ctx.fill();
        ctx.stroke();

        // Deck top highlight strip
        ctx.fillStyle = colors.woodTop;
        ctx.fillRect(-w / 2 + 3, -h / 2 + 2, w - 6, 5);

        // End steel bumpers & bolts
        ctx.fillStyle = colors.steelDark;
        ctx.fillRect(-w / 2, -h / 2, 16, h);
        ctx.fillRect(w / 2 - 16, -h / 2, 16, h);
        ctx.fillStyle = "#f59e0b";
        for (let px = -w / 2 + 28; px < w / 2 - 20; px += 44) {
            ctx.beginPath();
            ctx.arc(px, 1, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Center pivot cap
        ctx.fillStyle = colors.steel;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = colors.steelDark;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawSaw(ctx, saw, active, colors) {
        const x = num(saw.x);
        const y = num(saw.y);
        const r = clamp(num(saw.radius, 24), 10, 64);

        ctx.save();
        ctx.translate(x, y);

        if (active) {
            const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.45);
            glow.addColorStop(0, colors.dangerGlow);
            glow.addColorStop(1, "rgba(255, 90, 95, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.globalAlpha = 0.52;
        }

        ctx.rotate(num(saw.angle, 0));

        // Sawteeth polygon
        const teeth = 12;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i += 1) {
            const a = (i * Math.PI) / teeth;
            const tr = (i % 2 === 0) ? r * 1.08 : r * 0.78;
            if (i === 0) ctx.moveTo(Math.cos(a) * tr, Math.sin(a) * tr);
            else ctx.lineTo(Math.cos(a) * tr, Math.sin(a) * tr);
        }
        ctx.closePath();

        const mg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
        mg.addColorStop(0, "#f8fafc");
        mg.addColorStop(0.65, "#94a3b8");
        mg.addColorStop(1, "#475569");
        ctx.fillStyle = mg;
        ctx.fill();
        ctx.strokeStyle = active ? colors.danger : "#334155";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Center hub
        ctx.fillStyle = active ? colors.danger : "#64748b";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawFireballs(ctx, hazards, elapsed) {
        // Ground/sky target warnings
        (Array.isArray(hazards.warnings) ? hazards.warnings : []).forEach(warn => {
            const ratio = 1 - clamp(warn.timer / Math.max(0.1, warn.maxTimer), 0, 1);
            ctx.save();
            const pulse = 0.55 + 0.45 * Math.sin(elapsed * 26);
            ctx.strokeStyle = `rgba(255, 90, 95, ${(0.35 + pulse * 0.55).toFixed(2)})`;
            ctx.lineWidth = 2.5;
            ctx.setLineDash([7, 7]);
            ctx.beginPath();
            ctx.moveTo(warn.x, 0);
            ctx.lineTo(warn.x, 450);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = `rgba(255, 90, 95, ${(0.25 + ratio * 0.55).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(warn.x, 26, 12 + ratio * 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fff";
            ctx.font = "800 13px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("!", warn.x, 27);
            ctx.restore();
        });

        // Falling meteors
        (Array.isArray(hazards.projectiles) ? hazards.projectiles : []).forEach(fb => {
            const r = num(fb.radius, 17);
            ctx.save();
            ctx.translate(fb.x, fb.y);

            // Flame tail pointing up
            const tg = ctx.createLinearGradient(0, -r * 3.4, 0, r);
            tg.addColorStop(0, "rgba(239, 68, 68, 0)");
            tg.addColorStop(0.55, "rgba(249, 115, 22, 0.72)");
            tg.addColorStop(1, "rgba(254, 240, 138, 0.95)");
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.moveTo(-r * 0.85, 0);
            ctx.lineTo(0, -r * 3.4);
            ctx.lineTo(r * 0.85, 0);
            ctx.closePath();
            ctx.fill();

            // Outer glow
            const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9);
            glow.addColorStop(0, "#fef08a");
            glow.addColorStop(0.45, "#f97316");
            glow.addColorStop(1, "rgba(239, 68, 68, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
            ctx.fill();

            // Solid core
            ctx.fillStyle = "#ea580c";
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fef9c3";
            ctx.beginPath();
            ctx.arc(0, r * 0.12, r * 0.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    function drawArena(ctx, arena, world, colors) {
        const width = num(arena.worldWidth, 820);
        const height = num(arena.worldHeight, 500);
        const hazards = world.hazards || {};
        const ground = Array.isArray(world.ground) && world.ground.length ? world.ground : (arena.ground || []);
        const elapsed = num(world.elapsed, 0);

        // Draw water behind seesaw/edges if recessed pit
        drawWater(ctx, hazards.waterY, width, height, elapsed, colors);

        // Main terrain polygon
        if (ground.length >= 2) {
            ctx.save();
            poly(ctx, ground, false);
            ctx.lineTo(width, height + 20);
            ctx.lineTo(0, height + 20);
            ctx.closePath();

            const tg = ctx.createLinearGradient(0, 260, 0, height);
            tg.addColorStop(0, colors.groundFill);
            tg.addColorStop(1, colors.groundDeep);
            ctx.fillStyle = tg;
            ctx.fill();

            // Subtle cross-section hazard diagonal lines
            ctx.save();
            ctx.clip();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
            ctx.lineWidth = 10;
            for (let gx = -height; gx < width + height; gx += 42) {
                ctx.beginPath();
                ctx.moveTo(gx, 0);
                ctx.lineTo(gx + height * 0.7, height);
                ctx.stroke();
            }
            ctx.restore();

            // Top driving edge bevel
            poly(ctx, ground, false);
            ctx.strokeStyle = colors.groundBevel;
            ctx.lineWidth = 10;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.stroke();

            poly(ctx, ground, false);
            ctx.strokeStyle = colors.groundEdge;
            ctx.lineWidth = 5;
            ctx.stroke();
            ctx.restore();
        }

        // Stadium side guard rails
        ctx.fillStyle = colors.steelDark;
        ctx.fillRect(0, 0, 14, height);
        ctx.fillRect(width - 14, 0, 14, height);
        ctx.fillStyle = "rgba(245, 158, 11, 0.6)";
        for (let wy = 40; wy < height; wy += 48) {
            ctx.fillRect(10, wy, 4, 22);
            ctx.fillRect(width - 14, wy, 4, 22);
        }

        // Floating platforms
        (Array.isArray(world.platforms) ? world.platforms : []).forEach(pts => {
            if (!Array.isArray(pts) || pts.length < 2) return;
            const x1 = pts[0].x;
            const y1 = pts[0].y;
            const x2 = pts[pts.length - 1].x;
            const pw = x2 - x1;
            const ph = 16;

            ctx.save();
            ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
            ctx.beginPath();
            ctx.roundRect(x1 + 3, y1 + 4, pw, ph, 6);
            ctx.fill();

            ctx.fillStyle = colors.platformFill;
            ctx.strokeStyle = colors.steelDark;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(x1, y1, pw, ph, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = colors.platformTop;
            ctx.fillRect(x1 + 4, y1 + 2, pw - 8, 5);
            ctx.restore();
        });

        // Seesaw Bridge
        if (hazards.seesaw) {
            drawSeesaw(ctx, hazards.seesaw, colors);
        }

        // Sawblades
        const sdActive = num(world.suddenDeathStage, 0) >= 2;
        (Array.isArray(hazards.saws) ? hazards.saws : []).forEach(saw => {
            const visible = !saw.activeOnlySuddenDeath || num(world.suddenDeathStage, 0) >= 1;
            if (visible) {
                drawSaw(ctx, saw, sdActive, colors);
            }
        });

        // Falling fireballs & warnings
        drawFireballs(ctx, hazards, elapsed);
    }

    function drawWheel(ctx, wheel, colors) {
        const x = num(wheel.x);
        const y = num(wheel.y);
        const r = clamp(num(wheel.radius, 14), 6, 32);
        const spin = num(wheel.spin, 0);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(spin);

        // Tire tread
        ctx.fillStyle = "#182126";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // Subtle tread notches around rim
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = Math.max(2, r * 0.16);
        for (let t = 0; t < 8; t += 1) {
            const a = (t * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
            ctx.lineTo(Math.cos(a) * r * 0.99, Math.sin(a) * r * 0.99);
            ctx.stroke();
        }

        // Metallic rim
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.fill();

        // Spokes
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = Math.max(1.8, r * 0.14);
        for (let s = 0; s < 4; s += 1) {
            const a = (s * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52);
            ctx.stroke();
        }

        // Center cap
        ctx.fillStyle = colors.dark ? "#f59e0b" : "#475569";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.19, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawCar(ctx, car, index, colors, isLocal2P) {
        if (!car.alive) return;

        const model = car.model || {};
        const facing = car.facing >= 0 ? 1 : -1;
        const bodyColor = model.color || (index % 2 === 0 ? "#22a699" : "#e04f5f");
        const darkColor = model.darkColor || "#1e293b";
        const accentColor = model.accent || "#fef3c7";
        const helmetColor = model.helmetColor || bodyColor;
        const visorColor = model.visorColor || "#0f172a";
        const geo = model.geometry || {};

        // Ground shadow projected slightly below car center (unrotated)
        if (car.grounded) {
            ctx.save();
            ctx.fillStyle = colors.shadow;
            ctx.beginPath();
            ctx.ellipse(
                car.x,
                car.y + car.suspensionRest + car.wheelRadius * 0.65,
                car.width * 0.48,
                6,
                0,
                0,
                Math.PI * 2
            );
            ctx.fill();
            ctx.restore();
        }

        // Suspension struts from chassis to each wheel
        ctx.save();
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        (Array.isArray(car.wheels) ? car.wheels : []).forEach(w => {
            const cos = Math.cos(car.angle);
            const sin = Math.sin(car.angle);
            const anchorX = car.x + w.localX * 0.72 * cos;
            const anchorY = car.y + w.localX * 0.72 * sin;
            ctx.beginPath();
            ctx.moveTo(anchorX, anchorY);
            ctx.lineTo(w.x, w.y);
            ctx.stroke();
        });
        ctx.restore();

        // Car body & chassis in local facing space
        ctx.save();
        ctx.translate(car.x, car.y);
        ctx.rotate(car.angle);
        ctx.scale(facing, 1);

        // Nitro exhaust flame!
        if (car.nitroFlameTimer > 0) {
            const flick = 0.75 + Math.random() * 0.5;
            const len = 34 * flick;
            const fg = ctx.createLinearGradient(-car.width * 0.5, 2, -car.width * 0.5 - len, 2);
            fg.addColorStop(0, "#fef9c3");
            fg.addColorStop(0.45, "#f97316");
            fg.addColorStop(1, "rgba(239, 68, 68, 0)");
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.moveTo(-car.width * 0.46, -4);
            ctx.lineTo(-car.width * 0.48 - len, 2);
            ctx.lineTo(-car.width * 0.46, 9);
            ctx.closePath();
            ctx.fill();
        }

        // Rear spoiler (Dragster, Honeycat Special)
        if (Array.isArray(geo.spoiler) && geo.spoiler.length >= 3) {
            poly(ctx, geo.spoiler);
            ctx.fillStyle = darkColor;
            ctx.fill();
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }

        // Dump truck bed
        if (Array.isArray(geo.bed) && geo.bed.length >= 3) {
            poly(ctx, geo.bed);
            ctx.fillStyle = darkColor;
            ctx.fill();
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // Roll bar
        if (model.rollBar && !model.twoSider) {
            ctx.strokeStyle = "#334155";
            ctx.lineWidth = 3.5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(-18, -10);
            ctx.quadraticCurveTo(0, -34, 18, -10);
            ctx.stroke();
        }

        // Cabin glass
        if (Array.isArray(geo.cabin) && geo.cabin.length >= 3) {
            poly(ctx, geo.cabin);
            ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
            ctx.fill();
            ctx.strokeStyle = darkColor;
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // Main chassis
        if (Array.isArray(geo.body) && geo.body.length >= 3) {
            poly(ctx, geo.body);
            ctx.fillStyle = bodyColor;
            ctx.fill();
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 2.2;
            ctx.lineJoin = "round";
            ctx.stroke();
        }

        // Racing stripe
        if (Array.isArray(geo.stripe) && geo.stripe.length === 2) {
            ctx.strokeStyle = accentColor;
            ctx.lineWidth = 4;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(geo.stripe[0][0], geo.stripe[0][1]);
            ctx.lineTo(geo.stripe[1][0], geo.stripe[1][1]);
            ctx.stroke();
        }

        // Headlight
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.roundRect(car.width * 0.43, -4, 6, 7, 2);
        ctx.fill();

        ctx.restore();

        // Draw wheels on top of lower chassis edges
        (Array.isArray(car.wheels) ? car.wheels : []).forEach(w => {
            drawWheel(ctx, w, colors);
        });

        // Driver head & helmet (world position synced with facing & angle)
        const hr = clamp(num(car.headRadius, 10), 6, 16);
        ctx.save();
        ctx.translate(num(car.headX, car.x), num(car.headY, car.y - 24));
        ctx.rotate(car.angle);
        ctx.scale(facing, 1);

        // Cat ears for Honeycat Special!
        if (Array.isArray(geo.ears) && geo.ears.length) {
            geo.ears.forEach(ear => {
                ctx.fillStyle = "#fef3c7";
                ctx.strokeStyle = "#78350f";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(ear[0], ear[1]);
                ctx.lineTo(ear[2], ear[3]);
                ctx.lineTo(ear[4], ear[5]);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            });
        }

        // Helmet base
        ctx.fillStyle = helmetColor;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Helmet sheen
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.beginPath();
        ctx.arc(-hr * 0.28, -hr * 0.32, hr * 0.32, 0, Math.PI * 2);
        ctx.fill();

        // Visor
        ctx.fillStyle = visorColor;
        ctx.beginPath();
        ctx.ellipse(hr * 0.42, -hr * 0.02, hr * 0.46, hr * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Subtle team marker & Nitro bar below/above car
        const tag = car.playerIndex === 0 ? "1P" : (isLocal2P ? "2P" : "AI");
        const tagColor = car.playerIndex === 0 ? "#38bdf8" : "#fb7185";
        ctx.save();
        ctx.font = "800 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = tagColor;
        ctx.fillText(tag, car.x, car.headY - hr - 10);

        // Compact nitro bar while recharging
        if (car.nitroCharge < 0.995) {
            const bw = 36;
            const bh = 4;
            const bx = car.x - bw / 2;
            const by = car.headY - hr - 7;
            ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
            ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = "#facc15";
            ctx.fillRect(bx, by, bw * clamp(car.nitroCharge, 0, 1), bh);
        }
        ctx.restore();
    }

    function drawHelmetsAndParticles(ctx, helmets, particles) {
        (Array.isArray(helmets) ? helmets : []).forEach(h => {
            ctx.save();
            ctx.translate(h.x, h.y);
            ctx.rotate(h.angle);
            ctx.globalAlpha = clamp(h.life / h.maxLife, 0, 1);
            ctx.fillStyle = h.color || "#fbbf24";
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.ellipse(4, 0, 4.5, 2.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        (Array.isArray(particles) ? particles : []).forEach(p => {
            if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
            ctx.save();
            ctx.globalAlpha = clamp(num(p.alpha, 1), 0, 1);
            ctx.fillStyle = p.color || "#f59e0b";
            ctx.beginPath();
            ctx.arc(p.x, p.y, clamp(num(p.radius, 4), 1, 18), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    function drawInWorldAlerts(ctx, world, ui, colors) {
        const w = num(world.worldWidth, 820);
        const h = num(world.worldHeight, 500);

        // Sudden Death 5-second countdown (only during stage 1)
        if (world.suddenDeathStage === 1) {
            const hazardsAt = num(world.options && world.options.suddenDeathHazardsAt, 20);
            const left = Math.max(1, Math.ceil(hazardsAt - world.elapsed));
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.font = "900 18px system-ui, sans-serif";
            ctx.fillStyle = colors.danger;
            ctx.fillText(ui.suddenDeathLabel || "突然死亡", w / 2, 54);
            ctx.font = "900 48px system-ui, sans-serif";
            ctx.lineWidth = 5;
            ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
            ctx.strokeText(String(left), w / 2, 92);
            ctx.fillText(String(left), w / 2, 92);
            ctx.restore();
        } else if (world.suddenDeathStage >= 2) {
            const pulse = 0.72 + 0.28 * Math.sin(world.elapsed * 8);
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.textAlign = "center";
            ctx.textBaseline = "top";
            ctx.font = "900 14px system-ui, sans-serif";
            ctx.fillStyle = colors.danger;
            ctx.fillText(ui.suddenDeathActiveLabel || "突然死亡 · 危險啟動", w / 2, 16);
            ctx.restore();
        }

        // KO / Double KO / Winner banner
        if (ui.bannerText) {
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.font = "900 42px system-ui, sans-serif";
            ctx.lineWidth = 7;
            ctx.strokeStyle = "rgba(15, 23, 42, 0.72)";
            ctx.strokeText(ui.bannerText, w / 2, h * 0.34);
            ctx.fillStyle = ui.bannerColor || "#fde047";
            ctx.fillText(ui.bannerText, w / 2, h * 0.34);
            ctx.restore();
        }
    }

    function draw(ctx, canvas, arena = {}, world = {}, ui = {}) {
        if (!ctx || !canvas) return;
        const worldWidth = Math.max(1, num(arena.worldWidth, 820));
        const worldHeight = Math.max(1, num(arena.worldHeight, 500));
        const canvasWidth = Math.max(1, canvas.width);
        const canvasHeight = Math.max(1, canvas.height);
        const scale = Math.min(canvasWidth / worldWidth, canvasHeight / worldHeight);
        const offsetX = (canvasWidth - worldWidth * scale) / 2;
        const offsetY = (canvasHeight - worldHeight * scale) / 2;
        const colors = getThemeColors(isDark(canvas), arena.theme);

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        drawBackground(ctx, canvasWidth, canvasHeight, colors, num(world.elapsed, 0));

        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        const shake = num(ui.cameraShake, 0);
        if (shake > 0.1) {
            const p = num(world.elapsed, 0) * 120;
            ctx.translate(Math.sin(p) * shake, Math.cos(p * 1.37) * shake);
        }

        drawArena(ctx, arena, world, colors);

        (Array.isArray(world.cars) ? world.cars : []).forEach((car, idx) => {
            drawCar(ctx, car, idx, colors, Boolean(ui.isLocal2P));
        });

        drawHelmetsAndParticles(ctx, ui.helmets, ui.effects);
        drawInWorldAlerts(ctx, world, ui, colors);
        ctx.restore();
    }

    return { draw };
})();
