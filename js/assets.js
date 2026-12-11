/**
 * 素材: 画像ロードとスプライト描画ヘルパー
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === 画像ロード ===
const images = {};
const logoImage = new Image();
logoImage.src = 'logo.png';
const imageSources = {
    titleAnim: 'title_animation.png',
    titleLogo: 'title_logo_animation.png',
    titleLogo2: '2_logo.png',
    bgAll: 'background.png',
    playerWalk: 'player.png',
    playerJump: 'player_jump.png',
    playerFloat: 'player_blue.png',
    hitbox: 'player_hitbox.png',
    bullets: 'bullets.png',
    platforms: 'platforms.png',
    hpBar: 'HP_Bar.png',
    menuBtn: 'Start_Stop.png',
    menuPopup: 'Menu.png',
    enemy1: 'enemy1.png',
    enemy2: 'enemy2.png',
    enemy3: 'enemy3.png',
    enemy4: 'enemy4.png', 
    enemy5: 'enemy5.png',
    enemy6: 'enemy6.png', 
    enemy7: 'enemy7.png',
    enemy8: 'enemy8.png', 
    enemy9: 'enemy9.png',
    enemy9Bullet: 'enemy9-newbullet.png', // ★追加
    enemy10: 'enemy10.png',
    enemy11: 'enemy11.png'
};
let imagesLoaded = 0;
const totalImages = Object.keys(imageSources).length;
for (let key in imageSources) {
    images[key] = new Image();
    images[key].src = imageSources[key];
    images[key].onload = () => { imagesLoaded++; };
}

function drawSprite(img, cols, rows, index, x, y, w, h, flipX = false) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const sw = img.naturalWidth / cols;
    const sh = img.naturalHeight / rows;
    const idx = Math.max(0, index - 1); 
    const sx = (idx % cols) * sw;
    const sy = Math.floor(idx / cols) * sh;

    // 元画像の縦横比を維持し、指定領域内に収めて描画する。
    const fit = Math.min(w / sw, h / sh);
    const dw = sw * fit;
    const dh = sh * fit;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x + w / 2, y + h / 2);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
}

function drawRotatedSprite(img, cols, rows, index, cx, cy, w, h, angle) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const sw = img.naturalWidth / cols;
    const sh = img.naturalHeight / rows;
    const idx = Math.max(0, index - 1);
    const sx = (idx % cols) * sw;
    const sy = Math.floor(idx / cols) * sh;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const fit = Math.min(w / sw, h / sh);
    const dw = sw * fit, dh = sh * fit;
    ctx.drawImage(img, sx, sy, sw, sh, -dw/2, -dh/2, dw, dh);
    ctx.restore();
}

function drawSpriteFitScreen(img, cols, rows, index) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const sw = img.naturalWidth / cols;
    const sh = img.naturalHeight / rows;
    const scale = Math.min(canvas.width / sw, canvas.height / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (canvas.width - dw) / 2;
    const dy = (canvas.height - dh) / 2;
    drawSprite(img, cols, rows, index, dx, dy, dw, dh);
}
