(function () {
    "use strict";

    window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    const Vehicles = {};

    Vehicles.buggy = {
        id: "buggy",
        name: "越野特技車",
        enName: "Buggy",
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
        headOffsetX: -2,
        headOffsetY: -22,
        headRadius: 10,
        rollBar: true,
        hitPower: 1.0,
        nitroImpulse: 240,
        twoSider: false,
        color: "#22a699",
        darkColor: "#146e68",
        accent: "#88e0d6",
        helmetColor: "#2dd4bf",
        visorColor: "#112a2e",
        wheelPositions: [
            { x: -27, y: 14, r: 14 },
            { x: 27, y: 14, r: 14 }
        ],
        geometry: {
            body: [
                [-39, 8], [-35, -6], [-18, -10], [10, -10], [34, -3], [39, 8]
            ],
            cabin: [
                [-16, -10], [-10, -24], [12, -24], [20, -10]
            ],
            stripe: [[-32, 0], [30, 0]],
            spoiler: null,
            bed: null,
            ears: []
        }
    };

    Vehicles.monsterTruck = {
        id: "monsterTruck",
        name: "怪獸卡車",
        enName: "Monster Truck",
        mass: 1.48,
        width: 86,
        height: 36,
        wheelRadius: 21,
        wheelbase: 58,
        suspensionRest: 22,
        suspensionStiffness: 1320,
        suspensionDamping: 62,
        engineTorque: 1120,
        airTorque: 9.2,
        maxSpeed: 345,
        headOffsetX: 4,
        headOffsetY: -28,
        headRadius: 10.5,
        rollBar: true,
        hitPower: 1.35,
        nitroImpulse: 260,
        twoSider: false,
        color: "#e04f5f",
        darkColor: "#992839",
        accent: "#ff9b71",
        helmetColor: "#ff5c72",
        visorColor: "#2b141a",
        wheelPositions: [
            { x: -29, y: 18, r: 21 },
            { x: 29, y: 18, r: 21 }
        ],
        geometry: {
            body: [
                [-43, 8], [-41, -10], [-20, -13], [22, -13], [43, -7], [43, 8]
            ],
            cabin: [
                [-14, -13], [-8, -28], [20, -28], [26, -13]
            ],
            stripe: [[-38, -2], [38, -2]],
            spoiler: null,
            bed: null,
            ears: []
        }
    };

    Vehicles.dragster = {
        id: "dragster",
        name: "直線加速賽車",
        enName: "Dragster",
        mass: 0.85,
        width: 96,
        height: 22,
        wheelRadius: 13,
        wheelbase: 68,
        suspensionRest: 12,
        suspensionStiffness: 920,
        suspensionDamping: 44,
        engineTorque: 1050,
        airTorque: 8.5,
        maxSpeed: 490,
        headOffsetX: -12,
        headOffsetY: -19,
        headRadius: 9.5,
        rollBar: false,
        hitPower: 0.9,
        nitroImpulse: 340,
        twoSider: false,
        color: "#eab308",
        darkColor: "#a16207",
        accent: "#fef08a",
        helmetColor: "#facc15",
        visorColor: "#1f240a",
        wheelPositions: [
            { x: -34, y: 11, r: 15 },
            { x: 34, y: 13, r: 11 }
        ],
        geometry: {
            body: [
                [-46, 8], [-42, -9], [-16, -10], [20, -5], [48, 2], [48, 8]
            ],
            cabin: [
                [-26, -10], [-20, -19], [-2, -19], [6, -8]
            ],
            stripe: [[-38, 1], [40, 4]],
            spoiler: [[-48, -10], [-42, -10], [-45, -24], [-53, -22]],
            bed: null,
            ears: []
        }
    };

    Vehicles.dumpTruck = {
        id: "dumpTruck",
        name: "重裝砂石車",
        enName: "Dump Truck",
        mass: 1.72,
        width: 92,
        height: 36,
        wheelRadius: 17,
        wheelbase: 62,
        suspensionRest: 19,
        suspensionStiffness: 1500,
        suspensionDamping: 70,
        engineTorque: 1160,
        airTorque: 7.4,
        maxSpeed: 315,
        headOffsetX: 22,
        headOffsetY: -26,
        headRadius: 10,
        rollBar: true,
        hitPower: 1.5,
        nitroImpulse: 250,
        twoSider: false,
        color: "#d97706",
        darkColor: "#92400e",
        accent: "#fde68a",
        helmetColor: "#f59e0b",
        visorColor: "#2c1b07",
        wheelPositions: [
            { x: -31, y: 16, r: 17 },
            { x: 31, y: 16, r: 17 }
        ],
        geometry: {
            body: [
                [-44, 10], [-42, -6], [42, -6], [45, 2], [44, 10]
            ],
            cabin: [
                [12, -6], [14, -27], [34, -27], [40, -6]
            ],
            stripe: [[16, -2], [38, -2]],
            spoiler: null,
            bed: [[-46, -6], [-42, -30], [8, -28], [10, -6]],
            ears: []
        }
    };

    Vehicles.twoSider = {
        id: "twoSider",
        name: "雙面戰車",
        enName: "Two-Sider",
        mass: 1.12,
        width: 80,
        height: 28,
        wheelRadius: 16,
        wheelbase: 56,
        suspensionRest: 14,
        suspensionStiffness: 1060,
        suspensionDamping: 48,
        engineTorque: 960,
        airTorque: 13.5,
        maxSpeed: 385,
        headOffsetX: 0,
        headOffsetY: 0,
        headRadius: 9.5,
        rollBar: true,
        hitPower: 1.15,
        nitroImpulse: 265,
        twoSider: true,
        color: "#6366f1",
        darkColor: "#3730a3",
        accent: "#c4b5fd",
        helmetColor: "#818cf8",
        visorColor: "#14163b",
        wheelPositions: [
            { x: -28, y: 12, r: 16 },
            { x: 28, y: 12, r: 16 },
            { x: -28, y: -12, r: 16 },
            { x: 28, y: -12, r: 16 }
        ],
        geometry: {
            body: [
                [-34, 9], [-34, -9], [34, -9], [34, 9]
            ],
            cabin: [
                [-14, -8], [-10, -14], [10, -14], [14, -8]
            ],
            stripe: [[-28, 0], [28, 0]],
            spoiler: null,
            bed: null,
            ears: []
        }
    };

    Vehicles.honeycatSpecial = {
        id: "honeycatSpecial",
        name: "蜂蜜貓特仕車",
        enName: "Honeycat Special",
        mass: 1.08,
        width: 82,
        height: 30,
        wheelRadius: 15,
        wheelbase: 56,
        suspensionRest: 17,
        suspensionStiffness: 1080,
        suspensionDamping: 50,
        engineTorque: 980,
        airTorque: 11.5,
        maxSpeed: 405,
        headOffsetX: 0,
        headOffsetY: -24,
        headRadius: 10.5,
        rollBar: true,
        hitPower: 1.2,
        nitroImpulse: 275,
        twoSider: false,
        color: "#f59e0b",
        darkColor: "#b45309",
        accent: "#fef3c7",
        helmetColor: "#fbbf24",
        visorColor: "#2d1d06",
        wheelPositions: [
            { x: -28, y: 15, r: 15 },
            { x: 28, y: 15, r: 15 }
        ],
        geometry: {
            body: [
                [-40, 8], [-37, -8], [-18, -12], [18, -12], [38, -5], [40, 8]
            ],
            cabin: [
                [-17, -12], [-12, -25], [12, -25], [18, -12]
            ],
            stripe: [[-34, 0], [34, 0]],
            spoiler: [[-42, -9], [-36, -9], [-39, -19], [-46, -18]],
            bed: null,
            ears: [
                [-8, -6, -10, -17, -2, -9],
                [8, -6, 10, -17, 2, -9]
            ]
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

    const vehicleList = [
        Vehicles.honeycatSpecial,
        Vehicles.buggy,
        Vehicles.monsterTruck,
        Vehicles.dragster,
        Vehicles.dumpTruck,
        Vehicles.twoSider
    ];

    deepFreeze(Vehicles);
    deepFreeze(vehicleList);

    window.MiniArcadeDriveAheadModules.Vehicles = {
        get: function (id) {
            return Vehicles[id] || null;
        },
        list: vehicleList
    };
})();
