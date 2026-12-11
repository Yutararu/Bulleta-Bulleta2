/**
 * 状態: ゲーム全体の状態変数 / 重力 / 画面遷移
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === ゲーム状態 ===
let gameState = 'INIT';
let stage = 1;
let isPaused = false;
let frameCount = 0;
const MAX_PLAYER_HP = 25;
let hitCount = 0;
let totalHitCount = 0;
let playerInvincibleUntil = 0;
let gameStartTime = 0;
let clearTimeMs = 0;
let stageStartFrame = 0;
let bossStartFrame = 0;
let gameResult = 'CLEAR';

let titleAnimFrame = 1;
let titleAnimTimer = 0;
let isTitleAnimFinished = false;
let titleLogoStarted = false;
let titleLogoFrame = 1;
let titleLogoTimer = 0;
let titleLogo2Frame = 1;
let titleLogo2Timer = 0;
let screenShakeTimer = 0;
let screenShakeMagnitude = 0;

// 起動時イントロ：暗転 → logo.png フェードイン → 3秒表示 → フェードアウト → 暗転 → タイトルアニメーション
let introPhase = 'LOGO_IN';
let introLogoAlpha = 0;
let introLogoTimer = 0;
const INTRO_LOGO_FADE_SPEED = 0.035;
const INTRO_LOGO_HOLD_FRAMES = 180; // 3秒（60fps）
const INTRO_BLACK_GAP_FRAMES = 30; // ロゴ消失後の暗転

// プレイヤー（90x120）
const player = {
    x: 100, y: 300, w: 90, h: 120,
    vx: 0, vy: 0, speed: 3.8, jumpPower: 14.50,
    dir: 1, 
    isJumping: false,
    animFrame: 1,
    shootTimer: 0
};
let jumpHeldPrev = false;

let playerBullets = [];
let enemyBullets = [];
let enemies = [];
let platforms = [];
let waveState = 'STAGE1_ZAKO1';
let stage1PhaseIndex = 0;
let tutorialActive = false;
let tutorialComplete = false;
let choiceSelection = 0;
let tutorialStep=0;
let tutorialStartX=0;
let tutorialJumpSeen=false;
let tutorialJumpLanded=false;
let tutorialAttackStarted=false;
let tutorialPlatformLandCount=0;
let tutorialWasOnAirPlatform=false;
let tutorialDodgeStartFrame=0;
let tutorialFinalEnemyStarted=false;
let stageClearSelection=0;
// 同じステージのクリア処理を二重に実行しないためのガード
let stageClearHandledStage = 0;

// 画面遷移：一度完全に暗転してから次の画面を表示する。
let transitionActive = false;
let transitionPhase = 'none';
let transitionAlpha = 0;
let transitionTargetState = null;
const TRANSITION_SPEED = 0.14;

// 重力状態：雑魚戦は重力、中ボス・ボス戦は無重力。波が切り替わるたびに演出を出す。
let zeroGravityActive = false;
let gravityTransitionTimer = 0;
let gravityTransitionDirection = 0;
const GRAVITY_TRANSITION_FRAMES = 60;
let stageTransitionTimer = 0;
let stageTransitionStage = 1;
const STAGE_TRANSITION_FRAMES = 90;

function getZeroGravityCombatState() {
    return (stage >= 1 && stage <= 3) && /^(STAGE[123]_(MIDBOSS|BOSS))$/.test(waveState) && !tutorialActive;
}

function updateGravityState() {
    // ステージ演出表示中の処理
    if (stageTransitionTimer > 0) {
        stageTransitionTimer--;
        // 演出が終了した瞬間（カウントが0になった時）に敵をスポーン
        if (stageTransitionTimer === 0 && pendingStageSpawn) {
            pendingStageSpawn = false;
            if (stage === 1) spawnStage1Zako1();
            else if (stage === 2) spawnStage2Zako1();
            else if (stage === 3) spawnStage3Zako1();
        }
        return;
    }
    const nextGravityState = getZeroGravityCombatState();
    if (nextGravityState !== zeroGravityActive) {
        zeroGravityActive = nextGravityState;
        gravityTransitionTimer = GRAVITY_TRANSITION_FRAMES;
        gravityTransitionDirection = zeroGravityActive ? 1 : -1;
        if (zeroGravityActive) {
            player.vy = 0;
            player.isJumping = false;
        } else {
            player.vy = 0;
            player.isJumping = false;
        }
        // 重力状態が切り替わったら、その状態のアニメーションを先頭から開始する。
        player.animFrame = 1;
    }
    if (gravityTransitionTimer > 0) gravityTransitionTimer--;
}

// 画面内UIのフェードイン。
let uiFadeProgress = 1;
const UI_FADE_SPEED = 0.08;
let titleUiFadeStarted = false;

function setGameState(nextState) {
    if (nextState === gameState && !transitionActive) return;
    transitionTargetState = nextState;
    transitionActive = true;
    transitionPhase = 'out';
    transitionAlpha = 0;
    uiFadeProgress = 0;

}
function updateTransition() {
    if (transitionActive) {
        if (transitionPhase === 'out') {
            transitionAlpha = Math.min(1, transitionAlpha + TRANSITION_SPEED);
            if (transitionAlpha >= 1) {
                gameState = transitionTargetState;
                transitionPhase = 'in';
                uiFadeProgress = 0;
            }
        } else if (transitionPhase === 'in') {
            transitionAlpha = Math.max(0, transitionAlpha - TRANSITION_SPEED);
            if (transitionAlpha <= 0) {
                transitionAlpha = 0;
                transitionPhase = 'none';
                transitionActive = false;
                transitionTargetState = null;
            }
        }
    }

    if (!transitionActive) {
        uiFadeProgress = Math.min(1, uiFadeProgress + UI_FADE_SPEED);
    }
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}
