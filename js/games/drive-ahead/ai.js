(function () {
    "use strict";

    window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    var DIFFICULTIES = {
        easy: {
            steeringThreshold: 0.72,
            steeringGain: 1.35,
            nitroDistance: 260,
            hazardMargin: 30,
            aggression: 0.16
        },
        normal: {
            steeringThreshold: 0.48,
            steeringGain: 1.8,
            nitroDistance: 340,
            hazardMargin: 42,
            aggression: 0.24
        },
        challenge: {
            steeringThreshold: 0.3,
            steeringGain: 2.25,
            nitroDistance: 440,
            hazardMargin: 55,
            aggression: 0.32
        }
    };

    function finite(value, fallback) {
        return Number.isFinite(value) ? value : fallback;
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function sign(value) {
        return value < 0 ? -1 : (value > 0 ? 1 : 0);
    }

    function normalizeAngle(angle) {
        return Math.atan2(Math.sin(angle), Math.cos(angle));
    }

    function pointDistanceSquared(x1, y1, x2, y2) {
        var dx = x1 - x2;
        var dy = y1 - y2;
        return dx * dx + dy * dy;
    }

    function usablePoint(point) {
        return point && Number.isFinite(point.x) && Number.isFinite(point.y);
    }

    function getSurfaces(world) {
        var surfaces = [];
        var platforms = Array.isArray(world.platforms) ? world.platforms : [];
        var index;

        if (Array.isArray(world.ground)) {
            surfaces.push(world.ground);
        }
        for (index = 0; index < platforms.length; index += 1) {
            if (Array.isArray(platforms[index])) {
                surfaces.push(platforms[index]);
            }
        }
        if (world.hazards && world.hazards.seesaw) {
            var seesaw = world.hazards.seesaw;
            var halfWidth = Math.max(0, finite(seesaw.width, 0)) / 2;
            var angle = finite(seesaw.angle, 0);
            if (halfWidth > 0 && Number.isFinite(seesaw.x) &&
                Number.isFinite(seesaw.y)) {
                surfaces.push([
                    {
                        x: seesaw.x - Math.cos(angle) * halfWidth,
                        y: seesaw.y - Math.sin(angle) * halfWidth
                    },
                    {
                        x: seesaw.x + Math.cos(angle) * halfWidth,
                        y: seesaw.y + Math.sin(angle) * halfWidth
                    }
                ]);
            }
        }
        return surfaces;
    }

    function nearestSurface(x, y, surfaces) {
        var nearest = null;
        var surfaceIndex;

        for (surfaceIndex = 0; surfaceIndex < surfaces.length; surfaceIndex += 1) {
            var line = surfaces[surfaceIndex];
            var pointIndex;
            for (pointIndex = 0; pointIndex < line.length - 1; pointIndex += 1) {
                var first = line[pointIndex];
                var second = line[pointIndex + 1];
                if (!usablePoint(first) || !usablePoint(second)) {
                    continue;
                }
                var dx = second.x - first.x;
                var dy = second.y - first.y;
                var lengthSquared = dx * dx + dy * dy;
                if (lengthSquared < 0.0001) {
                    continue;
                }

                var amount = clamp(
                    ((x - first.x) * dx + (y - first.y) * dy) /
                        lengthSquared,
                    0,
                    1
                );
                var surfaceX = first.x + dx * amount;
                var surfaceY = first.y + dy * amount;
                var distanceSquared = pointDistanceSquared(
                    x,
                    y,
                    surfaceX,
                    surfaceY
                );
                if (!nearest || distanceSquared < nearest.distanceSquared) {
                    var slope = Math.atan2(dy, dx);
                    if (Math.cos(slope) < 0) {
                        slope = normalizeAngle(slope + Math.PI);
                    }
                    nearest = {
                        x: surfaceX,
                        y: surfaceY,
                        distanceSquared: distanceSquared,
                        slope: slope
                    };
                }
            }
        }
        return nearest;
    }

    function getHead(car) {
        if (car.head && Number.isFinite(car.head.x) &&
            Number.isFinite(car.head.y)) {
            return car.head;
        }
        if (Number.isFinite(car.headX) && Number.isFinite(car.headY)) {
            return { x: car.headX, y: car.headY };
        }
        var model = car.model || {};
        var angle = finite(car.angle, 0);
        var offsetX = finite(model.headOffsetX, finite(car.headOffsetX, 0));
        var offsetY = finite(model.headOffsetY, finite(car.headOffsetY, 0));
        return {
            x: finite(car.x, 0) + offsetX * Math.cos(angle) -
                offsetY * Math.sin(angle),
            y: finite(car.y, 0) + offsetX * Math.sin(angle) +
                offsetY * Math.cos(angle)
        };
    }

    function chooseOpponent(world, car, playerIndex) {
        var cars = Array.isArray(world.cars) ? world.cars : [];
        var opponent = null;
        var bestDistance = Infinity;
        var index;

        for (index = 0; index < cars.length; index += 1) {
            var candidate = cars[index];
            if (!candidate || candidate === car || candidate.alive === false ||
                candidate.playerIndex === playerIndex ||
                !Number.isFinite(candidate.x) || !Number.isFinite(candidate.y)) {
                continue;
            }
            var distance = pointDistanceSquared(
                car.x,
                car.y,
                candidate.x,
                candidate.y
            );
            if (distance < bestDistance) {
                bestDistance = distance;
                opponent = candidate;
            }
        }
        return opponent ? { car: opponent, distance: Math.sqrt(bestDistance) } : null;
    }

    function hazardSteering(world, car, profile, dt) {
        var hazards = world.hazards || {};
        var margin = profile.hazardMargin;
        var dangerX = 0;
        var dangerLevel = 0;
        var waterY = finite(hazards.waterY, Infinity);
        var bodyHeight = Math.max(12, finite(car.height,
            finite(car.model && car.model.height, 36)));
        var waterDistance = waterY - (car.y + bodyHeight * 0.5);

        if (Number.isFinite(waterY) &&
            (world.suddenDeathStage >= 2 || waterDistance < margin * 1.6)) {
            var waterUrgency = clamp((margin * 1.6 - waterDistance) /
                (margin * 1.6), 0, 1);
            if (waterUrgency > 0) {
                dangerX += (world.worldWidth * 0.5 - car.x) *
                    (0.25 + waterUrgency);
                dangerLevel = Math.max(dangerLevel, waterUrgency);
            }
        }

        var hazardsAreActive = world.suddenDeathStage >= 2;
        var saws = Array.isArray(hazards.saws) ? hazards.saws : [];
        var projectiles = Array.isArray(hazards.projectiles) ?
            hazards.projectiles : [];
        var threats = hazardsAreActive ? saws.concat(projectiles) : [];
        var bodyRadius = Math.max(
            finite(car.width, finite(car.model && car.model.width, 70)),
            bodyHeight
        ) * 0.45;
        var index;

        for (index = 0; index < threats.length; index += 1) {
            var threat = threats[index];
            if (!threat || !Number.isFinite(threat.x) ||
                !Number.isFinite(threat.y)) {
                continue;
            }
            var radius = Math.max(0, finite(threat.radius, 0)) + bodyRadius + margin;
            var dx = car.x - threat.x;
            var dy = car.y - threat.y;
            var distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < radius) {
                var urgency = clamp((radius - distance) / radius, 0, 1);
                var away = sign(dx);
                if (away === 0) {
                    away = car.x < world.worldWidth * 0.5 ? -1 : 1;
                }
                dangerX += away * (radius - distance + 1) * 2;
                dangerLevel = Math.max(dangerLevel, urgency);
            }
        }

        if (Number.isFinite(world.worldWidth) && world.worldWidth > 0) {
            var edgeMargin = Math.max(margin, bodyRadius);
            if (car.x < edgeMargin) {
                dangerX += (edgeMargin - car.x) * 2;
                dangerLevel = Math.max(dangerLevel,
                    clamp((edgeMargin - car.x) / edgeMargin, 0, 1));
            } else if (car.x > world.worldWidth - edgeMargin) {
                dangerX -= (car.x - (world.worldWidth - edgeMargin)) * 2;
                dangerLevel = Math.max(dangerLevel,
                    clamp((car.x - (world.worldWidth - edgeMargin)) /
                        edgeMargin, 0, 1));
            }
        }

        return {
            x: Number.isFinite(dangerX) ? dangerX : 0,
            level: clamp(finite(dangerLevel, 0), 0, 1),
            dt: dt
        };
    }

    function create(difficulty) {
        var profile = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
        var decisionTimer = 0;
        var cachedTargetX = null;
        var cachedTargetY = null;
        var nitroDecisionTimer = 0;
        var nitroDecision = false;

        return {
            getInput: function (world, playerIndex, dt, options) {
                var noInput = { left: false, right: false, nitro: false };
                if (!world || !Array.isArray(world.cars) ||
                    !Number.isInteger(playerIndex) || playerIndex < 0) {
                    return noInput;
                }

                var car = world.cars[playerIndex];
                if (!car || car.alive === false ||
                    !Number.isFinite(car.x) || !Number.isFinite(car.y)) {
                    return noInput;
                }

                dt = clamp(finite(dt, 0), 0, 0.1);
                options = options || {};
                decisionTimer -= dt;
                nitroDecisionTimer -= dt;
                var opponent = chooseOpponent(world, car, playerIndex);
                var targetX = opponent ? opponent.car.x :
                    finite(world.worldWidth, car.x) * 0.5;
                var targetY = opponent ? opponent.car.y : car.y;
                var hazards = hazardSteering(world, car, profile, dt);

                if (decisionTimer <= 0 || cachedTargetX === null ||
                    cachedTargetY === null) {
                    var dangerWeight = hazards.level > 0.45 ?
                        1 + hazards.level * 2 : hazards.level;
                    cachedTargetX = targetX + hazards.x * dangerWeight;
                    cachedTargetY = targetY;
                    decisionTimer = difficulty === "challenge" ? 0.12 :
                        (difficulty === "easy" ? 0.28 : 0.2);
                }

                var driveTargetX = finite(cachedTargetX, targetX);
                if (hazards.level > 0.7) {
                    driveTargetX = targetX + hazards.x * (1 + hazards.level * 2);
                }
                driveTargetX = clamp(
                    finite(driveTargetX, car.x),
                    0,
                    Math.max(1, finite(world.worldWidth, car.x + 1))
                );

                var surfaces = getSurfaces(world);
                var surface = nearestSurface(car.x, car.y, surfaces);
                var slope = surface ? surface.slope : 0;
                var dx = driveTargetX - car.x;
                var dy = finite(cachedTargetY, targetY) - car.y;
                var facingRight = Math.cos(finite(car.angle, 0)) >= 0;
                var targetDirection = sign(dx) || (facingRight ? 1 : -1);
                var headingBase = slope;
                var targetBearing = Math.atan2(dy, Math.max(12, Math.abs(dx)));
                var targetAdjustment = clamp(
                    targetBearing * profile.aggression,
                    -0.55,
                    0.55
                );
                var desiredAngle = normalizeAngle(headingBase + targetAdjustment);
                var angle = finite(car.angle, 0);
                var angleError = normalizeAngle(desiredAngle - angle);
                var omega = finite(car.omega, 0);
                var steeringSignal = angleError * profile.steeringGain -
                    omega * 0.42;
                var bodyRadius = Math.max(12,
                    finite(car.model && car.model.wheelRadius,
                        finite(car.wheelRadius, 16)));
                var isGrounded = !!surface &&
                    surface.distanceSquared < (bodyRadius + 15) *
                        (bodyRadius + 15);
                var moveDirection = targetDirection *
                    (facingRight ? 1 : -1);
                var shouldCorrectAttitude = Math.abs(angleError) >
                    profile.steeringThreshold;
                var controlDirection = moveDirection;

                if (shouldCorrectAttitude &&
                    (!isGrounded || Math.abs(angleError) > 1.05 ||
                        Math.cos(angle) < -0.35)) {
                    controlDirection = sign(steeringSignal);
                }
                if (controlDirection === 0) {
                    controlDirection = moveDirection || 1;
                }

                var speed = Math.sqrt(
                    Math.pow(finite(car.vx, 0), 2) +
                    Math.pow(finite(car.vy, 0), 2)
                );
                var targetDistance = opponent ? opponent.distance : Infinity;
                var charge = finite(car.nitroCharge, 0);
                var cooldown = finite(car.nitroCooldown, Infinity);
                var canUseNitro = charge >= 0.98 && cooldown <= Math.max(dt, 0.02);
                var forwardDot = Math.cos(angle) * sign(
                    opponent ? opponent.car.x - car.x : driveTargetX - car.x
                );
                var emergencyNitro = hazards.level > 0.86 &&
                    Math.cos(angle) * sign(hazards.x) > 0.2;
                var shouldUseNitro = canUseNitro &&
                    (emergencyNitro ||
                        (opponent && targetDistance > 100 &&
                            targetDistance < profile.nitroDistance &&
                            forwardDot > 0.28 && speed < 330));

                if (nitroDecisionTimer <= 0) {
                    nitroDecision = shouldUseNitro;
                    nitroDecisionTimer = difficulty === "easy" ? 0.22 : 0.14;
                } else if (!canUseNitro || !shouldUseNitro) {
                    nitroDecision = false;
                }

                return {
                    left: controlDirection < 0,
                    right: controlDirection > 0,
                    nitro: nitroDecision
                };
            }
        };
    }

    window.MiniArcadeDriveAheadModules.AI = {
        create: create
    };
})();
