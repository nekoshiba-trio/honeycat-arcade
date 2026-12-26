/**
 * Honeycat Arcade
 * Games Manifest
 *
 * 集中宣告 7 款上架遊戲的詮釋資料與靜態資源路徑，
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
            scripts: ["js/games/snake.js"],
            seo: {
                title: "貪吃蛇｜Honeycat Arcade 線上遊戲",
                description: "免費線上玩貪吃蛇，吃掉食物變長並避免撞牆或撞到自己。支援方向鍵、WASD 與觸控操作。",
                intro: "貪吃蛇是一款經典格子遊戲。操作蛇移動並吃到食物取得分數，蛇身會隨分數變長。",
                objective: "吃掉畫面中的食物累積分數，盡量避免撞牆或撞到自己的蛇身。",
                controls: "桌面可使用方向鍵或 WASD；行動裝置可使用畫面上的方向控制。",
                devices: "支援桌面瀏覽器與支援觸控的手機、平板瀏覽器。",
                faq: [
                    ["貪吃蛇要如何取得高分？", "持續吃到食物就會增加分數與蛇身長度，同時應提早規劃轉彎路線，避免被自己包住。"],
                    ["手機可以玩貪吃蛇嗎？", "可以。支援觸控裝置使用畫面方向控制，也可在桌面使用方向鍵或 WASD。"],
                    ["貪吃蛇需要安裝嗎？", "不需要安裝，首次連線載入並完成快取後，可在同一瀏覽器與裝置離線開啟遊玩。"]
                ]
            }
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
            scripts: ["js/games/2048.js"],
            seo: {
                title: "2048｜免費線上益智遊戲",
                description: "免費線上玩 2048，在四個方向滑動方塊並合併相同數字，挑戰更高分數。",
                intro: "2048 是以數字方塊為主的益智遊戲。每次移動會讓方塊朝指定方向滑動，並合併相同數字。",
                objective: "合併相同數字以累積分數，目標是製造 2048 或更大的方塊。",
                controls: "桌面可使用方向鍵或 WASD；手機可直接滑動棋盤。",
                devices: "支援桌面、手機與平板瀏覽器。",
                faq: [
                    ["2048 的基本規則是什麼？", "每次移動所有方塊，兩個相同數字相遇時會合併成一個較大的數字。棋盤滿且無法合併時遊戲結束。"],
                    ["達成 2048 後會結束嗎？", "達成 2048 後仍可繼續遊玩並挑戰更高分數。"],
                    ["2048 可以離線玩嗎？", "首次連線載入並完成快取後，可以在同一瀏覽器與裝置離線遊玩。"]
                ]
            }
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
            scripts: ["js/games/breakout.js"],
            seo: {
                title: "打磚塊｜免費線上 Breakout 遊戲",
                description: "免費線上玩打磚塊，移動底板反彈小球、清除磚塊並接住掉落道具。",
                intro: "打磚塊是以底板反彈小球、清除磚塊為目標的經典遊戲。",
                objective: "移動底板接住小球並讓小球擊破磚塊，避免小球掉出畫面。",
                controls: "桌面可使用滑鼠或方向鍵；支援觸控的裝置可直接操作畫面控制。",
                devices: "支援桌面與觸控瀏覽器，操作方式會依裝置顯示適用控制。",
                faq: [
                    ["打磚塊如何得分？", "小球擊中並清除磚塊會累積分數；接住掉落道具可能提供遊戲內效果。"],
                    ["打磚塊可以用鍵盤嗎？", "可以。桌面版本支援方向鍵，部分裝置也支援滑鼠移動底板。"],
                    ["打磚塊需要安裝嗎？", "不需要安裝，首次載入並完成快取後可在同一瀏覽器與裝置離線遊玩。"]
                ]
            }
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
            scripts: ["js/games/minesweeper.js"],
            seo: {
                title: "踩地雷｜免費線上邏輯遊戲",
                description: "免費線上玩踩地雷，依據數字提示找出安全格並標記地雷。",
                intro: "踩地雷是一款依據邏輯與數字提示找出地雷位置的益智遊戲。",
                objective: "翻開所有安全格，避開地雷；數字表示相鄰格中的地雷數量。",
                controls: "點擊或觸控翻開格子；長按或右鍵可標記地雷。",
                devices: "支援桌面滑鼠與鍵盤操作，也支援手機、平板觸控。",
                faq: [
                    ["踩地雷的數字代表什麼？", "數字表示該格周圍相鄰格子中有多少個地雷。"],
                    ["如何標記地雷？", "桌面可使用右鍵，觸控裝置可使用長按或畫面提供的標記方式。"],
                    ["踩到地雷會怎樣？", "踩中地雷會結束本局，可重新開始並選擇難度再試一次。"]
                ]
            }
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
            scripts: ["js/games/tetris.js"],
            seo: {
                title: "俄羅斯方塊｜免費線上消除遊戲",
                description: "免費線上玩俄羅斯方塊，旋轉與移動方塊並消除完整橫列。",
                intro: "俄羅斯方塊是讓不同形狀方塊落下並排列完整橫列的經典消除遊戲。",
                objective: "移動或旋轉方塊，填滿完整橫列後消除並取得分數，避免方塊堆到頂端。",
                controls: "桌面可使用方向鍵或 WASD 操作移動、旋轉與加速；觸控裝置可使用畫面控制。",
                devices: "支援桌面與行動裝置瀏覽器。",
                faq: [
                    ["俄羅斯方塊如何得分？", "將方塊排列成完整橫列並消除即可得分，一次消除更多橫列通常會有更高分數。"],
                    ["方塊堆到頂端會怎樣？", "若方塊堆疊到無法再產生新方塊，本局遊戲結束。"],
                    ["俄羅斯方塊可以暫停嗎？", "遊戲畫面提供暫停控制；可暫停後繼續目前遊戲。"]
                ]
            }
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
            scripts: ["js/games/flappy-sky.js"],
            seo: {
                title: "Flappy Sky｜免費線上飛行遊戲",
                description: "免費線上玩 Flappy Sky，操作角色穿越障礙並挑戰更遠距離。",
                intro: "Flappy Sky 是以單鍵或點擊控制角色上升、穿越障礙物的節奏遊戲。",
                objective: "控制角色保持高度並穿越障礙物，避免撞到障礙或掉落。",
                controls: "可使用空白鍵、滑鼠點擊或觸控畫面控制上升。",
                devices: "支援桌面與行動裝置瀏覽器。",
                faq: [
                    ["Flappy Sky 要如何操作？", "按空白鍵、點擊滑鼠或觸控畫面可讓角色上升；放開後角色會持續下降。"],
                    ["撞到障礙會怎樣？", "撞到障礙或掉出畫面會結束本局，可立即重新開始。"],
                    ["Flappy Sky 可以離線玩嗎？", "首次載入並完成快取後，可在同一瀏覽器與裝置離線遊玩。"]
                ]
            }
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
            scripts: ["js/games/honeycat-volleyball.js"],
            seo: {
                title: "蜂蜜貓打排球｜免費線上沙灘排球遊戲",
                description: "免費線上玩蜂蜜貓打排球，可挑戰電腦或與好友在同一鍵盤遊玩。",
                intro: "蜂蜜貓打排球是一款沙灘排球遊戲，玩家操作三花貓跳躍、撲球與殺球。",
                objective: "把蜂蜜排球打到對手場地並得分，達成選擇的目標分數即可獲勝。",
                controls: "單人模式支援鍵盤或觸控按鍵；雙人模式可在同一鍵盤使用分工按鍵。",
                devices: "支援桌面鍵盤與支援觸控的行動瀏覽器。",
                faq: [
                    ["蜂蜜貓打排球有哪些模式？", "可選擇單人對戰電腦或本機雙人同鍵盤對戰，並可調整目標分數與電腦難度。"],
                    ["手機可以操作嗎？", "單人模式提供行動裝置觸控按鍵，觸控方式會依畫面控制顯示。"],
                    ["蜂蜜貓打排球需要安裝嗎？", "不需要安裝，首次載入並完成快取後可在同一瀏覽器與裝置離線遊玩。"]
                ]
            }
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
            scripts: entry.scripts.slice(),
            seo: entry.seo ? JSON.parse(JSON.stringify(entry.seo)) : null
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
