/**
 * Service Worker（オフライン対応 / キャッシュ管理）
 *
 * ■ 更新のしかた
 *   画像・音声・フォントなど「素材」を差し替えたときは、下の CACHE_VERSION を
 *   'v2', 'v3' … と上げてください（古いキャッシュが自動で削除され、新しい素材が入ります）。
 *   HTML / CSS / JS はオンライン時に毎回最新を取りに行くので、上げなくても更新されます。
 */
const CACHE_VERSION = 'v1';
const CACHE_NAME = `bulleta-bulleta-${CACHE_VERSION}`;

// アプリ本体（HTML / CSS / JS / アイコン）
const APP_SHELL = [
    './',
    'index.html',
    'style.css',
    'manifest.webmanifest',
    'js/config.js',
    'js/input.js',
    'js/audio.js',
    'js/assets.js',
    'js/state.js',
    'js/stages.js',
    'js/bullet-patterns.js',
    'js/enemy-ai.js',
    'js/update.js',
    'js/draw.js',
    'js/platforms.js',
    'js/game-flow.js',
    'js/main.js',
    'js/pwa.js',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-192.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png',
    'icons/favicon-32.png'
];

// ゲーム素材（画像 / 音声 / フォント）
const GAME_ASSETS = [
    'logo.png',
    'title_animation.png',
    'title_logo_animation.png',
    '2_logo.png',
    'background.png',
    'player.png',
    'player_jump.png',
    'player_blue.png',
    'player_hitbox.png',
    'bullets.png',
    'platforms.png',
    'HP_Bar.png',
    'Start_Stop.png',
    'Menu.png',
    'enemy1.png', 'enemy2.png', 'enemy3.png', 'enemy4.png', 'enemy5.png', 'enemy6.png',
    'enemy7.png', 'enemy8.png', 'enemy9.png', 'enemy9-newbullet.png', 'enemy10.png', 'enemy11.png',
    'Time_Travel.mp3',
    'Deckrail.mp3',
    'Existential_Depth.mp3',
    'font.ttf'
];

// ---- install: 事前キャッシュ（1ファイルが無くても全体は失敗させない）----
self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        const results = await Promise.allSettled(
            [...APP_SHELL, ...GAME_ASSETS].map(url => cache.add(new Request(url, { cache: 'reload' })))
        );
        results.forEach((r, i) => {
            if (r.status === 'rejected') console.warn('[SW] precache failed:', [...APP_SHELL, ...GAME_ASSETS][i]);
        });
        await self.skipWaiting();
    })());
});

// ---- activate: 古いバージョンのキャッシュを削除 ----
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k.startsWith('bulleta-bulleta-') && k !== CACHE_NAME).map(k => caches.delete(k)));
        await self.clients.claim();
    })());
});

// ---- fetch ----
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return; // 外部リクエストは触らない

    // 音声などの Range リクエスト（Safari の <audio> に必須）
    if (req.headers.has('range')) {
        event.respondWith(handleRange(req));
        return;
    }

    const isCode = req.mode === 'navigate' || /\.(html|js|css|webmanifest)$/i.test(url.pathname) || url.pathname.endsWith('/');
    event.respondWith(isCode ? networkFirst(req) : cacheFirst(req));
});

// コード類: オンラインなら常に最新（HTTPキャッシュも再検証）、オフラインならキャッシュ
async function networkFirst(req) {
    const cache = await caches.open(CACHE_NAME);
    try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res && res.ok) cache.put(req, res.clone());
        return res;
    } catch (err) {
        const cached = await cache.match(req, { ignoreSearch: true });
        if (cached) return cached;
        if (req.mode === 'navigate') {
            const fallback = await cache.match('index.html');
            if (fallback) return fallback;
        }
        throw err;
    }
}

// 素材類: キャッシュ優先（無ければ取得して保存）
async function cacheFirst(req) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    const res = await fetch(req);
    if (res && res.ok && res.status === 200) cache.put(req, res.clone());
    return res;
}

// "bytes=START-END" を解釈して { start, end } を返す（不正なら null）
function parseRange(header, size) {
    const m = /^bytes=(\d*)-(\d*)$/.exec((header || '').trim());
    if (!m || (m[1] === '' && m[2] === '')) return null;
    let start, end;
    if (m[1] === '') {                       // 末尾 N バイト: bytes=-N
        const n = Number(m[2]);
        start = Math.max(0, size - n);
        end = size - 1;
    } else {
        start = Number(m[1]);
        end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
    }
    if (start > end || start >= size) return null;
    return { start, end };
}

// キャッシュ済みファイルから 206 Partial Content を組み立てる
async function handleRange(req) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req.url, { ignoreSearch: true });
    if (!cached) return fetch(req);          // 未キャッシュならそのままネットワークへ

    const buf = await cached.arrayBuffer();
    const range = parseRange(req.headers.get('range'), buf.byteLength);
    if (!range) {
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${buf.byteLength}` } });
    }
    return new Response(buf.slice(range.start, range.end + 1), {
        status: 206,
        statusText: 'Partial Content',
        headers: {
            'Content-Type': cached.headers.get('Content-Type') || 'application/octet-stream',
            'Content-Length': String(range.end - range.start + 1),
            'Content-Range': `bytes ${range.start}-${range.end}/${buf.byteLength}`,
            'Accept-Ranges': 'bytes'
        }
    });
}
