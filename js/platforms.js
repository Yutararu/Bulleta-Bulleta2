/**
 * 当たり判定・足場: 自機ヒットボックス / 足場の生成と衝突
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// プレイヤーの被弾判定は「自機」部分の見えている11x11pxだけを対象にする。
// player_hitbox.pngの透明部分は判定に含めず、プレイヤー胴体の中心へ正確に配置する。
const PLAYER_HITBOX_SOURCE_WIDTH = 11;
const PLAYER_HITBOX_SOURCE_HEIGHT = 11;
const PLAYER_HITBOX_SOURCE_CENTER_X = 32;
const PLAYER_HITBOX_SOURCE_CENTER_Y = 31.5;
const PLAYER_HITBOX_MARKER_SIZE = 44 * 1.1;
const PLAYER_HITBOX_CENTER_X = 0.40;
const PLAYER_HITBOX_CENTER_Y = 0.60;

function getPlayerHitboxCenterX() {
    // 右向き時の位置を基準に、左向きならプレイヤー中心を軸に左右反転する。
    const centerRatioX = player.dir === -1
        ? 1 - PLAYER_HITBOX_CENTER_X
        : PLAYER_HITBOX_CENTER_X;
    return player.x + player.w * centerRatioX;
}

function getPlayerHitboxCenterY() {
    return player.y + player.h * PLAYER_HITBOX_CENTER_Y;
}

function getPlayerHitboxRect() {
    const centerX = getPlayerHitboxCenterX();
    const centerY = getPlayerHitboxCenterY();
    const hbScale = PLAYER_HITBOX_MARKER_SIZE / 64;
    const hitboxW = PLAYER_HITBOX_SOURCE_WIDTH * hbScale;
    const hitboxH = PLAYER_HITBOX_SOURCE_HEIGHT * hbScale;
    return {
        x: centerX - hitboxW / 2,
        y: centerY - hitboxH / 2,
        w: hitboxW,
        h: hitboxH
    };
}

const PLATFORM_VISIBLE_SOURCE_X = 9;
const PLATFORM_VISIBLE_SOURCE_Y = 24;
const PLATFORM_VISIBLE_SOURCE_W = 40;
const PLATFORM_VISIBLE_SOURCE_H = 15;

// 足場との干渉判定は、現在の判定サイズを1.2倍に拡大し、プレイヤー表示サイズ(90x120)の60%(54x72)を使用する。
// 被弾用のplayer_hitboxとは別判定。中心はプレイヤー本体の中央。
const PLAYER_PLATFORM_COLLISION_W = player.w * 0.6 + 4;
const PLAYER_PLATFORM_COLLISION_H = player.h * 0.6 + 8;

function getPlayerPlatformCollisionRect(x = player.x, y = player.y) {
    return {
        x: x + (player.w - PLAYER_PLATFORM_COLLISION_W) / 2,
        y: y + (player.h - PLAYER_PLATFORM_COLLISION_H) / 2,
        w: PLAYER_PLATFORM_COLLISION_W,
        h: PLAYER_PLATFORM_COLLISION_H
    };
}

function platformActiveRect(p) {
    return {
        x: p.x + PLATFORM_VISIBLE_SOURCE_X * PLATFORM_SCALE,
        y: p.y + PLATFORM_VISIBLE_SOURCE_Y * PLATFORM_SCALE,
        w: PLATFORM_VISIBLE_SOURCE_W * PLATFORM_SCALE,
        h: PLATFORM_VISIBLE_SOURCE_H * PLATFORM_SCALE
    };
}

function platformRectsOverlap(a, b, gap = PLATFORM_MIN_GAP) {
    const ar = platformActiveRect(a);
    const br = platformActiveRect(b);
    return (
        ar.x - gap < br.x + br.w &&
        ar.x + ar.w + gap > br.x &&
        ar.y - gap < br.y + br.h &&
        ar.y + ar.h + gap > br.y
    );
}

function getVisiblePlatformCount(cellW = PLATFORM_CELL_SIZE) {
    return platforms.filter(p => p.x + cellW > 0 && p.x < canvas.width).length;
}

function normalizePlatformConveyor(cellW = PLATFORM_CELL_SIZE, cellH = PLATFORM_CELL_SIZE) {
    const spacing = (canvas.width + cellW) / TARGET_VISIBLE_PLATFORMS;
    const ordered = [...platforms].sort((a, b) => a.x - b.x);
    platforms = [];
    ordered.forEach((p, index) => {
        p.x = index * spacing;
        p.y = findNonOverlappingPlatformY(p.x, p.y, p, cellH);
        platforms.push(p);
    });
}

function findNonOverlappingPlatformY(x, preferredY, movingPlatform, cellH) {
    const minY = 24;
    const maxY = Math.max(minY, canvas.height - cellH - 54);

    // まず希望位置、その周辺をランダム探索し、既存足場と重ならない高さを探す。
    const candidates = [preferredY];
    for (let i = 0; i < 48; i++) {
        const spread = 18 + i * 2.2;
        candidates.push(preferredY + (Math.random() * 2 - 1) * spread);
    }
    // 最後は画面上を広くランダム探索して、必ず候補を拾えるようにする。
    for (let i = 0; i < 80; i++) {
        candidates.push(minY + Math.random() * (maxY - minY));
    }

    for (const y of candidates) {
        const candidate = { x, y, w: PLATFORM_CELL_SIZE, h: PLATFORM_CELL_SIZE, upper: movingPlatform.upper };
        const clampedY = Math.max(minY, Math.min(maxY, y));
        candidate.y = clampedY;
        const conflict = platforms.some(q => q !== movingPlatform && platformRectsOverlap(candidate, q));
        if (!conflict) return clampedY;
    }

    // 十分な隙間が取れない場合は、上側から順に空いている場所を探索する。
    for (let y = minY; y <= maxY; y += 8) {
        const candidate = { x, y, w: PLATFORM_CELL_SIZE, h: PLATFORM_CELL_SIZE, upper: movingPlatform.upper };
        if (!platforms.some(q => q !== movingPlatform && platformRectsOverlap(candidate, q))) return y;
    }
    return Math.max(minY, Math.min(maxY, preferredY));
}

function setupPlatforms() {
    const h = canvas.height, w = canvas.width;
    const cellW = PLATFORM_CELL_SIZE;
    const cellH = PLATFORM_CELL_SIZE;
    platformSequenceIndex = 0;
    platforms = [];

    // 上から3段（合計12個）のみ配置し、一番下の段（0.78）を削除
    const rowY = [0.12, 0.34, 0.56];
    const baseX = [0.02, 0.26, 0.50, 0.74];
    const stagger = w * 0.12;

    for (let row = 0; row < 3; row++) { // 4 から 3 に変更
        const y = Math.max(24, Math.min(h - cellH - 54, h * rowY[row]));
        const rowOffset = (row % 2 === 0) ? 0 : stagger;

        for (let col = 0; col < 4; col++) {
            let x = w * baseX[col] + rowOffset;
            // 右端にはみ出しすぎないように調整。
            x = Math.min(w - cellW * 0.18, x);

            platforms.push({
                x,
                y,
                w: cellW,
                h: cellH,
                type: stage,
                upper: false,
                patternIndex: row * 4 + col,
                patternRow: row,
                patternCol: col
            });
        }
    }
}


// 足場まわりの定数
const MAP_SCROLL_SPEED = 0.7;
const PLATFORM_SCALE = 2.5;
const PLATFORM_CELL_SIZE = 64 * PLATFORM_SCALE;
const PLATFORM_ACTIVE_W = 40 * PLATFORM_SCALE;
const PLATFORM_ACTIVE_H = 15 * PLATFORM_SCALE;
const PLATFORM_ACTIVE_OFFSET_Y = 24 * PLATFORM_SCALE;
const PLATFORM_MIN_GAP = 8;
let platformSequenceIndex = 0;
