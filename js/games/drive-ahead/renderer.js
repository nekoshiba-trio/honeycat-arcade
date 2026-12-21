/**
 * Honeycat Arcade — Drive Ahead renderer
 */
window.MiniArcadeDriveAheadModules =
    window.MiniArcadeDriveAheadModules || {};

window.MiniArcadeDriveAheadModules.Renderer = (() => {
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const number = (value, fallback = 0) =>
        Number.isFinite(Number(value)) ? Number(value) : fallback;

    function isDark(canvas) {
        const themeNode =
            canvas.closest("[data-theme]") || document.documentElement;
        const theme = themeNode.getAttribute("data-theme");
        return theme === "dark" ||
            (!theme &&
                window.matchMedia &&
                window.matchMedia("(prefers-color-scheme: dark)").matches);
    }

    function polygon(ctx, points, close = true) {
        if (!Array.isArray(points) || points.length < 2) return false;
        ctx.beginPath();
        points.forEach((point, index) => {
            const x = Array.isArray(point) ? point[0] : point.x;
            const y = Array.isArray(point) ? point[1] : point.y;
            if (!Number.isFinite(x) || !Number.isFinite(y)) return;
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        if (close) ctx.closePath();
        return true;
    }

    function palette(dark) {
        return dark
            ? {
                sky: "#17212b", skyGlow: "#243641", ground: "#39434b",
                groundEdge: "#83949a", platform: "#68767d", ink: "#f4f6f5",
                muted: "#bdc8ca", water: "#398b9c", danger: "#ff785e",
                star: "#e7d49c", shadow: "rgba(0,0,0,.26)"
            }
            : {
                sky: "#dcebea", skyGlow: "#f3eee0", ground: "#747d78",
                groundEdge: "#465953", platform: "#8d9991", ink: "#1d2b30",
                muted: "#52666a", water: "#58a9b5", danger: "#d85343",
                star: "#c89d43", shadow: "rgba(27,45,46,.18)"
            };
    }

    function drawBackground(ctx, width, height, colors, stars) {
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, colors.skyGlow);
        gradient.addColorStop(1, colors.sky);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = colors.star;
        const items = Array.isArray(stars) ? stars : [];
        items.forEach((star, index) => {
            const x = number(star && star.x, (index * 97 + 31) % width);
            const y = number(star && star.y, (index * 43 + 22) % (height * 0.55));
            const radius = clamp(number(star && star.radius, 1.4), 0.5, 4);
            ctx.globalAlpha = clamp(number(star && star.alpha, 0.28), 0.08, 0.9);
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    function drawArena(ctx, arena, colors) {
        const width = number(arena.worldWidth, 820);
        const height = number(arena.worldHeight, 500);
        const ground = Array.isArray(arena.ground) ? arena.ground : [];

        if (ground.length) {
            ctx.save();
            ctx.shadowColor = colors.shadow;
            ctx.shadowBlur = 12;
            ctx.shadowOffsetY = 3;
            if (polygon(ctx, ground, false)) {
                ctx.lineTo(width, height);
                ctx.lineTo(0, height);
                ctx.closePath();
                ctx.fillStyle = colors.ground;
                ctx.fill();
            }
            ctx.restore();
            if (polygon(ctx, ground, false)) {
                ctx.strokeStyle = colors.groundEdge;
                ctx.lineWidth = 5;
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.stroke();
            }
        } else {
            ctx.fillStyle = colors.ground;
            ctx.fillRect(0, height - 50, width, 50);
        }

        (Array.isArray(arena.platforms) ? arena.platforms : []).forEach(points => {
            if (!polygon(ctx, points)) return;
            ctx.fillStyle = colors.platform;
            ctx.fill();
            ctx.strokeStyle = colors.groundEdge;
            ctx.lineWidth = 3;
            ctx.stroke();
        });

        const hazards = arena.hazards || {};
        if (Number.isFinite(hazards.waterY)) {
            const waterY = hazards.waterY;
            ctx.fillStyle = colors.water;
            ctx.globalAlpha = 0.68;
            ctx.fillRect(0, waterY, width, height - waterY);
            ctx.globalAlpha = 1;
            ctx.beginPath();
            ctx.moveTo(0, waterY);
            for (let x = 0; x <= width; x += 24) {
                ctx.lineTo(x, waterY + Math.sin(x * 0.035) * 3);
            }
            ctx.strokeStyle = colors.water;
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        (Array.isArray(hazards.saws) ? hazards.saws : []).forEach(saw => {
            const radius = clamp(number(saw.radius, 18), 4, 80);
            ctx.save();
            ctx.translate(number(saw.x), number(saw.y));
            ctx.fillStyle = colors.danger;
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = colors.ink;
            ctx.lineWidth = 2;
            for (let tooth = 0; tooth < 8; tooth += 1) {
                const angle = tooth * Math.PI / 4;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * radius * 0.45, Math.sin(angle) * radius * 0.45);
                ctx.lineTo(Math.cos(angle) * radius * 0.83, Math.sin(angle) * radius * 0.83);
                ctx.stroke();
            }
            ctx.restore();
        });
        if (hazards.fireballs) {
            const t = number(arena.elapsed) * 2.8;
            [width * 0.28, width * 0.72].forEach((x, index) => {
                const y = height * 0.72 + Math.sin(t + index * 2) * 9;
                const radius = 10 + Math.sin(t * 1.7 + index) * 2;
                const glow = ctx.createRadialGradient(x, y, 1, x, y, radius * 2.4);
                glow.addColorStop(0, "#fff3b0");
                glow.addColorStop(0.35, "#ff9d47");
                glow.addColorStop(1, "rgba(239,71,48,0)");
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#f36a38";
                ctx.beginPath();
                ctx.arc(x, y, radius, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        if (hazards.seesaw && Array.isArray(hazards.seesaw.points)) {
            ctx.save();
            ctx.lineCap = "round";
            ctx.strokeStyle = colors.ink;
            ctx.lineWidth = number(hazards.seesaw.width, 12);
            if (polygon(ctx, hazards.seesaw.points, false)) ctx.stroke();
            ctx.restore();
        } else if (hazards.seesaw &&
            Number.isFinite(hazards.seesaw.x) &&
            Number.isFinite(hazards.seesaw.y) &&
            Number.isFinite(hazards.seesaw.width)) {
            ctx.save();
            ctx.translate(hazards.seesaw.x, hazards.seesaw.y);
            ctx.rotate(number(hazards.seesaw.angle));
            ctx.lineCap = "round";
            ctx.strokeStyle = colors.ink;
            ctx.lineWidth = Math.max(8, number(hazards.seesaw.height, 18));
            ctx.beginPath();
            ctx.moveTo(-hazards.seesaw.width / 2, 0);
            ctx.lineTo(hazards.seesaw.width / 2, 0);
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawCar(ctx, car, index, colors) {
        const model = car.model || {};
        const width = clamp(number(model.width, 76), 18, 220);
        const height = clamp(number(model.height, 34), 12, 100);
        const wheelRadius = clamp(number(model.wheelRadius, 9), 3, 32);
        const body = model.color || (index % 2 ? "#d65c49" : "#288f91");
        const accent = model.accent || (index % 2 ? "#f18d67" : "#64c5ba");
        const geometry = model.geometry;

        ctx.save();
        ctx.translate(number(car.x), number(car.y));
        ctx.rotate(number(car.angle));
        ctx.globalAlpha = car.alive === false ? 0.62 : 1;
        ctx.fillStyle = colors.shadow;
        ctx.beginPath();
        ctx.ellipse(0, height * 0.49, width * 0.47, height * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();

        const shape = Array.isArray(geometry) ? geometry :
            (geometry && Array.isArray(geometry.body) ? geometry.body : null);
        if (shape && shape.length > 2) {
            const normalized = shape.every(point => {
                const x = Array.isArray(point) ? point[0] : point.x;
                const y = Array.isArray(point) ? point[1] : point.y;
                return Math.abs(x) <= 1.5 && Math.abs(y) <= 1.5;
            });
            const points = shape.map(point => {
                const x = Array.isArray(point) ? point[0] : point.x;
                const y = Array.isArray(point) ? point[1] : point.y;
                return normalized ? { x: x * width, y: y * height } : { x, y };
            });
            if (polygon(ctx, points)) {
                ctx.fillStyle = body;
                ctx.fill();
                ctx.strokeStyle = colors.ink;
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        } else {
            ctx.beginPath();
            ctx.moveTo(-width * 0.5, height * 0.16);
            ctx.lineTo(-width * 0.4, -height * 0.25);
            ctx.lineTo(-width * 0.12, -height * 0.48);
            ctx.lineTo(width * 0.22, -height * 0.44);
            ctx.lineTo(width * 0.43, -height * 0.12);
            ctx.lineTo(width * 0.5, height * 0.18);
            ctx.closePath();
            ctx.fillStyle = body;
            ctx.fill();
            ctx.strokeStyle = colors.ink;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(-width * 0.18, -height * 0.38);
        ctx.lineTo(width * 0.16, -height * 0.36);
        ctx.lineTo(width * 0.31, -height * 0.12);
        ctx.lineTo(-width * 0.02, -height * 0.12);
        ctx.closePath();
        ctx.fill();

        if (model.rollBar) {
            ctx.strokeStyle = colors.ink;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-width * 0.12, -height * 0.35);
            ctx.quadraticCurveTo(0, -height * 0.95, width * 0.2, -height * 0.35);
            ctx.stroke();
        }
        ctx.restore();

        (Array.isArray(car.wheels) ? car.wheels : []).forEach(wheel => {
            ctx.fillStyle = "#222a2e";
            ctx.beginPath();
            ctx.arc(number(wheel.x), number(wheel.y), wheelRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#c5ceca";
            ctx.lineWidth = Math.max(1.5, wheelRadius * 0.2);
            ctx.beginPath();
            ctx.arc(number(wheel.x), number(wheel.y), wheelRadius * 0.52, 0, Math.PI * 2);
            ctx.stroke();
        });

        const head = car.head;
        const headX = head && Number.isFinite(head.x)
            ? head.x : number(car.x) + number(model.headOffsetX, 0);
        const headY = head && Number.isFinite(head.y)
            ? head.y : number(car.y) + number(model.headOffsetY, -height * 0.6);
        const headRadius = clamp(number(model.headRadius, 10), 4, 26);
        ctx.save();
        ctx.translate(headX, headY);
        ctx.fillStyle = "#f0c7a2";
        ctx.strokeStyle = colors.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(0, -headRadius * 0.18, headRadius * 1.04, Math.PI, Math.PI * 2);
        ctx.lineTo(headRadius, 0);
        ctx.lineTo(-headRadius, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = colors.ink;
        ctx.beginPath();
        ctx.ellipse(headRadius * 0.28, headRadius * 0.12, headRadius * 0.35, headRadius * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawParticles(ctx, particles) {
        (Array.isArray(particles) ? particles : []).forEach(particle => {
            if (!particle || !Number.isFinite(particle.x) || !Number.isFinite(particle.y)) return;
            const radius = clamp(number(particle.radius, number(particle.size, 4)), 1, 40);
            ctx.globalAlpha = clamp(number(particle.alpha, 1), 0, 1);
            ctx.fillStyle = particle.color || "#f4a64e";
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    function drawHud(ctx, canvas, arena, world, ui, colors) {
        const width = canvas.width;
        const margin = Math.max(14, width * 0.025);
        ctx.save();
        ctx.font = "700 14px system-ui, sans-serif";
        ctx.textBaseline = "top";
        ctx.fillStyle = colors.ink;
        const title = arena.name || arena.id || "Drive Ahead";
        ctx.fillText(title, margin, margin);
        if (ui.mode) {
            ctx.textAlign = "right";
            ctx.fillStyle = colors.muted;
            ctx.fillText(String(ui.mode), width - margin, margin);
            ctx.textAlign = "left";
        }
        const stars = ui.stars;
        let scoreText = "";
        if (Array.isArray(stars)) {
            scoreText = stars.map(value => typeof value === "number" ? value : "★").join("  ·  ");
        } else if (stars && typeof stars === "object") {
            scoreText = Object.values(stars).join("  ·  ");
        } else if (Number.isFinite(stars)) {
            scoreText = "★ " + stars;
        }
        if (scoreText) {
            ctx.textAlign = "center";
            ctx.font = "700 16px system-ui, sans-serif";
            ctx.fillStyle = colors.ink;
            ctx.fillText(scoreText, width / 2, margin);
        }
        if (world.suddenDeathStage) {
            ctx.textAlign = "center";
            ctx.font = "700 13px system-ui, sans-serif";
            ctx.fillStyle = colors.danger;
            ctx.fillText(ui.suddenDeathLabel || "SUDDEN DEATH",
                width / 2, margin + 24);
        }
        if (Number.isFinite(ui.countdown)) {
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.font = "800 64px system-ui, sans-serif";
            ctx.lineWidth = 5;
            ctx.strokeStyle = "rgba(0,0,0,.18)";
            ctx.strokeText(String(Math.max(0, Math.ceil(ui.countdown))), width / 2, canvas.height * 0.43);
            ctx.fillStyle = colors.ink;
            ctx.fillText(String(Math.max(0, Math.ceil(ui.countdown))), width / 2, canvas.height * 0.43);
        }
        ctx.restore();
    }

    function draw(ctx, canvas, arena = {}, world = {}, ui = {}) {
        if (!ctx || !canvas) return;
        const worldWidth = Math.max(1, number(arena.worldWidth, canvas.width || 820));
        const worldHeight = Math.max(1, number(arena.worldHeight, canvas.height || 500));
        const canvasWidth = Math.max(1, canvas.width);
        const canvasHeight = Math.max(1, canvas.height);
        const scale = Math.min(canvasWidth / worldWidth, canvasHeight / worldHeight);
        const offsetX = (canvasWidth - worldWidth * scale) / 2;
        const offsetY = (canvasHeight - worldHeight * scale) / 2;
        const colors = palette(isDark(canvas));
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        drawBackground(ctx, canvasWidth, canvasHeight, colors, ui.stars);
        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);
        const shake = ui.cameraShake;
        const shakeX = typeof shake === "number" ? shake :
            number(shake && shake.x, number(shake && shake.amount, 0));
        const shakeY = typeof shake === "object" ? number(shake.y, shakeX) : shakeX;
        if (shakeX || shakeY) {
            const phase = number(ui.elapsed, number(world.elapsed)) * 90;
            ctx.translate(Math.sin(phase) * shakeX, Math.cos(phase * 1.31) * shakeY);
        }
        drawArena(ctx, {
            ...arena,
            hazards: world.hazards || arena.hazards,
            elapsed: world.elapsed
        }, colors);
        (Array.isArray(world.cars) ? world.cars : []).forEach((car, index) =>
            drawCar(ctx, car, index, colors)
        );
        drawParticles(ctx, ui.effects || ui.particles);
        ctx.restore();
        drawHud(ctx, canvas, arena, world, ui, colors);
        ctx.restore();
    }

    return { draw };
})();
