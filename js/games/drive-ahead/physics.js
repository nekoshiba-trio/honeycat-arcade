(function () {
    "use strict";

    var moduleRoot = window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    var FIXED_STEP = 1 / 120;
    var MAX_FRAME_STEP = 0.05;
    var NITRO_COOLDOWN = 2.4;
    var NITRO_FLAME_DURATION = 0.28;
    var DOUBLE_KO_WINDOW = 0.08;
    var WALL_MARGIN = 18;
    var FIREBALL_WARNING_DURATION = 0.72;

    var DEFAULT_MODEL = {
        mass: 1.0,
        width: 78,
        height: 28,
        wheelRadius: 14,
        wheelbase: 54,
        suspensionRest: 16,
        suspensionStiffness: 980,
        suspensionDamping: 46,
        engineTorque: 860,
        airTorque: 10.5,
        maxSpeed: 390,
        headOffsetX: 0,
        headOffsetY: -22,
        headRadius: 10,
        rollBar: true,
        hitPower: 1.0,
        nitroImpulse: 240,
        twoSider: false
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
        var registry = moduleRoot.Vehicles;
        var source = registry && typeof registry.get === "function"
            ? registry.get(vehicleId)
            : null;
        var model = {};
        var key;

        for (key in DEFAULT_MODEL) {
            if (Object.prototype.hasOwnProperty.call(DEFAULT_MODEL, key)) {
                var val = source && source[key];
                if (typeof DEFAULT_MODEL[key] === "boolean") {
                    model[key] = Boolean(val !== undefined ? val : DEFAULT_MODEL[key]);
                } else {
                    model[key] = finite(val, DEFAULT_MODEL[key]);
                }
            }
        }

        if (source) {
            ["id", "name", "enName", "color", "darkColor", "accent", "helmetColor", "visorColor", "geometry", "wheelPositions"].forEach(function (extra) {
                if (source[extra] !== undefined) {
                    model[extra] = source[extra];
                }
            });
        }

        model.mass = Math.max(0.2, model.mass);
        model.width = Math.max(20, model.width);
        model.height = Math.max(12, model.height);
        model.wheelRadius = Math.max(6, model.wheelRadius);
        model.wheelbase = Math.max(20, model.wheelbase);
        model.maxSpeed = Math.max(80, model.maxSpeed);
        model.headRadius = Math.max(5, model.headRadius);
        return model;
    }

    function getLocalWheels(car) {
        var model = car.model || {};
        if (Array.isArray(model.wheelPositions) && model.wheelPositions.length >= 2) {
            return model.wheelPositions;
        }
        var half = car.wheelbase / 2;
        return [
            { x: -half, y: car.suspensionRest, r: car.wheelRadius },
            { x: half, y: car.suspensionRest, r: car.wheelRadius }
        ];
    }

    function syncDerived(car) {
        var cos = Math.cos(car.angle);
        var sin = Math.sin(car.angle);
        var facing = car.facing >= 0 ? 1 : -1;
        var headLocalX = car.headOffsetX * facing;
        var headLocalY = car.headOffsetY;

        car.headX = car.x + headLocalX * cos - headLocalY * sin;
        car.headY = car.y + headLocalX * sin + headLocalY * cos;
        car.head = { x: car.headX, y: car.headY };

        var localWheels = getLocalWheels(car);
        if (!Array.isArray(car.wheels) || car.wheels.length !== localWheels.length) {
            car.wheels = localWheels.map(function (w) {
                return { x: car.x, y: car.y, radius: w.r, compression: 0, spin: 0, localX: w.x, localY: w.y, grounded: false };
            });
        }

        for (var i = 0; i < localWheels.length; i += 1) {
            var lw = localWheels[i];
            var w = car.wheels[i];
            var comp = clamp(w.compression || 0, 0, Math.max(6, w.radius * 0.7));
            var lx = lw.x * facing;
            var ly = lw.y - comp * (lw.y >= 0 ? 1 : -1);
            w.localX = lx;
            w.localY = lw.y;
            w.radius = lw.r;
            w.x = car.x + lx * cos - ly * sin;
            w.y = car.y + lx * sin + ly * cos;
        }
    }

    function buildCar(vehicleId, index, spawn) {
        var model = copyModel(vehicleId);
        var facing = spawn && Number.isFinite(spawn.facing)
            ? (spawn.facing >= 0 ? 1 : -1)
            : (index === 0 ? 1 : -1);
        var car = {
            x: finite(spawn && spawn.x, 200),
            y: finite(spawn && spawn.y, 320),
            vx: 0,
            vy: 0,
            angle: finite(spawn && spawn.angle, 0),
            omega: 0,
            facing: facing,
            alive: true,
            grounded: false,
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
            twoSider: model.twoSider,
            hitPower: model.hitPower,
            nitroImpulse: model.nitroImpulse,
            nitroCharge: 1,
            nitroCooldown: 0,
            nitroFlameTimer: 0,
            hitTime: 0,
            headX: 0,
            headY: 0,
            head: { x: 0, y: 0 },
            wheels: [],
            wheelSpin: 0,
            _metalCooldown: 0,
            _surfaceContactCount: 0
        };
        syncDerived(car);
        return car;
    }

    function resetCar(car, vehicleId, index, spawn) {
        var fresh = buildCar(vehicleId, index, spawn);
        Object.keys(fresh).forEach(function (key) {
            car[key] = fresh[key];
        });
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
                    radius: Math.max(8, finite(saw && saw.radius, 24)),
                    baseX: finite(saw && saw.baseX, finite(saw && saw.x, 0)),
                    baseY: finite(saw && saw.baseY, finite(saw && saw.y, 0)),
                    axis: saw && typeof saw.axis === "string" ? saw.axis : "none",
                    range: Math.max(0, finite(saw && saw.range, 0)),
                    advancePerSecond: finite(saw && saw.advancePerSecond, 0),
                    targetX: Number.isFinite(saw && saw.targetX) ? saw.targetX : null,
                    targetY: Number.isFinite(saw && saw.targetY) ? saw.targetY : null,
                    speed: finite(saw && saw.speed, 6),
                    angle: 0,
                    phase: finite(saw && saw.phase, 0),
                    activeOnlySuddenDeath: Boolean(saw && saw.activeOnlySuddenDeath)
                };
            }) : [],
            fireballs: source.fireballs === true,
            seesaw: source.seesaw ? {
                x: finite(source.seesaw.x, 410),
                y: finite(source.seesaw.y, 356),
                width: Math.max(60, finite(source.seesaw.width, 320)),
                height: Math.max(10, finite(source.seesaw.height, 18)),
                angle: finite(source.seesaw.angle, 0),
                omega: finite(source.seesaw.omega, 0),
                maxAngle: clamp(finite(source.seesaw.maxAngle, 0.42), 0.15, 0.8),
                torque: 0
            } : null,
            projectiles: [],
            warnings: [],
            nextFireballAt: 20.5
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
            worldWidth: Math.max(300, finite(arena.worldWidth, 820)),
            worldHeight: Math.max(240, finite(arena.worldHeight, 500)),
            ground: copyPolyline(arena.ground),
            platforms: Array.isArray(arena.platforms)
                ? arena.platforms.map(copyPolyline)
                : [],
            hazards: makeHazards(arena),
            cars: [],
            elapsed: 0,
            suddenDeathStage: 0,
            gravity: Math.max(100, finite(options.gravity, 980)),
            deaths: [],
            _fireballCount: 0
        };

        world.cars = ids.map(function (vehicleId, index) {
            var spawn = spawns[index] || {
                x: world.worldWidth * (index === 0 ? 0.22 : 0.78),
                y: world.worldHeight * 0.56,
                angle: 0,
                facing: index === 0 ? 1 : -1
            };
            return buildCar(vehicleId, index, spawn);
        });
        return world;
    }

    function addEvent(events, type, details) {
        var event = { type: type };
        details = details || {};
        Object.keys(details).forEach(function (key) {
            if (details[key] !== undefined) {
                event[key] = details[key];
            }
        });
        events.push(event);
    }

    function getSurfaces(world) {
        var surfaces = [];
        if (world.ground.length > 1) {
            surfaces.push({ points: world.ground, isSeesaw: false, isPlatform: false });
        }
        for (var i = 0; i < world.platforms.length; i += 1) {
            if (world.platforms[i].length > 1) {
                surfaces.push({ points: world.platforms[i], isSeesaw: false, isPlatform: true });
            }
        }
        var seesaw = world.hazards.seesaw;
        if (seesaw && seesaw.width > 0) {
            var half = seesaw.width / 2;
            var dx = Math.cos(seesaw.angle) * half;
            var dy = Math.sin(seesaw.angle) * half;
            surfaces.push({
                points: [
                    { x: seesaw.x - dx, y: seesaw.y - dy - seesaw.height * 0.45 },
                    { x: seesaw.x + dx, y: seesaw.y + dy - seesaw.height * 0.45 }
                ],
                isSeesaw: true,
                isPlatform: true
            });
        }
        return surfaces;
    }

    function closestSurfaceContact(x, y, radius, surfaces) {
        var best = null;
        for (var s = 0; s < surfaces.length; s += 1) {
            var surf = surfaces[s];
            var line = surf.points;
            for (var i = 0; i < line.length - 1; i += 1) {
                var a = line[i];
                var b = line[i + 1];
                var dx = b.x - a.x;
                var dy = b.y - a.y;
                var lengthSq = dx * dx + dy * dy;
                if (lengthSq < 0.0001) {
                    continue;
                }
                var t = clamp(((x - a.x) * dx + (y - a.y) * dy) / lengthSq, 0, 1);
                var px = a.x + dx * t;
                var py = a.y + dy * t;
                var distX = x - px;
                var distY = y - py;
                var distSq = distX * distX + distY * distY;
                if (distSq >= radius * radius) {
                    continue;
                }
                var dist = Math.sqrt(distSq);
                var nx, ny;
                if (dist > 0.0001) {
                    nx = distX / dist;
                    ny = distY / dist;
                } else {
                    var len = Math.sqrt(lengthSq);
                    nx = dy / len;
                    ny = -dx / len;
                }
                // For thin one-way platforms, only resolve from above
                if (surf.isPlatform && ny > 0.35) {
                    continue;
                }
                var penetration = radius - dist;
                if (!best || penetration > best.penetration) {
                    best = {
                        x: px,
                        y: py,
                        nx: nx,
                        ny: ny,
                        penetration: penetration,
                        isSeesaw: surf.isSeesaw,
                        isPlatform: surf.isPlatform
                    };
                }
            }
        }
        return best;
    }

    function applyWheelContact(world, car, wheel, contact, dt) {
        var rx = wheel.x - car.x;
        var ry = wheel.y - car.y;
        var wheelVx = car.vx - car.omega * ry;
        var wheelVy = car.vy + car.omega * rx;
        var normalVelocity = wheelVx * contact.nx + wheelVy * contact.ny;

        var pen = clamp(contact.penetration, 0, wheel.radius * 0.9);
        var stiffness = clamp(car.suspensionStiffness, 450, 3500);
        var damping = clamp(car.suspensionDamping, 18, 140);
        var force = stiffness * pen - damping * normalVelocity;
        force = clamp(force, 0, car.mass * world.gravity * 4.5);

        var inertia = Math.max(420, car.mass * (car.width * car.width + car.height * car.height) * 0.95);
        car.vx += (contact.nx * force / car.mass) * dt;
        car.vy += (contact.ny * force / car.mass) * dt;
        car.omega += ((rx * contact.ny - ry * contact.nx) * force / inertia) * dt;

        // Lateral damping along slope tangent so cars don't slide endlessly
        var tx = -contact.ny;
        var ty = contact.nx;
        var tangentVel = wheelVx * tx + wheelVy * ty;
        var rollingFriction = clamp(1.35 * dt, 0, 0.25);
        car.vx -= tx * tangentVel * rollingFriction;
        car.vy -= ty * tangentVel * rollingFriction;
        wheel.spin += (tangentVel / Math.max(6, wheel.radius)) * dt;

        // Feed torque into seesaw when resting/pushing on it
        if (contact.isSeesaw && world.hazards.seesaw) {
            var lever = contact.x - world.hazards.seesaw.x;
            world.hazards.seesaw.torque += lever * force * 0.000018;
        }

        // Positional correction to prevent sinking through floor
        if (contact.penetration > 1.2) {
            var corr = Math.min((contact.penetration - 1.2) * 0.48, 5);
            car.x += contact.nx * corr;
            car.y += contact.ny * corr;
        }

        wheel.compression = clamp(pen * 0.7, 0, Math.min(8, wheel.radius * 0.45));
        wheel.grounded = true;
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
            x: finite(x, car.headX),
            y: finite(y, car.headY),
            color: (car.model && car.model.helmetColor) || "#ffd46a",
            vx: car.vx,
            vy: car.vy
        });

        var recent = world.deaths.filter(function (death) {
            return world.elapsed - death.time <= DOUBLE_KO_WINDOW;
        });
        if (recent.length >= 2) {
            addEvent(events, "double-ko", { x: x, y: y });
            world.deaths = [];
        }
    }

    function pointToCarOBB(px, py, radius, car) {
        var dx = px - car.x;
        var dy = py - car.y;
        var cos = Math.cos(-car.angle);
        var sin = Math.sin(-car.angle);
        var lx = dx * cos - dy * sin;
        var ly = dx * sin + dy * cos;

        var hw = car.width * 0.48;
        var hh = car.height * 0.45;
        var cx = clamp(lx, -hw, hw);
        var cy = clamp(ly, -hh, hh);
        var ox = lx - cx;
        var oy = ly - cy;
        return (ox * ox + oy * oy) <= radius * radius;
    }

    function carHitHead(attacker, victim) {
        // Check chassis OBB against victim head
        if (pointToCarOBB(victim.headX, victim.headY, victim.headRadius * 0.92, attacker)) {
            return true;
        }
        // Check attacker wheels against victim head
        if (Array.isArray(attacker.wheels)) {
            for (var i = 0; i < attacker.wheels.length; i += 1) {
                var w = attacker.wheels[i];
                var dx = victim.headX - w.x;
                var dy = victim.headY - w.y;
                var r = victim.headRadius * 0.85 + w.radius * 0.92;
                if (dx * dx + dy * dy <= r * r) {
                    return true;
                }
            }
        }
        return false;
    }

    function collideCars(world, events) {
        var cars = world.cars;
        for (var i = 0; i < cars.length; i += 1) {
            var a = cars[i];
            if (!a.alive) continue;
            for (var j = i + 1; j < cars.length; j += 1) {
                var b = cars[j];
                if (!b.alive) continue;

                var dx = b.x - a.x;
                var dy = b.y - a.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                var minDist = (a.width * 0.44 + b.width * 0.44);
                var yOverlap = Math.abs(dy) < (a.height * 0.8 + b.height * 0.8 + 10);
                if (dist >= minDist || !yOverlap) {
                    continue;
                }
                if (dist < 0.001) {
                    dx = a.playerIndex < b.playerIndex ? 1 : -1;
                    dy = 0;
                    dist = 1;
                }
                var nx = dx / dist;
                var ny = dy / dist;
                var overlap = minDist - dist;
                var totalMass = a.mass + b.mass;
                var ratioA = b.mass / totalMass;
                var ratioB = a.mass / totalMass;

                a.x -= nx * overlap * ratioA;
                a.y -= ny * overlap * ratioA;
                b.x += nx * overlap * ratioB;
                b.y += ny * overlap * ratioB;

                var rvx = b.vx - a.vx;
                var rvy = b.vy - a.vy;
                var relSpeed = rvx * nx + rvy * ny;
                if (relSpeed < 0) {
                    var restitution = 0.42;
                    var power = (a.hitPower + b.hitPower) * 0.5;
                    var impulse = (-(1 + restitution) * relSpeed * power) / (1 / a.mass + 1 / b.mass);
                    a.vx -= (impulse * nx) / a.mass;
                    a.vy -= (impulse * ny) / a.mass - 18;
                    b.vx += (impulse * nx) / b.mass;
                    b.vy += (impulse * ny) / b.mass - 18;

                    // Impact knock-up torque so crashes flip cars excitingly!
                    var spinKick = clamp(Math.abs(relSpeed) / 360, 0.15, 2.2);
                    a.omega -= Math.sign(nx) * spinKick;
                    b.omega += Math.sign(nx) * spinKick;

                    var now = world.elapsed;
                    if (Math.abs(relSpeed) > 95 && now - Math.max(a._metalCooldown, b._metalCooldown) > 0.22) {
                        addEvent(events, "metal", {
                            x: (a.x + b.x) / 2,
                            y: (a.y + b.y) / 2
                        });
                        a._metalCooldown = now;
                        b._metalCooldown = now;
                    }
                }
            }
        }
    }

    function checkHeadshots(world, events) {
        var cars = world.cars;
        for (var i = 0; i < cars.length; i += 1) {
            var a = cars[i];
            if (!a.alive) continue;
            for (var j = i + 1; j < cars.length; j += 1) {
                var b = cars[j];
                if (!b.alive) continue;

                var aHitB = carHitHead(a, b);
                var bHitA = carHitHead(b, a);

                if (aHitB && bHitA) {
                    killCar(world, a, events, "headshot", b.playerIndex, a.headX, a.headY);
                    killCar(world, b, events, "headshot", a.playerIndex, b.headX, b.headY);
                } else if (aHitB) {
                    killCar(world, b, events, "headshot", a.playerIndex, b.headX, b.headY);
                } else if (bHitA) {
                    killCar(world, a, events, "headshot", b.playerIndex, a.headX, a.headY);
                }
            }
        }
    }

    function spawnFireballWarning(world) {
        world._fireballCount += 1;
        var margin = 76;
        var targetX = margin + Math.random() * (world.worldWidth - margin * 2);
        // Aim near a living car sometimes for excitement
        var aliveCars = world.cars.filter(function (c) { return c.alive; });
        if (aliveCars.length && world._fireballCount % 2 === 0) {
            var pick = aliveCars[Math.floor(Math.random() * aliveCars.length)];
            targetX = clamp(pick.x + (Math.random() - 0.5) * 140, margin, world.worldWidth - margin);
        }
        world.hazards.warnings.push({
            x: targetX,
            timer: FIREBALL_WARNING_DURATION,
            maxTimer: FIREBALL_WARNING_DURATION
        });
    }

    function updateHazards(world, dt, events) {
        var hazards = world.hazards;
        var suddenDeath = world.arena.suddenDeath || {};

        // Update seesaw physics every frame (not just in Sudden Death!)
        if (hazards.seesaw) {
            var seesaw = hazards.seesaw;
            var restoring = -Math.sin(seesaw.angle) * 2.2;
            var damping = -seesaw.omega * 2.8;
            var wobble = world.suddenDeathStage >= 2
                ? Math.sin(world.elapsed * 2.8) * 0.75
                : 0;
            seesaw.omega = clamp(
                seesaw.omega + (seesaw.torque + restoring + damping + wobble) * dt,
                -2.6,
                2.6
            );
            seesaw.angle = clamp(
                seesaw.angle + seesaw.omega * dt,
                -seesaw.maxAngle,
                seesaw.maxAngle
            );
            seesaw.torque = 0;
        }

        // Spin sawblades constantly for visual liveliness; advance only during Sudden Death
        hazards.saws.forEach(function (saw) {
            saw.angle += saw.speed * dt;
            if (world.suddenDeathStage >= 2) {
                var speedFactor = world.suddenDeathStage >= 3 ? 1.55 : 1.0;
                if (saw.advancePerSecond !== 0) {
                    if (saw.axis === "x") {
                        var nextX = saw.x + saw.advancePerSecond * speedFactor * dt;
                        if (saw.targetX !== null) {
                            if (saw.advancePerSecond > 0) nextX = Math.min(nextX, saw.targetX);
                            else nextX = Math.max(nextX, saw.targetX);
                        }
                        saw.x = nextX;
                    } else if (saw.axis === "y") {
                        var nextY = saw.y + saw.advancePerSecond * speedFactor * dt;
                        if (saw.targetY !== null) {
                            if (saw.advancePerSecond > 0) nextY = Math.min(nextY, saw.targetY);
                            else nextY = Math.max(nextY, saw.targetY);
                        }
                        saw.y = nextY;
                    }
                } else if (saw.range > 0) {
                    var offset = Math.sin(world.elapsed * Math.abs(saw.speed) * 0.35 * speedFactor + saw.phase) * saw.range;
                    if (saw.axis === "x") saw.x = saw.baseX + offset;
                    if (saw.axis === "y") saw.y = saw.baseY + offset;
                }
            }
        });

        // Sudden Death water rise & falling fireballs
        if (world.suddenDeathStage >= 2) {
            if (Number.isFinite(hazards.waterY) && Number.isFinite(suddenDeath.waterRisePerSecond)) {
                var riseFactor = world.suddenDeathStage >= 3 ? 1.65 : 1.0;
                var minY = finite(suddenDeath.minWaterY, 210);
                hazards.waterY = Math.max(minY, hazards.waterY - suddenDeath.waterRisePerSecond * riseFactor * dt);
            }
            if (hazards.fireballs && world.elapsed >= hazards.nextFireballAt) {
                spawnFireballWarning(world);
                var baseInterval = finite(suddenDeath.fireballInterval, 1.8);
                var interval = world.suddenDeathStage >= 3 ? baseInterval * 0.65 : baseInterval;
                hazards.nextFireballAt = world.elapsed + Math.max(0.75, interval);
            }
        }

        // Convert finished fireball warnings into falling meteors
        for (var w = hazards.warnings.length - 1; w >= 0; w -= 1) {
            var warn = hazards.warnings[w];
            warn.timer -= dt;
            if (warn.timer <= 0) {
                hazards.projectiles.push({
                    x: warn.x,
                    y: -28,
                    vx: (Math.random() - 0.5) * 45,
                    vy: 280,
                    radius: 17,
                    life: 5
                });
                hazards.warnings.splice(w, 1);
            }
        }

        // Update falling fireballs
        hazards.projectiles = hazards.projectiles.filter(function (p) {
            p.vy += 420 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            return p.life > 0 && p.y < world.worldHeight + 40;
        });

        // Check environmental kills
        world.cars.forEach(function (car) {
            if (!car.alive) return;

            // Water immersion kills when head touches water
            if (Number.isFinite(hazards.waterY) && car.headY + car.headRadius * 0.4 > hazards.waterY) {
                killCar(world, car, events, "hazard", undefined, car.headX, hazards.waterY);
                return;
            }

            // Sawblades (always active if not Sudden-Death-only, or active during SD stage >= 2)
            for (var s = 0; s < hazards.saws.length; s += 1) {
                var saw = hazards.saws[s];
                if (saw.activeOnlySuddenDeath && world.suddenDeathStage < 2) continue;
                var dx = car.headX - saw.x;
                var dy = car.headY - saw.y;
                var hr = saw.radius + car.headRadius * 0.9;
                if (dx * dx + dy * dy <= hr * hr) {
                    killCar(world, car, events, "hazard", undefined, car.headX, car.headY);
                    return;
                }
                // Also bounce chassis away dramatically when wheels/body clip saw
                var cdx = car.x - saw.x;
                var cdy = car.y - saw.y;
                var cDist = Math.sqrt(cdx * cdx + cdy * cdy);
                var cMin = saw.radius + car.height * 0.52;
                if (cDist < cMin && cDist > 0.001) {
                    var nx = cdx / cDist;
                    var ny = cdy / cDist;
                    car.vx += nx * 240;
                    car.vy += ny * 240 - 110;
                    car.omega += Math.sign(nx) * 2.8;
                }
            }

            // Falling fireballs
            for (var p = 0; p < hazards.projectiles.length; p += 1) {
                var fb = hazards.projectiles[p];
                var fx = car.headX - fb.x;
                var fy = car.headY - fb.y;
                var fr = fb.radius + car.headRadius;
                if (fx * fx + fy * fy <= fr * fr) {
                    killCar(world, car, events, "hazard", undefined, car.headX, car.headY);
                    return;
                }
                // Body knockback from fireball
                var bfx = car.x - fb.x;
                var bfy = car.y - fb.y;
                var bfr = fb.radius + car.width * 0.36;
                if (bfx * bfx + bfy * bfy <= bfr * bfr) {
                    car.vx += (bfx >= 0 ? 1 : -1) * 180;
                    car.vy -= 140;
                    car.omega += (bfx >= 0 ? 1 : -1) * 2.6;
                    fb.life = 0;
                }
            }
        });
    }

    function applyControls(world, car, control, dt, grounded, events) {
        control = control || {};
        var dir = (control.right === true ? 1 : 0) - (control.left === true ? 1 : 0);
        var forwardX = Math.cos(car.angle);
        var forwardY = Math.sin(car.angle);

        if (grounded) {
            var driveForce = clamp(car.engineTorque, 0, 2600) * dir;
            // Drive along car orientation when upright, or keep usable when inverted on twoSider
            car.vx += forwardX * (driveForce / car.mass) * dt;
            car.vy += forwardY * (driveForce / car.mass) * dt;
            // Wheelie torque when accelerating hard
            car.omega -= dir * car.facing * clamp(car.engineTorque / car.mass, 0, 1200) * 0.0022 * dt;
            car.omega *= Math.pow(0.92, dt * 60);
        } else {
            // Classic Drive Ahead! mid-air flip control
            car.omega += dir * clamp(car.airTorque, 2, 22) * dt;
        }

        if (car.nitroFlameTimer > 0) {
            car.nitroFlameTimer = Math.max(0, car.nitroFlameTimer - dt);
        }
        car.nitroCooldown = Math.max(0, car.nitroCooldown - dt);
        if (car.nitroCooldown <= 0) {
            car.nitroCharge = Math.min(1, car.nitroCharge + dt / 1.8);
        } else {
            car.nitroCharge = clamp(1 - car.nitroCooldown / NITRO_COOLDOWN, 0, 0.99);
        }

        if (control.nitro === true && car.nitroCharge >= 1 && car.nitroCooldown <= 0) {
            var impulse = clamp(car.nitroImpulse, 60, 600) * car.facing;
            car.vx += forwardX * impulse / car.mass;
            car.vy += forwardY * impulse / car.mass;
            car.omega -= car.facing * 0.7;
            car.nitroCharge = 0;
            car.nitroCooldown = NITRO_COOLDOWN;
            car.nitroFlameTimer = NITRO_FLAME_DURATION;
            addEvent(events, "nitro", {
                x: car.x,
                y: car.y,
                playerIndex: car.playerIndex
            });
        }
    }

    function physicsSubstep(world, controls, dt, events) {
        var surfaces = getSurfaces(world);
        for (var i = 0; i < world.cars.length; i += 1) {
            var car = world.cars[i];
            if (!car.alive) continue;

            var control = controls[i] || {};
            car.vy += world.gravity * dt;

            // Gentle angular damping so cars feel weighty, not twitchy
            car.omega *= Math.pow(0.978, dt * 60);

            syncDerived(car);
            var grounded = false;
            var contactCount = 0;
            for (var wi = 0; wi < car.wheels.length; wi += 1) {
                var w = car.wheels[wi];
                w.grounded = false;
                w.compression = Math.max(0, w.compression - 28 * dt);
                var contact = closestSurfaceContact(w.x, w.y, w.radius, surfaces);
                if (contact) {
                    grounded = true;
                    contactCount += 1;
                    applyWheelContact(world, car, w, contact, dt);
                }
            }
            car.grounded = grounded;
            car._surfaceContactCount = contactCount;

            applyControls(world, car, control, dt, grounded, events);

            var maxSpd = clamp(car.maxSpeed, 120, 900);
            var speed = Math.sqrt(car.vx * car.vx + car.vy * car.vy);
            if (speed > maxSpd) {
                car.vx = (car.vx / speed) * maxSpd;
                car.vy = (car.vy / speed) * maxSpd;
            }
            car.omega = clamp(car.omega, -9.5, 9.5);

            car.x += car.vx * dt;
            car.y += car.vy * dt;
            car.angle += car.omega * dt;

            // Soft air drag
            car.vx *= Math.pow(0.996, dt * 60);
            car.vy *= Math.pow(0.999, dt * 60);

            // Arena left/right/top bounce walls so cars stay in the action!
            var halfW = car.width * 0.48;
            if (car.x - halfW < WALL_MARGIN) {
                car.x = WALL_MARGIN + halfW;
                if (car.vx < 0) car.vx = -car.vx * 0.45;
                car.omega += 0.35;
            } else if (car.x + halfW > world.worldWidth - WALL_MARGIN) {
                car.x = world.worldWidth - WALL_MARGIN - halfW;
                if (car.vx > 0) car.vx = -car.vx * 0.45;
                car.omega -= 0.35;
            }
            if (car.y < 36) {
                car.y = 36;
                if (car.vy < 0) car.vy = -car.vy * 0.3;
            }

            if (car.angle > Math.PI * 2 || car.angle < -Math.PI * 2) {
                car.angle = Math.atan2(Math.sin(car.angle), Math.cos(car.angle));
            }
            car.hitTime = Math.max(0, car.hitTime - dt);
            car._metalCooldown = Math.max(0, car._metalCooldown - dt);

            syncDerived(car);

            // Self-flip KO when driver head hits terrain (unless Two-Sider!)
            if (!car.twoSider) {
                var headRadiusCheck = car.rollBar ? car.headRadius * 0.72 : car.headRadius * 0.95;
                var headGround = closestSurfaceContact(car.headX, car.headY, headRadiusCheck, surfaces);
                var flippedUpsideDown = Math.cos(car.angle) < -0.25;
                if (headGround && flippedUpsideDown) {
                    killCar(world, car, events, "hazard", undefined, car.headX, car.headY);
                }
            }

            // Bottom out-of-bounds fallback
            if (car.y > world.worldHeight + 60) {
                killCar(world, car, events, "hazard", undefined, car.x, world.worldHeight);
            }
        }

        collideCars(world, events);
        world.cars.forEach(syncDerived);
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

        var alertAt = finite(world.options.suddenDeathAlertAt, 15);
        var hazardsAt = finite(world.options.suddenDeathHazardsAt, 20);
        var accelAt = finite(world.options.suddenDeathAccelerateAt, 30);
        var nextStage = world.elapsed >= accelAt ? 3
            : (world.elapsed >= hazardsAt ? 2
                : (world.elapsed >= alertAt ? 1 : 0));

        if (nextStage > world.suddenDeathStage) {
            world.suddenDeathStage = nextStage;
            addEvent(events, "sudden-death", {
                stage: nextStage,
                x: world.worldWidth / 2,
                y: world.worldHeight / 2
            });
        }

        var steps = Math.max(1, Math.ceil(dt / FIXED_STEP));
        var subDt = dt / steps;
        for (var i = 0; i < steps; i += 1) {
            physicsSubstep(world, controls, subDt, events);
            updateHazards(world, subDt, events);
        }
        return events;
    }

    function resetRound(world, vehicleIds) {
        if (!world || !Array.isArray(world.cars)) {
            return world;
        }
        var ids = Array.isArray(vehicleIds) ? vehicleIds : world.cars.map(function (c) { return c.vehicleId; });
        var spawns = Array.isArray(world.arena.spawns) ? world.arena.spawns : [];
        for (var i = 0; i < ids.length; i += 1) {
            var spawn = spawns[i] || {
                x: world.worldWidth * (i === 0 ? 0.22 : 0.78),
                y: world.worldHeight * 0.56,
                angle: 0,
                facing: i === 0 ? 1 : -1
            };
            if (world.cars[i]) resetCar(world.cars[i], ids[i], i, spawn);
            else world.cars[i] = buildCar(ids[i], i, spawn);
        }
        world.cars.length = ids.length;
        world.elapsed = 0;
        world.suddenDeathStage = 0;
        world.deaths = [];
        world._fireballCount = 0;
        world.hazards = makeHazards(world.arena);
        return world;
    }

    moduleRoot.Physics = {
        createWorld: createWorld,
        step: step,
        resetRound: resetRound
    };
}());
