/**
 * メイン: 固定ステップのゲームループ / 全画面
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// 60fps固定ステップ
// MacBook Proで従来のフレーム基準のゲーム速度を基準値として、
// 30/60/120Hzなど表示機器やブラウザの描画速度に左右されないようにする。
const FIXED_STEP_MS = 1000 / 60;
let lastFrameTime = performance.now();
let fixedAccumulator = 0;

function loop(timestamp) {
    const elapsed = Math.min(250, Math.max(0, timestamp - lastFrameTime));
    lastFrameTime = timestamp;
    fixedAccumulator += elapsed * gameSpeedMultiplier;

    // ゲームロジックは常に60回/秒の固定速度を基準に、F4で2倍速へ切り替える。
    // 極端な負荷時の無限追いつきは避けつつ、通常時は正確に追従する。
    let safetySteps = 0;
    while (fixedAccumulator >= FIXED_STEP_MS && safetySteps < 8) {
        update();
        input.justPressed = {};
        fixedAccumulator -= FIXED_STEP_MS;
        safetySteps++;
    }

    draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

function requestFullScreen() {
    const docEl = document.documentElement;
    const request = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
    if (request) {
        request.call(docEl).catch(err => {
            console.log("Fullscreen request failed:", err);
        });
    }
}

function toggleFullscreen() {
    const doc = document;
    const docEl = doc.documentElement;

    const request = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
    const exit = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;

    if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        if (request) request.call(docEl).catch(e => console.log(e));
    } else {
        if (exit) exit.call(doc).catch(e => console.log(e));
    }
}
