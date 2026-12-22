(function () {
    "use strict";

    window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    var DIFFICULTIES = {
        easy: {
            decisionInterval: 0.28,
            aggression: 0.72,
            nitroDist: 230,
            hazardMargin: 44
        },
        normal: {
            decisionInterval: 0.16,
            aggression: 0.9,
            nitroDist: 300,
            hazardMargin: 58
        },
        challenge: {
            decisionInterval: 0.1,
            aggression: 1.0,
            nitroDist: 380,
            hazardMargin: 72
        }
    };

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function chooseTarget(world, car, playerIndex) {
        var best = null;
        var bestDistSq = Infinity;
        for (var i = 0; i < world.cars.length; i += 1) {
            var other = world.cars[i];
            if (!other || !other.alive || other === car || other.playerIndex === playerIndex) {
                continue;
            }
            var dx = other.x - car.x;
            var dy = other.y - car.y;
            var dSq = dx * dx + dy * dy;
            if (dSq < bestDistSq) {
                bestDistSq = dSq;
                best = other;
            }
        }
        return best;
    }

    function create(difficulty) {
        var profile = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
        var timer = 0;
        var cachedDir = 0;
        var stuckTimer = 0;
        var lastX = null;

        return {
            getInput: function (world, playerIndex, dt) {
                var empty = { left: false, right: false, nitro: false };
                if (!world || !Array.isArray(world.cars)) {
                    return empty;
                }
                var car = world.cars.find(function (c) {
                    return c && c.playerIndex === playerIndex;
                });
                if (!car || !car.alive) {
                    return empty;
                }

                dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
                timer -= dt;

                // Anti-stuck check
                if (lastX === null) lastX = car.x;
                if (Math.abs(car.x - lastX) < 6) {
                    stuckTimer += dt;
                } else {
                    stuckTimer = Math.max(0, stuckTimer - dt * 2);
                    lastX = car.x;
                }

                var target = chooseTarget(world, car, playerIndex);
                var dir = cachedDir;

                if (timer <= 0) {
                    timer = profile.decisionInterval;
                    var desiredX = target ? target.x : world.worldWidth * 0.5;

                    // Stay away from edges during Sudden Death
                    if (world.suddenDeathStage >= 2) {
                        var hazards = world.hazards || {};
                        if (Array.isArray(hazards.saws)) {
                            for (var s = 0; s < hazards.saws.length; s += 1) {
                                var saw = hazards.saws[s];
                                if (saw.activeOnlySuddenDeath && world.suddenDeathStage < 2) continue;
                                var sdx = car.x - saw.x;
                                var sdy = car.y - saw.y;
                                var dist = Math.sqrt(sdx * sdx + sdy * sdy);
                                if (dist < saw.radius + profile.hazardMargin + 36) {
                                    desiredX = car.x + (sdx >= 0 ? 180 : -180);
                                }
                            }
                        }
                        if (Number.isFinite(hazards.waterY) && car.y > hazards.waterY - 90) {
                            desiredX = world.worldWidth * 0.5;
                        }
                    }

                    // If stuck, reverse briefly to escape
                    if (stuckTimer > 0.75) {
                        dir = car.x < world.worldWidth * 0.5 ? 1 : -1;
                        if (stuckTimer > 1.35) stuckTimer = 0;
                    } else if (!car.grounded && Math.abs(Math.sin(car.angle)) > 0.35 && !car.twoSider) {
                        // Mid-air self-righting!
                        dir = Math.sin(car.angle) > 0 ? -1 : 1;
                    } else {
                        dir = desiredX >= car.x ? 1 : -1;
                        if (Math.random() > profile.aggression) {
                            dir = -dir;
                        }
                    }
                    cachedDir = dir;
                }

                // Trigger Nitro when lined up facing target
                var nitro = false;
                if (target && car.nitroCharge >= 1 && car.nitroCooldown <= 0) {
                    var dx = target.x - car.x;
                    var absDx = Math.abs(dx);
                    var facingTarget = (dx >= 0 ? 1 : -1) === car.facing;
                    if (facingTarget && absDx > 95 && absDx < profile.nitroDist && Math.abs(Math.sin(car.angle)) < 0.45) {
                        nitro = true;
                    }
                }

                return {
                    left: dir < 0,
                    right: dir > 0,
                    nitro: nitro
                };
            }
        };
    }

    window.MiniArcadeDriveAheadModules.AI = {
        create: create
    };
})();
