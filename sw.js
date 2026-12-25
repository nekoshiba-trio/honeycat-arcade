/**
 * Honeycat Arcade
 * Service Worker
 *
 * 提供離線快取支援：
 * - install：以最新網路內容預快取核心靜態資源與所有遊戲 CSS / JS
 * - activate：清除舊版快取並立即接管頁面
 * - fetch：同源 GET 請求採網路優先（驗證最新版並更新快取），離線時回退快取；略過外部網域（如 Google Tag Manager）
 */

const CACHE_PREFIX = "mini-arcade-";
const CACHE_NAME = `${CACHE_PREFIX}v30`;
const NETWORK_TIMEOUT_MS = 4500;

const PRECACHE_ASSETS = [
    "./",
    "./index.html",
    "./suggestion.html",
    "./sitemap.xml",
    "./manifest.json",
    "./assets/og/honeycat-arcade.png",
    "./css/games/seo.css",
    "./games/snake/index.html",
    "./games/2048/index.html",
    "./games/breakout/index.html",
    "./games/minesweeper/index.html",
    "./games/tetris/index.html",
    "./games/flappy-sky/index.html",
    "./games/honeycat-volleyball/index.html",
    "./assets/icons/favicon.svg",
    "./assets/icons/logo-app-icon.svg",
    "./assets/icons/logo-icon-light.svg",
    "./assets/icons/logo-icon-dark.svg",
    "./css/main.css",
    "./css/virtual-joystick.css",
    "./css/controls.css",
    "./css/suggestion.css",
    "./css/games/snake.css",
    "./css/games/2048.css",
    "./css/games/breakout.css",
    "./css/games/minesweeper.css",
    "./css/games/tetris.css",
    "./css/games/flappy-sky.css",
    "./css/games/honeycat-volleyball.css",
    "./js/storage.js",
    "./js/i18n.js",
    "./js/audio.js",
    "./js/virtual-joystick.js",
    "./js/gamepad.js",
    "./js/games-manifest.js",
    "./js/daily-challenge.js",
    "./js/achievements.js",
    "./js/utils/canvas-input.js",
    "./js/games/snake.js",
    "./js/games/2048.js",
    "./js/games/breakout.js",
    "./js/games/minesweeper.js",
    "./js/games/tetris.js",
    "./js/games/flappy-sky.js",
    "./js/games/honeycat-volleyball.js",
    "./js/app.js",
    "./js/footer.js",
    "./js/suggestion.js"
];

function isCacheableResponse(response) {
    return (
        Boolean(response) &&
        response.ok &&
        response.type === "basic" &&
        !response.redirected
    );
}

async function precacheAssets(cache) {
    await Promise.all(
        PRECACHE_ASSETS.map(async asset => {
            const response = await fetch(
                new Request(asset, { cache: "reload" })
            );

            if (!response.ok) {
                throw new Error(
                    `Failed to precache ${asset}: HTTP ${response.status}`
                );
            }

            await cache.put(asset, response);
        })
    );
}

async function getCacheStatus() {
    const cache = await caches.open(CACHE_NAME);
    const results = await Promise.all(
        PRECACHE_ASSETS.map(async asset => {
            const match = await cache.match(asset);
            return { asset, cached: Boolean(match) };
        })
    );
    const cachedCount = results.filter(item => item.cached).length;
    return {
        type: "CACHE_STATUS",
        cacheName: CACHE_NAME,
        totalCount: PRECACHE_ASSETS.length,
        cachedCount,
        allCached: cachedCount === PRECACHE_ASSETS.length
    };
}

async function notifyAllClients(payload) {
    const clients = await self.clients.matchAll({
        includeUncontrolled: true,
        type: "window"
    });
    clients.forEach(client => {
        client.postMessage(payload);
    });
}

self.addEventListener("install", event => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(precacheAssets)
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches
            .keys()
            .then(cacheNames =>
                Promise.all(
                    cacheNames
                        .filter(
                            cacheName =>
                                cacheName.startsWith(CACHE_PREFIX) &&
                                cacheName !== CACHE_NAME
                        )
                        .map(cacheName => caches.delete(cacheName))
                )
            )
            .then(() => self.clients.claim())
            .then(() => getCacheStatus())
            .then(status => notifyAllClients(status))
            .catch(() => {})
    );
});

