(function () {
    "use strict";

    var moduleRoot = window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    var FIXED_STEP = 1 / 120;
    var MAX_FRAME_STEP = 0.1;
    var NITRO_COOLDOWN = 2.5;
    var DOUBLE_KO_WINDOW = 0.08;

    var DEFAULT_MODEL = {
        mass: 1,
        width: 70,
        height: 36,
        wheelRadius: 10,
        wheelbase: 48,
        suspensionRest: 15,
        suspensionStiffness: 650,
        suspensionDamping: 38,
        engineTorque: 850,
        airTorque: 12,
        maxSpeed: 480,
        headOffsetX: 0,
        headOffsetY: -24,
        headRadius: 9,
        rollBar: 0,
        hitPower: 1,
        nitroImpulse: 220
    };

    function finite(value, fallback) {
        return Number.isFinite(value) ? value : fallback;
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function point(x, y) {
        return { x: finite(x, 0), y: finite(y, 0) };
    }

    function copyModel(vehicleId) {
        var registry = window.MiniArcadeDriveAheadModules &&
            window.MiniArcadeDriveAheadModules.Vehicles;
        var source = registry && typeof registry.get === "function" ?
            registry.get(vehicleId) : null;
        var model = {};
        var key;

        for (key in DEFAULT_MODEL) {
            if (Object.prototype.hasOwnProperty.call(DEFAULT_MODEL, key)) {
                model[key] = finite(source && source[key], DEFAULT_MODEL[key]);
            }
        }

        model.mass = Math.max(0.1, model.mass);
        model.width = Math.max(8, model.width);
        model.height = Math.max(8, model.height);
        model.wheelRadius = Math.max(2, model.wheelRadius);
        model.wheelbase = Math.max(8, model.wheelbase);
        model.maxSpeed = Math.max(1, model.maxSpeed);
        model.headRadius = Math.max(1, model.headRadius);
        return model;
    }

    function buildCar(vehicleId, index, spawn) {
        var model = copyModel(vehicleId);
        var car = {
            x: finite(spawn.x, 0),
            y: finite(spawn.y, 0),
            vx: 0,
            vy: 0,
            angle: finite(spawn.angle, 0),
            omega: 0,
            alive: true,
            playerIndex: index,
            vehicleId: vehicleId,
            model: model,
            mass: model.mass,
            width: model.width,
            height: model.height,
            wheelRadius: model.wheelRadius,
            wheelbase: model.wheelbase,
            suspensionRest: model.suspensionRest,
            suspensionStiffness: model.suspensionStiffness,
            suspensionDamping: model.suspensionDamping,
            engineTorque: model.engineTorque,
            airTorque: model.airTorque,
            maxSpeed: model.maxSpeed,
            headOffsetX: model.headOffsetX,
            headOffsetY: model.headOffsetY,
            headRadius: model.headRadius,
            rollBar: model.rollBar,
            hitPower: model.hitPower,
            nitroImpulse: model.nitroImpulse,
            nitroCharge: 1,
            nitroCooldown: 0,
            hitTime: 0,
            headX: 0,
            headY: 0,
            _metalCooldown: 0
        };
        updateHead(car);
        return car;
    }

    function updateHead(car) {
        var cos = Math.cos(car.angle);
        var sin = Math.sin(car.angle);
        car.headX = car.x + car.headOffsetX * cos - car.headOffsetY * sin;
        car.headY = car.y + car.headOffsetX * sin + car.headOffsetY * cos;
        car.head = { x: car.headX, y: car.headY };
    }

    function resetCar(car, vehicleId, index, spawn) {
        var fresh = buildCar(vehicleId, index, spawn);
        var key;
        for (key in fresh) {
            if (Object.prototype.hasOwnProperty.call(fresh, key)) {
                car[key] = fresh[key];
            }
        }
    }

    function copyPolyline(points) {
        if (!Array.isArray(points)) {
            return [];
        }
        return points.map(function (item) {
            return point(item && item.x, item && item.y);
        });
    }

    function makeHazards(arena) {
        var source = arena.hazards || {};
        return {
            waterY: finite(source.waterY, Infinity),
            saws: Array.isArray(source.saws) ? source.saws.map(function (saw) {
                return {
                    x: finite(saw && saw.x, 0),
                    y: finite(saw && saw.y, 0),
                    radius: Math.max(0, finite(saw && saw.radius, 0)),
                    baseX: finite(saw && saw.x, 0),
                    baseY: finite(saw && saw.y, 0),
                    axis: saw && typeof saw.axis === "string" ? saw.axis : "none",
                    range: Math.max(0, finite(saw && saw.range, 0)),
                    speed: Math.max(0, finite(saw && saw.speed, 0)),
                    phase: finite(saw && saw.phase, 0),
                    activeOnlySuddenDeath: saw && saw.activeOnlySuddenDeath === true
                };
            }) : [],
            fireballs: source.fireballs === true,
            seesaw: source.seesaw ? {
                x: finite(source.seesaw.x, 0),
                y: finite(source.seesaw.y, 0),
                width: Math.max(0, finite(source.seesaw.width, 0)),
                height: Math.max(0, finite(source.seesaw.height, 0)),
                angle: finite(source.seesaw.angle, 0),
                omega: finite(source.seesaw.omega, 0)
            } : null,
            projectiles: [],
            nextFireballAt: 22
        };
    }

    function createWorld(arena, vehicleIds, options) {
        arena = arena || {};
        options = options || {};
        var spawns = Array.isArray(arena.spawns) ? arena.spawns : [];
        var ids = Array.isArray(vehicleIds) ? vehicleIds : [];
        var world = {
            arena: arena,
            options: options,
            worldWidth: Math.max(1, finite(arena.worldWidth, 800)),
            worldHeight: Math.max(1, finite(arena.worldHeight, 600)),
            ground: copyPolyline(arena.ground),
            platforms: Array.isArray(arena.platforms) ?
                arena.platforms.map(copyPolyline) : [],
            hazards: makeHazards(arena),
            cars: [],
            elapsed: 0,
            suddenDeathStage: 0,
            gravity: Math.max(0, finite(options.gravity, 980)),
            deaths: [],
            _metalEvents: [],
            _fireballSide: 0
        };

        world.cars = ids.map(function (vehicleId, index) {
            var spawn = spawns[index] || {
                x: world.worldWidth * (index === 0 ? 0.25 : 0.75),
                y: world.worldHeight * 0.5,
                angle: index === 0 ? 0 : Math.PI
            };
            return buildCar(vehicleId, index, spawn);
        });
        return world;
    }

    function addEvent(events, type, details) {
        var event = { type: type };
        details = details || {};
        ["victimIndex", "killerIndex", "x", "y"].forEach(function (key) {
            if (Number.isFinite(details[key])) {
                event[key] = details[key];
            }
        });
        events.push(event);
    }

    function surfaceList(world) {
        var surfaces = [];
        var i;
        if (world.ground.length > 1) {
            surfaces.push(world.ground);
        }
        for (i = 0; i < world.platforms.length; i += 1) {
            if (world.platforms[i].length > 1) {
                surfaces.push(world.platforms[i]);
            }
        }
        var seesaw = world.hazards.seesaw;
        if (seesaw && seesaw.width > 0) {
            var half = seesaw.width / 2;
            var dx = Math.cos(seesaw.angle) * half;
            var dy = Math.sin(seesaw.angle) * half;
            surfaces.push([
                { x: seesaw.x - dx, y: seesaw.y - dy },
                { x: seesaw.x + dx, y: seesaw.y + dy }
            ]);
        }
        return surfaces;
    }

    function closestSurfaceContact(x, y, radius, surfaces) {
        var best = null;
        surfaces.forEach(function (line) {
            var i;
            for (i = 0; i < line.length - 1; i += 1) {
                var a = line[i];
                var b = line[i + 1];
                var dx = b.x - a.x;
                var dy = b.y - a.y;
                var lengthSq = dx * dx + dy * dy;
                if (lengthSq < 0.0001) {
                    continue;
                }
                var t = clamp(((x - a.x) * dx + (y - a.y) * dy) /
                    lengthSq, 0, 1);
                var px = a.x + dx * t;
                var py = a.y + dy * t;
                var length = Math.sqrt(lengthSq);
                var nx = dy / length;
                var ny = -dx / length;
                if (ny > 0) {
                    nx = -nx;
                    ny = -ny;
                }
                var distance = (x - px) * nx + (y - py) * ny;
                if (distance < radius && (!best || distance < best.distance)) {
                    best = {
                        x: px,
                        y: py,
                        nx: nx,
                        ny: ny,
                        distance: distance,
                        penetration: radius - distance
                    };
                }
            }
        });
        return best;
    }

    function wheelPosition(car, direction) {
        var offset = direction * car.wheelbase / 2;
        return {
            x: car.x + Math.cos(car.angle) * offset,
            y: car.y + Math.sin(car.angle) * offset
        };
    }

    function applyWheelContact(world, car, wheel, contact, dt) {
        var rx = wheel.x - car.x;
        var ry = wheel.y - car.y;
        var wheelVx = car.vx - car.omega * ry;
        var wheelVy = car.vy + car.omega * rx;
        var normalVelocity = wheelVx * contact.nx + wheelVy * contact.ny;
        var stiffness = clamp(car.suspensionStiffness, 20, 6000);
        var damping = clamp(car.suspensionDamping, 0, 300);
        var force = stiffness * Math.min(contact.penetration, car.wheelRadius) -
            damping * normalVelocity;
        force = clamp(force, 0, car.mass * world.gravity * 14);

        car.vx += contact.nx * force / car.mass * dt;
        car.vy += contact.ny * force / car.mass * dt;
        car.omega += (rx * contact.ny - ry * contact.nx) * force /
            Math.max(1, car.mass * (car.width * car.width + car.height * car.height) / 12) * dt;

        var tangentX = -contact.ny;
        var tangentY = contact.nx;
        var tangentVelocity = wheelVx * tangentX + wheelVy * tangentY;
        var friction = clamp(car.mass * 9 * dt, 0, 1);
        car.vx -= tangentX * tangentVelocity * friction;
        car.vy -= tangentY * tangentVelocity * friction;

        if (contact.penetration > 0.5) {
            var correction = Math.min(contact.penetration * 0.12, 4);
            car.x += contact.nx * correction;
            car.y += contact.ny * correction;
        }
    }

    function killCar(world, car, events, reason, killerIndex, x, y) {
        if (!car.alive) {
            return;
        }
        car.alive = false;
        car.hitTime = world.elapsed;
        world.deaths.push({
            time: world.elapsed,
            playerIndex: car.playerIndex,
            killerIndex: killerIndex
        });
        addEvent(events, reason, {
            victimIndex: car.playerIndex,
            killerIndex: killerIndex,
            x: x,
            y: y
        });

        var recentDeaths = world.deaths.filter(function (death) {
            return world.elapsed - death.time <= DOUBLE_KO_WINDOW;
        });
        if (recentDeaths.length >= 2) {
            addEvent(events, "double-ko", { x: x, y: y });
            world.deaths = [];
        }
    }

    function collideCars(world, events) {
        var cars = world.cars;
        var i;
        var j;
        for (i = 0; i < cars.length; i += 1) {
            var first = cars[i];
            if (!first.alive) {
                continue;
            }
            for (j = i + 1; j < cars.length; j += 1) {
                var second = cars[j];
                if (!second.alive) {
                    continue;
                }
                var dx = second.x - first.x;
                var dy = second.y - first.y;
                var distance = Math.sqrt(dx * dx + dy * dy);
                var minDistance = Math.max(first.width, first.height) / 2 +
                    Math.max(second.width, second.height) / 2;
                if (distance >= minDistance) {
                    continue;
                }
                if (distance < 0.001) {
                    dx = first.playerIndex < second.playerIndex ? 1 : -1;
                    dy = 0;
                    distance = 1;
                }
                var nx = dx / distance;
                var ny = dy / distance;
                var overlap = minDistance - distance;
                first.x -= nx * overlap * 0.5;
                first.y -= ny * overlap * 0.5;
                second.x += nx * overlap * 0.5;
                second.y += ny * overlap * 0.5;

                var relativeSpeed = (second.vx - first.vx) * nx +
                    (second.vy - first.vy) * ny;
                if (relativeSpeed < 0) {
                    var impulse = -(1.15 * relativeSpeed) /
                        (1 / first.mass + 1 / second.mass);
                    first.vx -= impulse * nx / first.mass;
                    first.vy -= impulse * ny / first.mass;
                    second.vx += impulse * nx / second.mass;
                    second.vy += impulse * ny / second.mass;
                }

                var now = world.elapsed;
                if (Math.abs(relativeSpeed) > 90 &&
                    now - Math.max(first._metalCooldown, second._metalCooldown) > 0.25) {
                    addEvent(events, "metal", {
                        x: (first.x + second.x) / 2,
                        y: (first.y + second.y) / 2
                    });
                    first._metalCooldown = now;
                    second._metalCooldown = now;
                }
            }
        }
    }

    function checkHeadshots(world, events) {
        var cars = world.cars;
        var i;
        var j;
        for (i = 0; i < cars.length; i += 1) {
            var first = cars[i];
            if (!first.alive) continue;
            for (j = i + 1; j < cars.length; j += 1) {
                var second = cars[j];
                if (!second.alive) continue;

                var firstHeadDx = first.headX - second.x;
                var firstHeadDy = first.headY - second.y;
                var firstHitRadius = first.headRadius +
                    Math.sqrt(second.width * second.width +
                        second.height * second.height) * 0.42;
                var firstHitsSecond =
                    firstHeadDx * firstHeadDx + firstHeadDy * firstHeadDy <=
                    firstHitRadius * firstHitRadius;

                var secondHeadDx = second.headX - first.x;
                var secondHeadDy = second.headY - first.y;
                var secondHitRadius = second.headRadius +
                    Math.sqrt(first.width * first.width +
                        first.height * first.height) * 0.42;
                var secondHitsFirst =
                    secondHeadDx * secondHeadDx + secondHeadDy * secondHeadDy <=
                    secondHitRadius * secondHitRadius;

                if (firstHitsSecond && secondHitsFirst) {
                    killCar(world, first, events, "headshot",
                        second.playerIndex, first.headX, first.headY);
                    killCar(world, second, events, "headshot",
                        first.playerIndex, second.headX, second.headY);
                } else if (firstHitsSecond) {
                    killCar(world, second, events, "headshot",
                        first.playerIndex, first.headX, first.headY);
                } else if (secondHitsFirst) {
                    killCar(world, first, events, "headshot",
                        second.playerIndex, second.headX, second.headY);
                }
            }
        }
    }

    function launchFireball(world) {
        var fromLeft = world._fireballSide % 2 === 0;
        world._fireballSide += 1;
        world.hazards.projectiles.push({
            x: fromLeft ? -20 : world.worldWidth + 20,
            y: world.worldHeight * 0.24,
            vx: (fromLeft ? 1 : -1) * Math.max(100, world.worldWidth * 0.42),
            vy: 0,
            radius: Math.max(12, Math.min(24, world.worldHeight * 0.035)),
            life: 8
        });
    }

    function updateHazards(world, dt, events) {
        var hazards = world.hazards;
        if (world.suddenDeathStage >= 2) {
            var suddenDeath = world.arena.suddenDeath || {};
            if (suddenDeath.type === "water-rise" &&
                Number.isFinite(hazards.waterY)) {
                var rise = Math.max(0, finite(suddenDeath.waterRisePerSecond, 18));
                var speedFactor = world.suddenDeathStage >= 3 ? 1.7 : 1;
                hazards.waterY = Math.max(world.worldHeight * 0.42,
                    hazards.waterY - rise * speedFactor * dt);
            }
            if (hazards.fireballs && world.elapsed >= hazards.nextFireballAt) {
                launchFireball(world);
                hazards.nextFireballAt = world.elapsed +
                    (world.suddenDeathStage >= 3 ? 1.8 : 3.2);
            }
            if (hazards.seesaw) {
                var seesaw = hazards.seesaw;
                seesaw.omega = clamp(seesaw.omega +
                    -Math.sin(seesaw.angle) * 0.9 * dt, -2.5, 2.5);
                seesaw.angle = clamp(seesaw.angle + seesaw.omega * dt, -0.75, 0.75);
            }
            hazards.saws.forEach(function (saw) {
                if (!saw.activeOnlySuddenDeath && saw.axis === "none") {
                    return;
                }
                if (saw.axis === "none") {
                    return;
                }
                var speedFactor = world.suddenDeathStage >= 3 ? 1.8 : 1;
                var offset = Math.sin(world.elapsed * saw.speed * speedFactor +
                    saw.phase) * saw.range;
                if (saw.axis === "x") {
                    saw.x = saw.baseX + offset;
                } else if (saw.axis === "y") {
                    saw.y = saw.baseY + offset;
                }
            });
        }

        hazards.projectiles = hazards.projectiles.filter(function (projectile) {
            projectile.x += projectile.vx * dt;
            projectile.y += projectile.vy * dt;
            projectile.life -= dt;
            return projectile.life > 0 && projectile.x > -80 &&
                projectile.x < world.worldWidth + 80;
        });

        if (world.suddenDeathStage < 2) {
            return;
        }
        world.cars.forEach(function (car) {
            if (!car.alive) {
                return;
            }
            var dangerY = hazards.waterY;
            if (Number.isFinite(dangerY) &&
                (car.headY > dangerY || car.y + car.height / 2 > dangerY)) {
                killCar(world, car, events, "hazard", undefined, car.x, dangerY);
                return;
            }
            var bodyRadius = Math.max(car.width, car.height) * 0.45;
            var hitSaw = hazards.saws.some(function (saw) {
                var dx = car.x - saw.x;
                var dy = car.y - saw.y;
                var radius = saw.radius + bodyRadius;
                return dx * dx + dy * dy <= radius * radius;
            });
            if (hitSaw) {
                killCar(world, car, events, "hazard", undefined, car.x, car.y);
                return;
            }
            var hitFireball = hazards.projectiles.some(function (fireball) {
                var dx = car.x - fireball.x;
                var dy = car.y - fireball.y;
                var radius = fireball.radius + bodyRadius;
                return dx * dx + dy * dy <= radius * radius;
            });
            if (hitFireball) {
                killCar(world, car, events, "hazard", undefined, car.x, car.y);
            }
        });
    }

    function applyControls(world, car, control, dt, grounded, events) {
        control = control || {};
        var direction = (control.right === true ? 1 : 0) -
            (control.left === true ? 1 : 0);
        var forwardX = Math.cos(car.angle);
        var forwardY = Math.sin(car.angle);
        var engine = clamp(car.engineTorque, 0, 5000) * direction;
        car.vx += forwardX * engine / car.mass * dt;
        car.vy += forwardY * engine / car.mass * dt;

        if (grounded) {
            car.omega += direction * clamp(car.engineTorque / car.mass, 0, 900) *
                0.00035 * dt;
            car.omega -= car.omega * clamp(car.rollBar, 0, 100) * 0.0001 * dt;
        } else {
            car.omega += direction * clamp(car.airTorque, -100, 100) * dt;
        }

        car.nitroCooldown = Math.max(0, car.nitroCooldown - dt);
        if (car.nitroCooldown <= 0) {
            car.nitroCharge = Math.min(1, car.nitroCharge + dt / NITRO_COOLDOWN);
        }
        if (control.nitro === true && car.nitroCharge >= 1 &&
            car.nitroCooldown <= 0) {
            var impulse = clamp(car.nitroImpulse, 0, 1500);
            car.vx += forwardX * impulse / car.mass;
            car.vy += forwardY * impulse / car.mass;
            car.nitroCharge = 0;
            car.nitroCooldown = NITRO_COOLDOWN;
            addEvent(events, "nitro", {
                x: car.x,
                y: car.y
            });
        }
    }

    function physicsSubstep(world, controls, dt, events) {
        var surfaces = surfaceList(world);
        world.cars.forEach(function (car, index) {
            if (!car.alive) {
                return;
            }
            var control = controls[index] || {};
            car.vy += world.gravity * dt;
            var grounded = false;
            [-1, 1].forEach(function (direction) {
                var wheel = wheelPosition(car, direction);
                wheel.x -= Math.sin(car.angle) * car.suspensionRest;
                wheel.y += Math.cos(car.angle) * car.suspensionRest;
                var contact = closestSurfaceContact(wheel.x, wheel.y,
                    car.wheelRadius, surfaces);
                if (contact) {
                    grounded = true;
                    applyWheelContact(world, car, wheel, contact, dt);
                }
            });
            applyControls(world, car, control, dt, grounded, events);

            var maxSpeed = clamp(car.maxSpeed, 1, 3000);
            var speed = Math.sqrt(car.vx * car.vx + car.vy * car.vy);
            if (speed > maxSpeed) {
                car.vx = car.vx / speed * maxSpeed;
                car.vy = car.vy / speed * maxSpeed;
            }
            car.omega = clamp(car.omega, -12, 12);
            car.x += car.vx * dt;
            car.y += car.vy * dt;
            car.angle += car.omega * dt;
            if (car.angle > Math.PI * 4 || car.angle < -Math.PI * 4) {
                car.angle = Math.atan2(Math.sin(car.angle), Math.cos(car.angle));
            }
            car.hitTime = Math.max(0, car.hitTime - dt);
            car._metalCooldown = Math.max(0, car._metalCooldown - dt);
            updateHead(car);
            var headGroundContact = closestSurfaceContact(
                car.headX,
                car.headY,
                car.headRadius,
                surfaces
            );
            if (headGroundContact ||
                car.headY > world.worldHeight + 30 ||
                car.x < -60 ||
                car.x > world.worldWidth + 60) {
                killCar(world, car, events, "hazard", undefined,
                    car.headX, car.headY);
            }
        });
        collideCars(world, events);
        world.cars.forEach(updateHead);
        checkHeadshots(world, events);
    }

    function step(world, controls, dt) {
        var events = [];
        if (!world || !Array.isArray(world.cars)) {
            return events;
        }
        controls = Array.isArray(controls) ? controls : [];
        dt = clamp(finite(dt, 0), 0, MAX_FRAME_STEP);
        if (dt <= 0) {
            return events;
        }
        world.elapsed = Math.max(0, finite(world.elapsed, 0)) + dt;

        var thresholds = [
            finite(world.options.suddenDeathAlertAt, 15),
            finite(world.options.suddenDeathHazardsAt, 20),
            finite(world.options.suddenDeathAccelerateAt, 30)
        ];
        var stage = world.elapsed >= thresholds[2] ? 3 :
            (world.elapsed >= thresholds[1] ? 2 :
                (world.elapsed >= thresholds[0] ? 1 : 0));
        if (stage > world.suddenDeathStage) {
            world.suddenDeathStage = stage;
            addEvent(events, "sudden-death", {
                x: world.worldWidth / 2,
                y: world.worldHeight / 2
            });
        }

        var steps = Math.max(1, Math.ceil(dt / FIXED_STEP));
        var subDt = dt / steps;
        var i;
        for (i = 0; i < steps; i += 1) {
            physicsSubstep(world, controls, subDt, events);
            updateHazards(world, subDt, events);
        }
        return events;
    }

    function resetRound(world, vehicleIds) {
        if (!world || !Array.isArray(world.cars)) {
            return world;
        }
        var ids = Array.isArray(vehicleIds) ? vehicleIds :
            world.cars.map(function (car) { return car.vehicleId; });
        var spawns = Array.isArray(world.arena.spawns) ? world.arena.spawns : [];
        var count = Math.max(ids.length, world.cars.length);
        var index;
        for (index = 0; index < count; index += 1) {
            var vehicleId = ids[index];
            if (vehicleId === undefined && world.cars[index]) {
                vehicleId = world.cars[index].vehicleId;
            }
            var spawn = spawns[index] || {
                x: world.worldWidth * (index === 0 ? 0.25 : 0.75),
                y: world.worldHeight * 0.5,
                angle: index === 0 ? 0 : Math.PI
            };
            if (world.cars[index]) {
                resetCar(world.cars[index], vehicleId, index, spawn);
            } else {
                world.cars[index] = buildCar(vehicleId, index, spawn);
            }
        }
        world.cars.length = count;
        world.elapsed = 0;
        world.suddenDeathStage = 0;
        world.deaths = [];
        world._metalEvents = [];
        world._fireballSide = 0;
        world.hazards.projectiles = [];
        world.hazards.nextFireballAt = 22;
        world.hazards.waterY = finite(world.arena.hazards &&
            world.arena.hazards.waterY, Infinity);
        world.hazards.saws.forEach(function (saw) {
            saw.x = saw.baseX;
            saw.y = saw.baseY;
        });
        return world;
    }

    moduleRoot.Physics = {
        createWorld: createWorld,
        step: step,
        resetRound: resetRound
    };
}());
