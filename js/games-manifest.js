/**
 * Honeycat Arcade
 * Games Manifest
 *
 * 集中宣告 8 款遊戲的詮釋資料與靜態資源路徑，
 * 供首頁遊戲庫渲染、每日挑戰、成就統計與按需懶載入（Lazy Loading）共用。
 */

window.MiniArcadeManifest = (() => {
    const MANIFEST_ENTRIES = [
        {
            id: "snake",
            registryKey: "snake",
            name: "貪吃蛇",
            icon: "🐍",
            description: "吃掉食物、變得更長，並避免撞到自己。",
            category: "Arcade",
            tags: ["單人", "觸控友善"],
            styles: ["css/games/snake.css"],
            scripts: ["js/games/snake.js"]
        },
        {
            id: "2048",
            registryKey: "game2048",
            name: "2048",
            icon: "🔢",
            description: "滑動方塊，合併相同數字並挑戰 2048。",
            category: "Puzzle",
            tags: ["單人", "滑動操作"],
            styles: ["css/games/2048.css"],
            scripts: ["js/games/2048.js"]
        },
        {
            id: "breakout",
            registryKey: "breakout",
            name: "打磚塊",
            icon: "🧱",
            description: "移動底板反彈小球，清除磚塊並接住掉落道具。",
            category: "Arcade",
            tags: ["單人", "觸控友善"],
            styles: ["css/games/breakout.css"],
            scripts: ["js/games/breakout.js"]
        },
        {
            id: "minesweeper",
            registryKey: "minesweeper",
            name: "踩地雷",
            icon: "💣",
            description: "找出安全格、標記地雷，避免踩中地雷。",
            category: "Puzzle",
            tags: ["單人", "觸控友善"],
            styles: ["css/games/minesweeper.css"],
            scripts: ["js/games/minesweeper.js"]
        },
        {
            id: "tetris",
            registryKey: "tetris",
            name: "俄羅斯方塊",
            icon: "🧩",
            description: "旋轉並排列方塊，消除完整橫列取得高分。",
            category: "Puzzle",
            tags: ["單人", "觸控友善"],
            styles: ["css/games/tetris.css"],
            scripts: ["js/games/tetris.js"]
        },
        {
            id: "flappy-sky",
            registryKey: "flappySky",
            name: "Flappy Sky",
            icon: "🐦",
            description: "拍動翅膀穿越水管，在天空中飛得更遠。",
            category: "Arcade",
            tags: ["單人", "單鍵操作"],
            styles: ["css/games/flappy-sky.css"],
            scripts: ["js/games/flappy-sky.js"]
        },
        {
            id: "drive-ahead",
            registryKey: "driveAhead",
            name: "Drive Ahead!",
            icon: "🏎️",
            description: "駕駛特技車翻轉衝撞對手，收集五星並爭奪競技場勝利。",
            category: "Racing",
            tags: ["單人 / 雙人", "物理對戰"],
            styles: ["css/games/drive-ahead.css"],
            scripts: [
                "js/games/drive-ahead/physics.js",
                "js/games/drive-ahead/vehicles.js",
                "js/games/drive-ahead/arenas.js",
                "js/games/drive-ahead/renderer.js",
                "js/games/drive-ahead/sfx.js",
                "js/games/drive-ahead/ai.js",
                "js/games/drive-ahead.js"
            ]
        },
        {
            id: "honeycat-volleyball",
            registryKey: "honeyCatVolleyball",
            name: "蜂蜜貓打排球",
            icon: "🐱",
            description: "操控三花貓跳躍、撲球與殺球，來一場經典沙灘排球對決。",
            category: "Sports",
            tags: ["單人 / 雙人", "觸控友善"],
            styles: ["css/games/honeycat-volleyball.css"],
            scripts: ["js/games/honeycat-volleyball.js"]
        }
    ];

    function cloneEntry(entry) {
        return {
            id: entry.id,
            registryKey: entry.registryKey,
            name: entry.name,
            icon: entry.icon,
            description: entry.description,
            category: entry.category,
            tags: entry.tags.slice(),
            styles: entry.styles.slice(),
            scripts: entry.scripts.slice()
        };
    }

    function getAll() {
        return MANIFEST_ENTRIES.map(cloneEntry);
    }

    function getById(gameId) {
        if (typeof gameId !== "string") {
            return null;
        }

        const found = MANIFEST_ENTRIES.find(entry => entry.id === gameId);
        return found ? cloneEntry(found) : null;
    }

    function getAssetPaths() {
        const styles = [];
        const scripts = [];

        MANIFEST_ENTRIES.forEach(entry => {
            entry.styles.forEach(path => {
                if (!styles.includes(path)) {
                    styles.push(path);
                }
            });
            entry.scripts.forEach(path => {
                if (!scripts.includes(path)) {
                    scripts.push(path);
                }
            });
        });

        return { styles, scripts };
    }

    return {
        games: getAll(),
        getAll,
        getById,
        getAssetPaths
    };
})();
