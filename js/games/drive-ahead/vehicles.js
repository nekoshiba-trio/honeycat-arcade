(function () {
    "use strict";

    window.MiniArcadeDriveAheadModules =
        window.MiniArcadeDriveAheadModules || {};

    const Vehicles = {};

    Vehicles.buggy = {
        id: "buggy",
        name: "Buggy",
        mass: 1.05,
        width: 84,
        height: 38,
        wheelRadius: 16,
        wheelbase: 58,
        suspensionRest: 13,
        suspensionStiffness: 38,
        suspensionDamping: 8,
        engineTorque: 720,
        airTorque: 460,
        maxSpeed: 340,
        headOffsetX: 0,
        headOffsetY: -31,
        headRadius: 11,
        rollBar: true,
        hitPower: 1,
        nitroImpulse: 165,
        color: "#32a7a0",
        accent: "#bce9df",
        geometry: {
            body: [[-40, 8], [36, 8], [31, -8], [-34, -8]],
            cabin: [[-18, -8], [18, -8], [14, -23], [-10, -23]],
            head: [[0, -28, 10]],
            wheelPositions: [[-29, 12, 16], [29, 12, 16]],
            ears: []
        }
    };

    Vehicles.monsterTruck = {
        id: "monsterTruck",
        name: "Monster Truck",
        mass: 1.55,
        width: 92,
        height: 47,
        wheelRadius: 21,
        wheelbase: 62,
        suspensionRest: 16,
        suspensionStiffness: 44,
        suspensionDamping: 9,
        engineTorque: 820,
        airTorque: 520,
        maxSpeed: 300,
        headOffsetX: 5,
        headOffsetY: -38,
        headRadius: 12,
        rollBar: true,
        hitPower: 1.35,
        nitroImpulse: 190,
        color: "#c64b61",
        accent: "#f1a15b",
        geometry: {
            body: [[-44, 10], [42, 10], [36, -11], [-38, -11]],
            cabin: [[-16, -11], [24, -11], [20, -28], [-8, -28]],
            head: [[7, -33, 11]],
            wheelPositions: [[-34, 15, 21], [34, 15, 21]],
            ears: []
        }
    };

    Vehicles.dragster = {
        id: "dragster",
        name: "Dragster",
        mass: 0.82,
        width: 104,
        height: 32,
        wheelRadius: 12,
        wheelbase: 72,
        suspensionRest: 9,
        suspensionStiffness: 50,
        suspensionDamping: 7,
        engineTorque: 900,
        airTorque: 390,
        maxSpeed: 430,
        headOffsetX: -12,
        headOffsetY: -25,
        headRadius: 9,
        rollBar: false,
        hitPower: 0.85,
        nitroImpulse: 260,
        color: "#dfb82d",
        accent: "#fff2a6",
        geometry: {
            body: [[-48, 7], [46, 7], [50, -3], [-36, -10]],
            cabin: [[-28, -10], [4, -10], [-2, -20], [-22, -20]],
            head: [[-12, -25, 9]],
            wheelPositions: [[-38, 9, 11], [38, 11, 13]],
            ears: []
        }
    };

    Vehicles.dumpTruck = {
        id: "dumpTruck",
        name: "Dump Truck",
        mass: 1.7,
        width: 98,
        height: 52,
        wheelRadius: 19,
        wheelbase: 68,
        suspensionRest: 17,
        suspensionStiffness: 46,
        suspensionDamping: 11,
        engineTorque: 760,
        airTorque: 480,
        maxSpeed: 270,
        headOffsetX: 21,
        headOffsetY: -38,
        headRadius: 12,
        rollBar: true,
        hitPower: 1.5,
        nitroImpulse: 175,
        color: "#d99a35",
        accent: "#ffd66a",
        geometry: {
            body: [[-46, 12], [44, 12], [38, -12], [-40, -12]],
            cabin: [[20, -12], [38, -12], [34, -32], [17, -32]],
            head: [[27, -37, 11]],
            wheelPositions: [[-31, 17, 19], [31, 17, 19]],
            ears: []
        }
    };

    Vehicles.twoSider = {
        id: "twoSider",
        name: "Two-Sider",
        mass: 1.12,
        width: 88,
        height: 42,
        wheelRadius: 17,
        wheelbase: 60,
        suspensionRest: 14,
        suspensionStiffness: 41,
        suspensionDamping: 8,
        engineTorque: 740,
        airTorque: 700,
        maxSpeed: 350,
        headOffsetX: 0,
        headOffsetY: -34,
        headRadius: 11,
        rollBar: true,
        hitPower: 1.1,
        nitroImpulse: 210,
        color: "#6d70d6",
        accent: "#9ed8ea",
        geometry: {
            body: [[-43, 9], [43, 9], [35, -10], [-35, -10]],
            cabin: [[-20, -10], [20, -10], [13, -26], [-13, -26]],
            head: [[0, -31, 10]],
            wheelPositions: [[-30, 13, 17], [30, 13, 17]],
            ears: []
        }
    };

    Vehicles.honeycatSpecial = {
        id: "honeycatSpecial",
        name: "Honeycat Special",
        mass: 1.18,
        width: 86,
        height: 44,
        wheelRadius: 17,
        wheelbase: 60,
        suspensionRest: 14,
        suspensionStiffness: 43,
        suspensionDamping: 8,
        engineTorque: 800,
        airTorque: 580,
        maxSpeed: 365,
        headOffsetX: 0,
        headOffsetY: -38,
        headRadius: 12,
        rollBar: true,
        hitPower: 1.2,
        nitroImpulse: 225,
        color: "#f2a93b",
        accent: "#ffe08a",
        geometry: {
            body: [[-42, 10], [40, 10], [34, -12], [-34, -12]],
            cabin: [[-20, -12], [20, -12], [15, -28], [-15, -28]],
            head: [[0, -35, 11]],
            wheelPositions: [[-29, 14, 17], [29, 14, 17]],
            ears: [[-10, -43, -21, -56, 0, -44], [10, -43, 21, -56, 0, -44]]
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
        Vehicles.buggy,
        Vehicles.monsterTruck,
        Vehicles.dragster,
        Vehicles.dumpTruck,
        Vehicles.twoSider,
        Vehicles.honeycatSpecial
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
