/**
 * 設定: canvas / 定数 / スプライト分割設定 / 敵設定
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
/**
 * Bulleta Bulleta - 横スクロール アクション x 弾幕ゲーム
 * 各敵固有アニメーション ＆ 雫弾落下専用化・ステージ弾幕制御版
 * （Xキー低速移動・退場時待機モーション・チュートリアル追加・ワカッタTVコマ数修正）
 */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const GAME_VERSION = 'β-7';

ctx.imageSmoothingEnabled = false;

function resize() {
    // ゲーム内部の描画解像度を1280x720(16:9)に固定
    canvas.width = 1280;
    canvas.height = 720;
    ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

// === 素材の切り取り分割設定 ===
const SPRITE_CONFIG = {
    titleAnim:   { cols: 7, rows: 11, totalFrames: 74 },
    titleLogo:   { cols: 2, rows: 4, totalFrames: 8 },
    titleLogo2:  { cols: 5, rows: 5, totalFrames: 21 },
    playerWalk:  { cols: 2, rows: 3, totalFrames: 5 },
    playerJump:  { cols: 4, rows: 5, totalFrames: 17 },
    playerFloat: { cols: 2, rows: 2, totalFrames: 3 },
    platforms:   { cols: 2, rows: 2, totalFrames: 3 },
    bullets:     { cols: 4, rows: 5, totalFrames: 20 },
    bgAll:       { cols: 1, rows: 3, totalFrames: 3 },
    hpBar:       { cols: 5, rows: 6, totalFrames: 27 }
};

// 敵の設定 (アニメーション最大フレーム数等)
const ENEMY_CONFIGS = {
    1:  { key: 'enemy1',  cols: 3, rows: 3, totalFrames: 8,  retreatAfterAttack: true },
    2:  { key: 'enemy2',  cols: 3, rows: 3, totalFrames: 9,  retreatAfterAttack: false },
    3:  { key: 'enemy3',  cols: 3, rows: 4, totalFrames: 10, retreatAfterAttack: false },
    4:  { key: 'enemy4',  cols: 3, rows: 4, totalFrames: 11, retreatAfterAttack: false },
    5:  { key: 'enemy5',  cols: 3, rows: 3, totalFrames: 7,  retreatAfterAttack: false },
    6:  { key: 'enemy6',  cols: 3, rows: 3, totalFrames: 8,  retreatAfterAttack: false },
    7:  { key: 'enemy7',  cols: 3, rows: 3, totalFrames: 9,  retreatAfterAttack: false },
    8:  { key: 'enemy8',  cols: 3, rows: 4, totalFrames: 11, retreatAfterAttack: false },
    9:  { key: 'enemy9',  cols: 3, rows: 3, totalFrames: 7,  retreatAfterAttack: true },
    10: { key: 'enemy10', cols: 3, rows: 4, totalFrames: 10, retreatAfterAttack: true },
    11: { key: 'enemy11', cols: 2, rows: 3, totalFrames: 6,  retreatAfterAttack: true } // 横2×縦3（全6コマ）
};