self.addEventListener("message", event => {
    const data = event.data || {};
    const replyPort = event.ports && event.ports[0];

    const sendReply = payload => {
        if (replyPort) {
            replyPort.postMessage(payload);
        } else if (event.source && typeof event.source.postMessage === "function") {
            event.source.postMessage(payload);
        }
    };

    if (data.type === "SKIP_WAITING") {
        self.skipWaiting();
        return;
    }

    if (data.type === "GET_CACHE_STATUS") {
        event.waitUntil(
            getCacheStatus()
                .then(sendReply)
                .catch(error => {
                    sendReply({
                        type: "CACHE_STATUS_ERROR",
                        error: String(error && error.message ? error.message : error)
                    });
                })
        );
        return;
    }

    if (data.type === "PRECACHE_ALL") {
        event.waitUntil(
            caches
                .open(CACHE_NAME)
                .then(precacheAssets)
                .then(() => getCacheStatus())
                .then(status => {
                    sendReply({ ...status, type: "PRECACHE_COMPLETE" });
                    return notifyAllClients(status);
                })
                .catch(error => {
                    sendReply({
                        type: "PRECACHE_ERROR",
                        error: String(error && error.message ? error.message : error)
                    });
                })
        );
    }
});

async function matchFromCache(cache, request) {
    const exact = await cache.match(request);
    if (exact) {
        return exact;
    }

    if (request.mode === "navigate") {
        const requestUrl = new URL(request.url);
        const directoryUrl = new URL(requestUrl.href);
        directoryUrl.pathname = `${directoryUrl.pathname.replace(/\/?$/, "/")}`;
        directoryUrl.search = "";
        directoryUrl.hash = "";
        const directoryIndex = new URL("index.html", directoryUrl);
        const cachedIndex = await cache.match(directoryIndex.href);
        if (cachedIndex) {
            if (!requestUrl.pathname.endsWith("/")) {
                return Response.redirect(directoryUrl.href, 301);
            }
            return cachedIndex;
        }
    }

    return cache.match(request, { ignoreSearch: true });
}

async function fetchWithTimeout(requestUrl, timeoutMs) {
    const controller = typeof AbortController === "function"
        ? new AbortController()
        : null;
    const timeoutId = controller
        ? setTimeout(() => controller.abort(), timeoutMs)
        : null;

    try {
        return await fetch(requestUrl, {
            cache: "no-cache",
            credentials: "same-origin",
            signal: controller ? controller.signal : undefined
        });
    } finally {
        if (timeoutId !== null) {
            clearTimeout(timeoutId);
        }
    }
}

async function networkFirst(request, { fallbackToIndex = false } = {}) {
    const cache = await caches.open(CACHE_NAME);

    try {
        const networkResponse = await fetchWithTimeout(
            request.url,
            NETWORK_TIMEOUT_MS
        );

        if (fallbackToIndex && networkResponse.redirected) {
            return Response.redirect(networkResponse.url, 302);
        }

        if (isCacheableResponse(networkResponse)) {
            try {
                await cache.put(request, networkResponse.clone());
            } catch {
                // 忽略快取寫入失敗，仍回傳最新網路回應
            }

            return networkResponse;
        }

        const cachedResponse = await matchFromCache(cache, request);

        if (cachedResponse) {
            return cachedResponse;
        }

        return networkResponse;
    } catch {
        const cachedResponse = await matchFromCache(cache, request);

        if (cachedResponse) {
            return cachedResponse;
        }

        if (fallbackToIndex) {
            const fallbackResponse =
                (await cache.match("./index.html")) ||
                (await cache.match("./"));

            if (fallbackResponse) {
                return fallbackResponse;
            }
        }

        return new Response("Offline", {
            status: 503,
            statusText: "Service Unavailable"
        });
    }
}

self.addEventListener("fetch", event => {
    const { request } = event;

    if (request.method !== "GET") {
        return;
    }

    const requestUrl = new URL(request.url);

    if (requestUrl.origin !== self.location.origin) {
        return;
    }

    if (requestUrl.pathname.endsWith("/sw.js")) {
        return;
    }

    event.respondWith(
        networkFirst(request, {
            fallbackToIndex: request.mode === "navigate"
        })
    );
});
