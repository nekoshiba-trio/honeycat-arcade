/**
 * Honeycat Arcade
 * Honeycat Volleyball Game
 *
 * 蜂蜜貓打排球：
 * 仿照經典「皮卡丘打排球」玩法，由可愛的三花貓在沙灘球場展開對決。
 * 支援單人對電腦（五種難度）與本機雙人對戰，並完整支援觸控操作與深淺色主題。
 */

window.MiniArcadeGames = window.MiniArcadeGames || {};

window.MiniArcadeGames.honeyCatVolleyball = {

    id: "honeycat-volleyball",

    name: "蜂蜜貓打排球",

    icon: "🐱",

    description: "操控三花貓跳躍、撲球與殺球，來一場經典沙灘排球對決。",

    category: "Sports",

    tags: ["單人 / 雙人", "觸控友善"],

    instructions: `
        <p><strong>遊戲目標與規則</strong></p>

        <p>
            讓蜂蜜排球落在對手的沙灘場地，或迫使對手<strong>單邊連擊超過 3 次（四觸犯規）</strong>即可得分。
            可選擇單人對戰電腦（超簡單 / 輕鬆 / 標準 / 挑戰 / 極限）或本機雙人同樂，
            先達到目標分數（5 / 10 / 15 分）並領先至少 2 分的一方獲勝；平分拉鋸時不設分數上限。
        </p>

        <p><strong>單人模式操作（左側蜂蜜三花貓）</strong></p>

        <ul>
            <li>單人模式可用 WASD 或方向鍵移動與跳躍，F、空白鍵或 Enter 撲球／殺球；P：暫停 / 繼續</li>
            <li>使用工具列的鍵盤圖示自訂按鍵；雙人模式會分別使用玩家 1 與玩家 2 的設定</li>
            <li>空中殺球搭配移動方向與上下瞄準按鍵：前+下急墜直線、前斜下強殺、前+上平飛深殺、下網前輕吊、上過頂長吊、後解圍高吊</li>
            <li><strong>進階技巧（破解極限電腦）</strong>：在跳躍最高點殺球可觸發「暴扣」；網前起跳可騙出電腦攔網再吊後場；善用打牆反彈、擦網球與逼迫對手撲球後的硬直補刀！</li>
            <li>P：暫停 / 繼續</li>
        </ul>

        <p><strong>雙人模式操作（本機同鍵盤）</strong></p>

        <ul>
            <li>1P 與 2P 均可在工具列的鍵盤圖示中分別設定移動、跳躍與撲球／殺球按鍵</li>
        </ul>

        <p><strong>行動裝置操作</strong></p>

        <p>
            單人模式可使用分組觸控按鍵（直向位於球場下方，橫向分布於球場左右兩側）：
            左側控制左右移動，右側控制跳躍與「撲 / 殺」，支援同時按住方向與跳躍／殺球（空中按後+殺可過頂長吊，前+殺為強力斜殺）。
            雙人同樂建議使用電腦鍵盤遊玩。
        </p>
    `,

    getInstructions() {
        const isEn =
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.getLanguage === "function" &&
            window.MiniArcadeI18n.getLanguage() === "en";

        if (isEn) {
            return `
        <p><strong>Objective &amp; Rules</strong></p>

        <p>
            Land the honey volleyball on your opponent's beach court—or force a <strong>4-hit foul</strong>
            (max 3 consecutive touches per side)—to score.
            Play solo against the CPU (Super Easy / Easy / Normal / Hard / Master) or local 2-player versus;
            the winner must reach the target score (5 / 10 / 15 points) and lead by at least 2 points, with no score cap.
        </p>

        <p><strong>1P Controls (Left Honeycat)</strong></p>

        <ul>
            <li>In solo mode, use WASD or the arrow keys to move and jump; press F, Space, or Enter to dive / spike. P: Pause / Resume</li>
            <li>Customize keys with the keyboard icon; local 2-player mode uses separate Player 1 and Player 2 bindings.</li>
            <li>Hold movement and vertical-aim keys while spiking: Forward+Down steep smash, Forward power spike, Forward+Up deep flat spike, Down net drop, Up high lob, Back defensive lob</li>
            <li><strong>Pro Tips (Beating Master CPU)</strong>: Spike near your jump peak for a <em>Power Spike</em>; bait the CPU's net block then lob deep; use wall-bank shots, net-cord tips, and punish dive recovery lag!</li>
            <li>P: Pause / Resume</li>
        </ul>

        <p><strong>2P Local Controls (Shared Keyboard)</strong></p>

        <ul>
            <li>Configure movement, jump, and dive / spike keys separately for both players using the keyboard icon in the toolbar.</li>
        </ul>

        <p><strong>Touch Controls</strong></p>

        <p>
            In 1P mode, use the grouped touch buttons (below the court in portrait, or split on both sides in landscape):
            left side moves, right side jumps and dives/spikes (hold Back + Spike in mid-air to lob, Forward + Spike to smash).
            Local 2P mode is recommended on a keyboard.
        </p>
    `;
        }

        return this.instructions;
    },

    launch(container, api) {
        function isEn() {
            return (
                window.MiniArcadeI18n &&
                typeof window.MiniArcadeI18n.getLanguage === "function" &&
                window.MiniArcadeI18n.getLanguage() === "en"
            );
        }

        const MODE_SETTING = "miniArcade_honeyCatVolleyball_mode";
        const DIFFICULTY_SETTING =
            "miniArcade_honeyCatVolleyball_difficulty";
        const TARGET_SCORE_SETTING =
            "miniArcade_honeyCatVolleyball_targetScore";
        const KEY_BINDINGS_SETTING =
            "hc-arcade:v1:setting:honeycat-volleyball-key-bindings";
        const defaultKeyBindings = {
            player1: {
                left: ["a"],
                right: ["d"],
                up: ["w"],
                down: ["s"],
                action: ["f", " "]
            },
            player2: {
                left: ["arrowleft"],
                right: ["arrowright"],
                up: ["arrowup"],
                down: ["arrowdown"],
                action: ["enter"]
            }
        };
        const supportedBindingKeys = new Set([
            " ",
            "/",
            "?",
            "enter",
            "arrowup",
            "arrowdown",
            "arrowleft",
            "arrowright",
            ..."abcdefghijklmnopqrstuvwxyz0123456789",
            "mouseleft",
            "mouseright"
        ]);
        const savedKeyBindingsSetting =
            window.MiniArcadeStorage.getSetting(KEY_BINDINGS_SETTING);
        let savedKeyBindings = null;
        if (typeof savedKeyBindingsSetting === "string") {
            try {
                savedKeyBindings = JSON.parse(savedKeyBindingsSetting);
            } catch {
                savedKeyBindings = null;
            }
        }

        function isValidKeyBindings(value) {
            if (!value || typeof value !== "object") {
                return false;
            }

            const assignedKeys = [];
            for (const player of ["player1", "player2"]) {
                if (!value[player] || typeof value[player] !== "object") {
                    return false;
                }

                for (const action of ["left", "right", "up", "down", "action"]) {
                    const binding = value[player][action];
                    const bindingKeys = Array.isArray(binding)
                        ? binding
                        : [binding];
                    if (
                        bindingKeys.length === 0 ||
                        bindingKeys.some(key =>
                            typeof key !== "string" ||
                            !supportedBindingKeys.has(key) ||
                            key === "p" ||
                            (
                                key.startsWith("mouse") &&
                                action !== "up" &&
                                action !== "action"
                            )
                        )
                    ) {
                        return false;
                    }
                    assignedKeys.push(...bindingKeys);
                }
            }

            return new Set(assignedKeys).size === assignedKeys.length;
        }

        function copyKeyBindings(bindings) {
            const actions = ["left", "right", "up", "down", "action"];
            return Object.fromEntries(
                ["player1", "player2"].map(player => [
                    player,
                    Object.fromEntries(
                        actions.map(action => {
                            const binding = bindings[player][action];
                            const keys = Array.isArray(binding)
                                ? binding
                                : [binding];
                            return [
                                action,
                                keys.map(key => key.toLowerCase())
                            ];
                        })
                    )
                ])
            );
        }

        const keyBindings = isValidKeyBindings(savedKeyBindings)
            ? copyKeyBindings(savedKeyBindings)
            : copyKeyBindings(defaultKeyBindings);

        // 加寬球場比例（920x500），拉開網前、中場與後場的戰術空間，讓前後調動與斜線殺球能真正撕開防線
        const worldWidth = 920;
        const worldHeight = 500;
        const groundY = 428;
        const netX = worldWidth / 2;
        const netHalfWidth = 7;
        const netTopY = 292;
        const wallPadding = 10;

        const catRadius = 29;
        const catGravity = 1780;
        const moveSpeed = 285;
        const jumpVelocity = -745;
        const diveDuration = 0.48;
        const diveActiveTime = 0.24;
        const diveSpeed = 520;

        const ballRadius = 23;
        const ballGravity = 940;
        const baseMaxBallSpeed = 1080;
        const maxTouchesPerSide = 3;
        const servePauseDuration = 0.55;
        const scorePauseDuration = 1.25;

        const difficultyPresets = {
            superEasy: {
                label: "超簡單",
                labelEn: "Super Easy",
                speedScale: 0.46,
                reactionInterval: 0.42,
                perceptionDelay: 0.34,
                diveRecoveryDelay: 0.34,
                errorRange: 108,
                jumpChance: 0.05,
                spikeChance: 0,
                diveChance: 0,
                smartPrediction: false,
                smartTiming: false,
                smartSpike: false,
                aimAtWeakSpot: false,
                netBlock: false,
                jumpServe: false,
                dynamicDefense: false,
                predictBounces: true
            },
            easy: {
                label: "輕鬆",
                labelEn: "Easy",
                speedScale: 0.72,
                reactionInterval: 0.2,
                perceptionDelay: 0.24,
                diveRecoveryDelay: 0.28,
                errorRange: 54,
                jumpChance: 0.45,
                spikeChance: 0.22,
                diveChance: 0.22,
                smartPrediction: false,
                smartTiming: false,
                smartSpike: false,
                aimAtWeakSpot: false,
                netBlock: false,
                jumpServe: false,
                dynamicDefense: false,
                predictBounces: true
            },
            normal: {
                label: "標準",
                labelEn: "Normal",
                speedScale: 0.8,
                reactionInterval: 0.16,
                perceptionDelay: 0.24,
                diveRecoveryDelay: 0.26,
                errorRange: 32,
                jumpChance: 0.72,
                spikeChance: 0.48,
                diveChance: 0.42,
                smartPrediction: true,
                smartTiming: true,
                smartSpike: false,
                aimAtWeakSpot: false,
                netBlock: false,
                netBlockChance: 0,
                jumpServe: false,
                dynamicDefense: false,
                predictBounces: true
            },
            hard: {
                label: "挑戰",
                labelEn: "Hard",
                speedScale: 0.9,
                reactionInterval: 0.12,
                perceptionDelay: 0.17,
                diveRecoveryDelay: 0.22,
                errorRange: 16,
                jumpChance: 0.89,
                spikeChance: 0.82,
                diveChance: 0.74,
                smartPrediction: true,
                smartTiming: true,
                smartSpike: true,
                aimAtWeakSpot: false,
                netBlock: false,
                netBlockChance: 0,
                jumpServe: false,
                dynamicDefense: true,
                predictBounces: true
            },
            master: {
                label: "極限",
                labelEn: "Master",
                // 頂尖人類選手等級的反應與體能：強攻精準、懂攔網與調動，但存在真實反應延遲、撲球硬直與騙跳破綻
                speedScale: 0.96,
                reactionInterval: 0.095,
                perceptionDelay: 0.135,
                diveRecoveryDelay: 0.21,
                errorRange: 10,
                jumpChance: 0.96,
                spikeChance: 0.94,
                diveChance: 0.88,
                smartPrediction: true,
                smartTiming: true,
                smartSpike: true,
                aimAtWeakSpot: true,
                netBlock: true,
                netBlockChance: 0.72,
                jumpServe: true,
                spikePowerScale: 1.18,
                servePowerScale: 1.12,
                ballSpeedScale: 1.18,
                dynamicDefense: true,
                predictBounces: true
            }
        };

        const targetScoreOptions = [5, 10, 15];

        const savedMode = window.MiniArcadeStorage.getSetting(MODE_SETTING);
        let gameMode = savedMode === "pvp" ? "pvp" : "cpu";

        const savedDifficulty =
            window.MiniArcadeStorage.getSetting(DIFFICULTY_SETTING);
        let difficulty = Object.prototype.hasOwnProperty.call(
            difficultyPresets,
            savedDifficulty
        )
            ? savedDifficulty
            : "normal";

        const savedTarget = Number(
            window.MiniArcadeStorage.getSetting(TARGET_SCORE_SETTING)
        );
        let targetScore = targetScoreOptions.includes(savedTarget)
            ? savedTarget
            : 10;

        /* =========================================
           DOM 建構
           ========================================= */

        const wrapper = document.createElement("section");
        const toolbar = document.createElement("div");
        const scoreboard = document.createElement("span");
        const canvas = document.createElement("canvas");
        const statusElement = document.createElement("p");
        const controls = document.createElement("div");
        const moveGroup = document.createElement("div");
        const actionGroup = document.createElement("div");
        const keyboardSettingsButton = document.createElement("button");
        const keyboardSettingsPanel = document.createElement("section");
        const keyboardSettingsHeading = document.createElement("h3");
        const keyboardSettingsHelp = document.createElement("p");
        const keyboardBindings = document.createElement("div");
        const keyboardSettingsFooter = document.createElement("div");
        const keyboardSettingsFeedback = document.createElement("p");
        const resetKeyboardBindingsButton = document.createElement("button");
        const closeKeyboardSettingsButton = document.createElement("button");
        const context = canvas.getContext("2d");
        let capturingBinding = null;
        let resumeAfterKeyboardSettings = false;

        if (!context) {
            throw new Error(
                "Honeycat Arcade: Unable to create Honeycat Volleyball canvas."
            );
        }

        wrapper.className = "honeycat-volleyball-game";
        toolbar.className = "honeycat-volleyball-toolbar";

        function createSelectField(id, labelText, ariaLabel, options, initialValue) {
            const field = document.createElement("div");
            const label = document.createElement("label");
            const select = document.createElement("select");

            field.className = "honeycat-volleyball-field";
            label.className = "honeycat-volleyball-label";
            label.htmlFor = id;
            label.textContent = labelText;

            select.className = "honeycat-volleyball-select";
            select.id = id;
            select.setAttribute("aria-label", ariaLabel);

            options.forEach(({ value, text }) => {
                const option = document.createElement("option");
                option.value = String(value);
                option.textContent = text;
                select.appendChild(option);
            });

            select.value = String(initialValue);
            field.appendChild(label);
            field.appendChild(select);

            return { field, select };
        }

        const modeField = createSelectField(
            "honeyCatVolleyballMode",
            isEn() ? "Mode" : "模式",
            isEn() ? "Match mode" : "對戰模式",
            [
                { value: "cpu", text: isEn() ? "1P vs CPU" : "單人 vs 電腦" },
                { value: "pvp", text: isEn() ? "2P Versus" : "雙人對戰" }
            ],
            gameMode
        );

        const difficultyField = createSelectField(
            "honeyCatVolleyballDifficulty",
            isEn() ? "Difficulty" : "難度",
            isEn() ? "CPU difficulty" : "電腦難度",
            Object.entries(difficultyPresets).map(([value, preset]) => ({
                value,
                text: isEn() ? preset.labelEn : preset.label
            })),
            difficulty
        );

        const targetField = createSelectField(
            "honeyCatVolleyballTarget",
            isEn() ? "Target" : "賽制",
            isEn() ? "Target score" : "目標分數",
            targetScoreOptions.map(points => ({
                value: points,
                text: isEn() ? `First to ${points}` : `${points} 分制`
            })),
            targetScore
        );

        keyboardSettingsButton.type = "button";
        keyboardSettingsButton.className = "honeycat-volleyball-keyboard-button";
        keyboardSettingsButton.innerHTML = `
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                <path d="M7 9h.01M11 9h.01M15 9h.01M19 9h.01M7 13h.01M11 13h.01M15 13h.01M19 13h.01M9 16h6"></path>
            </svg>
        `;
        keyboardSettingsButton.setAttribute(
            "aria-label",
            isEn() ? "Configure keyboard controls" : "設定鍵盤操作"
        );
        keyboardSettingsButton.setAttribute("aria-expanded", "false");
        keyboardSettingsButton.setAttribute(
            "aria-controls",
            "honeyCatVolleyballKeyboardSettings"
        );

        keyboardSettingsPanel.className =
            "honeycat-volleyball-keyboard-settings";
        keyboardSettingsPanel.id = "honeyCatVolleyballKeyboardSettings";
        keyboardSettingsPanel.hidden = true;
        keyboardSettingsPanel.setAttribute("aria-labelledby", "honeyCatVolleyballKeyboardHeading");
        keyboardSettingsHeading.id = "honeyCatVolleyballKeyboardHeading";
        keyboardSettingsHeading.textContent = isEn()
            ? "Keyboard controls"
            : "鍵盤操作設定";
        keyboardSettingsHelp.textContent = isEn()
            ? "Solo mode combines both players' bindings; local 2-player mode keeps them separate. Add keys with + and click a key to remove it. Mouse buttons can be assigned to jump or dive / spike. P is reserved and bindings must be unique."
            : "單人模式會合併兩組按鍵；雙人模式則分開使用。按「＋」新增快捷鍵，點選已設定按鍵可移除。滑鼠按鍵可設定為跳躍或撲球／扣球。P 保留作為暫停鍵，按鍵不可重複指派。";
        keyboardBindings.className = "honeycat-volleyball-keyboard-bindings";
        keyboardSettingsFooter.className =
            "honeycat-volleyball-keyboard-settings-footer";
        keyboardSettingsFeedback.className =
            "honeycat-volleyball-keyboard-feedback";
        keyboardSettingsFeedback.setAttribute("aria-live", "polite");
        resetKeyboardBindingsButton.type = "button";
        resetKeyboardBindingsButton.className =
            "honeycat-volleyball-keyboard-text-button";
        resetKeyboardBindingsButton.textContent = isEn()
            ? "Reset defaults"
            : "恢復預設";
        closeKeyboardSettingsButton.type = "button";
        closeKeyboardSettingsButton.className =
            "honeycat-volleyball-keyboard-text-button";
        closeKeyboardSettingsButton.textContent = isEn() ? "Close" : "關閉";

        const bindingLabels = {
            left: isEn() ? "Left" : "左移",
            right: isEn() ? "Right" : "右移",
            up: isEn() ? "Jump / aim up" : "跳躍／向上瞄準",
            down: isEn() ? "Aim down" : "向下瞄準",
            action: isEn() ? "Dive / spike" : "撲球／殺球"
        };
        const playerLabels = {
            player1: isEn() ? "Player 1" : "玩家 1",
            player2: isEn() ? "Player 2" : "玩家 2"
        };
        const bindingRows = new Map();

        function formatBindingKey(key) {
            const labels = {
                " ": "Space",
                arrowleft: "←",
                arrowright: "→",
                arrowup: "↑",
                arrowdown: "↓",
                enter: "Enter",
                mouseleft: isEn() ? "Mouse L" : "滑鼠左鍵",
                mouseright: isEn() ? "Mouse R" : "滑鼠右鍵",
                "/": "/",
                "?": "?"
            };
            return labels[key] || key.toUpperCase();
        }

        function renderKeyboardBindings() {
            bindingRows.forEach((row, id) => {
                const [player, action] = id.split(".");
                const actionLabel = `${playerLabels[player]} · ${bindingLabels[action]}`;
                row.keysElement.replaceChildren();

                keyBindings[player][action].forEach(key => {
                    const button = document.createElement("button");
                    const keyLabel = formatBindingKey(key);
                    button.type = "button";
                    button.className = "honeycat-volleyball-keybinding";
                    button.textContent = keyLabel;
                    button.dataset.removeBinding = id;
                    button.dataset.key = key;
                    button.setAttribute(
                        "aria-label",
                        isEn()
                            ? `${actionLabel}: remove ${keyLabel}`
                            : `${actionLabel}：移除 ${keyLabel}`
                    );
                    row.keysElement.appendChild(button);
                });

                row.addButton.textContent = capturingBinding === id
                    ? (isEn() ? "…" : "等待")
                    : "＋";
                row.addButton.classList.toggle(
                    "is-listening",
                    capturingBinding === id
                );
                row.addButton.setAttribute(
                    "aria-label",
                    capturingBinding === id
                        ? (isEn()
                            ? `Press a key for ${actionLabel}`
                            : `按下${actionLabel}要新增的按鍵`)
                        : (isEn()
                            ? `Add a key for ${actionLabel}`
                            : `新增${actionLabel}按鍵`)
                );
            });
        }

        for (const player of ["player1", "player2"]) {
            const fieldset = document.createElement("fieldset");
            const legend = document.createElement("legend");
            fieldset.className = "honeycat-volleyball-keyboard-player";
            legend.textContent = playerLabels[player];
            fieldset.appendChild(legend);

            for (const action of ["left", "right", "up", "down", "action"]) {
                const row = document.createElement("div");
                const label = document.createElement("span");
                const keysElement = document.createElement("div");
                const addButton = document.createElement("button");
                const id = `${player}.${action}`;
                row.className = "honeycat-volleyball-keyboard-row";
                label.textContent = bindingLabels[action];
                keysElement.className = "honeycat-volleyball-keybinding-keys";
                addButton.type = "button";
                addButton.className =
                    "honeycat-volleyball-keybinding honeycat-volleyball-keybinding-add";
                addButton.dataset.binding = id;
                bindingRows.set(id, { keysElement, addButton });
                row.appendChild(label);
                row.appendChild(keysElement);
                row.appendChild(addButton);
                fieldset.appendChild(row);
            }

            keyboardBindings.appendChild(fieldset);
        }

        keyboardSettingsFooter.appendChild(keyboardSettingsFeedback);
        keyboardSettingsFooter.appendChild(resetKeyboardBindingsButton);
        keyboardSettingsFooter.appendChild(closeKeyboardSettingsButton);
        keyboardSettingsPanel.appendChild(keyboardSettingsHeading);
        keyboardSettingsPanel.appendChild(keyboardSettingsHelp);
        keyboardSettingsPanel.appendChild(keyboardBindings);
        keyboardSettingsPanel.appendChild(keyboardSettingsFooter);

        function saveKeyboardBindings() {
            window.MiniArcadeStorage.setSetting(
                KEY_BINDINGS_SETTING,
                JSON.stringify(keyBindings)
            );
            pressedKeys.clear();
            renderKeyboardBindings();
        }

        function setKeyboardSettingsOpen(open) {
            if (open) {
                resumeAfterKeyboardSettings = !paused && !matchOver;
                if (resumeAfterKeyboardSettings) {
                    togglePause();
                }
            } else if (resumeAfterKeyboardSettings) {
                resumeAfterKeyboardSettings = false;
                if (paused && !matchOver) {
                    togglePause();
                }
            }

            keyboardSettingsPanel.hidden = !open;
            keyboardSettingsButton.setAttribute("aria-expanded", String(open));
            capturingBinding = null;
            keyboardSettingsFeedback.textContent = "";
            renderKeyboardBindings();
            if (!open) {
                canvas.focus();
            }
        }

        scoreboard.className = "honeycat-volleyball-scoreboard";
        scoreboard.setAttribute("aria-live", "polite");

        toolbar.appendChild(modeField.field);
        toolbar.appendChild(difficultyField.field);
        toolbar.appendChild(targetField.field);
        toolbar.appendChild(scoreboard);

        canvas.className = "honeycat-volleyball-canvas";
        canvas.width = worldWidth;
        canvas.height = worldHeight;
        canvas.tabIndex = 0;
        canvas.setAttribute("role", "img");
        canvas.setAttribute(
            "aria-label",
            isEn()
                ? "Honeycat Volleyball beach court"
                : "蜂蜜貓打排球沙灘排球場"
        );

        statusElement.className = "honeycat-volleyball-status";
        statusElement.setAttribute("aria-live", "polite");

        controls.className = "honeycat-volleyball-controls";
        controls.setAttribute(
            "aria-label",
            isEn() ? "Volleyball touch controls" : "排球觸控操作"
        );
        moveGroup.className =
            "honeycat-volleyball-control-group honeycat-volleyball-move-group";
        moveGroup.setAttribute("role", "group");
        moveGroup.setAttribute(
            "aria-label",
            isEn() ? "Move left and right" : "左右移動"
        );
        actionGroup.className =
            "honeycat-volleyball-control-group honeycat-volleyball-action-group";
        actionGroup.setAttribute("role", "group");
        actionGroup.setAttribute(
            "aria-label",
            isEn() ? "Jump and dive/spike" : "跳躍與撲球殺球"
        );
        controls.appendChild(moveGroup);
        controls.appendChild(actionGroup);

        wrapper.appendChild(toolbar);
        wrapper.appendChild(canvas);
        wrapper.appendChild(statusElement);
        wrapper.appendChild(controls);
        wrapper.appendChild(keyboardSettingsPanel);
        wrapper.appendChild(keyboardSettingsButton);
        container.appendChild(wrapper);

        /* =========================================
           遊戲狀態
           ========================================= */

        const pressedKeys = new Set();
        const heldPointers = new Map();
        const activeMouseBindings = new Map();
        const buttonBindings = [];
        const particles = [];
        const ballTrail = [];
        const callouts = [];

        let leftScore = 0;
        let rightScore = 0;
        let serverSide = "left";
        let rallyState = "serving"; // "serving" | "playing" | "pointScored"
        let rallyTimer = servePauseDuration;
        let lastPointWinner = null;
        let hitStopTimer = 0;
        let shakeTimer = 0;
        let sceneTime = 0;

        // 三觸規則與來回加速氣勢
        let sideTouchOwner = null;
        let sideTouchCount = 0;
        let rallyExchangeCount = 0;

        let paused = false;
        let matchOver = false;
        let destroyed = false;
        let animationFrameId = null;
        let previousFrameTime = null;

        let aiDecisionTimer = 0;
        let aiPerceptionTimer = 0;
        let aiDiveRecoveryTimer = 0;
        let aiTargetX = worldWidth - 205;
        let aiErrorOffset = 0;
        let aiJumpCooldown = 0;
        let aiSpikeCooldown = 0;
        let aiDiveCooldown = 0;
        let aiBlockCooldown = 0;
        let aiSpikeMoveDir = 0;
        let aiSpikeAimVertical = 0;
        let aiLastBallTouch = null;
        let aiLastBallVxSign = 0;

        let leftCat = createCat("left");
        let rightCat = createCat("right");
        let ball = createBall("left");

        function createCat(side) {
            const isLeft = side === "left";
            return {
                side,
                x: isLeft ? 205 : worldWidth - 205,
                y: groundY - catRadius,
                velocityX: 0,
                velocityY: 0,
                facing: isLeft ? 1 : -1,
                grounded: true,
                diveTimer: 0,
                diveDirection: isLeft ? 1 : -1,
                spikeWindow: 0,
                spikePoseTimer: 0,
                hitCooldown: 0,
                ballContactActive: false,
                runPhase: 0,
                squash: 0,
                mood: "normal" // "normal" | "happy" | "dizzy"
            };
        }

        function createBall(serveFrom) {
            return {
                x: serveFrom === "left" ? 205 : worldWidth - 205,
                y: 112,
                velocityX: 0,
                velocityY: 0,
                angle: 0,
                spin: 0,
                spiked: false,
                powerSpiked: false,
                lastTouchedBy: null
            };
        }

        function getCurrentMaxBallSpeed() {
            const tempoBoost = 1 + Math.min(rallyExchangeCount, 6) * 0.032;
            const difficultyBoost =
                gameMode === "cpu"
                    ? difficultyPresets[difficulty].ballSpeedScale ?? 1
                    : 1;
            return baseMaxBallSpeed * tempoBoost * difficultyBoost;
        }

        function isDarkTheme() {
            return document.documentElement.dataset.theme === "dark";
        }

        function clamp(value, min, max) {
            return Math.max(min, Math.min(max, value));
        }

        /* =========================================
           觸控按鈕
           ========================================= */

        function createTouchButton(
            group,
            label,
            action,
            ariaLabel,
            isPrimary = false
        ) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = isPrimary
                ? "honeycat-volleyball-control honeycat-volleyball-control-action"
                : "honeycat-volleyball-control";
            button.textContent = label;
            button.setAttribute("aria-label", ariaLabel);

            const pointerDown = event => {
                if (event.button !== undefined && event.button !== 0) {
                    return;
                }

                event.preventDefault();
                if (event.pointerType === "touch") {
                    wrapper.classList.add("is-touch");
                }
                try {
                    button.setPointerCapture(event.pointerId);
                } catch {
                    // Synthetic events without an active pointer may not support capture.
                }
                heldPointers.set(event.pointerId, action);
                button.classList.add("is-pressed");

                if (!paused && !matchOver) {
                    if (action === "jump") {
                        tryJump(leftCat);
                    } else if (action === "action") {
                        const moveDir = getLeftHorizontalInput();
                        tryAction(leftCat, moveDir);
                    }
                    api.reportValidAction?.();
                    startAnimation();
                }
            };

            const pointerUp = event => {
                heldPointers.delete(event.pointerId);
                button.classList.remove("is-pressed");
            };

            button.addEventListener("pointerdown", pointerDown);
            button.addEventListener("pointerup", pointerUp);
            button.addEventListener("pointercancel", pointerUp);
            button.addEventListener("lostpointercapture", pointerUp);

            group.appendChild(button);
            buttonBindings.push({ button, pointerDown, pointerUp });
        }

        createTouchButton(moveGroup, "←", "left", isEn() ? "Move left" : "向左移動");
        createTouchButton(moveGroup, "→", "right", isEn() ? "Move right" : "向右移動");
        createTouchButton(actionGroup, isEn() ? "Jump" : "跳躍", "jump", isEn() ? "Jump" : "跳躍");
        createTouchButton(
            actionGroup,
            isEn() ? "Dive / Spike" : "撲 / 殺",
            "action",
            isEn() ? "Dive or mid-air spike" : "撲球或空中殺球",
            true
        );

        /* =========================================
           粒子與視覺特效
           ========================================= */

        function spawnParticles(x, y, count, options) {
            for (let index = 0; index < count; index++) {
                const angle =
                    options.minAngle +
                    Math.random() * (options.maxAngle - options.minAngle);
                const speed =
                    options.minSpeed +
                    Math.random() * (options.maxSpeed - options.minSpeed);

                particles.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    size:
                        options.minSize +
                        Math.random() * (options.maxSize - options.minSize),
                    color:
                        options.colors[
                            Math.floor(Math.random() * options.colors.length)
                        ],
                    life: options.life,
                    maxLife: options.life,
                    gravity: options.gravity ?? 260,
                    ring: Boolean(options.ring)
                });
            }
        }

        function spawnImpactRing(x, y, color, size) {
            particles.push({
                x,
                y,
                vx: 0,
                vy: 0,
                size,
                color,
                life: 0.28,
                maxLife: 0.28,
                gravity: 0,
                ring: true
            });
        }

        function spawnCallout(x, y, text, color = "#f4972a") {
            callouts.push({
                x: clamp(x, 76, worldWidth - 76),
                y: clamp(y, 70, groundY - 36),
                text,
                color,
                life: 0.85,
                maxLife: 0.85
            });
        }

        function updateCallouts(deltaSeconds) {
            for (let index = callouts.length - 1; index >= 0; index--) {
                const item = callouts[index];
                item.life -= deltaSeconds;
                item.y -= 34 * deltaSeconds;
                if (item.life <= 0) {
                    callouts.splice(index, 1);
                }
            }
        }

        function updateParticles(deltaSeconds) {
            for (let index = particles.length - 1; index >= 0; index--) {
                const particle = particles[index];
                particle.life -= deltaSeconds;

                if (particle.life <= 0) {
                    particles.splice(index, 1);
                    continue;
                }

                if (!particle.ring) {
                    particle.vy += particle.gravity * deltaSeconds;
                    particle.x += particle.vx * deltaSeconds;
                    particle.y += particle.vy * deltaSeconds;
                }
            }
            updateCallouts(deltaSeconds);
        }

        /* =========================================
           HUD 與回合流程
           ========================================= */

        function getRightPlayerLabel() {
            return gameMode === "cpu"
                ? (isEn() ? "CPU" : "電腦")
                : "2P";
        }

        function updateHud() {
            const rightLabel = getRightPlayerLabel();
            const leftLabel = isEn() ? "Honeycat" : "蜂蜜貓";
            scoreboard.textContent =
                `${leftLabel} ${leftScore} : ${rightScore} ${rightLabel}`;
            difficultyField.field.hidden = gameMode !== "cpu";
        }

        function getDefaultStatusText() {
            if (gameMode === "pvp") {
                return isEn()
                    ? "1P vs 2P · Press ⌨ to view controls"
                    : "1P 對 2P · 按 ⌨ 查看鍵位";
            }

            if (wrapper.classList.contains("is-touch")) {
                return isEn()
                    ? "Use the buttons below to move, jump, and dive / spike!"
                    : "用下方按鍵移動、跳躍與撲球／殺球！";
            }

            return isEn()
                ? "Press ⌨ to view controls · P to pause"
                : "按 ⌨ 查看鍵位 · P 暫停";
        }

        function resetRally(serveFrom) {
            serverSide = serveFrom;
            leftCat = createCat("left");
            rightCat = createCat("right");
            ball = createBall(serveFrom);
            ballTrail.length = 0;
            rallyState = "serving";
            rallyTimer = servePauseDuration;
            lastPointWinner = null;
            sideTouchOwner = null;
            sideTouchCount = 0;
            rallyExchangeCount = 0;
            aiDecisionTimer = 0.08;
            aiPerceptionTimer = 0;
            aiDiveRecoveryTimer = 0;
            aiTargetX = worldWidth - 205;
            aiErrorOffset = 0;
            aiJumpCooldown = 0;
            aiSpikeCooldown = 0;
            aiDiveCooldown = 0;
            aiBlockCooldown = 0;
            aiSpikeMoveDir = 0;
            aiSpikeAimVertical = 0;
            aiLastBallTouch = null;
            aiLastBallVxSign = 0;

            const serverName =
                serveFrom === "left"
                    ? (isEn() ? "Honeycat" : "蜂蜜貓")
                    : gameMode === "cpu"
                        ? (isEn() ? "CPU Calico" : "電腦三花")
                        : (isEn() ? "2P Caramel" : "2P 焦糖貓");
            statusElement.textContent = isEn()
                ? `${serverName} is ready to serve!`
                : `${serverName}發球準備！`;
        }

        function resetMatch() {
            leftScore = 0;
            rightScore = 0;
            matchOver = false;
            paused = false;
            hitStopTimer = 0;
            shakeTimer = 0;
            particles.length = 0;
            callouts.length = 0;
            api.markGameInProgress?.();
            api.updateScore(0);
            resetRally("left");
            updateHud();
            draw();
            startAnimation();
        }

        function awardPoint(winner, reason = "ground") {
            if (rallyState !== "playing" || matchOver) {
                return;
            }

            rallyState = "pointScored";
            rallyTimer = scorePauseDuration;
            lastPointWinner = winner;

            if (winner === "left") {
                leftScore++;
                leftCat.mood = "happy";
                rightCat.mood = "dizzy";
            } else {
                rightScore++;
                rightCat.mood = "happy";
                leftCat.mood = "dizzy";
            }

            if (reason === "fourHits") {
                ball.velocityY = -220;
                ball.velocityX *= 0.35;
                spawnCallout(
                    ball.x,
                    ball.y - 24,
                    isEn() ? "4-HIT FOUL!" : "四觸犯規！",
                    "#e45735"
                );
            } else {
                ball.y = groundY - ballRadius;
                ball.velocityY = -Math.max(210, Math.abs(ball.velocityY) * 0.45);
                ball.velocityX *= 0.42;
            }
            ball.spiked = false;
            ball.powerSpiked = false;
            shakeTimer = 0.16;

            const ringY = reason === "fourHits" ? ball.y : groundY - 4;
            spawnImpactRing(
                ball.x,
                ringY,
                reason === "fourHits" ? "#e45735" : "#f4a93b",
                44
            );
            spawnParticles(ball.x, ringY, 12, {
                minAngle: -Math.PI + 0.25,
                maxAngle: -0.25,
                minSpeed: 80,
                maxSpeed: 220,
                minSize: 3,
                maxSize: 6,
                colors: ["#f6d595", "#f2a541", "#fff4dc"],
                life: 0.48,
                gravity: 480
            });

            updateHud();
            api.updateScore(leftScore);

            const scoreDifference = Math.abs(leftScore - rightScore);
            const deuceActive =
                Math.min(leftScore, rightScore) >= targetScore - 1 &&
                scoreDifference < 2;

            if (
                Math.max(leftScore, rightScore) >= targetScore &&
                scoreDifference >= 2
            ) {
                matchOver = true;
                rallyTimer = 0;
                const winnerText =
                    winner === "left"
                        ? (isEn() ? "Honeycat wins the match!" : "蜂蜜貓贏得比賽！")
                        : gameMode === "cpu"
                            ? (isEn() ? "CPU Calico wins!" : "電腦三花獲勝！")
                            : (isEn() ? "2P Caramel wins the match!" : "2P 焦糖貓贏得比賽！");

                statusElement.textContent = isEn()
                    ? `${winnerText} (${leftScore} : ${rightScore}) Press Restart or R to play again.`
                    : `${winnerText}（${leftScore} : ${rightScore}）按「重新開始」或 R 鍵再戰。`;

                spawnParticles(
                    winner === "left" ? leftCat.x : rightCat.x,
                    (winner === "left" ? leftCat.y : rightCat.y) - 35,
                    22,
                    {
                        minAngle: -Math.PI,
                        maxAngle: 0,
                        minSpeed: 120,
                        maxSpeed: 310,
                        minSize: 4,
                        maxSize: 7,
                        colors: ["#f5b642", "#f27d42", "#59b5f2", "#ffffff"],
                        life: 0.9,
                        gravity: 420
                    }
                );

                api.recordScore(leftScore);
                return;
            }

            const scorerName =
                winner === "left"
                    ? (isEn() ? "Honeycat" : "蜂蜜貓")
                    : gameMode === "cpu"
                        ? (isEn() ? "CPU Calico" : "電腦三花")
                        : (isEn() ? "2P Caramel" : "2P 焦糖貓");
            const deuceMessage = deuceActive
                ? (isEn()
                    ? " Deuce! Win by 2 points."
                    : " Deuce！需領先 2 分才能獲勝。")
                : "";
            if (reason === "fourHits") {
                statusElement.textContent = isEn()
                    ? `4-hit foul! ${scorerName} scores! (${leftScore} : ${rightScore})${deuceMessage}`
                    : `四觸犯規！${scorerName}得分！（${leftScore} : ${rightScore}）${deuceMessage}`;
            } else {
                statusElement.textContent = isEn()
                    ? `${scorerName} scores! (${leftScore} : ${rightScore})${deuceMessage}`
                    : `${scorerName}得分！（${leftScore} : ${rightScore}）${deuceMessage}`;
            }
        }

        /* =========================================
           輸入讀取與角色動作
           ========================================= */

        function isKeyDown(...keys) {
            return areAnyKeysDown(keys);
        }

        function areAnyKeysDown(keys) {
            return keys.some(key => pressedKeys.has(key));
        }

        function isLeftActionDown(action) {
            return (
                areAnyKeysDown(keyBindings.player1[action]) ||
                (
                    gameMode !== "pvp" &&
                    areAnyKeysDown(keyBindings.player2[action])
                )
            );
        }

        function isLeftActionKey(action, key) {
            return (
                keyBindings.player1[action].includes(key) ||
                (
                    gameMode !== "pvp" &&
                    keyBindings.player2[action].includes(key)
                )
            );
        }

        function getHeldTouchActions() {
            const actions = new Set();
            heldPointers.forEach(action => actions.add(action));
            return actions;
        }

        function getLeftHorizontalInput() {
            const touch = getHeldTouchActions();
            const moveLeft =
                isLeftActionDown("left") ||
                touch.has("left");
            const moveRight =
                isLeftActionDown("right") ||
                touch.has("right");

            if (moveLeft === moveRight) {
                return 0;
            }

            return moveLeft ? -1 : 1;
        }

        function getLeftVerticalAim() {
            const up = isLeftActionDown("up");
            const down = isLeftActionDown("down");

            if (up === down) {
                return 0;
            }

            return up ? -1 : 1;
        }

        function getRightHorizontalInput() {
            const moveLeft = isKeyDown(...keyBindings.player2.left);
            const moveRight = isKeyDown(...keyBindings.player2.right);

            if (moveLeft === moveRight) {
                return 0;
            }

            return moveLeft ? -1 : 1;
        }

        function getRightVerticalAim() {
            const up = isKeyDown(...keyBindings.player2.up);
            const down = isKeyDown(...keyBindings.player2.down);

            if (up === down) {
                return 0;
            }

            return up ? -1 : 1;
        }

        function tryJump(cat) {
            if (!cat.grounded || cat.diveTimer > 0) {
                return false;
            }

            cat.velocityY = jumpVelocity;
            cat.grounded = false;
            cat.squash = -0.18;

            spawnParticles(cat.x, groundY - 3, 5, {
                minAngle: -Math.PI + 0.3,
                maxAngle: -0.3,
                minSpeed: 35,
                maxSpeed: 95,
                minSize: 3,
                maxSize: 5,
                colors: ["#efe0bd", "#ffffff"],
                life: 0.28,
                gravity: 200
            });

            return true;
        }

        function tryAction(cat, horizontalInput) {
            if (cat.diveTimer > 0) {
                return false;
            }

            if (cat.grounded) {
                const defaultDir = cat.side === "left" ? 1 : -1;
                const diveDir = horizontalInput !== 0 ? horizontalInput : defaultDir;

                cat.diveTimer = diveDuration;
                cat.diveDirection = diveDir;
                cat.facing = diveDir;
                cat.velocityX = diveDir * diveSpeed;
                cat.squash = 0.22;

                spawnParticles(cat.x - diveDir * 18, groundY - 4, 8, {
                    minAngle: diveDir > 0 ? -Math.PI : -0.7,
                    maxAngle: diveDir > 0 ? -Math.PI + 0.7 : 0,
                    minSpeed: 70,
                    maxSpeed: 170,
                    minSize: 3,
                    maxSize: 6,
                    colors: ["#f1d9aa", "#fff5de"],
                    life: 0.34,
                    gravity: 260
                });

                return true;
            }

            // 空中按動作鍵：觸發殺球判定窗口
            if (cat.spikePoseTimer <= 0.04) {
                cat.spikeWindow = 0.17;
                cat.spikePoseTimer = 0.22;
                return true;
            }

            return false;
        }

        /* =========================================
           電腦 AI（軌跡預測 + 撲球 + 殺球）
           ========================================= */

        function getSpikeVelocity(
            side,
            horizontalInput,
            verticalAim,
            powerScale = 1
        ) {
            const forwardDir = side === "left" ? 1 : -1;
            let vx;
            let vy;

            if (horizontalInput === forwardDir && verticalAim > 0) {
                // 前 + 下：超急墜直線扣殺（專打對手網前空檔）
                vx = forwardDir * 680;
                vy = 320;
            } else if (horizontalInput === forwardDir && verticalAim < 0) {
                // 前 + 上：高速長距離平飛扣殺（直攻底線或打牆反彈）
                vx = forwardDir * 940;
                vy = -210;
            } else if (horizontalInput === forwardDir) {
                // 前：經典斜下強力殺球（高速直插後場死角）
                vx = forwardDir * 880;
                vy = 120;
            } else if (verticalAim > 0) {
                // 下：近網輕吊（輕挑過網頂急墜，專破退防後場的對手）
                vx = forwardDir * 285;
                vy = -65;
            } else if (verticalAim < 0) {
                // 上：過頂深遠吊高球（專破網前攔網與前壓防守）
                vx = forwardDir * 520;
                vy = -440;
            } else if (horizontalInput === -forwardDir) {
                // 後：高弧線解圍／過頂長吊（行動裝置也能單靠後+殺吊後場）
                vx = forwardDir * 560;
                vy = -355;
            } else {
                // 無方向：均衡平快扣殺
                vx = forwardDir * 785;
                vy = 30;
            }

            return {
                vx: vx * powerScale,
                vy: vy * (vy > 0 ? powerScale : 1 + (powerScale - 1) * 0.45)
            };
        }

        function stepSimulatedBall(sim, stepDt) {
            sim.vy += ballGravity * stepDt;

            const currentMaxSpeed = getCurrentMaxBallSpeed();
            const speed = Math.hypot(sim.vx, sim.vy);
            if (speed > currentMaxSpeed) {
                const scale = currentMaxSpeed / speed;
                sim.vx *= scale;
                sim.vy *= scale;
            }

            sim.x += sim.vx * stepDt;
            sim.y += sim.vy * stepDt;

            if (sim.x < ballRadius) {
                sim.x = ballRadius;
                sim.vx = Math.abs(sim.vx) * 0.94;
                sim.hitWall = true;
            } else if (sim.x > worldWidth - ballRadius) {
                sim.x = worldWidth - ballRadius;
                sim.vx = -Math.abs(sim.vx) * 0.94;
                sim.hitWall = true;
            }

            if (sim.y < ballRadius) {
                sim.y = ballRadius;
                sim.vy = Math.abs(sim.vy) * 0.88;
            }

            const closestY = clamp(sim.y, netTopY, groundY);
            const dx = sim.x - netX;
            const dy = sim.y - closestY;
            const minDistance = ballRadius + netHalfWidth;
            const distSq = dx * dx + dy * dy;

            if (distSq < minDistance * minDistance) {
                sim.hitNet = true;
                let dist = Math.sqrt(distSq);
                let nx;
                let ny;

                if (dist < 0.001) {
                    nx = sim.vx >= 0 ? -1 : 1;
                    ny = -0.3;
                    const norm = Math.hypot(nx, ny);
                    nx /= norm;
                    ny /= norm;
                } else {
                    nx = dx / dist;
                    ny = dy / dist;
                }

                const overlap = minDistance - dist;
                sim.x += nx * overlap;
                sim.y += ny * overlap;

                const velocityDot = sim.vx * nx + sim.vy * ny;
                if (velocityDot < 0) {
                    const restitution = closestY === netTopY ? 0.84 : 0.78;
                    sim.vx -= (1 + restitution) * velocityDot * nx;
                    sim.vy -= (1 + restitution) * velocityDot * ny;

                    if (closestY === netTopY && Math.abs(sim.vx) < 55) {
                        sim.vx += (dx >= 0 ? 1 : -1) * 75;
                    }
                }
            }
        }

        function predictBallTrajectory(options = {}) {
            const stopOnBounce = Boolean(options.stopOnBounce);
            const sim = {
                x: ball.x,
                y: ball.y,
                vx: ball.velocityX,
                vy: ball.velocityY,
                hitNet: false,
                hitWall: false
            };
            const step = 0.016;
            let reachFloor60X = null;
            let reachFloor60Time = null;
            let firstRightIntercept = null;
            const samples = [];
            let time = 0;

            for (let stepIndex = 0; stepIndex < 210; stepIndex++) {
                stepSimulatedBall(sim, step);
                time += step;

                if (stopOnBounce && (sim.hitWall || sim.hitNet)) {
                    // 人類無法在球還沒撞牆／擦網前精準預知反彈後落點：AI 只先依撞擊點預判，真正反彈後再重新反應
                    return {
                        landX: sim.x,
                        timeToLand: time + Math.max(0.12, (groundY - sim.y) / 680),
                        landSide: sim.x < netX ? "left" : "right",
                        reachFloor60X: reachFloor60X ?? sim.x,
                        reachFloor60Time: reachFloor60Time ?? time,
                        firstRightIntercept,
                        samples,
                        willHitNet: sim.hitNet,
                        willHitWall: sim.hitWall
                    };
                }

                if (time <= 0.62) {
                    samples.push({
                        x: sim.x,
                        y: sim.y,
                        vx: sim.vx,
                        vy: sim.vy,
                        time
                    });
                }

                if (
                    firstRightIntercept === null &&
                    sim.x > netX + netHalfWidth + ballRadius &&
                    sim.x < worldWidth - wallPadding - 16 &&
                    sim.y >= 175 &&
                    sim.y <= 296 &&
                    sim.vy > -180 &&
                    Math.abs(sim.vx) < 490
                ) {
                    firstRightIntercept = {
                        x: sim.x,
                        y: sim.y,
                        time
                    };
                }

                if (reachFloor60X === null && sim.y >= groundY - 56) {
                    reachFloor60X = sim.x;
                    reachFloor60Time = time;
                }

                if (sim.y + ballRadius >= groundY) {
                    return {
                        landX: sim.x,
                        timeToLand: time,
                        landSide: sim.x < netX ? "left" : "right",
                        reachFloor60X: reachFloor60X ?? sim.x,
                        reachFloor60Time: reachFloor60Time ?? time,
                        firstRightIntercept,
                        samples,
                        willHitNet: sim.hitNet,
                        willHitWall: sim.hitWall
                    };
                }
            }

            return {
                landX: sim.x,
                timeToLand: time,
                landSide: sim.x < netX ? "left" : "right",
                reachFloor60X: reachFloor60X ?? sim.x,
                reachFloor60Time: reachFloor60Time ?? time,
                firstRightIntercept,
                samples,
                willHitNet: sim.hitNet,
                willHitWall: sim.hitWall
            };
        }

        function simulateSpikeOutcome(horizontalInput, verticalAim) {
            const powerScale = getAiSpikePowerScale("right");
            const { vx, vy } = getSpikeVelocity(
                "right",
                horizontalInput,
                verticalAim,
                powerScale
            );
            const sim = {
                x: ball.x,
                y: ball.y,
                vx,
                vy,
                hitNet: false,
                hitWall: false
            };
            const step = 0.016;
            let time = 0;

            for (let i = 0; i < 190; i++) {
                stepSimulatedBall(sim, step);
                time += step;
                if (sim.y + ballRadius >= groundY) {
                    break;
                }
            }

            return {
                horizontalInput,
                verticalAim,
                landX: sim.x,
                timeToLand: time,
                landSide: sim.x < netX ? "left" : "right",
                hitNet: sim.hitNet
            };
        }

        function chooseBestAiSpike(preset) {
            const candidates = [
                { h: -1, v: 1 },   // 前+下：急墜直線
                { h: -1, v: 0 },   // 前：斜下強殺
                { h: -1, v: -1 },  // 前+上：平飛深殺
                { h: 0, v: 1 },    // 下：網前吊短球
                { h: 0, v: 0 },    // 無方向：平快殺
                { h: 0, v: -1 },   // 上：深遠吊高
                { h: 1, v: 0 }     // 後：穩健解圍
            ];

            let best = null;
            let bestScore = -Infinity;

            for (const candidate of candidates) {
                const outcome = simulateSpikeOutcome(candidate.h, candidate.v);
                if (outcome.landSide !== "left") {
                    continue;
                }

                // 強烈懲罰擦網／撞網彈道，確保不自爆
                let score = outcome.hitNet ? -420 : 180;

                if (preset.aimAtWeakSpot) {
                    const distFromPlayer = Math.abs(outcome.landX - leftCat.x);
                    score += distFromPlayer * 1.1;
                    score -= outcome.timeToLand * 115;
                    // 貼近邊線或網前空檔加分
                    if (outcome.landX < 105 || outcome.landX > netX - 115) {
                        score += 22;
                    }
                    // 微量隨機變化，避免每次完全機械重複
                    score += (Math.random() - 0.5) * 18;
                } else {
                    // 挑戰難度：避開掛網並偏好較快、較有攻擊性的扣球
                    score -= outcome.timeToLand * 135;
                    if (candidate.h === -1) {
                        score += 35;
                    }
                }

                if (score > bestScore) {
                    bestScore = score;
                    best = candidate;
                }
            }

            return best;
        }

        function getAiServePowerScale(side) {
            if (side !== "right" || gameMode !== "cpu") {
                return 1;
            }

            const preset = difficultyPresets[difficulty];
            const isOpeningServe =
                serverSide === side &&
                rallyExchangeCount === 0 &&
                sideTouchOwner === null &&
                sideTouchCount === 0;

            return isOpeningServe ? preset.servePowerScale ?? 1 : 1;
        }

        function getAiSpikePowerScale(side) {
            if (side !== "right" || gameMode !== "cpu") {
                return 1;
            }

            return (
                (difficultyPresets[difficulty].spikePowerScale ?? 1) *
                getAiServePowerScale(side)
            );
        }

        function canJumpHitBall(prediction, speedScale) {
            if (prediction.landSide !== "right" || !prediction.samples.length) {
                return false;
            }

            const bounds = getCourtBounds("right");
            const step = 0.016;
            let cx = rightCat.x;
            let cy = rightCat.y;
            let cvx = rightCat.velocityX;
            let cvy = jumpVelocity;

            for (let index = 0; index < prediction.samples.length; index++) {
                const sample = prediction.samples[index];
                if (sample.y + ballRadius >= groundY) {
                    break;
                }

                const target = clamp(sample.x + 14, bounds.minX, bounds.maxX);
                const dir =
                    Math.abs(target - cx) > 6 ? (target > cx ? 1 : -1) : 0;
                cvx +=
                    (dir * moveSpeed * speedScale - cvx) *
                    Math.min(1, 11 * step);
                cvy += catGravity * step;
                cx = clamp(cx + cvx * step, bounds.minX, bounds.maxX);
                cy += cvy * step;

                if (cy >= groundY - catRadius) {
                    break;
                }

                // 確認起跳後能在空中確實碰觸到球，且球未從腳下高速穿過
                if (
                    sample.time >= 0.1 &&
                    sample.x > netX + 14 &&
                    sample.y < groundY - 102 &&
                    sample.y <= cy + 10
                ) {
                    const dist = Math.hypot(sample.x - cx, sample.y - (cy - 3));
                    if (dist <= catRadius + ballRadius - 2) {
                        return true;
                    }
                }
            }

            return false;
        }

        function triggerAiPerceptionLag(multiplier = 1) {
            if (gameMode !== "cpu") {
                return;
            }
            const preset = difficultyPresets[difficulty];
            const delay = preset.perceptionDelay * multiplier;
            aiPerceptionTimer = Math.max(aiPerceptionTimer, delay);
            aiDecisionTimer = Math.max(aiDecisionTimer, delay * 0.65);
        }

        function computeAiControl(deltaSeconds) {
            const preset = difficultyPresets[difficulty];
            aiDecisionTimer -= deltaSeconds;
            aiPerceptionTimer = Math.max(0, aiPerceptionTimer - deltaSeconds);
            aiDiveRecoveryTimer = Math.max(
                0,
                aiDiveRecoveryTimer - deltaSeconds
            );
            aiJumpCooldown = Math.max(0, aiJumpCooldown - deltaSeconds);
            aiSpikeCooldown = Math.max(0, aiSpikeCooldown - deltaSeconds);
            aiDiveCooldown = Math.max(0, aiDiveCooldown - deltaSeconds);
            aiBlockCooldown = Math.max(0, aiBlockCooldown - deltaSeconds);

            const ballVxSign = Math.sign(ball.velocityX);
            if (
                ball.lastTouchedBy !== aiLastBallTouch ||
                (ballVxSign !== 0 && ballVxSign !== aiLastBallVxSign)
            ) {
                aiLastBallTouch = ball.lastTouchedBy;
                aiLastBallVxSign = ballVxSign;
                aiErrorOffset =
                    (Math.random() * 2 - 1) * preset.errorRange;
            }

            const prediction = predictBallTrajectory({
                stopOnBounce: !preset.predictBounces
            });
            const bounds = getCourtBounds("right");
            const ballComingToRight = preset.smartPrediction
                ? prediction.landSide === "right" ||
                  (ball.x > netX - 6 && ball.velocityX >= -20)
                : ball.x >= netX - 18 ||
                  (ball.velocityX > 35 && prediction.reachFloor60X >= netX - 12);

            const canInterceptInAir =
                preset.smartTiming &&
                aiPerceptionTimer <= 0 &&
                canJumpHitBall(prediction, preset.speedScale);

            if (aiDecisionTimer <= 0 && aiPerceptionTimer <= 0) {
                aiDecisionTimer = preset.reactionInterval;
                if (!preset.smartPrediction) {
                    aiErrorOffset =
                        (Math.random() * 2 - 1) * preset.errorRange;
                }

                if (rallyState === "serving" && serverSide === "right") {
                    aiTargetX = preset.jumpServe
                        ? ball.x + 18
                        : ball.x + 12;
                } else if (ballComingToRight) {
                    const intercept = prediction.firstRightIntercept;
                    const useIntercept =
                        canInterceptInAir &&
                        intercept &&
                        intercept.time < 0.72 &&
                        Math.abs(intercept.x + 16 - rightCat.x) <=
                            moveSpeed * preset.speedScale * intercept.time + 36;

                    const baseX = useIntercept
                        ? intercept.x
                        : prediction.reachFloor60X;

                    let strikeOffset = baseX < netX + 100 ? 24 : 15;
                    // 若已累計 2 觸（最後一觸），刻意站到球更右側確保把球送過網，避免四觸犯規
                    if (
                        sideTouchOwner === "right" &&
                        sideTouchCount >= maxTouchesPerSide - 1
                    ) {
                        strikeOffset = 28;
                    } else if (
                        preset.smartPrediction &&
                        baseX > worldWidth - 70 &&
                        prediction.timeToLand > 0.25
                    ) {
                        // 右牆死角自救：站到球偏右側往中場墊高
                        strikeOffset = 22;
                    }

                    aiTargetX = clamp(
                        baseX + strikeOffset + aiErrorOffset,
                        bounds.minX,
                        bounds.maxX
                    );
                } else if (
                    preset.netBlock &&
                    aiBlockCooldown <= 0 &&
                    !leftCat.grounded &&
                    leftCat.x > netX - 155 &&
                    ball.x > netX - 185 &&
                    ball.x < netX + 20 &&
                    ball.y < 318
                ) {
                    // 玩家網前起跳準備強攻時，提前靠網卡位攔網（但也因此會留下後場空檔，可被假動作＋過頂吊球破解）
                    aiTargetX = clamp(netX + 46, bounds.minX, bounds.maxX);
                } else if (preset.dynamicDefense) {
                    // 依玩家位置動態調整防守重心：玩家壓網時 AI 前移防短球／斜殺（露出後場），玩家退後時 AI 退防（露出網前）
                    const playerNearNet = leftCat.x > netX - 160;
                    const homeX = playerNearNet ? netX + 168 : netX + 245;
                    aiTargetX = clamp(
                        homeX + aiErrorOffset * 0.35,
                        bounds.minX,
                        bounds.maxX
                    );
                } else {
                    aiTargetX = netX + 220 + aiErrorOffset * 0.45;
                }
            }

            // 慣性預測煞車：高難度考量當前水平速度，減少來回震盪
            const lookAheadX = preset.smartPrediction
                ? rightCat.x + rightCat.velocityX * 0.05
                : rightCat.x;
            const deltaX = aiTargetX - lookAheadX;
            const stopDeadzone = preset.smartPrediction ? 7 : 10;
            let moveDir = 0;

            if (Math.abs(deltaX) > stopDeadzone) {
                moveDir = deltaX > 0 ? 1 : -1;
            }

            // 撲球起身的短暫緩速硬直，讓玩家能趁隙補刀
            const recoveryScale = aiDiveRecoveryTimer > 0 ? 0.62 : 1;

            if (rightCat.grounded) {
                aiSpikeMoveDir = 0;
                aiSpikeAimVertical = 0;
            }

            if (rallyState === "serving" && serverSide === "right" && preset.jumpServe) {
                // 主動跳發強攻
                if (
                    rightCat.grounded &&
                    aiJumpCooldown <= 0 &&
                    Math.abs(rightCat.x - (ball.x + 18)) < 26
                ) {
                    tryJump(rightCat);
                    aiJumpCooldown = 0.24;
                }
            }

            if (rallyState === "playing") {
                const distanceToBall = Math.hypot(
                    ball.x - rightCat.x,
                    ball.y - rightCat.y
                );

                // 1. 網前封網起跳（可被人類假動作騙跳，起跳後需落地才能追後場吊球）
                const shouldBlockNet =
                    preset.netBlock &&
                    rightCat.grounded &&
                    aiJumpCooldown <= 0 &&
                    aiBlockCooldown <= 0 &&
                    aiPerceptionTimer <= 0 &&
                    !leftCat.grounded &&
                    leftCat.x > netX - 150 &&
                    ball.x > netX - 170 &&
                    ball.x < netX - 4 &&
                    ball.y < 305 &&
                    Math.abs(rightCat.x - (netX + 46)) < 48;

                if (shouldBlockNet) {
                    if (Math.random() < (preset.netBlockChance ?? 0.65)) {
                        tryJump(rightCat);
                        aiJumpCooldown = 0.36;
                        aiBlockCooldown = 0.85;
                    } else {
                        aiBlockCooldown = 0.32;
                    }
                }

                // 2. 進攻起跳：高難度必須通過真實交會驗證，避免起跳躲球
                let shouldJumpAttack = false;
                if (
                    rightCat.grounded &&
                    aiJumpCooldown <= 0 &&
                    aiPerceptionTimer <= 0 &&
                    aiDiveRecoveryTimer <= 0
                ) {
                    if (preset.smartTiming) {
                        const intercept = prediction.firstRightIntercept;
                        if (
                            canInterceptInAir &&
                            intercept &&
                            intercept.time <= 0.44 &&
                            Math.abs(intercept.x + 16 - rightCat.x) < 48
                        ) {
                            shouldJumpAttack = true;
                        }
                    } else {
                        const inSpikeZone =
                            ball.x > netX + 16 &&
                            ball.x < worldWidth - 55 &&
                            ball.y < groundY - 98 &&
                            ball.y > 105 &&
                            ball.velocityY > -150 &&
                            Math.abs(ball.x - (rightCat.x - 16)) < 72;
                        shouldJumpAttack = inSpikeZone;
                    }
                }

                if (shouldJumpAttack) {
                    if (Math.random() < preset.jumpChance) {
                        tryJump(rightCat);
                        aiJumpCooldown = 0.28;
                    } else {
                        aiJumpCooldown = 0.16;
                    }
                }

                // 3. 空中殺球：統一使用與實際碰撞一致的距離上限，並鎖定最佳方向
                if (
                    !rightCat.grounded &&
                    rightCat.spikeWindow <= 0 &&
                    distanceToBall <= catRadius + ballRadius + 24 &&
                    ball.x > netX + 8 &&
                    aiSpikeCooldown <= 0
                ) {
                    if (Math.random() < preset.spikeChance) {
                        if (preset.smartSpike) {
                            const bestSpike = chooseBestAiSpike(preset);
                            if (bestSpike) {
                                aiSpikeMoveDir = bestSpike.h;
                                aiSpikeAimVertical = bestSpike.v;
                                tryAction(rightCat, bestSpike.h);
                                aiSpikeCooldown = 0.26;
                            } else {
                                // 所有殺球角度都過不了網時，不盲目扣殺避免掛網自爆
                                aiSpikeCooldown = 0.14;
                            }
                        } else {
                            aiSpikeMoveDir = -1;
                            aiSpikeAimVertical = ball.x < netX + 160 ? 1 : -1;
                            tryAction(rightCat, -1);
                            aiSpikeCooldown = 0.25;
                        }
                    } else {
                        aiSpikeCooldown = 0.16;
                    }
                }

                // 4. 撲球救球：預測落點在右場且走路來不及時，朝正確落點方向撲球
                if (
                    rightCat.grounded &&
                    rightCat.diveTimer <= 0 &&
                    aiDiveCooldown <= 0 &&
                    aiPerceptionTimer <= 0
                ) {
                    let shouldDive = false;
                    let isEmergencyDive = false;
                    let diveDir = -1;

                    if (preset.smartPrediction) {
                        const reachDist = Math.abs(
                            prediction.landX - rightCat.x
                        );
                        const walkReach =
                            moveSpeed *
                                preset.speedScale *
                                prediction.timeToLand +
                            36;
                        if (
                            prediction.landSide === "right" &&
                            prediction.timeToLand <= 0.34 &&
                            reachDist > walkReach &&
                            reachDist <= 188
                        ) {
                            shouldDive = true;
                            isEmergencyDive =
                                prediction.timeToLand <= 0.24 &&
                                reachDist > walkReach + 12;
                            diveDir = prediction.landX < rightCat.x ? -1 : 1;
                        }
                    } else {
                        const needsDive =
                            ball.x > netX + 15 &&
                            ball.y > groundY - 128 &&
                            ball.velocityY > 135 &&
                            Math.abs(ball.x - rightCat.x) > 58 &&
                            Math.abs(ball.x - rightCat.x) < 165;
                        if (needsDive) {
                            shouldDive = true;
                            diveDir = ball.x < rightCat.x ? -1 : 1;
                        }
                    }

                    if (shouldDive) {
                        if (
                            isEmergencyDive ||
                            Math.random() < preset.diveChance
                        ) {
                            tryAction(rightCat, diveDir);
                            aiDiveCooldown = 0.56;
                            aiDiveRecoveryTimer =
                                diveDuration + preset.diveRecoveryDelay;
                        } else {
                            aiDiveCooldown = 0.18;
                        }
                    }
                }
            }

            const effectiveMoveDir =
                !rightCat.grounded && rightCat.spikeWindow > 0
                    ? aiSpikeMoveDir
                    : moveDir;
            const effectiveAimVertical =
                !rightCat.grounded && rightCat.spikeWindow > 0
                    ? aiSpikeAimVertical
                    : 0;

            return {
                moveDir,
                effectiveMoveDir,
                aimVertical: effectiveAimVertical,
                speedMultiplier: preset.speedScale * recoveryScale
            };
        }

        /* =========================================
           物理更新
           ========================================= */

        function getCourtBounds(side) {
            if (side === "left") {
                return {
                    minX: wallPadding + catRadius,
                    maxX: netX - netHalfWidth - catRadius - 2
                };
            }

            return {
                minX: netX + netHalfWidth + catRadius + 2,
                maxX: worldWidth - wallPadding - catRadius
            };
        }

        function updateCat(cat, deltaSeconds, moveDir, speedMultiplier = 1) {
            cat.hitCooldown = Math.max(0, cat.hitCooldown - deltaSeconds);
            cat.spikeWindow = Math.max(0, cat.spikeWindow - deltaSeconds);
            cat.spikePoseTimer = Math.max(0, cat.spikePoseTimer - deltaSeconds);
            cat.squash *= Math.pow(0.001, deltaSeconds);

            if (cat.diveTimer > 0) {
                cat.diveTimer = Math.max(0, cat.diveTimer - deltaSeconds);
                const elapsed = diveDuration - cat.diveTimer;

                if (elapsed < diveActiveTime) {
                    const slideRatio = 1 - (elapsed / diveActiveTime) * 0.52;
                    cat.velocityX =
                        cat.diveDirection * diveSpeed * slideRatio;
                } else {
                    cat.velocityX *= Math.pow(0.002, deltaSeconds);
                }
            } else {
                const targetVx = moveDir * moveSpeed * speedMultiplier;
                const blend = cat.grounded ? 18 : 11;
                cat.velocityX +=
                    (targetVx - cat.velocityX) *
                    Math.min(1, blend * deltaSeconds);

                if (moveDir !== 0) {
                    cat.facing = moveDir;
                }
            }

            const wasGrounded = cat.grounded;
            cat.velocityY += catGravity * deltaSeconds;
            cat.x += cat.velocityX * deltaSeconds;
            cat.y += cat.velocityY * deltaSeconds;

            const bounds = getCourtBounds(cat.side);
            if (cat.x < bounds.minX) {
                cat.x = bounds.minX;
                if (cat.velocityX < 0) {
                    cat.velocityX = 0;
                }
            } else if (cat.x > bounds.maxX) {
                cat.x = bounds.maxX;
                if (cat.velocityX > 0) {
                    cat.velocityX = 0;
                }
            }

            const floorY = groundY - catRadius;
            if (cat.y >= floorY) {
                cat.y = floorY;
                if (!wasGrounded && cat.velocityY > 180) {
                    cat.squash = 0.2;
                }
                cat.velocityY = 0;
                cat.grounded = true;
                cat.spikeWindow = 0;
            }

            if (cat.grounded && Math.abs(cat.velocityX) > 25 && cat.diveTimer <= 0) {
                cat.runPhase += deltaSeconds * 14;
            }
        }

        function resolveNetCollision() {
            const closestY = clamp(ball.y, netTopY, groundY);
            const dx = ball.x - netX;
            const dy = ball.y - closestY;
            const minDistance = ballRadius + netHalfWidth;
            const distSq = dx * dx + dy * dy;

            if (distSq >= minDistance * minDistance) {
                return;
            }

            let dist = Math.sqrt(distSq);
            let nx;
            let ny;

            if (dist < 0.001) {
                nx = ball.velocityX >= 0 ? -1 : 1;
                ny = -0.3;
                const norm = Math.hypot(nx, ny);
                nx /= norm;
                ny /= norm;
                dist = 0.001;
            } else {
                nx = dx / dist;
                ny = dy / dist;
            }

            const overlap = minDistance - dist;
            ball.x += nx * overlap;
            ball.y += ny * overlap;

            const velocityDot = ball.velocityX * nx + ball.velocityY * ny;
            if (velocityDot < 0) {
                const restitution = closestY === netTopY ? 0.84 : 0.78;
                ball.velocityX -= (1 + restitution) * velocityDot * nx;
                ball.velocityY -= (1 + restitution) * velocityDot * ny;

                // 避免球剛好垂直停在網頂正中央
                if (closestY === netTopY && Math.abs(ball.velocityX) < 55) {
                    ball.velocityX += (dx >= 0 ? 1 : -1) * 75;
                }

                ball.spiked = false;
                ball.powerSpiked = false;
                ball.spin = clamp(ball.velocityX * 0.025, -14, 14);
                // 擦網變向會觸發 AI 真實反應延遲
                triggerAiPerceptionLag(1.18);
            }
        }

        function registerCatTouch(side) {
            if (sideTouchOwner === side) {
                sideTouchCount++;
                if (sideTouchCount > maxTouchesPerSide) {
                    awardPoint(side === "left" ? "right" : "left", "fourHits");
                    return false;
                }
            } else {
                if (sideTouchOwner !== null) {
                    rallyExchangeCount++;
                }
                sideTouchOwner = side;
                sideTouchCount = 1;
            }
            return true;
        }

        function executeSpike(cat, horizontalInput, verticalAim) {
            const aiSpikePowerScale = getAiSpikePowerScale(cat.side);
            if (!registerCatTouch(cat.side)) {
                return;
            }

            const forwardDir = cat.side === "left" ? 1 : -1;
            // 在跳躍最高點附近殺球觸發「暴扣」（Sweet-Spot Power Spike）
            const isSweetSpot =
                cat.y < groundY - 126 && Math.abs(cat.velocityY) < 235;
            const powerScale =
                (isSweetSpot ? 1.13 : 1) *
                aiSpikePowerScale;
            const { vx, vy } = getSpikeVelocity(
                cat.side,
                horizontalInput,
                verticalAim,
                powerScale
            );

            // 前衝助跑可額外帶出少許球速
            const runBonus = Math.max(0, cat.velocityX * forwardDir) * 0.14;

            ball.velocityX = vx + forwardDir * runBonus;
            ball.velocityY = vy;
            ball.spiked = true;
            ball.powerSpiked = isSweetSpot;
            ball.spin = forwardDir * (isSweetSpot ? 32 : 26);
            ball.lastTouchedBy = cat.side;

            cat.spikeWindow = 0;
            cat.spikePoseTimer = 0.26;
            cat.hitCooldown = 0.16;
            cat.squash = -0.22;

            hitStopTimer = isSweetSpot ? 0.068 : 0.052;
            shakeTimer = isSweetSpot ? 0.18 : 0.13;

            if (cat.side === "left") {
                triggerAiPerceptionLag(isSweetSpot ? 1.25 : 1.0);
            }

            if (isSweetSpot) {
                spawnCallout(
                    ball.x,
                    ball.y - 26,
                    isEn() ? "POWER!" : "暴扣！",
                    "#ee6c2b"
                );
            }

            spawnImpactRing(
                ball.x,
                ball.y,
                isSweetSpot ? "#ff6b2b" : "#f5ae35",
                isSweetSpot ? 62 : 50
            );
            spawnParticles(ball.x, ball.y, isSweetSpot ? 20 : 14, {
                minAngle: 0,
                maxAngle: Math.PI * 2,
                minSpeed: isSweetSpot ? 150 : 120,
                maxSpeed: isSweetSpot ? 390 : 340,
                minSize: 3,
                maxSize: isSweetSpot ? 7.5 : 6.5,
                colors: isSweetSpot
                    ? ["#ff7b3b", "#ffd166", "#fff7e0"]
                    : ["#ffd166", "#f4972a", "#fff7e0"],
                life: 0.38,
                gravity: 160
            });
        }

        function resolveCatBallCollision(cat, horizontalInput, verticalAim) {
            const isDiving = cat.diveTimer > diveDuration - diveActiveTime;
            const centerX = isDiving
                ? cat.x + cat.diveDirection * 10
                : cat.x;
            const centerY = isDiving ? cat.y + 8 : cat.y - 3;

            const dx = ball.x - centerX;
            const dy = ball.y - centerY;
            const dist = Math.hypot(dx, dy);
            const effectiveCatRadius = isDiving ? catRadius + 8 : catRadius;
            const minDistance = effectiveCatRadius + ballRadius;
            const spikeDistance = catRadius + ballRadius + 24;
            const contactDistance = Math.max(minDistance, spikeDistance);
            const aiServePowerScale = getAiServePowerScale(cat.side);

            if (cat.ballContactActive) {
                if (dist > contactDistance + 8) {
                    cat.ballContactActive = false;
                } else {
                    return;
                }
            }

            if (cat.hitCooldown > 0) {
                return;
            }

            // 空中殺球判定（比一般碰撞稍微寬鬆，手感像皮卡丘打排球一樣爽快）
            if (
                !cat.grounded &&
                cat.spikeWindow > 0 &&
                dist <= spikeDistance
            ) {
                cat.ballContactActive = true;
                executeSpike(cat, horizontalInput, verticalAim);
                return;
            }

            if (dist >= minDistance) {
                return;
            }

            if (!registerCatTouch(cat.side)) {
                return;
            }

            cat.ballContactActive = true;
            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : -1;
            const overlap = minDistance - dist + 1;

            ball.x += nx * overlap;
            ball.y += ny * overlap;

            const forwardDir = cat.side === "left" ? 1 : -1;
            const wasSpiked = ball.spiked || ball.powerSpiked;

            if (isDiving) {
                // 撲球救球：若接的是對手強殺球，回球會較高且較短（受壓救球），給進攻方趁撲球硬直補刀的機會
                if (wasSpiked) {
                    ball.velocityX = clamp(
                        (forwardDir * 175 + dx * 1.9) * aiServePowerScale,
                        -310,
                        310
                    );
                    ball.velocityY = -650 * aiServePowerScale;
                } else {
                    ball.velocityX = clamp(
                        (forwardDir * 245 + dx * 2.2) * aiServePowerScale,
                        -390,
                        390
                    );
                    ball.velocityY = -620 * aiServePowerScale;
                }
            } else {
                const horizontalKick =
                    (nx * 340 + cat.velocityX * 0.45) * aiServePowerScale;
                ball.velocityX = clamp(horizontalKick, -455, 455);

                if (ny <= 0.35) {
                    // 正常頭頂／掌托擊球：保證清脆的拋物線高度
                    const upwardSpeed = Math.max(
                        575,
                        Math.min(700, Math.abs(ball.velocityY) * 0.78 + 290)
                    ) * aiServePowerScale;
                    ball.velocityY = -upwardSpeed;
                } else {
                    ball.velocityY =
                        Math.max(180, Math.abs(ball.velocityY) * 0.6) *
                        aiServePowerScale;
                }
            }

            ball.spiked = false;
            ball.powerSpiked = false;
            ball.spin = clamp(ball.velocityX * 0.032, -16, 16);
            ball.lastTouchedBy = cat.side;
            cat.hitCooldown = 0.095;
            cat.squash = 0.16;

            if (cat.side === "left") {
                triggerAiPerceptionLag(0.75);
            }

            spawnParticles(
                centerX + nx * effectiveCatRadius,
                centerY + ny * effectiveCatRadius,
                6,
                {
                    minAngle: 0,
                    maxAngle: Math.PI * 2,
                    minSpeed: 55,
                    maxSpeed: 155,
                    minSize: 2.5,
                    maxSize: 5,
                    colors: ["#fff8e8", "#f7cc78"],
                    life: 0.25,
                    gravity: 140
                }
            );
        }

        function updateBallSubstep(stepDt, leftMove, leftAim, rightMove, rightAim) {
            ball.velocityY += ballGravity * stepDt;

            const currentMaxSpeed = getCurrentMaxBallSpeed();
            const speed = Math.hypot(ball.velocityX, ball.velocityY);
            if (speed > currentMaxSpeed) {
                const scale = currentMaxSpeed / speed;
                ball.velocityX *= scale;
                ball.velocityY *= scale;
            }

            ball.x += ball.velocityX * stepDt;
            ball.y += ball.velocityY * stepDt;
            ball.angle += ball.spin * stepDt;

            // 左右牆面反彈（右牆打板反彈會觸發 AI 真實反應延遲）
            if (ball.x < ballRadius) {
                ball.x = ballRadius;
                ball.velocityX = Math.abs(ball.velocityX) * 0.94;
                ball.spin = clamp(ball.velocityY * 0.02, -14, 14);
            } else if (ball.x > worldWidth - ballRadius) {
                ball.x = worldWidth - ballRadius;
                ball.velocityX = -Math.abs(ball.velocityX) * 0.94;
                ball.spin = clamp(-ball.velocityY * 0.02, -14, 14);
                triggerAiPerceptionLag(1.25);
            }

            // 天花板反彈
            if (ball.y < ballRadius) {
                ball.y = ballRadius;
                ball.velocityY = Math.abs(ball.velocityY) * 0.88;
            }

            resolveNetCollision();

            if (rallyState === "playing") {
                resolveCatBallCollision(leftCat, leftMove, leftAim);
                if (rallyState !== "playing") {
                    return;
                }
                resolveCatBallCollision(rightCat, rightMove, rightAim);
                if (rallyState !== "playing") {
                    return;
                }

                if (ball.y + ballRadius >= groundY) {
                    awardPoint(ball.x < netX ? "right" : "left");
                }
            } else if (rallyState === "pointScored") {
                if (ball.y + ballRadius >= groundY) {
                    ball.y = groundY - ballRadius;
                    ball.velocityY = -Math.abs(ball.velocityY) * 0.52;
                    ball.velocityX *= 0.8;
                }
            }
        }

        function update(deltaSeconds) {
            sceneTime += deltaSeconds;
            shakeTimer = Math.max(0, shakeTimer - deltaSeconds);
            updateParticles(deltaSeconds);

            if (matchOver) {
                // 比賽結束後仍讓球自然彈跳停下
                if (ball.y + ballRadius < groundY || Math.abs(ball.velocityY) > 20) {
                    ball.velocityY += ballGravity * deltaSeconds * 0.65;
                    ball.x += ball.velocityX * deltaSeconds * 0.65;
                    ball.y += ball.velocityY * deltaSeconds * 0.65;
                    if (ball.y + ballRadius >= groundY) {
                        ball.y = groundY - ballRadius;
                        ball.velocityY = -Math.abs(ball.velocityY) * 0.45;
                        ball.velocityX *= 0.78;
                    }
                }
                return;
            }

            if (hitStopTimer > 0) {
                hitStopTimer = Math.max(0, hitStopTimer - deltaSeconds);
                return;
            }

            const leftMove = getLeftHorizontalInput();
            const leftAim = getLeftVerticalAim();

            let rightMove = 0;
            let rightSpikeMove = 0;
            let rightAim = 0;
            let rightSpeedMultiplier = 1;

            if (gameMode === "pvp") {
                rightMove = getRightHorizontalInput();
                rightSpikeMove = rightMove;
                rightAim = getRightVerticalAim();
            } else {
                const aiControl = computeAiControl(deltaSeconds);
                rightMove = aiControl.moveDir;
                rightSpikeMove = aiControl.effectiveMoveDir;
                rightAim = aiControl.aimVertical;
                rightSpeedMultiplier = aiControl.speedMultiplier;
            }

            // 持續按住跳躍鍵時落地可順暢續跳
            const touchActions = getHeldTouchActions();
            const leftWantsJump =
                isLeftActionDown("up") ||
                touchActions.has("jump");

            if (leftWantsJump && leftCat.grounded && leftCat.diveTimer <= 0) {
                tryJump(leftCat);
            }

            if (
                gameMode === "pvp" &&
                isKeyDown(...keyBindings.player2.up) &&
                rightCat.grounded &&
                rightCat.diveTimer <= 0
            ) {
                tryJump(rightCat);
            }

            updateCat(leftCat, deltaSeconds, leftMove, 1);
            updateCat(rightCat, deltaSeconds, rightMove, rightSpeedMultiplier);

            if (rallyState === "serving") {
                rallyTimer -= deltaSeconds;
                if (rallyTimer <= 0) {
                    rallyState = "playing";
                    statusElement.textContent = getDefaultStatusText();
                }
                return;
            }

            if (rallyState === "pointScored") {
                // 得分瞬間短暫慢動作彈跳（致敬皮卡丘打排球）
                const slowDt = deltaSeconds * 0.45;
                updateBallSubstep(
                    slowDt,
                    leftMove,
                    leftAim,
                    rightSpikeMove,
                    rightAim
                );
                rallyTimer -= deltaSeconds;

                if (rallyTimer <= 0) {
                    resetRally(lastPointWinner || "left");
                }
                return;
            }

            const subSteps = 2;
            const stepDt = deltaSeconds / subSteps;

            for (let index = 0; index < subSteps; index++) {
                updateBallSubstep(
                    stepDt,
                    leftMove,
                    leftAim,
                    rightSpikeMove,
                    rightAim
                );
                if (rallyState !== "playing") {
                    break;
                }
            }

            if (ball.spiked) {
                ballTrail.push({
                    x: ball.x,
                    y: ball.y,
                    alpha: 0.55
                });
                if (ballTrail.length > 8) {
                    ballTrail.shift();
                }
            }

            for (let index = ballTrail.length - 1; index >= 0; index--) {
                ballTrail[index].alpha -= deltaSeconds * 2.4;
                if (ballTrail[index].alpha <= 0) {
                    ballTrail.splice(index, 1);
                }
            }
        }

        /* =========================================
           繪圖工具與背景
           ========================================= */

        function drawRoundedRect(x, y, width, height, radius) {
            const corner = Math.min(radius, width / 2, height / 2);

            context.beginPath();
            context.moveTo(x + corner, y);
            context.lineTo(x + width - corner, y);
            context.quadraticCurveTo(x + width, y, x + width, y + corner);
            context.lineTo(x + width, y + height - corner);
            context.quadraticCurveTo(
                x + width,
                y + height,
                x + width - corner,
                y + height
            );
            context.lineTo(x + corner, y + height);
            context.quadraticCurveTo(x, y + height, x, y + height - corner);
            context.lineTo(x, y + corner);
            context.quadraticCurveTo(x, y, x + corner, y);
            context.closePath();
        }

        function drawCloud(x, y, scale, fillStyle) {
            context.fillStyle = fillStyle;
            context.beginPath();
            context.ellipse(x, y, 28 * scale, 13 * scale, 0, 0, Math.PI * 2);
            context.ellipse(
                x - 19 * scale,
                y + 3 * scale,
                18 * scale,
                10 * scale,
                0,
                0,
                Math.PI * 2
            );
            context.ellipse(
                x + 20 * scale,
                y + 4 * scale,
                19 * scale,
                10 * scale,
                0,
                0,
                Math.PI * 2
            );
            context.fill();
        }

        function drawBackground() {
            const dark = isDarkTheme();
            const horizonY = 342;

            // 天空漸層
            const skyGradient = context.createLinearGradient(0, 0, 0, horizonY);
            if (dark) {
                skyGradient.addColorStop(0, "#19253d");
                skyGradient.addColorStop(0.58, "#334263");
                skyGradient.addColorStop(1, "#7c5e6b");
            } else {
                skyGradient.addColorStop(0, "#b8e3f6");
                skyGradient.addColorStop(0.62, "#def2fb");
                skyGradient.addColorStop(1, "#f7f5ea");
            }
            context.fillStyle = skyGradient;
            context.fillRect(0, 0, worldWidth, horizonY);

            // 太陽 / 黃昏夕陽
            const sunX = 768;
            const sunY = dark ? 114 : 84;
            const sunGlow = context.createRadialGradient(
                sunX,
                sunY,
                10,
                sunX,
                sunY,
                68
            );
            if (dark) {
                sunGlow.addColorStop(0, "rgba(255, 206, 136, 0.92)");
                sunGlow.addColorStop(0.45, "rgba(247, 152, 102, 0.32)");
                sunGlow.addColorStop(1, "rgba(247, 152, 102, 0)");
            } else {
                sunGlow.addColorStop(0, "rgba(255, 249, 219, 0.96)");
                sunGlow.addColorStop(0.45, "rgba(255, 228, 154, 0.35)");
                sunGlow.addColorStop(1, "rgba(255, 228, 154, 0)");
            }
            context.fillStyle = sunGlow;
            context.beginPath();
            context.arc(sunX, sunY, 68, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = dark ? "#ffd9a0" : "#fff7d6";
            context.beginPath();
            context.arc(sunX, sunY, 26, 0, Math.PI * 2);
            context.fill();

            // 飄動白雲
            const drift = (sceneTime * 9) % (worldWidth + 180);
            const cloudColor = dark
                ? "rgba(255, 228, 214, 0.16)"
                : "rgba(255, 255, 255, 0.72)";
            drawCloud(((120 + drift) % (worldWidth + 160)) - 80, 96, 1.05, cloudColor);
            drawCloud(((430 + drift * 0.7) % (worldWidth + 160)) - 80, 68, 0.78, cloudColor);
            drawCloud(((640 + drift * 0.5) % (worldWidth + 160)) - 80, 148, 0.85, cloudColor);

            // 遠方海面
            const seaGradient = context.createLinearGradient(0, horizonY, 0, groundY);
            if (dark) {
                seaGradient.addColorStop(0, "#233d58");
                seaGradient.addColorStop(1, "#355873");
            } else {
                seaGradient.addColorStop(0, "#70bfd6");
                seaGradient.addColorStop(1, "#a4dbe6");
            }
            context.fillStyle = seaGradient;
            context.fillRect(0, horizonY, worldWidth, groundY - horizonY);

            // 海面細微波光
            context.strokeStyle = dark
                ? "rgba(255, 212, 160, 0.18)"
                : "rgba(255, 255, 255, 0.42)";
            context.lineWidth = 2;
            context.lineCap = "round";

            for (let index = 0; index < 7; index++) {
                const waveX = 56 + index * 114 + Math.sin(sceneTime * 1.4 + index) * 8;
                const waveY = horizonY + 18 + (index % 3) * 18;
                context.beginPath();
                context.moveTo(waveX, waveY);
                context.lineTo(waveX + 34, waveY);
                context.stroke();
            }

            // 沙灘岸線白浪
            context.fillStyle = dark
                ? "rgba(220, 232, 240, 0.14)"
                : "rgba(255, 255, 255, 0.55)";
            context.fillRect(0, groundY - 6, worldWidth, 6);

            // 蜂蜜沙灘地面
            const sandGradient = context.createLinearGradient(0, groundY, 0, worldHeight);
            if (dark) {
                sandGradient.addColorStop(0, "#9b8362");
                sandGradient.addColorStop(0.28, "#836d51");
                sandGradient.addColorStop(1, "#66543e");
            } else {
                sandGradient.addColorStop(0, "#f6e0b5");
                sandGradient.addColorStop(0.28, "#ecd09b");
                sandGradient.addColorStop(1, "#dfc085");
            }
            context.fillStyle = sandGradient;
            context.fillRect(0, groundY, worldWidth, worldHeight - groundY);

            // 沙灘頂端邊線與球場標線
            context.fillStyle = dark
                ? "rgba(255, 236, 200, 0.24)"
                : "rgba(255, 255, 255, 0.72)";
            context.fillRect(0, groundY, worldWidth, 3);

            context.fillStyle = dark
                ? "rgba(255, 238, 210, 0.2)"
                : "rgba(255, 255, 255, 0.56)";
            context.fillRect(26, groundY + 12, worldWidth - 52, 3);
            context.fillRect(netX - 2, groundY + 4, 4, 48);
            // 網前攻擊線（幫助判斷前排吊球與後場深殺空間）
            context.fillStyle = dark
                ? "rgba(255, 238, 210, 0.14)"
                : "rgba(255, 255, 255, 0.4)";
            context.fillRect(netX - 155, groundY + 5, 3, 24);
            context.fillRect(netX + 152, groundY + 5, 3, 24);

            // 細微沙紋
            context.fillStyle = dark
                ? "rgba(56, 42, 26, 0.22)"
                : "rgba(181, 143, 82, 0.18)";
            for (let x = 44; x < worldWidth - 30; x += 84) {
                drawRoundedRect(x, groundY + 34 + (x % 16), 28, 4, 2);
                context.fill();
            }
        }

        function drawNet() {
            const dark = isDarkTheme();
            const poleLeft = netX - netHalfWidth;
            const poleHeight = groundY - netTopY + 12;

            // 網底陰影
            context.fillStyle = "rgba(0, 0, 0, 0.16)";
            context.beginPath();
            context.ellipse(netX, groundY + 12, 18, 5, 0, 0, Math.PI * 2);
            context.fill();

            // 網柱主體
            const poleGradient = context.createLinearGradient(
                poleLeft,
                0,
                poleLeft + netHalfWidth * 2,
                0
            );
            poleGradient.addColorStop(0, dark ? "#d8dde6" : "#ffffff");
            poleGradient.addColorStop(0.55, dark ? "#aab4c4" : "#e7ebf0");
            poleGradient.addColorStop(1, dark ? "#7c8799" : "#c7d0da");

            context.fillStyle = poleGradient;
            drawRoundedRect(poleLeft, netTopY, netHalfWidth * 2, poleHeight, 5);
            context.fill();

            // 網格細紋（表現排球網側面感）
            context.strokeStyle = dark
                ? "rgba(38, 48, 64, 0.45)"
                : "rgba(130, 146, 165, 0.45)";
            context.lineWidth = 1.2;

            for (let y = netTopY + 14; y < groundY - 4; y += 14) {
                context.beginPath();
                context.moveTo(poleLeft + 2, y);
                context.lineTo(poleLeft + netHalfWidth * 2 - 2, y);
                context.stroke();
            }

            // 蜂蜜金色網頂圓頭
            context.fillStyle = "#f4ad38";
            context.beginPath();
            context.arc(netX, netTopY + 2, netHalfWidth + 1.5, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = "rgba(255, 255, 255, 0.55)";
            context.beginPath();
            context.arc(netX - 2, netTopY - 0.5, 2.5, 0, Math.PI * 2);
            context.fill();
        }

        /* =========================================
           三花貓角色繪製（Calico Cat）
           ========================================= */

        function drawCalicoCat(cat) {
            const isLeft = cat.side === "left";
            const isDiving = cat.diveTimer > diveDuration - diveActiveTime;
            const isSpiking = cat.spikePoseTimer > 0;
            const heightAboveGround = Math.max(0, groundY - catRadius - cat.y);

            // 沙灘地面陰影
            const shadowScale = clamp(1 - heightAboveGround / 260, 0.45, 1);
            context.fillStyle = isDarkTheme()
                ? "rgba(0, 0, 0, 0.34)"
                : "rgba(105, 78, 38, 0.22)";
            context.beginPath();
            context.ellipse(
                cat.x,
                groundY + 5,
                (isDiving ? 38 : 29) * shadowScale,
                7 * shadowScale,
                0,
                0,
                Math.PI * 2
            );
            context.fill();

            // 配色：左側蜂蜜三花 vs 右側焦糖三花
            const colors = isLeft
                ? {
                    base: "#fffaf1",
                    shade: "#f3e7d3",
                    orange: "#f19b38",
                    darkPatch: "#3e2d28",
                    outline: "#3b2c27",
                    collar: "#f2b238",
                    bell: "#ffe17d",
                    cheek: "rgba(244, 134, 128, 0.55)"
                }
                : {
                    base: "#fff9f4",
                    shade: "#efe3d8",
                    orange: "#df7c4e",
                    darkPatch: "#37333d",
                    outline: "#342e38",
                    collar: "#4a9ee6",
                    bell: "#e8f2fc",
                    cheek: "rgba(244, 138, 148, 0.52)"
                };

            context.save();
            context.translate(cat.x, cat.y);

            // 跳躍／著地彈性變形
            const scaleX = 1 + cat.squash;
            const scaleY = 1 - cat.squash * 0.85;

            if (isDiving) {
                context.translate(0, 10);
                context.rotate(cat.diveDirection * 0.52);
                context.scale(1.16, 0.86);
            } else {
                const runBob =
                    cat.grounded && Math.abs(cat.velocityX) > 25
                        ? Math.abs(Math.sin(cat.runPhase)) * -3.5
                        : 0;
                const tilt = isSpiking
                    ? cat.facing * 0.26
                    : clamp(cat.velocityX / 1550, -0.14, 0.14);

                context.translate(0, runBob);
                context.rotate(tilt);
                context.scale(scaleX, scaleY);
            }

            // 依面向水平翻轉（讓臉、耳朵與動作統一朝向面向方向）
            const faceDir = cat.facing || (isLeft ? 1 : -1);
            context.scale(faceDir, 1);

            // 1. 尾巴（三花漸段色：奶白 → 橘 → 深棕尖端）
            const tailWag = Math.sin(sceneTime * 7 + (isLeft ? 0 : 2)) * 6;
            context.save();
            context.lineCap = "round";
            context.lineWidth = 10;
            context.strokeStyle = colors.outline;
            context.beginPath();
            context.moveTo(-21, 10);
            context.quadraticCurveTo(-37, 2 + tailWag * 0.5, -34, -13 + tailWag);
            context.stroke();

            context.lineWidth = 6.5;
            context.strokeStyle = colors.orange;
            context.beginPath();
            context.moveTo(-21, 10);
            context.quadraticCurveTo(-37, 2 + tailWag * 0.5, -34, -13 + tailWag);
            context.stroke();

            context.fillStyle = colors.darkPatch;
            context.beginPath();
            context.arc(-34, -13 + tailWag, 4.4, 0, Math.PI * 2);
            context.fill();
            context.restore();

            // 2. 貓耳朵（左耳深色三花、右耳蜂蜜橘三花）
            function drawEar(baseX, tipX, outerColor) {
                context.beginPath();
                context.moveTo(baseX - 9, -18);
                context.quadraticCurveTo(tipX, -42, baseX + 10, -21);
                context.closePath();
                context.fillStyle = outerColor;
                context.fill();
                context.lineWidth = 2.2;
                context.strokeStyle = colors.outline;
                context.stroke();

                // 粉紅內耳
                context.beginPath();
                context.moveTo(baseX - 4, -20);
                context.quadraticCurveTo(tipX, -33, baseX + 5, -22);
                context.closePath();
                context.fillStyle = "#f5b8bc";
                context.fill();
            }

            drawEar(-12, -21, isLeft ? colors.darkPatch : colors.orange);
            drawEar(12, 20, isLeft ? colors.orange : colors.darkPatch);

            // 3. 圓潤貓身體 + 三花花紋（使用 clip 確保斑紋俐落乾淨）
            context.save();
            context.beginPath();
            context.ellipse(0, 1, 29, 27, 0, 0, Math.PI * 2);
            context.fillStyle = colors.base;
            context.fill();
            context.clip();

            // 底部柔和立體陰影
            context.fillStyle = colors.shade;
            context.beginPath();
            context.ellipse(0, 21, 30, 14, 0, 0, Math.PI * 2);
            context.fill();

            // 三花橘色斑塊（額頭右側與背部）
            context.fillStyle = colors.orange;
            context.beginPath();
            context.ellipse(15, -18, 17, 14, 0.3, 0, Math.PI * 2);
            context.fill();

            context.beginPath();
            context.ellipse(-18, 14, 15, 11, -0.3, 0, Math.PI * 2);
            context.fill();

            // 三花深咖／炭黑斑塊（左側頭頂與腰側）
            context.fillStyle = colors.darkPatch;
            context.beginPath();
            context.ellipse(-17, -15, 15, 13, -0.35, 0, Math.PI * 2);
            context.fill();

            context.beginPath();
            context.ellipse(-25, 3, 11, 10, 0.2, 0, Math.PI * 2);
            context.fill();

            context.restore();

            // 身體外框
            context.beginPath();
            context.ellipse(0, 1, 29, 27, 0, 0, Math.PI * 2);
            context.lineWidth = 2.3;
            context.strokeStyle = colors.outline;
            context.stroke();

            // 4. 項圈與小鈴鐺（快速區分 1P 與 2P / 電腦）
            context.strokeStyle = colors.collar;
            context.lineWidth = 4;
            context.lineCap = "round";
            context.beginPath();
            context.arc(6, 10, 15, 0.45, Math.PI - 0.45);
            context.stroke();

            context.fillStyle = colors.bell;
            context.strokeStyle = colors.outline;
            context.lineWidth = 1.5;
            context.beginPath();
            context.arc(10, 24, 4.2, 0, Math.PI * 2);
            context.fill();
            context.stroke();

            // 5. 可愛小腳與擊球貓掌
            const pawSwing =
                cat.grounded && Math.abs(cat.velocityX) > 25
                    ? Math.sin(cat.runPhase) * 5
                    : 0;

            function drawPaw(x, y, radiusX, radiusY, angle) {
                context.save();
                context.translate(x, y);
                context.rotate(angle);
                context.fillStyle = colors.base;
                context.strokeStyle = colors.outline;
                context.lineWidth = 2;
                context.beginPath();
                context.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
                context.fill();
                context.stroke();
                context.restore();
            }

            if (isDiving) {
                drawPaw(24, -4, 9, 5.5, -0.2);
                drawPaw(-22, 14, 8, 5, 0.3);
            } else if (isSpiking) {
                // 殺球高舉揮掌動作
                drawPaw(21, -14, 8.5, 6, -0.55);
                drawPaw(-11, 24, 7, 5, 0.15);
            } else {
                drawPaw(-11 + pawSwing, 25, 7.5, 5, 0);
                drawPaw(12 - pawSwing, 25, 7.5, 5, 0);
                if (!cat.grounded) {
                    drawPaw(19, 3, 6.5, 5, -0.4);
                }
            }

            // 6. 表情（眼睛會微妙盯著排球看！）
            const lookDx = (ball.x - cat.x) * faceDir;
            const lookDy = ball.y - cat.y;
            const lookLen = Math.hypot(lookDx, lookDy) || 1;
            const pupilX = clamp((lookDx / lookLen) * 1.8, -1.8, 1.8);
            const pupilY = clamp((lookDy / lookLen) * 1.6, -1.6, 1.6);

            // 腮紅
            context.fillStyle = colors.cheek;
            context.beginPath();
            context.ellipse(-1, 3, 4.5, 2.7, 0, 0, Math.PI * 2);
            context.ellipse(21, 3, 4.5, 2.7, 0, 0, Math.PI * 2);
            context.fill();

            if (cat.mood === "happy") {
                // 得分開心 ^ ^ 眼
                context.strokeStyle = colors.outline;
                context.lineWidth = 2.3;
                context.lineCap = "round";

                context.beginPath();
                context.arc(3, -3, 4.2, Math.PI + 0.35, -0.35);
                context.stroke();

                context.beginPath();
                context.arc(17, -3, 4.2, Math.PI + 0.35, -0.35);
                context.stroke();
            } else if (cat.mood === "dizzy") {
                // 失分 > < 眼
                context.strokeStyle = colors.outline;
                context.lineWidth = 2.2;
                context.lineCap = "round";

                context.beginPath();
                context.moveTo(0, -6);
                context.lineTo(5, -3);
                context.lineTo(0, 0);
                context.moveTo(20, -6);
                context.lineTo(15, -3);
                context.lineTo(20, 0);
                context.stroke();
            } else {
                // 專注圓眼 + 高光
                [3, 17].forEach(eyeX => {
                    context.fillStyle = colors.outline;
                    context.beginPath();
                    context.arc(
                        eyeX + pupilX * 0.4,
                        -4 + pupilY * 0.4,
                        3.6,
                        0,
                        Math.PI * 2
                    );
                    context.fill();

                    context.fillStyle = "#ffffff";
                    context.beginPath();
                    context.arc(
                        eyeX + pupilX * 0.4 + 1.1,
                        -5.2 + pupilY * 0.4,
                        1.35,
                        0,
                        Math.PI * 2
                    );
                    context.fill();
                });

                if (isSpiking) {
                    // 殺球帥氣眉眼
                    context.strokeStyle = colors.outline;
                    context.lineWidth = 2;
                    context.lineCap = "round";
                    context.beginPath();
                    context.moveTo(0, -10);
                    context.lineTo(7, -7);
                    context.moveTo(20, -10);
                    context.lineTo(14, -7);
                    context.stroke();
                }
            }

            // 小粉鼻 + 貓咪 :3 嘴
            context.fillStyle = "#f2949c";
            context.beginPath();
            context.moveTo(8.5, 0);
            context.lineTo(11.5, 0);
            context.lineTo(10, 2.4);
            context.closePath();
            context.fill();

            context.strokeStyle = colors.outline;
            context.lineWidth = 1.7;
            context.lineCap = "round";
            context.beginPath();
            context.arc(7.5, 3.2, 2.5, 0.15, Math.PI - 0.15);
            context.stroke();
            context.beginPath();
            context.arc(12.5, 3.2, 2.5, 0.15, Math.PI - 0.15);
            context.stroke();

            // 細緻鬍鬚
            context.strokeStyle = "rgba(62, 45, 40, 0.55)";
            context.lineWidth = 1.2;
            context.beginPath();
            context.moveTo(-4, 1);
            context.lineTo(-12, 0);
            context.moveTo(-4, 4);
            context.lineTo(-12, 5.5);
            context.moveTo(23, 1);
            context.lineTo(30, 0);
            context.moveTo(23, 4);
            context.lineTo(30, 5.5);
            context.stroke();

            // 殺球閃光環
            if (isSpiking) {
                context.strokeStyle = "rgba(246, 179, 58, 0.72)";
                context.lineWidth = 2.5;
                context.beginPath();
                context.arc(16, -10, 15, -1.2, 0.9);
                context.stroke();
            }

            context.restore();
        }

        /* =========================================
           蜂蜜排球繪製
           ========================================= */

        function drawVolleyball() {
            // 地面投影（幫助判斷球落點）
            const heightRatio = clamp((groundY - ball.y) / 380, 0, 1);
            const shadowRadiusX = 24 * (1 - heightRatio * 0.58);
            const shadowRadiusY = 6 * (1 - heightRatio * 0.55);

            context.fillStyle = isDarkTheme()
                ? `rgba(0, 0, 0, ${0.34 - heightRatio * 0.18})`
                : `rgba(110, 82, 40, ${0.26 - heightRatio * 0.14})`;
            context.beginPath();
            context.ellipse(
                ball.x,
                groundY + 5,
                shadowRadiusX,
                shadowRadiusY,
                0,
                0,
                Math.PI * 2
            );
            context.fill();

            // 殺球殘影軌跡
            ballTrail.forEach((point, index) => {
                const ratio = (index + 1) / (ballTrail.length + 1);
                context.fillStyle = ball.powerSpiked
                    ? `rgba(255, 112, 48, ${point.alpha * 0.52})`
                    : `rgba(245, 174, 53, ${point.alpha * 0.45})`;
                context.beginPath();
                context.arc(
                    point.x,
                    point.y,
                    ballRadius * (0.58 + ratio * 0.35),
                    0,
                    Math.PI * 2
                );
                context.fill();
            });

            // 殺球光暈
            if (ball.spiked) {
                const glowRadius = ball.powerSpiked
                    ? ballRadius * 1.9
                    : ballRadius * 1.65;
                const glow = context.createRadialGradient(
                    ball.x,
                    ball.y,
                    ballRadius * 0.55,
                    ball.x,
                    ball.y,
                    glowRadius
                );
                if (ball.powerSpiked) {
                    glow.addColorStop(0, "rgba(255, 126, 54, 0.72)");
                    glow.addColorStop(0.55, "rgba(255, 198, 72, 0.36)");
                    glow.addColorStop(1, "rgba(255, 110, 40, 0)");
                } else {
                    glow.addColorStop(0, "rgba(255, 206, 86, 0.58)");
                    glow.addColorStop(1, "rgba(255, 176, 48, 0)");
                }
                context.fillStyle = glow;
                context.beginPath();
                context.arc(ball.x, ball.y, glowRadius, 0, Math.PI * 2);
                context.fill();
            }

            // 排球本體（蜂蜜金 + 奶油白 + 焦糖橘三瓣拼片）
            context.save();
            context.translate(ball.x, ball.y);
            context.rotate(ball.angle);

            context.beginPath();
            context.arc(0, 0, ballRadius, 0, Math.PI * 2);
            context.fillStyle = "#fffaf0";
            context.fill();
            context.clip();

            const panelColors = ["#f6ba42", "#fff9ed", "#ec8c3c"];
            for (let index = 0; index < 3; index++) {
                context.save();
                context.rotate((index * Math.PI * 2) / 3);
                context.fillStyle = panelColors[index];
                context.beginPath();
                context.moveTo(0, 0);
                context.quadraticCurveTo(
                    ballRadius * 0.45,
                    -ballRadius * 0.45,
                    ballRadius * 1.1,
                    -ballRadius * 0.2
                );
                context.arc(0, 0, ballRadius * 1.15, -0.18, (Math.PI * 2) / 3 - 0.18);
                context.closePath();
                context.fill();

                context.strokeStyle = "rgba(88, 56, 30, 0.38)";
                context.lineWidth = 1.6;
                context.beginPath();
                context.moveTo(0, 0);
                context.quadraticCurveTo(
                    ballRadius * 0.45,
                    -ballRadius * 0.45,
                    ballRadius,
                    -ballRadius * 0.2
                );
                context.stroke();
                context.restore();
            }

            // 立體柔和陰影與高光
            const shading = context.createRadialGradient(
                -7,
                -8,
                3,
                0,
                0,
                ballRadius
            );
            shading.addColorStop(0, "rgba(255, 255, 255, 0.45)");
            shading.addColorStop(0.65, "rgba(255, 255, 255, 0)");
            shading.addColorStop(1, "rgba(74, 46, 20, 0.2)");
            context.fillStyle = shading;
            context.fillRect(-ballRadius, -ballRadius, ballRadius * 2, ballRadius * 2);

            context.restore();

            // 外框
            context.beginPath();
            context.arc(ball.x, ball.y, ballRadius, 0, Math.PI * 2);
            context.lineWidth = ball.powerSpiked ? 2.6 : 2.2;
            context.strokeStyle = ball.powerSpiked
                ? "#e04f1a"
                : ball.spiked
                    ? "#d97914"
                    : "#4b3628";
            context.stroke();

            // 發球指示小箭頭
            if (rallyState === "serving") {
                const arrowBob = Math.sin(sceneTime * 10) * 4;
                context.fillStyle = "#f4a534";
                context.beginPath();
                context.moveTo(ball.x, ball.y - ballRadius - 12 + arrowBob);
                context.lineTo(ball.x - 7, ball.y - ballRadius - 22 + arrowBob);
                context.lineTo(ball.x + 7, ball.y - ballRadius - 22 + arrowBob);
                context.closePath();
                context.fill();
            }
        }

        function drawParticles() {
            particles.forEach(particle => {
                const alpha = clamp(particle.life / particle.maxLife, 0, 1);

                if (particle.ring) {
                    const progress = 1 - alpha;
                    const radius = 12 + particle.size * progress;
                    context.strokeStyle = particle.color;
                    context.globalAlpha = alpha * 0.85;
                    context.lineWidth = 3.2 * alpha;
                    context.beginPath();
                    context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
                    context.stroke();
                    context.globalAlpha = 1;
                    return;
                }

                context.fillStyle = particle.color;
                context.globalAlpha = alpha;
                context.beginPath();
                context.arc(
                    particle.x,
                    particle.y,
                    particle.size * (0.45 + alpha * 0.55),
                    0,
                    Math.PI * 2
                );
                context.fill();
                context.globalAlpha = 1;
            });

            // 浮動動作提示（暴扣！／四觸犯規！）
            callouts.forEach(item => {
                const alpha = clamp(item.life / item.maxLife, 0, 1);
                context.save();
                context.globalAlpha = Math.min(1, alpha * 1.4);
                context.font =
                    "800 16px -apple-system, BlinkMacSystemFont, sans-serif";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.lineWidth = 4;
                context.strokeStyle = isDarkTheme()
                    ? "rgba(20, 24, 34, 0.85)"
                    : "rgba(255, 255, 255, 0.92)";
                context.strokeText(item.text, item.x, item.y);
                context.fillStyle = item.color;
                context.fillText(item.text, item.x, item.y);
                context.restore();
            });
        }

        function drawCanvasScoreboard() {
            const dark = isDarkTheme();
            const pillBg = dark
                ? "rgba(24, 28, 40, 0.68)"
                : "rgba(255, 255, 255, 0.78)";
            const pillBorder = dark
                ? "rgba(255, 255, 255, 0.14)"
                : "rgba(0, 0, 0, 0.08)";
            const textPrimary = dark ? "#f5f5f7" : "#1d1d1f";
            const textSecondary = dark ? "#c3c9d4" : "#6e6e73";

            function drawScorePill(x, y, label, score, accentColor) {
                const width = 124;
                const height = 42;
                context.fillStyle = pillBg;
                context.strokeStyle = pillBorder;
                context.lineWidth = 1;
                drawRoundedRect(x, y, width, height, 21);
                context.fill();
                context.stroke();

                context.fillStyle = accentColor;
                context.beginPath();
                context.arc(x + 19, y + height / 2, 5.5, 0, Math.PI * 2);
                context.fill();

                context.fillStyle = textSecondary;
                context.font =
                    "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
                context.textAlign = "left";
                context.textBaseline = "middle";
                context.fillText(label, x + 31, y + height / 2);

                context.fillStyle = textPrimary;
                context.font =
                    "700 20px -apple-system, BlinkMacSystemFont, sans-serif";
                context.textAlign = "right";
                context.fillText(String(score), x + width - 16, y + height / 2 + 0.5);
            }

            function drawTouchDots(centerX, y, count, accentColor) {
                const spacing = 13;
                const startX = centerX - spacing;
                for (let index = 0; index < maxTouchesPerSide; index++) {
                    const active = index < count;
                    const isWarning = active && count >= maxTouchesPerSide;
                    context.beginPath();
                    context.arc(startX + index * spacing, y, 4, 0, Math.PI * 2);
                    context.fillStyle = active
                        ? isWarning
                            ? "#e45735"
                            : accentColor
                        : dark
                            ? "rgba(255, 255, 255, 0.18)"
                            : "rgba(0, 0, 0, 0.14)";
                    context.fill();
                }
            }

            drawScorePill(18, 16, isEn() ? "Honeycat" : "蜂蜜貓", leftScore, "#f19b38");
            drawScorePill(
                worldWidth - 142,
                16,
                getRightPlayerLabel(),
                rightScore,
                "#4a9ee6"
            );

            if (rallyState === "playing" && sideTouchOwner && sideTouchCount > 0) {
                if (sideTouchOwner === "left") {
                    drawTouchDots(80, 68, sideTouchCount, "#f19b38");
                } else {
                    drawTouchDots(worldWidth - 80, 68, sideTouchCount, "#4a9ee6");
                }
            }

            // 中央目標分數標籤
            const centerWidth = 98;
            context.fillStyle = pillBg;
            context.strokeStyle = pillBorder;
            drawRoundedRect(worldWidth / 2 - centerWidth / 2, 20, centerWidth, 30, 15);
            context.fill();
            context.stroke();

            context.fillStyle = textSecondary;
            context.font =
                "600 12px -apple-system, BlinkMacSystemFont, sans-serif";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(
                isEn() ? `Target ${targetScore}` : `目標 ${targetScore} 分`,
                worldWidth / 2,
                35.5
            );
        }

        function drawOverlay(title, subtitle) {
            const dark = isDarkTheme();

            context.fillStyle = dark
                ? "rgba(8, 12, 20, 0.54)"
                : "rgba(245, 245, 247, 0.45)";
            context.fillRect(0, 0, worldWidth, worldHeight);

            const cardWidth = 380;
            const cardHeight = 148;
            const cardX = (worldWidth - cardWidth) / 2;
            const cardY = (worldHeight - cardHeight) / 2 - 12;

            context.save();
            context.shadowColor = "rgba(0, 0, 0, 0.16)";
            context.shadowBlur = 28;
            context.shadowOffsetY = 10;
            context.fillStyle = dark
                ? "rgba(28, 28, 30, 0.94)"
                : "rgba(255, 255, 255, 0.94)";
            drawRoundedRect(cardX, cardY, cardWidth, cardHeight, 24);
            context.fill();
            context.restore();

            context.strokeStyle = dark
                ? "rgba(255, 255, 255, 0.12)"
                : "rgba(0, 0, 0, 0.08)";
            context.lineWidth = 1;
            drawRoundedRect(cardX, cardY, cardWidth, cardHeight, 24);
            context.stroke();

            context.fillStyle = dark ? "#f5f5f7" : "#1d1d1f";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.font =
                "700 28px -apple-system, BlinkMacSystemFont, sans-serif";
            context.fillText(title, worldWidth / 2, cardY + 56);

            context.fillStyle = dark ? "#a1a1a6" : "#6e6e73";
            context.font =
                "500 15px -apple-system, BlinkMacSystemFont, sans-serif";
            context.fillText(subtitle, worldWidth / 2, cardY + 100);
        }

        function syncCanvasResolution() {
            const dpr = Math.max(1, window.devicePixelRatio || 1);
            const rect =
                typeof canvas.getBoundingClientRect === "function"
                    ? canvas.getBoundingClientRect()
                    : null;
            const displayScale =
                rect && rect.width > 0
                    ? (rect.width * dpr) / worldWidth
                    : dpr;
            const renderScale = clamp(Math.max(dpr, displayScale), 1, 3);
            const targetWidth = Math.round(worldWidth * renderScale);
            const targetHeight = Math.round(worldHeight * renderScale);

            if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
                canvas.width = targetWidth;
                canvas.height = targetHeight;
            }
        }

        function draw() {
            syncCanvasResolution();
            const scaleX = canvas.width / worldWidth;
            const scaleY = canvas.height / worldHeight;
            context.setTransform(scaleX, 0, 0, scaleY, 0, 0);
            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = "high";

            context.save();

            if (shakeTimer > 0 && !paused) {
                const intensity = (shakeTimer / 0.16) * 4.5;
                const offsetX = (Math.random() * 2 - 1) * intensity;
                const offsetY = (Math.random() * 2 - 1) * intensity;
                context.translate(offsetX, offsetY);
            }

            drawBackground();
            drawNet();
            drawCalicoCat(leftCat);
            drawCalicoCat(rightCat);
            drawVolleyball();
            drawParticles();
            drawCanvasScoreboard();

            context.restore();

            if (paused) {
                drawOverlay(
                    isEn() ? "Paused" : "已暫停",
                    isEn()
                        ? "Press P or the top Pause button to resume"
                        : "按 P 鍵或平台暫停按鈕繼續比賽"
                );
            } else if (matchOver) {
                const leftWon = leftScore > rightScore;
                const title = leftWon
                    ? (isEn() ? "Honeycat Wins!" : "蜂蜜貓獲勝！")
                    : gameMode === "cpu"
                        ? (isEn() ? "Match Over" : "比賽結束")
                        : (isEn() ? "2P Caramel Wins!" : "2P 焦糖貓獲勝！");
                drawOverlay(
                    title,
                    isEn()
                        ? `${leftScore} : ${rightScore}   Press Restart or R to play again`
                        : `${leftScore} : ${rightScore}　按「重新開始」或 R 鍵再戰`
                );
            }
        }

        /* =========================================
           遊戲主迴圈
           ========================================= */

        function animationLoop(timestamp) {
            if (destroyed || paused) {
                animationFrameId = null;
                return;
            }

            if (previousFrameTime === null) {
                previousFrameTime = timestamp;
            }

            const deltaSeconds = Math.min(
                (timestamp - previousFrameTime) / 1000,
                0.032
            );
            previousFrameTime = timestamp;

            update(deltaSeconds);
            draw();

            if (!destroyed && !paused) {
                animationFrameId =
                    window.requestAnimationFrame(animationLoop);
            } else {
                animationFrameId = null;
            }
        }

        function startAnimation() {
            if (animationFrameId !== null || destroyed || paused) {
                return;
            }

            previousFrameTime = null;
            animationFrameId = window.requestAnimationFrame(animationLoop);
        }

        function stopAnimation() {
            if (animationFrameId !== null) {
                window.cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
        }

        /* =========================================
           事件處理
           ========================================= */

        function getNormalizedKey(event) {
            return api.utils && typeof api.utils.normalizeKeyboardKey === "function"
                ? api.utils.normalizeKeyboardKey(event)
                : event.key.toLowerCase();
        }

        function addCapturedBinding(key) {
            const conflictingBinding = Object.entries(keyBindings).some(
                ([player, bindings]) =>
                    Object.entries(bindings).some(
                        ([action, boundKeys]) =>
                            boundKeys.includes(key) &&
                            `${player}.${action}` !== capturingBinding
                    )
            );

            if (
                !supportedBindingKeys.has(key) ||
                key === "p" ||
                conflictingBinding
            ) {
                keyboardSettingsFeedback.textContent = conflictingBinding
                    ? (isEn() ? "That key is already assigned." : "此按鍵已指派給其他操作。")
                    : (isEn() ? "That key cannot be used here." : "此按鍵無法使用。");
                return;
            }

            const [player, action] = capturingBinding.split(".");
            if (keyBindings[player][action].includes(key)) {
                keyboardSettingsFeedback.textContent = isEn()
                    ? "That action already includes this key."
                    : "此操作已包含這個按鍵。";
                return;
            }

            keyBindings[player][action].push(key);
            capturingBinding = null;
            keyboardSettingsFeedback.textContent = isEn()
                ? "Shortcut added and saved."
                : "快捷鍵已新增並儲存。";
            saveKeyboardBindings();
        }

        function handlePointerBindingCapture(event) {
            if (!capturingBinding || event.pointerType !== "mouse") {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            const [, action] = capturingBinding.split(".");
            if (action !== "up" && action !== "action") {
                keyboardSettingsFeedback.textContent = isEn()
                    ? "Mouse buttons can only be assigned to jump or dive / spike."
                    : "滑鼠按鍵只能指派給跳躍或撲球／扣球。";
                return;
            }

            const mouseBinding = event.button === 0
                ? "mouseleft"
                : event.button === 2
                    ? "mouseright"
                    : null;
            if (!mouseBinding) {
                keyboardSettingsFeedback.textContent = isEn()
                    ? "Use the left or right mouse button."
                    : "請使用滑鼠左鍵或右鍵。";
                return;
            }

            addCapturedBinding(mouseBinding);
        }

        function handleKeyDown(event) {
            if (event.ctrlKey || event.altKey || event.metaKey) {
                return;
            }

            const key = getNormalizedKey(event);

            if (capturingBinding) {
                event.preventDefault();
                if (key === "escape") {
                    capturingBinding = null;
                    keyboardSettingsFeedback.textContent = "";
                    renderKeyboardBindings();
                    return;
                }

                addCapturedBinding(key);
                return;
            }

            if (!keyboardSettingsPanel.hidden) {
                if (key === "escape") {
                    setKeyboardSettingsOpen(false);
                }
                return;
            }

            if (
                event.target instanceof HTMLElement &&
                (
                    event.target.isContentEditable ||
                    event.target.closest("input, textarea, select") ||
                    (
                        event.target.closest("button") &&
                        (key === "enter" || key === " ")
                    )
                )
            ) {
                return;
            }

            if (key === "p" && !event.repeat && !matchOver) {
                event.preventDefault();
                togglePause();
                api.reportValidAction?.();
                return;
            }

            const controlKeys = Object.values(keyBindings).flatMap(bindings =>
                Object.values(bindings).flat()
            );

            if (!controlKeys.includes(key) || matchOver) {
                return;
            }

            event.preventDefault();
            pressedKeys.add(key);

            if (paused) {
                return;
            }

            if (!event.repeat) {
                api.reportValidAction?.();

                if (isLeftActionKey("up", key)) {
                    tryJump(leftCat);
                } else if (isLeftActionKey("action", key)) {
                    tryAction(leftCat, getLeftHorizontalInput());
                } else if (
                    gameMode === "pvp" &&
                    keyBindings.player2.up.includes(key)
                ) {
                    tryJump(rightCat);
                } else if (
                    gameMode === "pvp" &&
                    keyBindings.player2.action.includes(key)
                ) {
                    tryAction(rightCat, getRightHorizontalInput());
                }
            }

            startAnimation();
        }

        function handleKeyUp(event) {
            pressedKeys.delete(getNormalizedKey(event));
            pressedKeys.delete(event.key.toLowerCase());
        }

        function handleCanvasPointerDown(event) {
            event.preventDefault();

            if (event.pointerType === "touch") {
                wrapper.classList.add("is-touch");
                statusElement.textContent = getDefaultStatusText();
                return;
            }

            if (event.pointerType !== "mouse" || matchOver) {
                return;
            }

            const mouseBinding = event.button === 0
                ? "mouseleft"
                : event.button === 2
                    ? "mouseright"
                    : null;
            if (!mouseBinding) {
                return;
            }

            const controlKeys = Object.values(keyBindings).flatMap(bindings =>
                Object.values(bindings).flat()
            );
            if (!controlKeys.includes(mouseBinding)) {
                return;
            }

            try {
                canvas.setPointerCapture(event.pointerId);
            } catch {
                // Synthetic events may not have an active pointer.
            }
            activeMouseBindings.set(event.pointerId, mouseBinding);
            pressedKeys.add(mouseBinding);

            if (paused) {
                return;
            }

            api.reportValidAction?.();
            if (isLeftActionKey("up", mouseBinding)) {
                tryJump(leftCat);
            } else if (isLeftActionKey("action", mouseBinding)) {
                tryAction(leftCat, getLeftHorizontalInput());
            } else if (
                gameMode === "pvp" &&
                keyBindings.player2.up.includes(mouseBinding)
            ) {
                tryJump(rightCat);
            } else if (
                gameMode === "pvp" &&
                keyBindings.player2.action.includes(mouseBinding)
            ) {
                tryAction(rightCat, getRightHorizontalInput());
            }

            startAnimation();
        }

        function handleCanvasPointerUp(event) {
            if (event.pointerType !== "mouse") {
                return;
            }

            const mouseBinding = activeMouseBindings.get(event.pointerId);
            if (!mouseBinding) {
                return;
            }

            activeMouseBindings.delete(event.pointerId);
            if (![...activeMouseBindings.values()].includes(mouseBinding)) {
                pressedKeys.delete(mouseBinding);
            }
        }

        function handleContextMenu(event) {
            if (
                capturingBinding ||
                (
                    keyboardSettingsPanel.contains(event.target) &&
                    event.button === 2
                ) ||
                (
                    canvas.contains(event.target) &&
                    Object.values(keyBindings).some(bindings =>
                        Object.values(bindings).some(keys =>
                            keys.includes("mouseright")
                        )
                    )
                )
            ) {
                event.preventDefault();
            }
        }

        function handleWindowBlur() {
            pressedKeys.clear();
            heldPointers.clear();
            activeMouseBindings.clear();
            buttonBindings.forEach(({ button }) => {
                button.classList.remove("is-pressed");
            });
        }

        function handleKeyboardSettingsButtonClick() {
            setKeyboardSettingsOpen(keyboardSettingsPanel.hidden);
        }

        function handleKeyboardBindingsClick(event) {
            const button = event.target.closest("button");
            if (!button || !keyboardBindings.contains(button)) {
                return;
            }

            if (button.dataset.removeBinding) {
                const [player, action] = button.dataset.removeBinding.split(".");
                if (keyBindings[player][action].length === 1) {
                    keyboardSettingsFeedback.textContent = isEn()
                        ? "Each action must keep at least one key."
                        : "每項操作至少需要保留一個按鍵。";
                    return;
                }

                keyBindings[player][action] = keyBindings[player][action].filter(
                    key => key !== button.dataset.key
                );
                keyboardSettingsFeedback.textContent = isEn()
                    ? "Keyboard shortcut removed."
                    : "快捷鍵已移除。";
                saveKeyboardBindings();
                return;
            }

            if (!button.dataset.binding) {
                return;
            }

            capturingBinding = button.dataset.binding;
            keyboardSettingsFeedback.textContent = isEn()
                ? "Press a key to add. Escape cancels."
                : "請按下要新增的按鍵；按 Esc 取消。";
            renderKeyboardBindings();
            button.focus();
        }

        function handleResetKeyboardBindings() {
            const defaults = copyKeyBindings(defaultKeyBindings);
            keyBindings.player1 = defaults.player1;
            keyBindings.player2 = defaults.player2;
            capturingBinding = null;
            keyboardSettingsFeedback.textContent = isEn()
                ? "Default controls restored."
                : "已恢復預設鍵盤設定。";
            saveKeyboardBindings();
        }

        function handleCloseKeyboardSettings() {
            setKeyboardSettingsOpen(false);
        }

        function handleModeChange() {
            gameMode = modeField.select.value === "pvp" ? "pvp" : "cpu";
            window.MiniArcadeStorage.setSetting(MODE_SETTING, gameMode);
            modeField.select.blur();
            resetMatch();
        }

        function handleDifficultyChange() {
            const selected = difficultyField.select.value;
            if (Object.prototype.hasOwnProperty.call(difficultyPresets, selected)) {
                difficulty = selected;
                window.MiniArcadeStorage.setSetting(
                    DIFFICULTY_SETTING,
                    difficulty
                );
                difficultyField.select.blur();
                resetMatch();
            }
        }

        function handleTargetChange() {
            const selected = Number(targetField.select.value);
            if (targetScoreOptions.includes(selected)) {
                targetScore = selected;
                window.MiniArcadeStorage.setSetting(
                    TARGET_SCORE_SETTING,
                    targetScore
                );
                targetField.select.blur();
                resetMatch();
            }
        }

        /* =========================================
           平台生命週期 API
           ========================================= */

        function togglePause() {
            if (destroyed || matchOver) {
                return;
            }

            paused = !paused;

            if (paused) {
                stopAnimation();
                statusElement.textContent = isEn() ? "Paused" : "已暫停";
            } else {
                statusElement.textContent = getDefaultStatusText();
                startAnimation();
            }

            draw();
        }

        function destroy() {
            if (destroyed) {
                return;
            }

            destroyed = true;
            stopAnimation();
            pressedKeys.clear();
            heldPointers.clear();
            activeMouseBindings.clear();

            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("keyup", handleKeyUp);
            document.removeEventListener(
                "pointerdown",
                handlePointerBindingCapture,
                true
            );
            document.removeEventListener("contextmenu", handleContextMenu);
            window.removeEventListener("blur", handleWindowBlur);
            window.removeEventListener("resize", draw);
            canvas.removeEventListener("pointerdown", handleCanvasPointerDown);
            canvas.removeEventListener("pointerup", handleCanvasPointerUp);
            canvas.removeEventListener("pointercancel", handleCanvasPointerUp);
            canvas.removeEventListener("lostpointercapture", handleCanvasPointerUp);
            keyboardSettingsButton.removeEventListener(
                "click",
                handleKeyboardSettingsButtonClick
            );
            keyboardBindings.removeEventListener(
                "click",
                handleKeyboardBindingsClick
            );
            resetKeyboardBindingsButton.removeEventListener(
                "click",
                handleResetKeyboardBindings
            );
            closeKeyboardSettingsButton.removeEventListener(
                "click",
                handleCloseKeyboardSettings
            );
            modeField.select.removeEventListener("change", handleModeChange);
            difficultyField.select.removeEventListener(
                "change",
                handleDifficultyChange
            );
            targetField.select.removeEventListener("change", handleTargetChange);

            buttonBindings.forEach(binding => {
                binding.button.removeEventListener(
                    "pointerdown",
                    binding.pointerDown
                );
                binding.button.removeEventListener(
                    "pointerup",
                    binding.pointerUp
                );
                binding.button.removeEventListener(
                    "pointercancel",
                    binding.pointerUp
                );
                binding.button.removeEventListener(
                    "lostpointercapture",
                    binding.pointerUp
                );
            });
        }

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("keyup", handleKeyUp);
        document.addEventListener(
            "pointerdown",
            handlePointerBindingCapture,
            true
        );
        document.addEventListener("contextmenu", handleContextMenu);
        window.addEventListener("blur", handleWindowBlur);
        window.addEventListener("resize", draw);
        canvas.addEventListener("pointerdown", handleCanvasPointerDown);
        canvas.addEventListener("pointerup", handleCanvasPointerUp);
        canvas.addEventListener("pointercancel", handleCanvasPointerUp);
        canvas.addEventListener("lostpointercapture", handleCanvasPointerUp);
        keyboardSettingsButton.addEventListener(
            "click",
            handleKeyboardSettingsButtonClick
        );
        keyboardBindings.addEventListener("click", handleKeyboardBindingsClick);
        resetKeyboardBindingsButton.addEventListener(
            "click",
            handleResetKeyboardBindings
        );
        closeKeyboardSettingsButton.addEventListener(
            "click",
            handleCloseKeyboardSettings
        );
        modeField.select.addEventListener("change", handleModeChange);
        difficultyField.select.addEventListener(
            "change",
            handleDifficultyChange
        );
        targetField.select.addEventListener("change", handleTargetChange);

        updateHud();
        api.updateScore(0);
        resetRally("left");
        draw();
        startAnimation();

        return {
            togglePause,
            isPaused: () => paused,
            refresh: draw,
            destroy
        };
    }
};
