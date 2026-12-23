/**
 * Honeycat Arcade
 * Breakout Game
 */

window.MiniArcadeGames = window.MiniArcadeGames || {};

window.MiniArcadeGames.breakout = {
    id: "breakout",
    name: "打磚塊",
    icon: "🧱",
    description: "移動底板反彈小球，清除磚塊並接住掉落道具。",
    category: "Arcade",
    tags: ["單人", "觸控友善"],

    instructions: `
        <p><strong>遊戲目標</strong></p>
        <p>用底板反彈小球，清除所有磚塊。失去 3 顆球就會結束遊戲。</p>
        <p><strong>操作方式</strong></p>
        <ul>
            <li>滑鼠移動或拖曳：移動底板</li>
            <li>← / →：移動底板</li>
            <li>空白鍵：發球、暫停或繼續</li>
            <li>手機或平板：在遊戲區拖曳底板，點一下即可發球</li>
        </ul>
        <p><strong>道具</strong></p>
        <p>接住掉落道具可加寬底板、增加小球或減慢球速。</p>
    `,

    getInstructions() {
        const isEn =
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.getLanguage === "function" &&
            window.MiniArcadeI18n.getLanguage() === "en";

        if (isEn) {
            return `
        <p><strong>Objective</strong></p>
        <p>Use the paddle to bounce the ball and clear every brick. The game ends after losing 3 balls.</p>
        <p><strong>Controls</strong></p>
        <ul>
            <li>Move or drag the mouse: Move the paddle</li>
            <li>← / →: Move the paddle</li>
            <li>Space: Serve, pause, or resume</li>
            <li>Touch devices: Drag the paddle and tap to serve</li>
        </ul>
        <p><strong>Power-ups</strong></p>
        <p>Catch falling power-ups to widen the paddle, add a ball, or slow the balls.</p>
    `;
        }

        return this.instructions;
    },

    launch(container, api) {
        const width = 760;
        const height = 460;
        const paddleHeight = 14;
        const paddleBaseWidth = 116;
        const paddleWideWidth = 174;
        const ballRadius = 8;
        const maximumBalls = 12;
        const brickColumns = 10;
        const brickRows = 5;
        const brickWidth = 62;
        const brickHeight = 18;
        const brickGap = 8;
        const brickLeft = (width - brickColumns * brickWidth -
            (brickColumns - 1) * brickGap) / 2;
        const brickTop = 62;
        const powerUpDuration = 8;
        const slowFactor = 0.72;
        const brickColors = [
            "#ef6a62",
            "#f18e55",
            "#e9b64d",
            "#64ad91",
            "#6a9fe0"
        ];
        const powerUpTypes = ["wide", "multi", "slow"];
        const wrapper = document.createElement("section");
        const canvas = document.createElement("canvas");
        const statusElement = document.createElement("p");
        const context = canvas.getContext("2d");
        const gameWindow = container.closest(".game-window");

        if (!context) {
            throw new Error("Honeycat Arcade: Unable to create Breakout canvas.");
        }

        wrapper.className = "breakout-game";
        canvas.className = "breakout-canvas";
        canvas.width = width;
        canvas.height = height;
        canvas.tabIndex = 0;
        canvas.setAttribute("role", "application");
        canvas.setAttribute(
            "aria-label",
            isEnglish()
                ? "Breakout game. Move the paddle with the mouse or arrow keys."
                : "打磚塊遊戲。使用滑鼠或方向鍵移動底板。"
        );
        statusElement.className = "breakout-status";
        statusElement.setAttribute("aria-live", "polite");
        wrapper.appendChild(canvas);
        wrapper.appendChild(statusElement);
        container.appendChild(wrapper);

        let paddle = {
            x: (width - paddleBaseWidth) / 2,
            y: height - 38,
            width: paddleBaseWidth
        };
        let balls = [];
        let bricks = [];
        let powerUps = [];
        let score = 0;
        let lives = 3;
        let state = "ready";
        let paused = false;
        let destroyed = false;
        let recordedResult = false;
        let animationFrameId = null;
        let previousFrameTime = null;
        let wideRemaining = 0;
        let slowRemaining = 0;
        let leftPressed = false;
        let rightPressed = false;

        function isEnglish() {
            return Boolean(
                window.MiniArcadeI18n &&
                typeof window.MiniArcadeI18n.getLanguage === "function" &&
                window.MiniArcadeI18n.getLanguage() === "en"
            );
        }

        function setStatus(english, chinese) {
            statusElement.textContent = isEnglish() ? english : chinese;
        }

        function createBricks() {
            return Array.from({ length: brickRows * brickColumns }, (_, index) => {
                const row = Math.floor(index / brickColumns);
                const column = index % brickColumns;

                return {
                    x: brickLeft + column * (brickWidth + brickGap),
                    y: brickTop + row * (brickHeight + brickGap),
                    width: brickWidth,
                    height: brickHeight,
                    color: brickColors[row],
                    active: true
                };
            });
        }

        function resetGame() {
            score = 0;
            lives = 3;
            state = "ready";
            paused = false;
            recordedResult = false;
            balls = [];
            bricks = createBricks();
            powerUps = [];
            wideRemaining = 0;
            slowRemaining = 0;
            paddle.width = paddleBaseWidth;
            paddle.x = (width - paddle.width) / 2;
            previousFrameTime = null;
            api.markGameInProgress?.();
            api.updateScore(score);
            setStatus(
                "Move the paddle and press Space or click to serve.",
                "移動底板後按空白鍵或點擊畫面發球。"
            );
            draw();
        }

        function makeBall(x, y, angle, speed) {
            return {
                x,
                y,
                vx: Math.sin(angle) * speed,
                vy: -Math.cos(angle) * speed
            };
        }

        function serve() {
            if (state === "won" || state === "lost") {
                resetGame();
            }

            if (state !== "ready" || paused) {
                return;
            }

            state = "playing";
            balls = [
                makeBall(
                    paddle.x + paddle.width / 2,
                    paddle.y - ballRadius - 1,
                    Math.PI / 4,
                    360 * (slowRemaining > 0 ? slowFactor : 1)
                )
            ];
            previousFrameTime = null;
            setStatus(
                "Clear the bricks and catch any falling power-ups.",
                "清除所有磚塊，並接住掉落的道具。"
            );
            startAnimation();
            draw();
        }

        function finishGame(won) {
            if (recordedResult) {
                return;
            }

            state = won ? "won" : "lost";
            paused = false;
            recordedResult = true;
            stopAnimation();
            setStatus(
                won
                    ? "All bricks cleared! Press Space to play again."
                    : "Game over. Press Space to try again.",
                won
                    ? "磚塊全數清除！按空白鍵再玩一次。"
                    : "遊戲結束，按空白鍵再試一次。"
            );
            api.recordScore(score);
            draw();
        }

        function setPaddleCenter(centerX) {
            paddle.x = Math.max(
                0,
                Math.min(width - paddle.width, centerX - paddle.width / 2)
            );
        }

        function getCanvasX(event) {
            const bounds = canvas.getBoundingClientRect();
            return (event.clientX - bounds.left) * (width / bounds.width);
        }

        function applyPowerUp(type) {
            if (type === "wide") {
                if (wideRemaining === 0) {
                    paddle.x -= (paddleWideWidth - paddle.width) / 2;
                }
                wideRemaining = powerUpDuration;
                paddle.width = paddleWideWidth;
                paddle.x = Math.max(0, Math.min(width - paddle.width, paddle.x));
                setStatus(
                    "Wide paddle active for 8 seconds.",
                    "加寬底板效果已啟動，持續 8 秒。"
                );
            } else if (type === "multi" && balls.length > 0) {
                const sourceBalls = balls.slice();
                sourceBalls.forEach(ball => {
                    if (balls.length >= maximumBalls) {
                        return;
                    }

                    const speed = Math.hypot(ball.vx, ball.vy);
                    const angle = Math.atan2(ball.vx, -ball.vy);
                    balls.push(makeBall(ball.x, ball.y, angle + 0.3, speed));
                    if (balls.length < maximumBalls) {
                        balls.push(makeBall(ball.x, ball.y, angle - 0.3, speed));
                    }
                });
                setStatus(
                    "Multi-ball power-up!",
                    "多球道具已啟動！"
                );
            } else if (type === "slow" && slowRemaining === 0) {
                balls.forEach(ball => {
                    ball.vx *= slowFactor;
                    ball.vy *= slowFactor;
                });
                slowRemaining = powerUpDuration;
                setStatus(
                    "Slow ball active for 8 seconds.",
                    "減速球效果已啟動，持續 8 秒。"
                );
            }
        }

        function updatePowerUps(deltaSeconds) {
            powerUps = powerUps.filter(powerUp => {
                powerUp.y += 120 * deltaSeconds;
                const caught =
                    powerUp.y + powerUp.size >= paddle.y &&
                    powerUp.y <= paddle.y + paddleHeight &&
                    powerUp.x + powerUp.size >= paddle.x &&
                    powerUp.x <= paddle.x + paddle.width;

                if (caught) {
                    applyPowerUp(powerUp.type);
                    return false;
                }
                return powerUp.y < height;
            });
        }

        function hitBrick(ball, brick) {
            const overlapX =
                ballRadius + brick.width / 2 -
                Math.abs(ball.x - (brick.x + brick.width / 2));
            const overlapY =
                ballRadius + brick.height / 2 -
                Math.abs(ball.y - (brick.y + brick.height / 2));

            if (overlapX <= 0 || overlapY <= 0) {
                return false;
            }

            brick.active = false;
            if (overlapX < overlapY) {
                ball.vx *= -1;
            } else {
                ball.vy *= -1;
            }

            score += 10;
            api.updateScore(score);

            if (Math.random() < 0.18) {
                powerUps.push({
                    x: brick.x + brick.width / 2 - 11,
                    y: brick.y + brick.height,
                    size: 22,
                    type: powerUpTypes[
                        Math.floor(Math.random() * powerUpTypes.length)
                    ]
                });
            }

            return true;
        }

        function updateBall(ball, deltaSeconds) {
            const speed = Math.hypot(ball.vx, ball.vy);
            const steps = Math.max(
                1,
                Math.ceil((speed * deltaSeconds) / (ballRadius * 0.75))
            );
            const stepSeconds = deltaSeconds / steps;

            for (let step = 0; step < steps; step++) {
                ball.x += ball.vx * stepSeconds;
                ball.y += ball.vy * stepSeconds;

                if (ball.x - ballRadius < 0) {
                    ball.x = ballRadius;
                    ball.vx = Math.abs(ball.vx);
                } else if (ball.x + ballRadius > width) {
                    ball.x = width - ballRadius;
                    ball.vx = -Math.abs(ball.vx);
                }

                if (ball.y - ballRadius < 0) {
                    ball.y = ballRadius;
                    ball.vy = Math.abs(ball.vy);
                }

                if (
                    ball.vy > 0 &&
                    ball.y + ballRadius >= paddle.y &&
                    ball.y - ballRadius <= paddle.y + paddleHeight &&
                    ball.x >= paddle.x - ballRadius &&
                    ball.x <= paddle.x + paddle.width + ballRadius
                ) {
                    const hitPosition =
                        (ball.x - (paddle.x + paddle.width / 2)) /
                        (paddle.width / 2);
                    const angle = Math.max(
                        -1.05,
                        Math.min(1.05, hitPosition * 1.05)
                    );
                    const currentSpeed = Math.hypot(ball.vx, ball.vy);
                    ball.vx = Math.sin(angle) * currentSpeed;
                    ball.vy = -Math.cos(angle) * currentSpeed;
                    ball.y = paddle.y - ballRadius - 1;
                }

                for (const brick of bricks) {
                    if (brick.active && hitBrick(ball, brick)) {
                        break;
                    }
                }
            }
        }

        function update(deltaSeconds) {
            if (state !== "playing" || paused) {
                return;
            }

            if (leftPressed !== rightPressed) {
                setPaddleCenter(
                    paddle.x + paddle.width / 2 +
                        (rightPressed ? 1 : -1) * 520 * deltaSeconds
                );
            }

            if (wideRemaining > 0) {
                wideRemaining = Math.max(0, wideRemaining - deltaSeconds);
                if (wideRemaining === 0) {
                    const centerX = paddle.x + paddle.width / 2;
                    paddle.width = paddleBaseWidth;
                    setPaddleCenter(centerX);
                }
            }

            if (slowRemaining > 0) {
                slowRemaining = Math.max(0, slowRemaining - deltaSeconds);
                if (slowRemaining === 0) {
                    balls.forEach(ball => {
                        ball.vx /= slowFactor;
                        ball.vy /= slowFactor;
                    });
                }
            }

            updatePowerUps(deltaSeconds);
            balls.forEach(ball => updateBall(ball, deltaSeconds));
            balls = balls.filter(ball => ball.y - ballRadius <= height);

            if (bricks.every(brick => !brick.active)) {
                finishGame(true);
                return;
            }

            if (balls.length === 0) {
                lives--;
                if (lives <= 0) {
                    finishGame(false);
                } else {
                    state = "ready";
                    setStatus(
                        `${lives} lives left. Press Space or click to serve.`,
                        `還剩 ${lives} 條命，按空白鍵或點擊畫面發球。`
                    );
                }
            }
        }

        function draw() {
            context.clearRect(0, 0, width, height);
            context.fillStyle = getComputedStyle(canvas).backgroundColor;
            context.fillRect(0, 0, width, height);

            context.save();
            context.strokeStyle = "rgba(120, 130, 145, 0.22)";
            context.lineWidth = 1;
            context.strokeRect(12.5, 12.5, width - 25, height - 25);

            bricks.forEach(brick => {
                if (!brick.active) {
                    return;
                }

                context.fillStyle = brick.color;
                context.beginPath();
                context.roundRect(
                    brick.x,
                    brick.y,
                    brick.width,
                    brick.height,
                    5
                );
                context.fill();
            });

            powerUps.forEach(powerUp => {
                const colors = {
                    wide: "#3d9b78",
                    multi: "#6d83d8",
                    slow: "#d08b3f"
                };
                const labels = { wide: "W", multi: "M", slow: "S" };
                context.fillStyle = colors[powerUp.type];
                context.beginPath();
                context.roundRect(
                    powerUp.x,
                    powerUp.y,
                    powerUp.size,
                    powerUp.size,
                    6
                );
                context.fill();
                context.fillStyle = "#ffffff";
                context.font = "700 13px sans-serif";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.fillText(
                    labels[powerUp.type],
                    powerUp.x + powerUp.size / 2,
                    powerUp.y + powerUp.size / 2
                );
            });

            context.fillStyle = "#263747";
            context.beginPath();
            context.roundRect(
                paddle.x,
                paddle.y,
                paddle.width,
                paddleHeight,
                7
            );
            context.fill();

            const visibleBalls = balls.length > 0
                ? balls
                : state === "ready"
                    ? [{
                        x: paddle.x + paddle.width / 2,
                        y: paddle.y - ballRadius - 1
                    }]
                    : [];
            visibleBalls.forEach(ball => {
                context.fillStyle = "#f5f7fa";
                context.beginPath();
                context.arc(ball.x, ball.y, ballRadius, 0, Math.PI * 2);
                context.fill();
            });

            context.fillStyle = "rgba(38, 55, 71, 0.76)";
            context.font = "600 14px sans-serif";
            context.textAlign = "left";
            context.textBaseline = "top";
            context.fillText(
                isEnglish() ? `Lives: ${lives}` : `生命：${lives}`,
                22,
                20
            );

            if (wideRemaining > 0 || slowRemaining > 0) {
                const effects = [];
                if (wideRemaining > 0) {
                    effects.push(isEnglish() ? "Wide" : "加寬");
                }
                if (slowRemaining > 0) {
                    effects.push(isEnglish() ? "Slow" : "減速");
                }
                context.textAlign = "right";
                context.fillText(effects.join(" · "), width - 22, 20);
            }

            context.restore();

            if (paused || state === "won" || state === "lost") {
                context.fillStyle = "rgba(20, 27, 35, 0.58)";
                context.fillRect(0, 0, width, height);
                context.fillStyle = "#ffffff";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.font = "700 26px sans-serif";
                context.fillText(
                    paused
                        ? (isEnglish() ? "Paused" : "已暫停")
                        : state === "won"
                            ? (isEnglish() ? "You win!" : "過關！")
                            : (isEnglish() ? "Game over" : "遊戲結束"),
                    width / 2,
                    height / 2
                );
            }
        }

        function animationLoop(timestamp) {
            if (destroyed || paused) {
                animationFrameId = null;
                return;
            }

            const deltaSeconds = previousFrameTime === null
                ? 0
                : Math.min((timestamp - previousFrameTime) / 1000, 0.03);
            previousFrameTime = timestamp;
            update(deltaSeconds);
            draw();

            if (state === "playing" && !paused) {
                animationFrameId = window.requestAnimationFrame(animationLoop);
            } else {
                animationFrameId = null;
            }
        }

        function startAnimation() {
            if (
                destroyed ||
                paused ||
                state !== "playing" ||
                animationFrameId !== null
            ) {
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

        function togglePause() {
            if (destroyed || state === "won" || state === "lost") {
                return;
            }

            paused = !paused;
            if (paused) {
                stopAnimation();
                setStatus("Paused. Press Space to resume.", "已暫停，按空白鍵繼續。");
            } else {
                setStatus(
                    state === "ready"
                        ? "Press Space or click to serve."
                        : "Clear the bricks and catch any falling power-ups.",
                    state === "ready"
                        ? "按空白鍵或點擊畫面發球。"
                        : "清除所有磚塊，並接住掉落的道具。"
                );
                startAnimation();
            }
            draw();
        }

        function handlePointerDown(event) {
            if (event.button !== undefined && event.button !== 0) {
                return;
            }

            event.preventDefault();
            canvas.focus({ preventScroll: true });
            setPaddleCenter(getCanvasX(event));
            if (state === "ready" || state === "won" || state === "lost") {
                serve();
            }
            draw();
        }

        function handlePointerMove(event) {
            if (event.pointerType === "touch" && event.buttons === 0) {
                return;
            }

            setPaddleCenter(getCanvasX(event));
            if (state === "ready") {
                draw();
            }
        }

        function handleKeyDown(event) {
            const target = event.target;
            if (
                target instanceof HTMLElement &&
                (
                    target.isContentEditable ||
                    target.closest("input, textarea, select, button")
                )
            ) {
                return;
            }

            if (gameWindow && !gameWindow.contains(document.activeElement)) {
                return;
            }

            if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
                event.preventDefault();
                leftPressed = true;
            } else if (
                event.key === "ArrowRight" ||
                event.key.toLowerCase() === "d"
            ) {
                event.preventDefault();
                rightPressed = true;
            } else if (event.code === "Space" && !event.repeat) {
                event.preventDefault();
                if (paused) {
                    togglePause();
                } else if (
                    state === "ready" ||
                    state === "won" ||
                    state === "lost"
                ) {
                    serve();
                } else {
                    togglePause();
                }
            }
        }

        function handleKeyUp(event) {
            if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
                leftPressed = false;
            } else if (
                event.key === "ArrowRight" ||
                event.key.toLowerCase() === "d"
            ) {
                rightPressed = false;
            }
        }

        function clearPressedKeys() {
            leftPressed = false;
            rightPressed = false;
        }

        function destroy() {
            if (destroyed) {
                return;
            }

            destroyed = true;
            stopAnimation();
            clearPressedKeys();
            canvas.removeEventListener("pointerdown", handlePointerDown);
            canvas.removeEventListener("pointermove", handlePointerMove);
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("keyup", handleKeyUp);
            window.removeEventListener("blur", clearPressedKeys);
        }

        canvas.addEventListener("pointerdown", handlePointerDown);
        canvas.addEventListener("pointermove", handlePointerMove);
        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", clearPressedKeys);

        resetGame();

        return {
            togglePause,
            isPaused: () => paused,
            destroy
        };
    }
};
