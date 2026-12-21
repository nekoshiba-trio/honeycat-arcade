(function () {
    "use strict";

    window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    const Arenas = {};

    Arenas["classic-bowl"] = {
        id: "classic-bowl",
        name: "Classic Bowl",
        worldWidth: 820,
        worldHeight: 500,
        ground: [
            { x: 0, y: 402 },
            { x: 90, y: 418 },
            { x: 180, y: 430 },
            { x: 410, y: 438 },
            { x: 640, y: 430 },
            { x: 730, y: 418 },
            { x: 820, y: 402 }
        ],
        platforms: [],
        spawns: [
            { x: 170, y: 360, angle: 0 },
            { x: 650, y: 360, angle: 0 }
        ],
        hazards: {
            waterY: 490,
            saws: [
                { x: 18, y: 355, radius: 27, axis: "y", range: 74, speed: 1.25, phase: 0, activeOnlySuddenDeath: true },
                { x: 802, y: 355, radius: 27, axis: "y", range: 74, speed: 1.25, phase: Math.PI, activeOnlySuddenDeath: true }
            ],
            fireballs: false
        },
        suddenDeath: {
            type: "classic",
            platformRemoval: false,
            shrinkingArena: false
        }
    };

    Arenas["watering-hole"] = {
        id: "watering-hole",
        name: "Watering Hole",
        worldWidth: 820,
        worldHeight: 500,
        ground: [
            { x: 0, y: 390 },
            { x: 300, y: 390 },
            { x: 300, y: 445 },
            { x: 520, y: 445 },
            { x: 520, y: 390 },
            { x: 820, y: 390 }
        ],
        platforms: [
            [
                { x: 330, y: 330 },
                { x: 490, y: 330 }
            ]
        ],
        spawns: [
            { x: 150, y: 340, angle: 0 },
            { x: 670, y: 340, angle: 0 }
        ],
        hazards: {
            waterY: 445,
            saws: [],
            fireballs: false
        },
        suddenDeath: {
            type: "water-rise",
            waterRisePerSecond: 18,
            shrinkingArena: false
        }
    };

    Arenas["seesaw-bridge"] = {
        id: "seesaw-bridge",
        name: "Seesaw Bridge",
        worldWidth: 820,
        worldHeight: 500,
        ground: [
            { x: 0, y: 430 },
            { x: 260, y: 430 },
            { x: 560, y: 430 },
            { x: 820, y: 430 }
        ],
        platforms: [],
        spawns: [
            { x: 150, y: 380, angle: 0 },
            { x: 670, y: 380, angle: 0 }
        ],
        hazards: {
            waterY: 490,
            saws: [],
            fireballs: false,
            seesaw: {
                x: 410,
                y: 365,
                width: 220,
                height: 18,
                angle: 0,
                omega: 0
            }
        },
        suddenDeath: {
            type: "seesaw-instability",
            omegaIncreasePerSecond: 0.08,
            shrinkingArena: false
        }
    };

    Arenas["sky-platforms"] = {
        id: "sky-platforms",
        name: "Sky Platforms",
        worldWidth: 820,
        worldHeight: 520,
        ground: [
            { x: 0, y: 465 },
            { x: 820, y: 465 }
        ],
        platforms: [
            [
                { x: 120, y: 340 },
                { x: 280, y: 340 }
            ],
            [
                { x: 540, y: 340 },
                { x: 700, y: 340 }
            ],
            [
                { x: 330, y: 250 },
                { x: 490, y: 250 }
            ]
        ],
        spawns: [
            { x: 200, y: 290, angle: 0 },
            { x: 620, y: 290, angle: 0 }
        ],
        hazards: {
            waterY: 510,
            saws: [
                { x: 410, y: 390, radius: 24 }
            ],
            fireballs: true
        },
        suddenDeath: {
            type: "falling-fireballs",
            fireballInterval: 900,
            shrinkingArena: true
        }
    };

    Arenas["half-pipe"] = {
        id: "half-pipe",
        name: "Half Pipe",
        worldWidth: 820,
        worldHeight: 500,
        ground: [
            { x: 0, y: 320 },
            { x: 55, y: 370 },
            { x: 110, y: 420 },
            { x: 210, y: 450 },
            { x: 410, y: 458 },
            { x: 610, y: 450 },
            { x: 710, y: 420 },
            { x: 765, y: 370 },
            { x: 820, y: 320 }
        ],
        platforms: [],
        spawns: [
            { x: 170, y: 385, angle: 0.12 },
            { x: 650, y: 385, angle: -0.12 }
        ],
        hazards: {
            waterY: 490,
            saws: [
                { x: 410, y: 180, radius: 26, axis: "y", range: 118, speed: 1.05, phase: 0, activeOnlySuddenDeath: true }
            ],
            fireballs: false
        },
        suddenDeath: {
            type: "speed-saw",
            sawSpeed: 150,
            shrinkingArena: false
        }
    };

    function deepFreeze(value) {
        if (!value || typeof value !== "object" || Object.isFrozen(value)) {
            return value;
        }
        Object.keys(value).forEach(function (key) {
            deepFreeze(value[key]);
        });
        return Object.freeze(value);
    }

    const arenaList = [
        Arenas["classic-bowl"],
        Arenas["watering-hole"],
        Arenas["seesaw-bridge"],
        Arenas["sky-platforms"],
        Arenas["half-pipe"]
    ];

    deepFreeze(Arenas);
    deepFreeze(arenaList);

    window.MiniArcadeDriveAheadModules.Arenas = {
        get: function (id) {
            return Arenas[id] || null;
        },
        list: arenaList
    };
})();
