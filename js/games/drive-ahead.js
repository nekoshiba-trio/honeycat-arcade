/**
 * Honeycat Arcade — Drive Ahead!
 * Main game entry, clean HUD, theme-aware selector bar, slow-mo KO juice,
 * keyboard & multi-touch controls.
 */
(() => {
    "use strict";

    window.MiniArcadeGames = window.MiniArcadeGames || {};

    const MODULES = () => window.MiniArcadeDriveAheadModules || {};
    const WIN_SCORE = 5;
    const AI_SPAWN_INTERVAL = 8;
    const DOUBLE_TAP_MS = 320;
    const SETTING_PREFIX = "driveAhead_";

    window.MiniArcadeGames.driveAhead = {
        id: "drive-ahead",
        name: "Drive Ahead!",
        icon: "🏎️",
        description: "駕駛特技車翻轉衝撞對手，搶先奪下五顆星！",
        category: "Racing",
        tags: ["單人 / 雙人", "物理對戰"],
        instructions: `
            <section>
                <p><strong>遊戲目標</strong></p>
                <p>撞擊對手駕駛頭部，或逼對手翻車頭著地、撞上鋸片／火球、落水即可 KO 得分，先取得 <strong>5 顆星</strong> 獲勝。雙方幾乎同時爆頭視為 Double KO，不計分並重開回合。</p>
                <p><strong>操作方式</strong></p>
                <ul>
                    <li><strong>單人 / 1P：</strong><code>A / D</code>（或單人模式下可用 <code>← / →</code>）左右加速與空中翻轉；快速連按前進鍵觸發氮氣衝刺。</li>
                    <li><strong>本機雙人：</strong>1P 用 <code>A / D</code>，2P 用 <code>← / →</code>；<code>P</code> 暫停。</li>
                    <li><strong>觸控裝置：</strong>使用畫面下方分組大按鍵（支援雙人同時多點觸控）。</li>
                </ul>
                <p><strong>突然死亡（Sudden Death）</strong></p>
                <p>回合滿 15 秒出現 5 秒紅色倒數，20 秒後場地專屬機關（水位上漲、鋸片逼近、天降火球）啟動，逼迫雙方正面交鋒！</p>
            </section>`,

        launch(container, api = {}) {
            const modules = MODULES();
            const { Physics, Vehicles, Arenas, Renderer, Sfx, AI } = modules;
            if (!container || !Physics || !Vehicles || !Arenas || !Renderer) {
                if (container) {
                    container.textContent = "Drive Ahead! 模組載入失敗，請重新整理頁面。";
                }
                return { togglePause() {}, isPaused: () => false, refresh() {}, destroy() {} };
            }

            const vehicleList = Vehicles.list || [];
            const arenaList = Arenas.list || [];
            const vehicleIds = vehicleList.map(v => v.id);
            const arenaIds = arenaList.map(a => a.id);

            const getSetting = (name, fallback, allowed) => {
                try {
                    const saved = window.MiniArcadeStorage?.getSetting(SETTING_PREFIX + name);
                    if (saved && allowed.includes(saved)) return saved;
                } catch (_) {}
                return fallback;
            };
            const saveSetting = (name, value) => {
                try {
                    window.MiniArcadeStorage?.setSetting(SETTING_PREFIX + name, value);
                } catch (_) {}
            };

            let mode = getSetting("mode", "ai", ["ai", "local", "koth"]);
            let difficulty = getSetting("difficulty", "normal", ["easy", "normal", "challenge"]);
            let selectedVehicle = getSetting("vehicle", "honeycatSpecial", ["random", ...vehicleIds]);
            let selectedVehicle2 = getSetting("vehicle2", "buggy", ["random", ...vehicleIds]);
            let selectedArena = getSetting("arena", "random", ["random", ...arenaIds]);

            let paused = false;
            let destroyed = false;
            let matchEnded = false;
            let resultRecorded = false;
            let rafId = 0;
            let lastFrame = 0;
            let roundTransition = 0;
            let slowMoTimer = 0;
            let cameraShake = 0;
            let kothSpawnAt = AI_SPAWN_INTERVAL;
            let bannerText = "";
            let bannerColor = "#fde047";

            let world = null;
            let arena = null;
            let score = [0, 0, 0, 0];
            let aiControllers = new Map();
            let keyboard = new Set();
            let pointerActions = new Map();
            let previousForwardTap = [0, 0];
            let keyboardNitroUntil = [0, 0];
            let effects = [];
            let helmets = [];
            let statusMessage = "";
            const removeListeners = [];

            const root = document.createElement("section");
            root.className = "drive-ahead-game";
            root.innerHTML = `
                <div class="drive-ahead-toolbar" aria-label="遊戲設定">
                    <label class="drive-ahead-field">
                        <span>模式</span>
                        <select class="drive-ahead-mode">
                            <option value="ai">單人對戰</option>
                            <option value="local">本機雙人</option>
                            <option value="koth">山丘之王</option>
                        </select>
                    </label>
                    <label class="drive-ahead-field drive-ahead-difficulty-label">
                        <span>難度</span>
                        <select class="drive-ahead-difficulty">
                            <option value="easy">簡單</option>
                            <option value="normal">普通</option>
                            <option value="challenge">挑戰</option>
                        </select>
                    </label>
                    <label class="drive-ahead-field">
                        <span class="drive-ahead-v1-title">1P 車輛</span>
                        <select class="drive-ahead-vehicle"></select>
                    </label>
                    <label class="drive-ahead-field drive-ahead-vehicle2-label">
                        <span>2P 車輛</span>
                        <select class="drive-ahead-vehicle2"></select>
                    </label>
                    <label class="drive-ahead-field">
                        <span>競技場</span>
                        <select class="drive-ahead-arena"></select>
                    </label>
                </div>
                <div class="drive-ahead-hud">
                    <div class="drive-ahead-scoreboard" aria-live="polite"></div>
                    <span class="drive-ahead-arena-chip"></span>
                </div>
                <canvas class="drive-ahead-canvas" tabindex="0" aria-label="Drive Ahead! 車輛競技場"></canvas>
                <p class="drive-ahead-status" aria-live="polite"></p>
                <div class="drive-ahead-controls" aria-label="觸控控制"></div>`;
            container.replaceChildren(root);

            const modeSelect = root.querySelector(".drive-ahead-mode");
            const difficultySelect = root.querySelector(".drive-ahead-difficulty");
            const vehicleSelect = root.querySelector(".drive-ahead-vehicle");
            const vehicle2Select = root.querySelector(".drive-ahead-vehicle2");
            const arenaSelect = root.querySelector(".drive-ahead-arena");
            const scoreboardEl = root.querySelector(".drive-ahead-scoreboard");
            const arenaChipEl = root.querySelector(".drive-ahead-arena-chip");
            const statusElement = root.querySelector(".drive-ahead-status");
            const canvas = root.querySelector(".drive-ahead-canvas");
            const context = canvas.getContext("2d");
            const controlsElement = root.querySelector(".drive-ahead-controls");
            const sfx = Sfx && typeof Sfx.create === "function" ? Sfx.create() : null;

            const makeOption = (value, label) => {
                const opt = document.createElement("option");
                opt.value = value;
                opt.textContent = label;
                return opt;
            };
            vehicleSelect.append(makeOption("random", "隨機車輛"));
            vehicle2Select.append(makeOption("random", "隨機車輛"));
            vehicleList.forEach(v => {
                vehicleSelect.append(makeOption(v.id, v.name));
                vehicle2Select.append(makeOption(v.id, v.name));
            });
            arenaSelect.append(makeOption("random", "隨機競技場"));
            arenaList.forEach(a => arenaSelect.append(makeOption(a.id, a.name)));

            modeSelect.value = mode;
            difficultySelect.value = difficulty;
            vehicleSelect.value = selectedVehicle;
            vehicle2Select.value = selectedVehicle2;
            arenaSelect.value = selectedArena;

            function on(target, name, handler, options) {
                target.addEventListener(name, handler, options);
                removeListeners.push(() => target.removeEventListener(name, handler, options));
            }

            function updateSettingsVisibility() {
                root.querySelector(".drive-ahead-difficulty-label").hidden = mode === "local";
                root.querySelector(".drive-ahead-vehicle2-label").hidden = mode !== "local";
                root.querySelector(".drive-ahead-v1-title").textContent = mode === "local" ? "1P 車輛" : "車輛";
                controlsElement.dataset.players = mode === "local" ? "2" : "1";
                controlsElement.classList.toggle("drive-ahead-controls--2p", mode === "local");
            }

            function randomFrom(items, excludedId) {
                const pool = items.filter(item => item.id !== excludedId);
                const list = pool.length ? pool : items;
                return list[Math.floor(Math.random() * list.length)];
            }

            function pickVehicle(sel, excludedId) {
                if (sel !== "random") return Vehicles.get(sel) || randomFrom(vehicleList, excludedId);
                return randomFrom(vehicleList, excludedId);
            }

            function pickArena() {
                if (selectedArena !== "random") return Arenas.get(selectedArena) || randomFrom(arenaList);
                return randomFrom(arenaList);
            }

            function makeVehicleIds() {
                const first = pickVehicle(selectedVehicle);
                if (mode === "local") {
                    return [first.id, pickVehicle(selectedVehicle2, first.id).id];
                }
                if (mode === "ai") {
                    return [first.id, randomFrom(vehicleList, first.id).id];
                }
                return [first.id];
            }

            function makeAIController() {
                if (AI && typeof AI.create === "function") {
                    try { return AI.create(difficulty); } catch (_) {}
                }
                return { getInput: () => ({ left: false, right: false, nitro: false }) };
            }

            function addAI() {
                if (!world) return;
                const aliveAI = world.cars.filter(c => c.playerIndex > 0 && c.alive).length;
                if (aliveAI >= 3) return;
                const model = randomFrom(vehicleList);
                const temp = Physics.createWorld(arena, [model.id], {});
                const car = temp.cars[0];
                car.playerIndex = world.cars.length;
                car.x = 180 + Math.random() * 460;
                car.y = 140;
                car.angle = 0; // upright spawn!
                car.facing = car.x > world.worldWidth * 0.5 ? -1 : 1;
                car.vx = (Math.random() - 0.5) * 60;
                world.cars.push(car);
                aiControllers.set(car.playerIndex, makeAIController());
            }

            function renderStars(count) {
                const filled = Math.min(WIN_SCORE, Math.max(0, count));
                return `<span class="da-stars-filled">${"★".repeat(filled)}</span><span class="da-stars-empty">${"☆".repeat(WIN_SCORE - filled)}</span>`;
            }

            function updateHud() {
                if (arenaChipEl && arena) {
                    arenaChipEl.textContent = arena.name;
                }
                if (mode === "koth") {
                    const aiAlive = world ? world.cars.filter(c => c.playerIndex > 0 && c.alive).length : 0;
                    scoreboardEl.innerHTML =
                        `<span class="da-score-side da-p1">擊殺 <strong>${score[0]}</strong></span>` +
                        `<span class="da-score-sep">·</span>` +
                        `<span class="da-score-side da-p2">場上對手 <strong>${aiAlive}</strong></span>`;
                } else {
                    const rightLabel = mode === "local" ? "2P" : "AI";
                    scoreboardEl.innerHTML =
                        `<span class="da-score-side da-p1">1P ${renderStars(score[0])}</span>` +
                        `<span class="da-score-sep">VS</span>` +
                        `<span class="da-score-side da-p2">${renderStars(score[1])} ${rightLabel}</span>`;
                }
                statusElement.textContent = paused && !matchEnded
                    ? "已暫停 · 按 P 或點擊暫停按鈕繼續"
                    : statusMessage;
            }

            function spawnBurst(x, y, color, count = 16, power = 210) {
                for (let i = 0; i < count; i += 1) {
                    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
                    const speed = 70 + Math.random() * power;
                    effects.push({
                        x, y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed - 60,
                        radius: 2.5 + Math.random() * 4.5,
                        color,
                        life: 0.45 + Math.random() * 0.45,
                        maxLife: 0.9
                    });
                }
            }

            function spawnHelmetPop(event) {
                helmets.push({
                    x: event.x,
                    y: event.y,
                    vx: (event.vx || 0) * 0.35 + (Math.random() - 0.5) * 260,
                    vy: -260 - Math.random() * 140,
                    angle: 0,
                    omega: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 6),
                    color: event.color || "#fbbf24",
                    life: 1.4,
                    maxLife: 1.4
                });
            }

            function makeWorld() {
                arena = pickArena();
                const ids = makeVehicleIds();
                world = Physics.createWorld(arena, ids, {
                    suddenDeathAlertAt: 15,
                    suddenDeathHazardsAt: 20,
                    suddenDeathAccelerateAt: 30
                });
                aiControllers = new Map();
                kothSpawnAt = AI_SPAWN_INTERVAL;
                if (mode === "ai") aiControllers.set(1, makeAIController());
                if (mode === "koth") addAI();
                effects = [];
                helmets = [];
                slowMoTimer = 0;
                cameraShake = 0;
                bannerText = "";
                lastFrame = 0;
                statusMessage = mode === "local"
                    ? "1P：A/D · 2P：←/→（連按前進鍵可氮氣加速）"
                    : "A/D 或 ←/→ 移動與翻轉（連按前進鍵可氮氣加速）";
                paint();
                updateHud();
            }

            function resetMatch() {
                score = [0, 0, 0, 0];
                matchEnded = false;
                resultRecorded = false;
                paused = false;
                roundTransition = 0;
                api.updateScore?.(0);
                makeWorld();
            }

            function restartRound() {
                if (matchEnded) {
                    resetMatch();
                    return;
                }
                roundTransition = 0;
                makeWorld();
            }

            function scoreHazardKO(victimIndex) {
                if (mode === "local") return victimIndex === 0 ? 1 : 0;
                if (victimIndex === 0) {
                    const survivor = world.cars.find(c => c.playerIndex > 0 && c.alive);
                    return survivor ? survivor.playerIndex : 1;
                }
                return 0;
            }

            function handleEvents(events) {
                const doubleKO = events.some(e => e.type === "double-ko");
                let hadKO = false;

                events.forEach(event => {
                    if (event.type === "metal") {
                        cameraShake = Math.max(cameraShake, 6);
                        spawnBurst(event.x, event.y, "#fef08a", 6, 120);
                        sfx?.play("metal");
                    } else if (event.type === "nitro") {
                        spawnBurst(event.x, event.y + 6, "#f97316", 8, 130);
                        sfx?.play("nitro");
                    } else if (event.type === "sudden-death") {
                        cameraShake = Math.max(cameraShake, 5);
                        sfx?.play("alert");
                    } else if (event.type === "headshot" || event.type === "hazard") {
                        hadKO = true;
                        slowMoTimer = 0.42;
                        cameraShake = 14;
                        spawnHelmetPop(event);
                        spawnBurst(event.x, event.y, event.type === "headshot" ? "#fde047" : "#fb7185", 18, 250);
                    }
                });

                if (doubleKO) {
                    sfx?.play("explosion");
                    bannerText = "DOUBLE KO!";
                    bannerColor = "#38bdf8";
                    statusMessage = "雙方同時 KO！本回合不計分，重開回合。";
                    roundTransition = 1.05;
                    updateHud();
                    return;
                }

                if (!hadKO) return;

                sfx?.play("explosion");
                events.forEach(event => {
                    if (event.type !== "headshot" && event.type !== "hazard") return;
                    const winner = Number.isInteger(event.killerIndex)
                        ? event.killerIndex
                        : scoreHazardKO(event.victimIndex);
                    if (winner >= 0) {
                        score[winner] = (score[winner] || 0) + 1;
                    }
                });
                api.updateScore?.(score[0]);

                if (mode === "koth") {
                    const p1Alive = world.cars.some(c => c.playerIndex === 0 && c.alive);
                    if (!p1Alive) {
                        matchEnded = true;
                        resultRecorded = true;
                        bannerText = `最終擊殺 ${score[0]}`;
                        bannerColor = "#fb7185";
                        statusMessage = "挑戰結束！點擊底部「重新開始」再戰。";
                        api.recordScore?.(score[0]);
                    } else {
                        bannerText = "KO!";
                        bannerColor = "#fde047";
                        statusMessage = `擊殺成功！目前累計 ${score[0]} 殺。`;
                    }
                    updateHud();
                    return;
                }

                const p1Won = score[0] >= WIN_SCORE;
                const p2Won = score[1] >= WIN_SCORE;
                if (p1Won || p2Won) {
                    matchEnded = true;
                    bannerText = p1Won ? "1P 獲勝！" : (mode === "local" ? "2P 獲勝！" : "AI 獲勝");
                    bannerColor = p1Won ? "#2dd4bf" : "#fb7185";
                    statusMessage = p1Won
                        ? "五星勝利！點擊下方「重新開始」再戰。"
                        : "比賽結束！點擊下方「重新開始」再挑戰。";
                    if (!resultRecorded) {
                        resultRecorded = true;
                        api.recordScore?.(score[0]);
                    }
                } else {
                    bannerText = "KO!";
                    bannerColor = "#fde047";
                    statusMessage = "KO！下一回合即將開始。";
                    roundTransition = 1.05;
                }
                updateHud();
            }

            function getHumanInput(playerIndex) {
                const is1P = playerIndex === 0;
                const leftKey = is1P ? (keyboard.has("KeyA") || (mode !== "local" && keyboard.has("ArrowLeft"))) : keyboard.has("ArrowLeft");
                const rightKey = is1P ? (keyboard.has("KeyD") || (mode !== "local" && keyboard.has("ArrowRight"))) : keyboard.has("ArrowRight");
                const leftTouch = pointerActions.get(`${playerIndex}:left`);
                const rightTouch = pointerActions.get(`${playerIndex}:right`);
                const nitroTouch = pointerActions.get(`${playerIndex}:nitro`);
                return {
                    left: leftKey || Boolean(leftTouch && leftTouch.size),
                    right: rightKey || Boolean(rightTouch && rightTouch.size),
                    nitro: Boolean(nitroTouch && nitroTouch.size) || keyboardNitroUntil[playerIndex] > performance.now()
                };
            }

            function getControls(dt) {
                return world.cars.map(car => {
                    if (car.playerIndex === 0 || (mode === "local" && car.playerIndex === 1)) {
                        return getHumanInput(car.playerIndex);
                    }
                    const ai = aiControllers.get(car.playerIndex);
                    if (ai && typeof ai.getInput === "function") {
                        try { return ai.getInput(world, car.playerIndex, dt) || {}; } catch (_) {}
                    }
                    return {};
                });
            }

            function updateEffects(dt) {
                cameraShake = Math.max(0, cameraShake - dt * 28);
                helmets = helmets.filter(h => {
                    h.life -= dt;
                    h.vy += 680 * dt;
                    h.x += h.vx * dt;
                    h.y += h.vy * dt;
                    h.angle += h.omega * dt;
                    return h.life > 0 && h.y < 580;
                });
                effects = effects.filter(p => {
                    p.life -= dt;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.vy += 320 * dt;
                    p.alpha = Math.max(0, p.life / p.maxLife);
                    return p.life > 0;
                });
            }

            function tick(timestamp) {
                if (destroyed) return;
                const rawDt = lastFrame ? Math.min(0.05, Math.max(0, (timestamp - lastFrame) / 1000)) : 0;
                lastFrame = timestamp;

                const timeScale = slowMoTimer > 0 ? 0.24 : 1;
                if (slowMoTimer > 0) {
                    slowMoTimer = Math.max(0, slowMoTimer - rawDt);
                }
                const simDt = rawDt * timeScale;

                if (!paused && !matchEnded && world) {
                    if (roundTransition > 0) {
                        roundTransition -= rawDt;
                        if (roundTransition <= 0) restartRound();
                    } else {
                        if (mode === "koth" && world.elapsed >= kothSpawnAt) {
                            addAI();
                            kothSpawnAt += AI_SPAWN_INTERVAL;
                        }
                        const events = Physics.step(world, getControls(simDt), simDt);
                        handleEvents(events || []);
                    }
                }
                if (!paused || matchEnded) {
                    updateEffects(rawDt);
                }
                paint();
                rafId = window.requestAnimationFrame(tick);
            }

            function paint() {
                if (!world || !context || !arena) return;
                const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
                const w = Math.round((arena.worldWidth || 820) * ratio);
                const h = Math.round((arena.worldHeight || 500) * ratio);
                if (canvas.width !== w || canvas.height !== h) {
                    canvas.width = w;
                    canvas.height = h;
                }
                Renderer.draw(context, canvas, arena, world, {
                    isLocal2P: mode === "local",
                    suddenDeathLabel: "突然死亡",
                    suddenDeathActiveLabel: "突然死亡 · 危險啟動",
                    effects,
                    helmets,
                    cameraShake,
                    bannerText,
                    bannerColor
                });
            }

            function togglePause() {
                if (destroyed || matchEnded) return paused;
                paused = !paused;
                lastFrame = 0;
                updateHud();
                return paused;
            }

            function setPointerAction(playerIndex, action, pointerId, pressed, button) {
                const key = `${playerIndex}:${action}`;
                let set = pointerActions.get(key);
                if (!set) {
                    set = new Set();
                    pointerActions.set(key, set);
                }
                if (pressed) set.add(pointerId);
                else set.delete(pointerId);
                if (set.size === 0) pointerActions.delete(key);
                if (button) button.classList.toggle("is-pressed", pressed);
            }

            function createTouchControls() {
                controlsElement.replaceChildren();
                const playerCount = mode === "local" ? 2 : 1;
                for (let p = 0; p < playerCount; p += 1) {
                    const group = document.createElement("div");
                    group.className = `drive-ahead-player-controls drive-ahead-player-controls--${p + 1}`;
                    group.setAttribute("aria-label", `${p + 1}P 操作`);
                    [
                        ["left", "◀", "向左"],
                        ["right", "▶", "向右"],
                        ["nitro", "⚡", "氮氣"]
                    ].forEach(([action, label, accessible]) => {
                        const btn = document.createElement("button");
                        btn.type = "button";
                        btn.className = action === "nitro"
                            ? "drive-ahead-control drive-ahead-control--nitro"
                            : "drive-ahead-control";
                        btn.textContent = label;
                        btn.setAttribute("aria-label", `${p + 1}P ${accessible}`);
                        const down = event => {
                            event.preventDefault();
                            btn.setPointerCapture?.(event.pointerId);
                            setPointerAction(p, action, event.pointerId, true, btn);
                            api.reportValidAction?.();
                        };
                        const up = event => {
                            setPointerAction(p, action, event.pointerId, false, btn);
                        };
                        on(btn, "pointerdown", down);
                        on(btn, "pointerup", up);
                        on(btn, "pointercancel", up);
                        on(btn, "lostpointercapture", up);
                        group.append(btn);
                    });
                    controlsElement.append(group);
                }
            }

            function onKeyDown(event) {
                if (event.target && /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
                if (event.code === "KeyP" && !event.repeat) {
                    event.preventDefault();
                    togglePause();
                    return;
                }
                const isControl = ["KeyA", "KeyD", "ArrowLeft", "ArrowRight"].includes(event.code);
                if (!isControl) return;
                event.preventDefault();
                if (event.repeat) return;

                keyboard.add(event.code);
                const pIdx = (mode === "local" && (event.code === "ArrowLeft" || event.code === "ArrowRight")) ? 1 : 0;
                const forwardCode = pIdx === 0 ? (event.code === "ArrowRight" ? "ArrowRight" : "KeyD") : "ArrowLeft";
                if (event.code === forwardCode) {
                    const now = performance.now();
                    if (now - previousForwardTap[pIdx] <= DOUBLE_TAP_MS) {
                        keyboardNitroUntil[pIdx] = now + 220;
                    }
                    previousForwardTap[pIdx] = now;
                }
                api.reportValidAction?.();
            }

            function onKeyUp(event) {
                keyboard.delete(event.code);
            }

            on(window, "keydown", onKeyDown);
            on(window, "keyup", onKeyUp);
            on(window, "blur", () => {
                keyboard.clear();
                pointerActions.clear();
                root.querySelectorAll(".drive-ahead-control.is-pressed")
                    .forEach(btn => btn.classList.remove("is-pressed"));
            });
            on(window, "resize", paint);

            const observer = typeof ResizeObserver === "function"
                ? new ResizeObserver(paint)
                : null;
            observer?.observe(root);

            on(modeSelect, "change", () => {
                mode = modeSelect.value;
                saveSetting("mode", mode);
                updateSettingsVisibility();
                createTouchControls();
                resetMatch();
            });
            on(difficultySelect, "change", () => {
                difficulty = difficultySelect.value;
                saveSetting("difficulty", difficulty);
                if (mode !== "local") resetMatch();
            });
            on(vehicleSelect, "change", () => {
                selectedVehicle = vehicleSelect.value;
                saveSetting("vehicle", selectedVehicle);
                resetMatch();
            });
            on(vehicle2Select, "change", () => {
                selectedVehicle2 = vehicle2Select.value;
                saveSetting("vehicle2", selectedVehicle2);
                if (mode === "local") resetMatch();
            });
            on(arenaSelect, "change", () => {
                selectedArena = arenaSelect.value;
                saveSetting("arena", selectedArena);
                resetMatch();
            });

            const isTouch = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
                (navigator.maxTouchPoints || 0) > 0;
            root.classList.toggle("is-touch", Boolean(isTouch));
            updateSettingsVisibility();
            createTouchControls();
            resetMatch();
            rafId = window.requestAnimationFrame(tick);

            function destroy() {
                if (destroyed) return;
                destroyed = true;
                if (mode === "koth" && score[0] > 0 && !resultRecorded) {
                    resultRecorded = true;
                    api.updateScore?.(score[0]);
                    api.recordScore?.(score[0]);
                }
                if (rafId) window.cancelAnimationFrame(rafId);
                observer?.disconnect();
                removeListeners.splice(0).forEach(remove => remove());
                keyboard.clear();
                pointerActions.clear();
                effects = [];
                helmets = [];
                sfx?.destroy();
                root.remove();
            }

            return {
                togglePause,
                isPaused: () => paused,
                refresh: paint,
                destroy
            };
        }
    };
})();
