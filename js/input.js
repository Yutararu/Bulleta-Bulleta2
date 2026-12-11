/**
 * 入力: キーボード・タッチ・クリック / UIボタン座標 / ポーズメニュー
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === 入力処理 ===
const TARGET_VISIBLE_PLATFORMS = 12;
let debugMode = false;
let gameSpeedMultiplier = 1;
const input = { keys: {}, justPressed: {}, touch: { left: false, right: false, jump: false, moveX: 0, joystickActive: false } };
window.addEventListener('keydown', e => {
    if (e.key === 'F3') {
        debugMode = !debugMode;
        e.preventDefault();
        return;
    }
    if (e.key === 'F4') {
        gameSpeedMultiplier = gameSpeedMultiplier === 1 ? 2 : 1;
        e.preventDefault();
        return;
    }
    // ステージ1, 2, 3のプレイ中にEscキーを押した時、一時停止を切り替え
    if (e.key === 'Escape' && gameState === 'PLAYING' && [1, 2, 3].includes(stage)) {
        isPaused = !isPaused;
        e.preventDefault();
        return;
    }
    if (!input.keys[e.key]) input.justPressed[e.key] = true;
    input.keys[e.key] = true;
    if (['Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
});
window.addEventListener('keyup', e => input.keys[e.key] = false);
// ウィンドウがフォーカスを失った時: 押しっぱなしのキー/タッチを解除し、プレイ中なら自動ポーズ
function handleFocusLost() {
    input.keys = {};
    input.justPressed = {};
    input.touch = { left: false, right: false, up: false, down: false, jump: false, moveX: 0, moveY: 0, joystickActive: false };
    if (gameState === 'PLAYING' && [1, 2, 3].includes(stage)) isPaused = true;
}
window.addEventListener('blur', handleFocusLost);
document.addEventListener('visibilitychange', () => { if (document.hidden) handleFocusLost(); });
function getTitleButtonRect() {
    const titleSize = Math.min(60, canvas.width * 0.11, canvas.height * 0.09);
    const titleY = Math.max(titleSize + 8, Math.min(canvas.height * 0.40, canvas.height - 155));
    const bw = Math.min(300, canvas.width * 0.62), bh = Math.min(60, canvas.height * 0.09);
    const bx = (canvas.width - bw) / 2;
    const by = Math.max(titleY + 18, Math.min(canvas.height * 0.48, canvas.height - bh - 115));
    return { bx, by, bw, bh };
}
function getHowToButtonRect() {
    const r = getTitleButtonRect();
    return { bx:r.bx, by:r.by+r.bh+16, bw:r.bw, bh:r.bh };
}
function getHowToBackButtonRect() {
    const bw = Math.min(300, canvas.width * 0.62), bh = Math.min(58, canvas.height * 0.085);
    return { bx:(canvas.width-bw)/2, by:canvas.height*0.84, bw, bh };
}
function getCreditsButtonRect() {
    const hr = getHowToButtonRect();
    return { bx: hr.bx, by: hr.by + hr.bh + 12, bw: hr.bw, bh: hr.bh };
}
function getCreditsBackButtonRect() {
    return getHowToBackButtonRect();
}
function getFullscreenButtonRect() {
    const bw = 120, bh = 40;
    return { bx: canvas.width - bw - 20, by: 20, bw, bh };
}
function getChoiceRects() {
    const bw = Math.min(380, canvas.width * 0.78), bh = Math.min(68, canvas.height * 0.11);
    const bx = (canvas.width - bw) / 2;
    return [{bx,by:canvas.height*0.40,bw,bh},{bx,by:canvas.height*0.57,bw,bh}];
}
function getStageClearButtonRect() {
    const bw = Math.min(420, canvas.width * 0.78), bh = Math.min(72, canvas.height * 0.11);
    return {bx:(canvas.width-bw)/2,by:canvas.height*0.60,bw,bh};
}
function getGameOverRestartButtonRect() {
    const bw = Math.min(360, canvas.width * 0.66), bh = Math.min(68, canvas.height * 0.10);
    return {bx:(canvas.width-bw)/2, by:canvas.height*0.61, bw, bh};
}
// 右上の一時停止ボタンの領域を取得 (幅50px, 高さ50px, 画面右上に配置)
function getMenuButtonRect() {
    const bw = 80, bh = 80;
    return { bx: canvas.width - bw - 15, by: 15, bw, bh };
}
// ポーズメニュー（枠＋3ボタン）の座標。クリック・タッチ・描画で共通利用
function getPauseMenuLayout() {
    const mw = Math.min(520, canvas.width * 0.85);
    const mh = Math.min(420, canvas.height * 0.75);
    const mx = (canvas.width - mw) / 2;
    const my = (canvas.height - mh) / 2;
    const bw = Math.min(360, mw * 0.8);
    const bh = 55;
    const bx = (canvas.width - bw) / 2;
    return {
        mx, my, mw, mh,
        resume:  { bx, by: my + 120, bw, bh },
        restart: { bx, by: my + 200, bw, bh },
        title:   { bx, by: my + 280, bw, bh }
    };
}
// ポーズメニュー上の押下処理（クリック・タッチ共通）
function handlePauseMenuPress(x, y) {
    const m = getPauseMenuLayout();
    if (isPointInRect(x, y, m.resume)) {
        isPaused = false;
    } else if (isPointInRect(x, y, m.restart)) {
        isPaused = false;
        restartGame();
    } else if (isPointInRect(x, y, m.title)) {
        isPaused = false;
        playBGM('title');
        setGameState('TITLE');
    }
}

function isPointInRect(x,y,r){return x>=r.bx&&x<=r.bx+r.bw&&y>=r.by&&y<=r.by+r.bh;}

let lastTouchTime = -Infinity; // 最後にタッチ操作があった時刻

// 直近にタッチがあれば、その後に発火する click を無視（タッチ対応PCでマウス操作が死なないように）
window.addEventListener('touchstart', () => { lastTouchTime = performance.now(); }, { passive: true });

canvas.addEventListener('click', e => {
    // スマホ等のタッチ操作で発火した click イベントなら処理をスキップ
    if (performance.now() - lastTouchTime < 800) return;

    const r = canvas.getBoundingClientRect();
    const scaleX = canvas.width / r.width;
    const scaleY = canvas.height / r.height;
    const x = (e.clientX - r.left) * scaleX;
    const y = (e.clientY - r.top) * scaleY;

    // ステージ1〜3のプレイ中に右上のStart_Stopボタンが押された場合
    if (gameState === 'PLAYING' && [1, 2, 3].includes(stage) && isPointInRect(x, y, getMenuButtonRect())) {
        isPaused = !isPaused;
        return;
    }
   // ポーズ画面中の各ボタンクリック処理（拡大版に対応）
    if (gameState === 'PLAYING' && isPaused) {
        handlePauseMenuPress(x, y);
        return;
    }
    
if (gameState === 'INIT') {
        requestFullScreen(); // ★ タップ時に自動的に全画面化
        if (typeof audioCtx !== 'undefined' && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        setGameState('TITLE');
        return;
    }

    if(gameState==='TITLE'&&isTitleAnimFinished){
        if(isPointInRect(x,y,getFullscreenButtonRect())) toggleFullscreen(); // ★ 全画面ボタン判定
        else if(isPointInRect(x,y,getTitleButtonRect())) setGameState('TUTORIAL_CHOICE');
        else if(isPointInRect(x,y,getHowToButtonRect())) setGameState('HOW_TO_PLAY');
        else if(isPointInRect(x,y,getCreditsButtonRect())) setGameState('CREDITS');
    }else if(gameState==='HOW_TO_PLAY'){
        if(isPointInRect(x,y,getHowToBackButtonRect())) setGameState('TITLE');
    }else if(gameState==='CREDITS'){
        if(isPointInRect(x,y,getCreditsBackButtonRect())) setGameState('TITLE');
    }else if(gameState==='TUTORIAL_CHOICE'){
        const rs=getChoiceRects();
        if(isPointInRect(x,y,rs[0])) beginTutorial();
        else if(isPointInRect(x,y,rs[1])) beginStageWithoutTutorial();
   }else if(gameState==='STAGE_CLEAR'){
        if(isPointInRect(x,y,getStageClearButtonRect())) proceedToNextStage();
    }else if(gameState==='GAMEOVER' && hitCount >= MAX_PLAYER_HP){
        if(isPointInRect(x,y,getGameOverRestartButtonRect())) restartGame();
    }
});
canvas.addEventListener('touchstart',handleTouch,{passive:false});
canvas.addEventListener('touchmove',handleTouch,{passive:false});
canvas.addEventListener('touchend',handleTouch,{passive:false});
canvas.addEventListener('touchcancel',handleTouch,{passive:false});
function handleTouch(e){
    e.preventDefault();
    input.touch={left:false,right:false,up:false,down:false,jump:false,moveX:0,moveY:0,joystickActive:false};
    const rect=canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    // 移動ジョイスティックのサイズ・位置を拡大（半径 0.075 → 0.11 へ拡大）
    const joyX = Math.min(150, canvas.width * 0.18);
    const joyY = canvas.height - 115;
    const joyR = Math.min(105, Math.max(72, canvas.width * 0.11)); // ★ 移動スティックのみサイズ拡大

    // JUMPボタン（サイズ維持）
    const jumpX = canvas.width - Math.min(88, canvas.width * 0.13);
    const jumpY = canvas.height - 92;
    const jumpR = Math.min(58, Math.max(44, canvas.width * 0.065));

for(let i=0;i<e.touches.length;i++){
    const t=e.touches[i];
    const x=(t.clientX-rect.left)*scaleX, y=(t.clientY-rect.top)*scaleY;

    // --- スマホタッチ用：ポーズボタン＆ポーズ画面ボタン判定 ---
    if (gameState === 'PLAYING') {
        // 1. 右上のポーズボタンがタップされた時（touchstart時のみ判定して連打誤動作を防止）
        if (e.type === 'touchstart' && [1, 2, 3].includes(stage) && isPointInRect(x, y, getMenuButtonRect())) {
            isPaused = !isPaused;
            continue;
        }

        // 2. ポーズ画面が開いている時の各種ボタンのタップ判定
        if (isPaused) {
            if (e.type === 'touchstart') {
                handlePauseMenuPress(x, y);
            }
            continue; // ポーズ中は自機移動・攻撃などのゲーム内タッチ入力をスキップ
        }
    }

    if (gameState === 'INIT') {
        requestFullScreen(); // ★ タッチ時に自動的に全画面化
        if (typeof audioCtx !== 'undefined' && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        setGameState('TITLE');
        continue;
    }
    if(gameState==='TITLE'&&isTitleAnimFinished){
        if(isPointInRect(x,y,getFullscreenButtonRect())){ toggleFullscreen(); continue; } // ★ 全画面ボタン判定
        if(isPointInRect(x,y,getTitleButtonRect())) setGameState('TUTORIAL_CHOICE');
        else if(isPointInRect(x,y,getHowToButtonRect())) setGameState('HOW_TO_PLAY');
        else if(isPointInRect(x,y,getCreditsButtonRect())) setGameState('CREDITS');
        continue;
    }
    if(gameState==='HOW_TO_PLAY'){
        if(isPointInRect(x,y,getHowToBackButtonRect())) setGameState('TITLE');
        continue;
    }
    if(gameState==='CREDITS'){
        if(isPointInRect(x,y,getCreditsBackButtonRect())) setGameState('TITLE');
        continue;
    }
    if(gameState==='TUTORIAL_CHOICE'){
        const rs=getChoiceRects();
        if(isPointInRect(x,y,rs[0])) beginTutorial();
        else if(isPointInRect(x,y,rs[1])) beginStageWithoutTutorial();
        continue;
    }
    if(gameState==='STAGE_CLEAR'){
        // 新しく触れた指だけで判定する。既に画面に触れている別の指を
        // touchstart のたびに再判定してステージが飛ぶのを防ぐ。
        const isNewTouch = e.type === 'touchstart' &&
            Array.from(e.changedTouches || []).some(changed => changed.identifier === t.identifier);
        if (isNewTouch && isPointInRect(x, y, getStageClearButtonRect())) {
            proceedToNextStage();
        }
        continue;
    }
    if(gameState==='GAMEOVER'){
        if(hitCount >= MAX_PLAYER_HP && isPointInRect(x,y,getGameOverRestartButtonRect())) restartGame();
        continue;
    }
    if(gameState!=='PLAYING') continue;
        
        const dx = x - joyX, dy = y - joyY, dist = Math.hypot(dx, dy);
        // タッチ判定領域を少し広げて誤操作を防止 (joyR * 2.2)
        if (x < canvas.width * 0.48 && y > canvas.height * 0.45 && dist <= joyR * 2.2) {
            if (dist > 8) { // デッドゾーン（誤作動防止）
                const angle = Math.atan2(dy, dx); // 角度で方向判定
                // 左右入力
                if (Math.abs(dx) > 10) {
                    input.touch.left = dx < 0;
                    input.touch.right = dx > 0;
                    input.touch.moveX = dx < 0 ? -1 : 1;
                }
                // 上下入力（無重力時用）
                if (Math.abs(dy) > 10) {
                    input.touch.up = dy < 0;
                    input.touch.down = dy > 0;
                    input.touch.moveY = dy < 0 ? -1 : 1;
                }
            }
        } else if (x > canvas.width * 0.50 && y > canvas.height * 0.45 && Math.hypot(x - jumpX, y - jumpY) <= jumpR * 1.8) {
            input.touch.jump = true;
        }
    }
}
