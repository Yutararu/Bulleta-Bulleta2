/**
 * ステージ: ステージ開始 / 敵のスポーン / 敵の生成
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === ステージ進行管理 ===
// スポーン待機用フラグ変数を追加（広域変数定義エリア、または startStage の直前付近に定義）
let pendingStageSpawn = false;

function startStage(stg) {
    stage = stg;
    stageTransitionStage = stg;
    stageTransitionTimer = STAGE_TRANSITION_FRAMES;
    pendingStageSpawn = true; // 演出終了後にスポーンさせるフラグ

    platforms.forEach(p => p.type = stage);
    hitCount = 0;
    enemies = []; // 敵配列をクリア（ここでは生成しない）
    playerBullets = [];
    enemyBullets = [];
    stageStartFrame = frameCount;
    stage1PhaseIndex = 0;

    if (stage === 1 || stage === 2) {
        playBGM('stage1_2');
    } else if (stage === 3) {
        playBGM('stage3');
    }
}
function safeEnemyY(requestedY, enemyH) {
    const top = 18;
    const bottom = Math.max(top, canvas.height - enemyH - 105);
    return Math.max(top, Math.min(bottom, requestedY));
}

function safeEnemyX(requestedX, enemyW) {
    // 進入前は画面右外、停止位置は必ず画面内。
    const minX = Math.max(20, canvas.width * 0.36);
    const maxX = Math.max(minX, canvas.width - enemyW - 36);
    return Math.max(minX, Math.min(maxX, requestedX));
}

function spawnTutorialZako() {
    waveState='TUTORIAL_ATTACK';
    const dummy=createEnemy(11,false,canvas.width+90,canvas.height*0.42);
    dummy.targetX=Math.min(canvas.width-dummy.w-50,canvas.width*0.62);
    dummy.hp=10; dummy.maxHp=10; dummy.tutorialDummy=true;
    enemies.push(dummy);
}

// ステージ1：雑魚戦1
function spawnStage1Zako1() {
    waveState = 'STAGE1_ZAKO1';
    enemies.push(createEnemy(2, false, canvas.width + 90, canvas.height * 0.28));
    enemies.push(createEnemy(9, false, canvas.width + 220, canvas.height * 0.55));
    enemies.push(createEnemy(9, false, canvas.width + 350, canvas.height * 0.18));
}

// ステージ1：雑魚戦2
function spawnStage1Zako2() {
    waveState = 'STAGE1_ZAKO2';
    enemies.push(createEnemy(2, false, canvas.width + 90, canvas.height * 0.23));
    enemies.push(createEnemy(9, false, canvas.width + 220, canvas.height * 0.47));
    enemies.push(createEnemy(2, false, canvas.width + 350, canvas.height * 0.67));
    enemies.push(createEnemy(9, false, canvas.width + 480, canvas.height * 0.34));
}

// ステージ1：中ボス
function spawnStage1MidBoss() {
    waveState = 'STAGE1_MIDBOSS';
    const mid = createEnemy(4, true, canvas.width + 120, canvas.height * 0.37);
    mid.hp = 280;
    mid.maxHp = 280;
    mid.role = 'midboss';
    mid.targetX = Math.max(50, canvas.width - mid.w - 90);
    enemies.push(mid);
}

// ステージ1：雑魚戦3
function spawnStage1Zako3() {
    waveState = 'STAGE1_ZAKO3';
    enemies.push(createEnemy(2, false, canvas.width + 90, canvas.height * 0.18));
    enemies.push(createEnemy(9, false, canvas.width + 210, canvas.height * 0.39));
    enemies.push(createEnemy(2, false, canvas.width + 330, canvas.height * 0.60));
    enemies.push(createEnemy(9, false, canvas.width + 450, canvas.height * 0.28));
}

// ステージ1：ボス
function spawnStage1Boss() {
    waveState = 'STAGE1_BOSS';
    const boss = createEnemy(4, true, canvas.width + 130, canvas.height * 0.32);
    boss.hp = 600;
    boss.maxHp = 600;
    boss.role = 'boss';
    boss.targetX = Math.max(60, canvas.width - boss.w - 80);
    enemies.push(boss);
}

function spawnStage2Zako1() {
    waveState = 'STAGE2_ZAKO1';
    enemies.push(createEnemy(1, false, canvas.width + 100, canvas.height * 0.22));
    enemies.push(createEnemy(3, false, canvas.width + 250, canvas.height * 0.50));
    enemies.push(createEnemy(5, false, canvas.width + 400, canvas.height * 0.68));
}

function spawnStage2Zako2() {
    waveState = 'STAGE2_ZAKO2';
    enemies.push(createEnemy(1, false, canvas.width + 100, canvas.height * 0.28));
    enemies.push(createEnemy(3, false, canvas.width + 240, canvas.height * 0.55));
    enemies.push(createEnemy(5, false, canvas.width + 380, canvas.height * 0.18));
    enemies.push(createEnemy(1, false, canvas.width + 520, canvas.height * 0.40));
}

function spawnStage2MidBoss() {
    waveState = 'STAGE2_MIDBOSS';
    // ステージ1とは別キャラクター。難易度を一段階上げる。
    const mid = createEnemy(8, true, canvas.width + 120, canvas.height * 0.34);
    mid.hp = 360;
    mid.maxHp = 360;
    mid.role = 'midboss';
    mid.retreatAfterAttack = false;
    mid.midbossStage = 2;
    mid.targetX = Math.max(50, canvas.width - mid.w - 90);
    enemies.push(mid);
}

function spawnStage2Zako3() {
    waveState = 'STAGE2_ZAKO3';
    enemies.push(createEnemy(1, false, canvas.width + 90, canvas.height * 0.17));
    enemies.push(createEnemy(3, false, canvas.width + 210, canvas.height * 0.39));
    enemies.push(createEnemy(5, false, canvas.width + 330, canvas.height * 0.60));
    enemies.push(createEnemy(1, false, canvas.width + 450, canvas.height * 0.28));
}

function spawnStage2Boss() {
    waveState = 'STAGE2_BOSS';
    // ステージ1とは別キャラクター。耐久・弾速・攻撃テンポを一段階強化。
    const boss = createEnemy(8, true, canvas.width + 130, canvas.height * 0.32);
    boss.hp = 780;
    boss.maxHp = 780;
    boss.role = 'boss';
    boss.retreatAfterAttack = false;
    boss.bossStage = 2;
    boss.bossPatternOffset = 2;
    boss.targetX = Math.max(60, canvas.width - boss.w - 80);
    enemies.push(boss);
}

function spawnStage3Zako1() {
    waveState = 'STAGE3_ZAKO1';
    enemies.push(createEnemy(7, false, canvas.width + 100, canvas.height * 0.20));
    enemies.push(createEnemy(10, false, canvas.width + 250, canvas.height * 0.48));
    enemies.push(createEnemy(11, false, canvas.width + 400, canvas.height * 0.68));
}

function spawnStage3Zako2() {
    waveState = 'STAGE3_ZAKO2';
    enemies.push(createEnemy(7, false, canvas.width + 100, canvas.height * 0.25));
    enemies.push(createEnemy(10, false, canvas.width + 240, canvas.height * 0.52));
    enemies.push(createEnemy(11, false, canvas.width + 380, canvas.height * 0.17));
    enemies.push(createEnemy(7, false, canvas.width + 520, canvas.height * 0.41));
}

function spawnStage3MidBoss() {
    waveState = 'STAGE3_MIDBOSS';
    // ステージ1・2とは別キャラクター。最終ステージの中ボスとしてさらに強化。
    const mid = createEnemy(9, true, canvas.width + 120, canvas.height * 0.36);
    mid.hp = 450;
    mid.maxHp = 450;
    mid.role = 'midboss';
    mid.retreatAfterAttack = false;
    mid.midbossStage = 3;
    mid.targetX = Math.max(50, canvas.width - mid.w - 90);
    enemies.push(mid);
}

function spawnStage3Zako3() {
    waveState = 'STAGE3_ZAKO3';
    enemies.push(createEnemy(7, false, canvas.width + 90, canvas.height * 0.18));
    enemies.push(createEnemy(10, false, canvas.width + 210, canvas.height * 0.39));
    enemies.push(createEnemy(11, false, canvas.width + 330, canvas.height * 0.60));
    enemies.push(createEnemy(7, false, canvas.width + 450, canvas.height * 0.28));
}

function spawnStage3Boss() {
    waveState = 'STAGE3_BOSS';
    // ステージ1・2とは別キャラクター。最終ボスとして最大難易度。
    const boss = createEnemy(6, true, canvas.width + 130, canvas.height * 0.32);
    boss.hp = 980;
    boss.maxHp = 980;
    boss.role = 'boss';
    boss.retreatAfterAttack = false;
    boss.bossStage = 3;
    boss.bossPatternOffset = 5;
    boss.targetX = Math.max(60, canvas.width - boss.w - 80);
    enemies.push(boss);
}

function createEnemy(id, isBoss, startX, startY) {
    const cfg = ENEMY_CONFIGS[id];
    const baseW = isBoss ? 135 : 90;
    const baseH = isBoss ? 180 : 120;
    const hpVal = isBoss ? 200 : 16;
    const safeY = safeEnemyY(startY, baseH);

    return {
        id: id,
        cfgKey: cfg.key,
        cols: cfg.cols,
        rows: cfg.rows,
        totalFrames: cfg.totalFrames,
        retreatAfterAttack: isBoss ? false : cfg.retreatAfterAttack,
        isBoss: isBoss,
        x: startX,
        targetX: safeEnemyX(canvas.width - (isBoss ? 220 : 180), baseW),
        y: safeY,
        baseY: safeY,
        w: baseW,
        h: baseH,
        hp: hpVal,
        maxHp: hpVal,
        frame: 1,
        animTimer: 0,
        animState: 'MOVE',
        retreating: false,
        attackDone: false,
        hasRetreated: false,
        wasVisible: false,
        offscreenFrames: 0,
        tutorialDummy: false,
        role: isBoss ? 'boss' : 'zako',
        bossStage: isBoss ? stage : 0,
        bossPatternOffset: 0,
        midbossStage: 0,
        attackCooldown: 0,
        attackPhaseOffset: Math.floor(Math.random() * 120) // ★追加：個体ごとの発射タイミングのズレ
    };
}
