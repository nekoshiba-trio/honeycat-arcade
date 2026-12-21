/**
 * Honeycat Arcade — Drive Ahead!
 * Game lifecycle and input; physics, vehicles, arenas, rendering, sound and AI
 * are loaded independently through the game manifest.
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
        description: "駕駛特技車翻轉衝撞對手，收集五星並爭奪競技場勝利。",
        category: "Racing",
        instructions: `
            <section>
                <h3>Drive Ahead! / 操作說明</h3>
                <p><strong>目標：</strong>先取得五星獲勝。撞擊對手頭部或讓對手遭遇場地危險都可取得 KO；同時 KO 不計分，並重新開始回合。</p>
                <p><strong>單人：</strong>A / D 移動，快速連按 D 可發動氮氣。選擇簡單、普通或挑戰難度。</p>
                <p><strong>雙人：</strong>玩家一使用 A / D，玩家二使用 ← / →；快速連按各自的前進鍵可發動氮氣。P 暫停。</p>
                <p><strong>King of the Hill：</strong>AI 約每 8 秒加入，最多三名。回合 15 秒出現突然死亡警告，20 秒後場地危險啟動。</p>
                <p><strong>觸控：</strong>按住方向鍵駕駛，按住氮氣按鈕加速；雙人可同時觸控兩側按鈕。</p>
                <hr>
                <p><strong>Goal:</strong> Be the first to earn five stars. Head hits and environmental KOs score; double KOs award no points and restart the round.</p>
                <p><strong>Controls:</strong> Player 1 uses A / D and double-taps D for nitro. Player 2 uses ← / → and double-taps →. Press P to pause. Touch controls support simultaneous one- or two-player input.</p>
                <p>Sudden-death warning begins after 15 seconds; arena hazards activate after 20 seconds.</p>
            </section>`,

        launch(container, api = {}) {
            const modules = MODULES();
            const { Physics, Vehicles, Arenas, Renderer, Sfx, AI } = modules;
            if (!container || !Physics || !Vehicles || !Arenas || !Renderer) {
                container.textContent =
                    "Drive Ahead! 模組載入失敗，請重新整理頁面。";
                return { togglePause() {}, isPaused: () => false, refresh() {}, destroy() {} };
            }

            const lang = String(document.documentElement.lang || "").toLowerCase();
            const isEnglish = lang.startsWith("en");
            const text = (zh, en) => isEnglish ? en : zh;
            const vehicleList = Vehicles.list || [];
            const arenaList = Arenas.list || [];
            const vehicleIds = vehicleList.map(vehicle => vehicle.id);
            const arenaIds = arenaList.map(arena => arena.id);
            const getSetting = (name, fallback, allowed) => {
                const storage = window.MiniArcadeStorage;
                let value = fallback;
                try {
                    const saved = storage && storage.getSetting(SETTING_PREFIX + name);
                    if (saved && allowed.includes(saved)) value = saved;
                } catch (_) {}
                return value;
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
            let rafId = 0;
            let lastFrame = 0;
            let kothSpawnAt = AI_SPAWN_INTERVAL;
            let roundTransition = 0;
            let keyboardNitroUntil = [0, 0];
            let world;
            let arena;
            let score = [0, 0, 0, 0];
            let aiControllers = new Map();
            let previousForwardTap = [0, 0];
            let keyboard = new Set();
            let pointerActions = new Map();
            let effects = [];
            let deathAnimations = new Map();
            let statusMessage = "";
            let resultRecorded = false;
            const removeListeners = [];

            const root = document.createElement("section");
            root.className = "drive-ahead-game";
            root.innerHTML = `
                <div class="drive-ahead-selection" aria-label="${text("遊戲設定", "Game settings")}">
                    <label>${text("模式", "Mode")}
                        <select class="drive-ahead-mode">
                            <option value="ai">${text("單人對戰", "1P vs AI")}</option>
                            <option value="local">${text("本機雙人", "Local 2P")}</option>
                            <option value="koth">King of the Hill</option>
                        </select>
                    </label>
                    <label class="drive-ahead-difficulty-label">${text("難度", "Difficulty")}
                        <select class="drive-ahead-difficulty">
                            <option value="easy">${text("簡單", "Easy")}</option>
                            <option value="normal">${text("普通", "Normal")}</option>
                            <option value="challenge">${text("挑戰", "Challenge")}</option>
                        </select>
                    </label>
                    <label>${text("玩家 1 車輛", "Player 1 vehicle")}
                        <select class="drive-ahead-vehicle"></select>
                    </label>
                    <label class="drive-ahead-vehicle2-label">${text("玩家 2 車輛", "Player 2 vehicle")}
                        <select class="drive-ahead-vehicle2"></select>
                    </label>
                    <label>${text("競技場", "Arena")}
                        <select class="drive-ahead-arena"></select>
                    </label>
                    <button class="drive-ahead-restart" type="button">${text("重新開始", "Restart")}</button>
                </div>
                <div class="drive-ahead-hud">
                    <span class="drive-ahead-rounds" aria-live="polite"></span>
                    <span class="drive-ahead-overtime" hidden></span>
                </div>
                <canvas class="drive-ahead-canvas" tabindex="0" aria-label="${text("Drive Ahead! 車輛競技場", "Drive Ahead! car arena")}"></canvas>
                <p class="drive-ahead-status" aria-live="polite"></p>
                <div class="drive-ahead-controls" aria-label="${text("觸控控制", "Touch controls")}"></div>`;
            container.replaceChildren(root);

            const modeSelect = root.querySelector(".drive-ahead-mode");
            const difficultySelect = root.querySelector(".drive-ahead-difficulty");
            const vehicleSelect = root.querySelector(".drive-ahead-vehicle");
            const vehicle2Select = root.querySelector(".drive-ahead-vehicle2");
            const arenaSelect = root.querySelector(".drive-ahead-arena");
            const restartButton = root.querySelector(".drive-ahead-restart");
            const roundsDisplay = root.querySelector(".drive-ahead-rounds");
            const overtimeBadge = root.querySelector(".drive-ahead-overtime");
            const statusElement = root.querySelector(".drive-ahead-status");
            const canvas = root.querySelector(".drive-ahead-canvas");
            const context = canvas.getContext("2d");
            const controlsElement = root.querySelector(".drive-ahead-controls");
            const sfx = Sfx && typeof Sfx.create === "function" ? Sfx.create() : null;

            const option = (value, label) => {
                const item = document.createElement("option");
                item.value = value;
                item.textContent = label;
                return item;
            };
            vehicleSelect.append(option("random", text("隨機車輛", "Random vehicle")));
            vehicle2Select.append(option("random", text("隨機車輛", "Random vehicle")));
            vehicleList.forEach(vehicle => {
                vehicleSelect.append(option(vehicle.id, vehicle.name));
                vehicle2Select.append(option(vehicle.id, vehicle.name));
            });
            arenaSelect.append(option("random", text("隨機競技場", "Random arena")));
            arenaList.forEach(item => arenaSelect.append(option(item.id, item.name)));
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
                controlsElement.dataset.players = mode === "local" ? "2" : "1";
                controlsElement.classList.toggle("drive-ahead-controls--2p", mode === "local");
            }

            function randomFrom(items, excluded) {
                const choices = items.filter(item => item.id !== excluded);
                const list = choices.length ? choices : items;
                return list[Math.floor(Math.random() * list.length)];
            }

            function pickVehicle(selection, excluded) {
                if (selection !== "random") return Vehicles.get(selection) || randomFrom(vehicleList);
                return randomFrom(vehicleList, excluded);
            }

            function pickArena() {
                if (selectedArena !== "random") return Arenas.get(selectedArena) || randomFrom(arenaList);
                return randomFrom(arenaList);
            }

            function makeVehicleIds() {
                const first = pickVehicle(selectedVehicle);
                const ids = [first.id];
                if (mode === "local") {
                    ids.push(pickVehicle(selectedVehicle2, first.id).id);
                } else if (mode === "ai") {
                    ids.push(randomFrom(vehicleList, first.id).id);
                }
                return ids;
            }

            function makeAIController() {
                if (AI && typeof AI.create === "function") {
                    try { return AI.create(difficulty); } catch (_) {}
                }
                return {
                    getInput(currentWorld, index) {
                        const car = currentWorld.cars[index];
                        const target = currentWorld.cars.find(other =>
                            other.alive && other.playerIndex === 0);
                        if (!car || !target) return {};
                        const facing = Math.cos(car.angle);
                        const toward = Math.sign(target.x - car.x);
                        return {
                            left: toward < 0 && facing < 0,
                            right: toward > 0 && facing > 0,
                            nitro: car.nitroCharge >= 1 && Math.abs(target.x - car.x) < 280
                        };
                    }
                };
            }

            function addAI() {
                if (!world || world.cars.filter(car => car.playerIndex > 0 && car.alive).length >= 3) return;
                const model = randomFrom(vehicleList);
                const temporaryWorld = Physics.createWorld(arena, [model.id], {});
                const car = temporaryWorld.cars[0];
                car.playerIndex = world.cars.length;
                car.x = world.worldWidth * (0.32 + Math.random() * 0.36);
                car.y = Math.min(140, world.worldHeight * 0.3);
                car.angle = Math.random() < 0.5 ? 0 : Math.PI;
                car.vx = (Math.random() - 0.5) * 70;
                world.cars.push(car);
                aiControllers.set(car.playerIndex, makeAIController());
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
                deathAnimations.clear();
                lastFrame = 0;
                statusMessage = text("撞擊對手頭部，搶下五星！", "Hit rival helmets and claim five stars!");
                paint();
            }

            function resetMatch() {
                score = [0, 0, 0, 0];
                matchEnded = false;
                resultRecorded = false;
                paused = false;
                roundTransition = 0;
                api.updateScore?.(0);
                makeWorld();
                updateHud();
            }

            function restartRound() {
                if (matchEnded) {
                    resetMatch();
                    return;
                }
                arena = pickArena();
                const ids = makeVehicleIds();
                world = Physics.createWorld(arena, ids, {
                    suddenDeathAlertAt: 15,
                    suddenDeathHazardsAt: 20,
                    suddenDeathAccelerateAt: 30
                });
                aiControllers = new Map();
                if (mode === "ai") aiControllers.set(1, makeAIController());
                kothSpawnAt = AI_SPAWN_INTERVAL;
                if (mode === "koth") addAI();
                effects = [];
                deathAnimations.clear();
                paused = false;
                roundTransition = 0;
                statusMessage = text("新回合開始！", "New round!");
                paint();
                updateHud();
            }

            function updateHud() {
                if (mode === "koth") {
                    roundsDisplay.textContent = `${text("擊殺", "Kills")} ${score[0]}　` +
                        `${text("場上 AI", "AI in arena")} ${world ? world.cars.filter(car =>
                            car.playerIndex > 0 && car.alive).length : 0}`;
                    overtimeBadge.hidden = !world || world.suddenDeathStage < 1;
                    overtimeBadge.textContent = text(
                        world && world.suddenDeathStage >= 2 ? "危險區域啟動" : "突然死亡警告",
                        world && world.suddenDeathStage >= 2 ? "Hazards active" : "Sudden-death warning"
                    );
                    statusElement.textContent = paused
                        ? text("已暫停 · 按 P 繼續", "Paused · Press P to resume")
                        : statusMessage;
                    return;
                }
                const stars = "★".repeat(Math.min(WIN_SCORE, score[0])) +
                    "☆".repeat(Math.max(0, WIN_SCORE - score[0]));
                const second = mode === "local"
                    ? `　P2 ${"★".repeat(Math.min(WIN_SCORE, score[1]))}${"☆".repeat(Math.max(0, WIN_SCORE - score[1]))}`
                    : "";
                roundsDisplay.textContent = `${text("玩家 1", "P1")} ${stars}${second}`;
                overtimeBadge.hidden = !world || world.suddenDeathStage < 1;
                overtimeBadge.textContent = text(
                    world && world.suddenDeathStage >= 2 ? "危險區域啟動" : "突然死亡警告",
                    world && world.suddenDeathStage >= 2 ? "Hazards active" : "Sudden-death warning"
                );
                statusElement.textContent = paused
                    ? text("已暫停 · 按 P 繼續", "Paused · Press P to resume")
                    : (matchEnded ? statusMessage : statusMessage);
            }

            function addBurst(x, y, color, size = 8) {
                for (let index = 0; index < 12; index += 1) {
                    const angle = Math.PI * 2 * index / 12;
                    const speed = 70 + Math.random() * 170;
                    effects.push({
                        x, y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        radius: 2 + Math.random() * size / 3,
                        color,
                        life: 0.45 + Math.random() * 0.5,
                        maxLife: 0.95
                    });
                }
            }

            function indexOfPlayer(playerIndex) {
                return world.cars.findIndex(car => car.playerIndex === playerIndex);
            }

            function scoreHazardKO(victimIndex) {
                if (mode === "local") return victimIndex === 0 ? 1 : 0;
                if (victimIndex === 0) {
                    const survivor = world.cars.find(car =>
                        car.playerIndex > 0 && car.alive);
                    return survivor ? survivor.playerIndex : 1;
                }
                const player = world.cars.find(car => car.playerIndex === 0);
                if (player && player.alive) return 0;
                const survivor = world.cars.find(car => car.alive);
                return survivor ? survivor.playerIndex : 0;
            }

            function queueNextRound(message) {
                statusMessage = message;
                roundTransition = 0.65;
            }

            function handleEvents(events) {
                const doubleKO = events.some(event => event.type === "double-ko");
                let hasKO = false;
                events.forEach(event => {
                    if (event.type === "metal") sfx?.play("metal");
                    if (event.type === "nitro") sfx?.play("nitro");
                    if (event.type === "sudden-death") sfx?.play("alert");
                    if (event.type === "headshot" || event.type === "hazard") {
                        hasKO = true;
                        addBurst(event.x || world.worldWidth / 2, event.y || 100,
                            event.type === "headshot" ? "#ffd46a" : "#f36a38", 12);
                        const victim = world.cars.find(car =>
                            car.playerIndex === event.victimIndex);
                        if (victim) {
                            deathAnimations.set(victim.playerIndex, {
                                life: 0.65,
                                maxLife: 0.65,
                                direction: Math.random() < 0.5 ? -1 : 1,
                                force: event.type === "headshot" ? 1 : 0.55
                            });
                        }
                    }
                });
                if (doubleKO) {
                    sfx?.play("explosion");
                    queueNextRound(text("雙重 KO！本回合不計分。", "Double KO! No points this round."));
                    return;
                }
                if (!hasKO) return;

                events.forEach(event => {
                    if (event.type !== "headshot" && event.type !== "hazard") return;
                    let winner = Number.isInteger(event.killerIndex)
                        ? event.killerIndex
                        : scoreHazardKO(event.victimIndex);
                    if (winner < 0) return;
                    score[winner] = (score[winner] || 0) + 1;
                });
                api.updateScore?.(score[0]);
                sfx?.play("explosion");
                if (mode === "koth") {
                    const playerAlive = world.cars.some(car =>
                        car.playerIndex === 0 && car.alive);
                    statusMessage = text(
                        playerAlive ? "擊殺！繼續生存。" : "你被擊倒！新回合即將開始。",
                        playerAlive ? "Kill! Keep surviving." : "You were knocked out. The next round is starting."
                    );
                    queueNextRound(statusMessage);
                    updateHud();
                    return;
                }
                const playerWon = score[0] >= WIN_SCORE;
                const localOpponentWon = mode === "local" && score[1] >= WIN_SCORE;
                const otherWinner = mode !== "local" &&
                    score.some((value, index) => index > 0 && value >= WIN_SCORE);
                if (playerWon || localOpponentWon || otherWinner) {
                    matchEnded = true;
                    paused = true;
                    statusMessage = playerWon
                        ? text("五星勝利！按「重新開始」再戰。", "Five-star victory! Restart for another match.")
                        : text("對手獲勝！按「重新開始」再戰。", "Your rival wins! Restart for another match.");
                    if (!resultRecorded) {
                        resultRecorded = true;
                        api.updateScore?.(score[0]);
                        api.recordScore?.(score[0]);
                    }
                } else {
                    queueNextRound(text("KO！新回合即將開始。", "KO! The next round is ready."));
                }
                updateHud();
            }

            function getHumanInput(playerIndex) {
                const leftKey = playerIndex === 0 ? "KeyA" : "ArrowLeft";
                const rightKey = playerIndex === 0 ? "KeyD" : "ArrowRight";
                const leftTouch = pointerActions.get(`${playerIndex}:left`);
                const rightTouch = pointerActions.get(`${playerIndex}:right`);
                const nitroTouch = pointerActions.get(`${playerIndex}:nitro`);
                return {
                    left: keyboard.has(leftKey) || Boolean(leftTouch && leftTouch.size),
                    right: keyboard.has(rightKey) || Boolean(rightTouch && rightTouch.size),
                    nitro: Boolean(nitroTouch && nitroTouch.size) ||
                        keyboardNitroUntil[playerIndex] > performance.now()
                };
            }

            function getControls(dt) {
                return world.cars.map(car => {
                    if (car.playerIndex === 0 || (mode === "local" && car.playerIndex === 1)) {
                        return getHumanInput(car.playerIndex);
                    }
                    const controller = aiControllers.get(car.playerIndex);
                    if (controller && typeof controller.getInput === "function") {
                        try {
                            return controller.getInput(world, car.playerIndex, dt, {
                                targetPlayerIndex: 0,
                                difficulty
                            }) || {};
                        } catch (_) {}
                    }
                    return {};
                });
            }

            function updateEffects(dt) {
                deathAnimations.forEach((animation, playerIndex) => {
                    animation.life = Math.max(0, animation.life - dt);
                    if (animation.life === 0) deathAnimations.delete(playerIndex);
                });
                effects = effects.filter(effect => {
                    effect.life -= dt;
                    effect.x += effect.vx * dt;
                    effect.y += effect.vy * dt;
                    effect.vy += 220 * dt;
                    effect.alpha = Math.max(0, effect.life / effect.maxLife);
                    return effect.life > 0;
                });
            }

            function tick(timestamp) {
                if (destroyed) return;
                const dt = lastFrame ? Math.min(0.05, Math.max(0, (timestamp - lastFrame) / 1000)) : 0;
                lastFrame = timestamp;
                if (!paused && !matchEnded && world) {
                    if (roundTransition > 0) {
                        roundTransition -= dt;
                        if (roundTransition <= 0) restartRound();
                    } else if (mode === "koth" && world.elapsed >= kothSpawnAt) {
                        addAI();
                        kothSpawnAt += AI_SPAWN_INTERVAL;
                    }
                    if (roundTransition <= 0) {
                        const events = Physics.step(world, getControls(dt), dt);
                        handleEvents(events || []);
                    }
                }
                if (!paused || matchEnded) updateEffects(dt);
                paint();
                updateHud();
                rafId = window.requestAnimationFrame(tick);
            }

            function paint() {
                if (!world || !context) return;
                const ratio = Math.max(1, window.devicePixelRatio || 1);
                const width = Math.max(1, Math.round((arena.worldWidth || 820) * ratio));
                const height = Math.max(1, Math.round((arena.worldHeight || 500) * ratio));
                if (canvas.width !== width || canvas.height !== height) {
                    canvas.width = width;
                    canvas.height = height;
                }
                const renderWorld = {
                    ...world,
                    cars: world.cars.map(car => {
                        const vehicle = Vehicles.get(car.vehicleId) || {};
                        const animation = deathAnimations.get(car.playerIndex);
                        const model = { ...vehicle, ...(car.model || {}) };
                        if (!animation) {
                            return { ...car, model };
                        }
                        const progress = 1 - animation.life / animation.maxLife;
                        const angle = car.angle +
                            animation.direction * progress * Math.PI * 2 * animation.force;
                        const offsetX = model.headOffsetX || 0;
                        const offsetY = model.headOffsetY || -30;
                        const headX = car.x + offsetX * Math.cos(angle) - offsetY * Math.sin(angle);
                        const headY = car.y + offsetX * Math.sin(angle) + offsetY * Math.cos(angle);
                        return { ...car, angle, headX, headY, head: { x: headX, y: headY }, model };
                    })
                };
                Renderer.draw(context, canvas, arena, renderWorld, {
                    stars: score[0],
                    mode: mode === "local" ? "2P" : mode === "koth" ? "KING OF THE HILL" : difficulty.toUpperCase(),
                    suddenDeathLabel: text("突然死亡", "SUDDEN DEATH"),
                    effects,
                    elapsed: world.elapsed
                });
            }

            function resize() {
                paint();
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
                [0, 1].slice(0, mode === "local" ? 2 : 1).forEach(playerIndex => {
                    const group = document.createElement("div");
                    group.className = `drive-ahead-player-controls drive-ahead-player-controls--${playerIndex + 1}`;
                    group.setAttribute("aria-label", `${text("玩家", "Player")} ${playerIndex + 1}`);
                    [
                        ["left", "◀", text("左轉", "Left")],
                        ["right", "▶", text("右轉", "Right")],
                        ["nitro", "⚡", text("氮氣", "Nitro")]
                    ].forEach(([action, label, accessible]) => {
                        const button = document.createElement("button");
                        button.type = "button";
                        button.className = "drive-ahead-control";
                        button.textContent = label;
                        button.setAttribute("aria-label", `${playerIndex + 1}P ${accessible}`);
                        const down = event => {
                            event.preventDefault();
                            button.setPointerCapture?.(event.pointerId);
                            setPointerAction(playerIndex, action, event.pointerId, true, button);
                            api.reportValidAction?.();
                        };
                        const up = event => {
                            setPointerAction(playerIndex, action, event.pointerId, false, button);
                        };
                        on(button, "pointerdown", down);
                        on(button, "pointerup", up);
                        on(button, "pointercancel", up);
                        on(button, "lostpointercapture", up);
                        group.append(button);
                    });
                    controlsElement.append(group);
                });
            }

            function onKeyDown(event) {
                if (event.target && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(event.target.tagName)) return;
                if (event.code === "KeyP" && !event.repeat) {
                    event.preventDefault();
                    togglePause();
                    return;
                }
                const controlled = ["KeyA", "KeyD"].includes(event.code) ||
                    (mode === "local" && ["ArrowLeft", "ArrowRight"].includes(event.code));
                if (!controlled) return;
                event.preventDefault();
                if (event.repeat) return;
                keyboard.add(event.code);
                const playerIndex = ["ArrowLeft", "ArrowRight"].includes(event.code) ? 1 : 0;
                const forward = playerIndex === 0 ? "KeyD" : "ArrowRight";
                if (event.code === forward) {
                    const now = performance.now();
                    if (now - previousForwardTap[playerIndex] <= DOUBLE_TAP_MS) {
                        keyboardNitroUntil[playerIndex] = now + 240;
                    }
                    previousForwardTap[playerIndex] = now;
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
                    .forEach(button => button.classList.remove("is-pressed"));
            });
            on(window, "resize", resize);

            const observer = typeof ResizeObserver === "function"
                ? new ResizeObserver(resize)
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
                if (mode === "ai") resetMatch();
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
            on(restartButton, "click", resetMatch);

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
                sfx?.destroy();
                root.remove();
            }

            return {
                togglePause,
                isPaused: () => paused,
                refresh: resize,
                destroy
            };
        }
    };
})();
