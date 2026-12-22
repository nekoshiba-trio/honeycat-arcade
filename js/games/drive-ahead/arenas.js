(function () {
    "use strict";

    window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    const Arenas = {};

    Arenas["classic-bowl"] = {
        id: "classic-bowl",
        name: "角鬥碗",
        enName: "Classic Bowl",
        worldWidth: 820,
        worldHeight: 500,
        theme: "stadium",
        ground: [
            { x: 0, y: 318 },
            { x: 52, y: 376 },
            { x: 132, y: 416 },
            { x: 256, y: 438 },
            { x: 410, y: 444 },
            { x: 564, y: 438 },
            { x: 688, y: 416 },
            { x: 768, y: 376 },
            { x: 820, y: 318 }
        ],
        platforms: [],
        spawns: [
            { x: 175, y: 372, angle: 0.14, facing: 1 },
            { x: 645, y: 372, angle: -0.14, facing: -1 }
        ],
        hazards: {
            waterY: Infinity,
            saws: [
                {
                    x: 28, y: 365, radius: 28,
                    axis: "x", baseX: 28, baseY: 365,
                    range: 0, advancePerSecond: 15, targetX: 300,
                    speed: 6.5, phase: 0, activeOnlySuddenDeath: true
                },
                {
                    x: 792, y: 365, radius: 28,
                    axis: "x", baseX: 792, baseY: 365,
                    range: 0, advancePerSecond: -15, targetX: 520,
                    speed: -6.5, phase: Math.PI, activeOnlySuddenDeath: true
                }
            ],
            fireballs: false
        },
        suddenDeath: {
            type: "saw-closing"
        }
    };

    Arenas["watering-hole"] = {
        id: "watering-hole",
        name: "雙丘水窪",
        enName: "Watering Hole",
        worldWidth: 820,
        worldHeight: 500,
        theme: "canyon",
        ground: [
            { x: 0, y: 342 },
            { x: 76, y: 394 },
            { x: 245, y: 394 },
            { x: 305, y: 454 },
            { x: 515, y: 454 },
            { x: 575, y: 394 },
            { x: 744, y: 394 },
            { x: 820, y: 342 }
        ],
        platforms: [
            [
                { x: 325, y: 332 },
                { x: 495, y: 332 }
            ]
        ],
        spawns: [
            { x: 160, y: 348, angle: 0, facing: 1 },
            { x: 660, y: 348, angle: 0, facing: -1 }
        ],
        hazards: {
            waterY: 432,
            saws: [],
            fireballs: false
        },
        suddenDeath: {
            type: "water-rise",
            waterRisePerSecond: 20,
            minWaterY: 220
        }
    };

    Arenas["seesaw-bridge"] = {
        id: "seesaw-bridge",
        name: "翹翹板大橋",
        enName: "Seesaw Bridge",
        worldWidth: 820,
        worldHeight: 500,
        theme: "bridge",
        ground: [
            { x: 0, y: 356 },
            { x: 196, y: 356 },
            { x: 214, y: 486 },
            { x: 606, y: 486 },
            { x: 624, y: 356 },
            { x: 820, y: 356 }
        ],
        platforms: [],
        spawns: [
            { x: 112, y: 310, angle: 0, facing: 1 },
            { x: 708, y: 310, angle: 0, facing: -1 }
        ],
        hazards: {
            waterY: 444,
            saws: [],
            fireballs: true,
            seesaw: {
                x: 410,
                y: 356,
                width: 340,
                height: 18,
                angle: 0,
                omega: 0,
                maxAngle: 0.42
            }
        },
        suddenDeath: {
            type: "falling-fireballs",
            fireballInterval: 1.6
        }
    };

    Arenas["sky-platforms"] = {
        id: "sky-platforms",
        name: "雙層浮台",
        enName: "Sky Platforms",
        worldWidth: 820,
        worldHeight: 500,
        theme: "sky",
        ground: [
            { x: 0, y: 452 },
            { x: 820, y: 452 }
        ],
        platforms: [
            [
                { x: 70, y: 344 },
                { x: 280, y: 344 }
            ],
            [
                { x: 540, y: 344 },
                { x: 750, y: 344 }
            ],
            [
                { x: 310, y: 248 },
                { x: 510, y: 248 }
            ]
        ],
        spawns: [
            { x: 170, y: 298, angle: 0, facing: 1 },
            { x: 650, y: 298, angle: 0, facing: -1 }
        ],
        hazards: {
            waterY: 468,
            saws: [],
            fireballs: true
        },
        suddenDeath: {
            type: "water-and-fire",
            waterRisePerSecond: 18,
            minWaterY: 230,
            fireballInterval: 1.8
        }
    };

    Arenas["half-pipe"] = {
        id: "half-pipe",
        name: "U 型特技管",
        enName: "Half-Pipe",
        worldWidth: 820,
        worldHeight: 500,
        theme: "neon",
        ground: [
            { x: 0, y: 240 },
            { x: 36, y: 318 },
            { x: 96, y: 386 },
            { x: 185, y: 428 },
            { x: 310, y: 446 },
            { x: 410, y: 448 },
            { x: 510, y: 446 },
            { x: 635, y: 428 },
            { x: 724, y: 386 },
            { x: 784, y: 318 },
            { x: 820, y: 240 }
        ],
        platforms: [],
        spawns: [
            { x: 190, y: 376, angle: 0.2, facing: 1 },
            { x: 630, y: 376, angle: -0.2, facing: -1 }
        ],
        hazards: {
            waterY: Infinity,
            saws: [
                {
                    x: 410, y: 92, radius: 34,
                    axis: "y", baseX: 410, baseY: 92,
                    range: 0, advancePerSecond: 18, targetY: 365,
                    speed: 7.5, phase: 0, activeOnlySuddenDeath: true
                }
            ],
            fireballs: false
        },
        suddenDeath: {
            type: "top-saw"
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
