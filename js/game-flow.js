/**
 * 進行: リスタート / チュートリアル開始 / 次ステージへ / ランク
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
function resetRun() {
    stageClearHandledStage = 0;
    hitCount = 0; totalHitCount = 0; playerInvincibleUntil = 0; frameCount = 0; gameStartTime = performance.now(); clearTimeMs = 0;
    zeroGravityActive = false;
    gravityTransitionTimer = 0;
    gravityTransitionDirection = 0;
    stageTransitionTimer = 0;
    jumpHeldPrev = false;
    player.x = 70; player.y = canvas.height * (56 / 64) - player.h;
    player.vx = 0; player.vy = 0; player.isJumping = false; player.shootTimer = 0;
    playerBullets = []; enemyBullets = []; enemies = [];
    setupPlatforms();
}
function restartGame(){
    gameResult = 'CLEAR';
    resetRun();
    tutorialActive = false;
    tutorialComplete = true;
    choiceSelection = 0;
    startStage(1);
    setGameState('PLAYING');
}
function getRank(hits) {
    if (hits === 0) return 'SSS+';
    if (hits <= 5) return 'SSS';
    if (hits <= 10) return 'SS';
    if (hits <= 20) return 'S';
    if (hits <= 30) return 'A';
    if (hits <= 40) return 'B';
    if (hits <= 50) return 'C';
    if (hits <= 60) return 'D';
    return 'E'; // 61以上はすべてE
}
function beginTutorial(){resetRun();setGameState('PLAYING');tutorialActive=true;tutorialComplete=false;tutorialStep=0;tutorialStartX=player.x;tutorialJumpSeen=false;tutorialJumpLanded=false;tutorialAttackStarted=false;tutorialPlatformLandCount=0;tutorialWasOnAirPlatform=false;tutorialDodgeStartFrame=0;tutorialFinalEnemyStarted=false;playerInvincibleUntil=Infinity;enemies=[];playerBullets=[];enemyBullets=[];waveState='TUTORIAL_MOVE';}
function beginStageWithoutTutorial() {
    resetRun();
    tutorialActive = false;
    tutorialComplete = true;
    startStage(1);
    setGameState('PLAYING');
}
function startGame(){setGameState('TUTORIAL_CHOICE');choiceSelection=0;}
let lastProceedTime = 0; // 連打・連続遷移防止用のタイムスタンプ

function proceedToNextStage() {
    // クリア画面以外からの呼び出し、および同じステージの二重進行を拒否する。
    // 時間ベースのガードだけでは、スマホの複数タッチで遅れて再発火する場合がある。
    if (gameState !== 'STAGE_CLEAR' || stageClearHandledStage === stage) return;
    stageClearHandledStage = stage;

    const now = performance.now();
    // 念のため短時間の連続発火も抑止する。
    if (now - lastProceedTime < 500) return;
    lastProceedTime = now;

    if (stage < 3) {
        const nextStage = stage + 1;
        startStage(nextStage);
        setGameState('PLAYING');
    } else {
        gameResult = 'CLEAR';
        clearTimeMs = performance.now() - gameStartTime;
        setGameState('GAMEOVER');
    }
}
