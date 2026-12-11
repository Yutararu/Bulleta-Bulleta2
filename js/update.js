/**
 * 更新: ウェーブ進行 / 毎フレームの update()
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === ステージ進行テーブル（現在のウェーブ → 次に呼ぶ spawn 関数） ===
// phase は stage1PhaseIndex の更新値（ステージ1のみ使用）。'CLEAR' はステージクリア。
const WAVE_FLOW = {
    1: {
        STAGE1_ZAKO1:   { spawn: spawnStage1Zako2,    phase: 1 },
        STAGE1_ZAKO2:   { spawn: spawnStage1MidBoss,  phase: 2 },
        STAGE1_MIDBOSS: { spawn: spawnStage1Zako3,    phase: 3 },
        STAGE1_ZAKO3:   { spawn: spawnStage1Boss,     phase: 4 },
        STAGE1_BOSS:    'CLEAR'
    },
    2: {
        STAGE2_ZAKO1:   { spawn: spawnStage2Zako2 },
        STAGE2_ZAKO2:   { spawn: spawnStage2MidBoss },
        STAGE2_MIDBOSS: { spawn: spawnStage2Zako3 },
        STAGE2_ZAKO3:   { spawn: spawnStage2Boss },
        STAGE2_BOSS:    'CLEAR'
    },
    3: {
        STAGE3_ZAKO1:   { spawn: spawnStage3Zako2 },
        STAGE3_ZAKO2:   { spawn: spawnStage3MidBoss },
        STAGE3_MIDBOSS: { spawn: spawnStage3Zako3 },
        STAGE3_ZAKO3:   { spawn: spawnStage3Boss },
        STAGE3_BOSS:    'CLEAR'
    }
};

function advanceWave() {
    const next = WAVE_FLOW[stage] && WAVE_FLOW[stage][waveState];
    if (!next) return;
    if (next === 'CLEAR') {
        setGameState('STAGE_CLEAR'); stageClearSelection=0; clearTimeMs=performance.now()-gameStartTime;
        return;
    }
    if (next.phase !== undefined) stage1PhaseIndex = next.phase;
    next.spawn();
}

// === 更新処理 ===
function update() {
    updateTransition();
    if (transitionActive) return;

    if (gameState === 'INIT') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 白文字でドクドクと点滅（透明度のみ変化）
        const alpha = 0.5 + Math.sin(Date.now() * 0.005) * 0.5;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff'; // 白色指定
        ctx.font = `${Math.min(36, canvas.width * 0.06)}px GameFont, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('Click to Start', canvas.width / 2, canvas.height / 2); 
        ctx.restore();
        return;
    }

    if (gameState === 'TITLE') {
        if (introPhase !== 'TITLE_ANIM') {
            // ロゴ用イントロはタイトルアニメーションより前に独立して進める。
            if (introPhase === 'LOGO_IN') {
                introLogoAlpha = Math.min(1, introLogoAlpha + INTRO_LOGO_FADE_SPEED);
                if (introLogoAlpha >= 1) {
                    introPhase = 'LOGO_HOLD';
                    introLogoTimer = 0;
                }
            } else if (introPhase === 'LOGO_HOLD') {
                introLogoTimer++;
                if (introLogoTimer >= INTRO_LOGO_HOLD_FRAMES) {
                    introPhase = 'LOGO_OUT';
                }
            } else if (introPhase === 'LOGO_OUT') {
                introLogoAlpha = Math.max(0, introLogoAlpha - INTRO_LOGO_FADE_SPEED);
                if (introLogoAlpha <= 0) {
                    introPhase = 'BLACK_GAP';
                    introLogoTimer = 0;
                }
} else if (introPhase === 'BLACK_GAP') {
                introLogoTimer++;
                if (introLogoTimer >= INTRO_BLACK_GAP_FRAMES) {
                    introPhase = 'TITLE_ANIM';
                    playBGM('title'); // ★ タイトルアニメーション開始時にBGMを再生
                    titleAnimFrame = 1;
                    titleAnimTimer = 0;
                }
            }
        } else {
            // 1. 背景アニメの更新（68コマ目からロゴを先行開始）
            if (!isTitleAnimFinished) {
                titleAnimTimer += 1;
                if (titleAnimTimer >= 3.75) {
                    titleAnimFrame++;
                    titleAnimTimer -= 3.75;
                    const cfg = SPRITE_CONFIG.titleAnim;
                    if (titleAnimFrame >= 68 && !titleLogoStarted) {
                        titleLogoStarted = true;
                        titleLogoFrame = 1;
                        titleLogoTimer = 0;
                        titleLogo2Frame = 1;
                        titleLogo2Timer = 0;
                    }
                    if (titleAnimFrame >= cfg.totalFrames) {
                        titleAnimFrame = cfg.totalFrames;
                        isTitleAnimFinished = true;
                        if (!titleUiFadeStarted) {
                            titleUiFadeStarted = true;
                            uiFadeProgress = 0;
                        }
                    }
                }
            }

            // 2. タイトルロゴ（8fps）→ 終了後に「2」ロゴ（24fps）を連続再生
            if (titleLogoStarted) {
                const logoCfg = SPRITE_CONFIG.titleLogo;
                if (titleLogoFrame < logoCfg.totalFrames) {
                    titleLogoTimer++;
                    if (titleLogoTimer >= 7.5) {
                        titleLogoFrame++;
                        titleLogoTimer -= 7.5;
                    }
                } else {
                    const logo2Cfg = SPRITE_CONFIG.titleLogo2;
                    if (titleLogo2Frame < logo2Cfg.totalFrames) {
                        titleLogo2Timer++;
                        if (titleLogo2Timer >= 2.5) { // 60fps ÷ 24fps = 2.5
                            titleLogo2Frame++;
                            titleLogo2Timer -= 2.5;
                        }
                    }
                }
            }

            // 3. UI表示完了後のスタート入力
            if (isTitleAnimFinished && (input.justPressed['Enter'] || input.justPressed[' '] || input.touch.jump)) {
                setGameState('TUTORIAL_CHOICE');
            }
        }
    } else if (gameState === 'HOW_TO_PLAY' || gameState === 'CREDITS') {
        if (input.justPressed['Escape'] || input.justPressed['Backspace'] || input.justPressed['Enter'] || input.justPressed[' ']) {
            setGameState('TITLE');
        }
    } else if (gameState === 'TUTORIAL_CHOICE') {
        if (input.justPressed['ArrowUp'] || input.justPressed['ArrowLeft']) choiceSelection = 0;
        if (input.justPressed['ArrowDown'] || input.justPressed['ArrowRight']) choiceSelection = 1;
        if (input.justPressed['Enter'] || input.justPressed[' ']) { if (choiceSelection === 0) beginTutorial(); else beginStageWithoutTutorial(); }
} else if (gameState === 'STAGE_CLEAR') {
        if (input.justPressed['Enter'] || input.justPressed[' ']) proceedToNextStage();
    } else if (gameState === 'GAMEOVER') {
        if (hitCount >= MAX_PLAYER_HP && (input.justPressed['Enter'] || input.justPressed[' '])) restartGame();
} else if (gameState === 'PLAYING') {
        // ポーズ中はゲーム内フレームを進めず処理をスキップ
        if (isPaused) return;

        frameCount++;
        
const touchMoveX=input.touch.moveX||0;
const touchMoveY=input.touch.moveY||0; // 追加
updateGravityState();
const zeroGravityCombat = zeroGravityActive;
let moveLeft = input.keys['a'] || input.keys['A'] || input.keys['ArrowLeft'] || input.touch.left || touchMoveX < -0.20;
let moveRight = input.keys['d'] || input.keys['D'] || input.keys['ArrowRight'] || input.touch.right || touchMoveX > 0.20;
let moveUp = input.keys['w'] || input.keys['W'] || input.keys['ArrowUp'] || input.touch.up || touchMoveY < -0.20; // タッチを追加
let moveDown = input.keys['s'] || input.keys['S'] || input.keys['ArrowDown'] || input.touch.down || touchMoveY > 0.20; // タッチを追加
        let doJump = input.keys['w'] || input.keys['W'] || input.keys['ArrowUp'] || input.touch.jump;
        let currentSpeed = player.speed;

if (zeroGravityCombat) {
    // X軸移動入力
    if (touchMoveX < -0.20){player.vx=touchMoveX*currentSpeed;player.dir=-1;}
    else if (touchMoveX > 0.20){player.vx=touchMoveX*currentSpeed;player.dir=1;}
    else if(moveLeft&&!moveRight){player.vx=-currentSpeed;player.dir=-1;}
    else if(moveRight&&!moveLeft){player.vx=currentSpeed;player.dir=1;}
    else {player.vx=0;}

    // Y軸移動入力
    if (Math.abs(touchMoveY) > 0.20) {
        player.vy = touchMoveY * currentSpeed;
    } else {
        const verticalInput = (moveDown ? 1 : 0) - (moveUp ? 1 : 0);
        player.vy = verticalInput * currentSpeed;
    }
    player.isJumping = false;
    player.dir = 1; // 無重力時は右向き固定

    // 1. X軸移動 ＆ 足場との当たり判定
    player.x += player.vx;
    platforms.forEach(p => {
        const platformRect = platformActiveRect(p);
        const playerRect = getPlayerPlatformCollisionRect();
        if (
            playerRect.x < platformRect.x + platformRect.w &&
            playerRect.x + playerRect.w > platformRect.x &&
            playerRect.y < platformRect.y + platformRect.h &&
            playerRect.y + playerRect.h > platformRect.y
        ) {
            const playerCenterX = playerRect.x + playerRect.w / 2;
            const platformCenterX = platformRect.x + platformRect.w / 2;

            if (playerCenterX < platformCenterX) {
                // 自機が足場の左側にいる場合（壁として右進をブロック）
                player.x = platformRect.x - (playerRect.x - player.x) - playerRect.w;
                player.vx = 0;
            } else {
                // 自機が足場の右側にいる場合（流れてきた足場に押されて一緒に左へ動く）
                player.x = platformRect.x + platformRect.w - (playerRect.x - player.x);
                player.x -= MAP_SCROLL_SPEED;
                player.vx = 0;
            }
        }
    });

    // 2. Y軸移動 ＆ 足場との当たり判定
    player.y += player.vy;
    platforms.forEach(p => {
        const platformRect = platformActiveRect(p);
        const playerRect = getPlayerPlatformCollisionRect();
        if (
            playerRect.x < platformRect.x + platformRect.w &&
            playerRect.x + playerRect.w > platformRect.x &&
            playerRect.y < platformRect.y + platformRect.h &&
            playerRect.y + playerRect.h > platformRect.y
        ) {
            if (player.vy > 0) {
                player.y = platformRect.y - (playerRect.y - player.y) - playerRect.h;
                player.vy = 0;
            } else if (player.vy < 0) {
                player.y = platformRect.y + platformRect.h - (playerRect.y - player.y);
                player.vy = 0;
            }
        }
    });

    // 画面端判定
    player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.h, player.y));
} else {
            if(touchMoveX < -0.20){player.vx=touchMoveX*currentSpeed;player.dir=-1;}
            else if(touchMoveX > 0.20){player.vx=touchMoveX*currentSpeed;player.dir=1;}
            else if(moveLeft&&!moveRight){player.vx=-currentSpeed;player.dir=-1;}
            else if(moveRight&&!moveLeft){player.vx=currentSpeed;player.dir=1;}
            else {player.vx=0;}

            const jumpPressed = doJump && !jumpHeldPrev && !player.isJumping;
            const jumpReleased = !doJump && jumpHeldPrev;

            player.vy += 0.5;
            if (jumpPressed) {
                // 最大ジャンプ力はこれまでと同じ。
                player.vy = -player.jumpPower;
                player.isJumping = true;
                // ジャンプ開始時は必ずジャンプアニメの1コマ目から再生する。
                player.animFrame = 1;
            }

            if (jumpReleased && player.isJumping && player.vy < -player.jumpPower * 0.2) {
                // 短く離すほど低くなる。最小は現在の約1/5の上昇力。
                player.vy = -player.jumpPower * 0.2;
            }

// 1. まず X軸方向に移動させて衝突判定（横壁でピタッと止める）
           // 1. X軸移動 ＆ 衝突判定
            player.x += player.vx;
            platforms.forEach(p => {
                const platformRect = platformActiveRect(p);
                const playerRect = getPlayerPlatformCollisionRect();
                if (
                    playerRect.x < platformRect.x + platformRect.w &&
                    playerRect.x + playerRect.w > platformRect.x &&
                    playerRect.y < platformRect.y + platformRect.h &&
                    playerRect.y + playerRect.h > platformRect.y
                ) {
                    if (player.vx > 0) {
                        player.x = platformRect.x - (playerRect.x - player.x) - playerRect.w;
                    } else if (player.vx < 0) {
                        player.x = platformRect.x + platformRect.w - (playerRect.x - player.x);
                    }
                    player.vx = 0;
                }
            });

            // 2. Y軸移動 ＆ 衝突判定
            player.y += player.vy;
            platforms.forEach(p => {
                const platformRect = platformActiveRect(p);
                const playerRect = getPlayerPlatformCollisionRect();
                if (
                    playerRect.x < platformRect.x + platformRect.w &&
                    playerRect.x + playerRect.w > platformRect.x &&
                    playerRect.y < platformRect.y + platformRect.h &&
                    playerRect.y + playerRect.h > platformRect.y
                ) {
                    if (player.vy > 0) {
                        player.y = platformRect.y - (playerRect.y - player.y) - playerRect.h;
                        player.vy = 0;
                        player.isJumping = false;
                    } else if (player.vy < 0) {
                        player.y = platformRect.y + platformRect.h - (playerRect.y - player.y);
                        player.vy = 0;
                    }
                }
            });

            // 画面端判定
            player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));
            const groundLineY = canvas.height * (56 / 64);
            const groundY = groundLineY - player.h;
            if (player.y >= groundY) {
                player.y = groundY;
                player.vy = 0;
                player.isJumping = false;
            }
            if (player.y < 0) { player.y = 0; player.vy = Math.max(0, player.vy); }
            jumpHeldPrev = doJump;
        }

        if(tutorialActive){
            // チュートリアル中は練習に集中できるよう被弾を無効化。終了時に解除する。
            playerInvincibleUntil = Infinity;

            if(tutorialStep===0){
                waveState='TUTORIAL_MOVE';
                if(player.x>=tutorialStartX+Math.max(180,canvas.width*0.24)){
                    tutorialStep=1;
                    tutorialJumpSeen=false;
                    tutorialJumpLanded=false;
                    waveState='TUTORIAL_JUMP';
                }
            }else if(tutorialStep===1){
                waveState='TUTORIAL_JUMP';
                if(player.isJumping) tutorialJumpSeen=true;
                if(tutorialJumpSeen&&!player.isJumping&&player.vy===0) tutorialJumpLanded=true;
                if(tutorialJumpLanded){
                    tutorialStep=2;
                    tutorialAttackStarted=true;
                    waveState='TUTORIAL_ATTACK';
                    enemies=[];
                    playerBullets=[];
                    enemyBullets=[];
                    spawnTutorialZako();
                    const dummy=enemies[enemies.length-1];
                    if(dummy){
                        dummy.hp=10;
                        dummy.maxHp=10;
                        dummy.targetX=Math.min(canvas.width-dummy.w-80,canvas.width*0.58);
                        dummy.tutorialDummy=true;
                    }
                }
            }else if(tutorialStep===2){
                waveState='TUTORIAL_ATTACK';
                if(tutorialAttackStarted && enemies.length===0){
                    tutorialStep=3;
                    tutorialDodgeStartFrame=frameCount;
                    tutorialFinalEnemyStarted=false;
                    playerBullets=[];
                    enemyBullets=[];
                    waveState='TUTORIAL_DODGE';
                }
            }else if(tutorialStep===3){
                waveState='TUTORIAL_DODGE';
                if(frameCount % 54 === 0){
                    const ex=canvas.width*0.72;
                    const ey=canvas.height*0.42;
                    const count=5;
                    const base=frameCount*0.015;
                    for(let i=0;i<count;i++){
                        const a=base+(Math.PI*2/count)*i;
                        enemyBullets.push({x:ex,y:ey,vx:Math.cos(a)*1.8,vy:Math.sin(a)*1.8,frame:5});
                    }
                }
                if(frameCount-tutorialDodgeStartFrame>=240){
                    tutorialStep=4;
                    playerBullets=[];
                    enemyBullets=[];
                    enemies=[];
                    waveState='TUTORIAL_FINAL';
                    tutorialFinalEnemyStarted=true;
                    const finalEnemy=createEnemy(2,false,canvas.width+100,canvas.height*0.30);
                    finalEnemy.hp=14;
                    finalEnemy.maxHp=14;
                    finalEnemy.tutorialDummy=true;
                    finalEnemy.targetX=Math.min(canvas.width-finalEnemy.w-80,canvas.width*0.60);
                    enemies.push(finalEnemy);
                }
            }else if(tutorialStep===4){
                waveState='TUTORIAL_FINAL';
                if(tutorialFinalEnemyStarted && enemies.length===0){
                    tutorialActive=false;
                    tutorialComplete=true;
                    tutorialAttackStarted=false;
                    tutorialFinalEnemyStarted=false;
                    tutorialPlatformLandCount=0;
                    tutorialWasOnAirPlatform=false;
                    playerInvincibleUntil=0;
                    playerBullets=[];
                    enemyBullets=[];
　　　　　　　　　　　　startStage(1);
                }
            }
        }

        // 空中足場：マップと同じ速度で奥側から左へ流れ続ける
        // 元素材は64x64px。実際の足場部分40x15pxを比率維持で2.5倍化。
        const platImg = images.platforms;
        if (platImg.complete && platImg.naturalWidth > 0) {
            const cellW = (platImg.naturalWidth / SPRITE_CONFIG.platforms.cols) * PLATFORM_SCALE;
            const cellH = (platImg.naturalHeight / SPRITE_CONFIG.platforms.rows) * PLATFORM_SCALE;

            platforms.forEach(p => {
                p.x -= MAP_SCROLL_SPEED;
                if (p.x < -cellW) {
                    // 4段×4個の千鳥配置を維持する。
                    // 同じ段の右端へ一定間隔で戻すことで、各段4個・全体16個を保つ。
                    const sameRow = platforms.filter(q => q !== p && q.patternRow === p.patternRow);
                    const rightMost = sameRow.length
                        ? Math.max(...sameRow.map(q => q.x))
                        : canvas.width * 0.74;
                    const spacing = Math.max(cellW * 1.15, canvas.width * 0.24);
                    p.x = rightMost + spacing;
                    p.type = stage;
                    platformSequenceIndex++;
                }
            });

        }

        // プレイヤーアニメ
        // 無重力時：停止は1コマ目、移動中は2→3コマ目をループ。
        // 通常時：ジャンプ／歩行アニメは従来どおり。
        if (zeroGravityCombat) {
            const isFloatingMoving = Math.abs(player.vx) > 0.01 || Math.abs(player.vy) > 0.01;
            if (!isFloatingMoving) {
                player.animFrame = 1;
            } else if (frameCount % 5 === 0) {
                player.animFrame = player.animFrame === 2 ? 3 : 2;
            }
        } else if (frameCount % 2 === 0) {
            if (player.isJumping) {
                const jCfg = SPRITE_CONFIG.playerJump;
                player.animFrame = Math.min(player.animFrame + 1, jCfg.totalFrames);
            } else if (player.vx !== 0) {
                const walkCfg = SPRITE_CONFIG.playerWalk;
                player.animFrame = player.animFrame < 2 || player.animFrame >= walkCfg.totalFrames
                    ? 2
                    : player.animFrame + 1;
            } else {
                player.animFrame = 1;
            }
        }

        // ショット（プレイヤーが向いている方向側で一番近い敵へまっすぐ発射）
        player.shootTimer++;
        if (player.shootTimer > 6) {
            const startX = player.x + player.w / 2;
            const startY = player.y + player.h * 0.5;
            const speed = 16;
            let vx = speed * player.dir;
            let vy = 0;

            let nearestEnemy = null;
            let minDistSq = Infinity;

            for (const e of enemies) {
                if (e.hp <= 0 || e.hasRetreated) continue;
                const ex = e.x + e.w / 2;
                const ey = e.y + e.h / 2;
                const dx = ex - startX;
                const dy = ey - startY;

                // 向いている方向側にいる敵のみ対象
                if ((player.dir === 1 && dx > 0) || (player.dir === -1 && dx < 0)) {
                    // 正面（水平）からの上下角度を計算（約22度 = 0.38ラジアン以内なら照準対象）
                    const aimOffsetAngle = Math.abs(Math.atan2(dy, Math.abs(dx)));
                    const maxAimAngle = 22 * (Math.PI / 180);

                    if (aimOffsetAngle <= maxAimAngle) {
                        const distSq = dx * dx + dy * dy;
                        if (distSq < minDistSq) {
                            minDistSq = distSq;
                            nearestEnemy = { ex, ey };
                        }
                    }
                }
            }

            if (nearestEnemy) {
                const angle = Math.atan2(nearestEnemy.ey - startY, nearestEnemy.ex - startX);
                vx = Math.cos(angle) * speed;
                vy = Math.sin(angle) * speed;
            }

            playerBullets.push({
                x: startX,
                y: startY,
                vx: vx,
                vy: vy
            });
            player.shootTimer = 0;
        }

        // 敵のアニメ更新＆処理
        enemies.forEach(e => updateEnemyAnimation(e));

       playerBullets.forEach(b => {
            b.x += b.vx;
            b.y += b.vy;
        });
        enemyBullets.forEach(b => {
            b.prevX = b.x; // ★追加
            b.prevY = b.y; // ★追加
            if (b.holdTimer !== undefined && b.holdTimer > 0) {
                // 親の敵がすでに倒されている・退場した場合は弾を消去
                if (!b.owner || b.owner.hp <= 0 || b.owner.hasRetreated) {
                    b.x = -9999;
                    return;
                }
                // 敵の前方に位置を固定して追従
                b.x = b.owner.x + b.offsetX;
                b.y = b.owner.y + b.offsetY;
                b.holdTimer--;

                // ★修正：画像全体ではなく player_hitbox.png の中心座標を正確に狙う
                const px = getPlayerHitboxCenterX();
                const py = getPlayerHitboxCenterY();
                b.angle = Math.atan2(py - b.y, px - b.x);

                // 保持時間が0になった瞬間、現在の角度(b.angle)のまま発射する
                if (b.holdTimer === 0) {
                    b.vx = Math.cos(b.angle) * (b.speed || 4.5);
                    b.vy = Math.sin(b.angle) * (b.speed || 4.5);
                }
                return;
            }

            // 発射後は vx, vy（＝発射瞬間の向き）のまま真っすぐ進む
            b.x += b.vx;
            b.y += b.vy;
        });

        // 当たり判定: 自機攻撃 vs 敵
        playerBullets.forEach(pb => {
            for (const e of enemies) {
                if (pb.x > e.x && pb.x < e.x + e.w && pb.y > e.y && pb.y < e.y + e.h) {
                    e.hp -= 1;
                    pb.dead = true; // 1発につき1体にのみ命中（ループ中の splice を避ける）
                    if (e.hp <= 0 && e.isBoss) e.animState = 'RETREAT';
                    break;
                }
            }
        });
        playerBullets = playerBullets.filter(b => !b.dead);

        enemies = enemies.filter(e => e.hp > 0 && !e.hasRetreated);

        // ステージ進行制御
        if (enemies.length === 0 && stageTransitionTimer <= 0) {
            playerBullets = [];
            enemyBullets = [];

            if (tutorialActive) {
            } else if (WAVE_FLOW[stage]) {
                advanceWave();
            }
        }

        // 当たり判定：敵弾 vs プレイヤー（高速弾のすり抜け防止対応）
        const playerHitbox = getPlayerHitboxRect();
        enemyBullets.forEach(b => {
            // 発射前（保持中）は当たらないようにする
            if (b.holdTimer !== undefined && b.holdTimer > 0) return;

            const r = (b.imgKey === 'enemy9Bullet') ? 22 : 0;
            const x1 = (b.prevX !== undefined) ? b.prevX : b.x;
            const y1 = (b.prevY !== undefined) ? b.prevY : b.y;
            const x2 = b.x;
            const y2 = b.y;

            // 1フレーム間の移動軌跡を8分割してチェック（すり抜け防止）
            let overlaps = false;
            const steps = (b.imgKey === 'enemy9Bullet') ? 8 : 1;
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const cx = x1 + (x2 - x1) * t;
                const cy = y1 + (y2 - y1) * t;
                if (
                    cx + r > playerHitbox.x &&
                    cx - r < playerHitbox.x + playerHitbox.w &&
                    cy + r > playerHitbox.y &&
                    cy - r < playerHitbox.y + playerHitbox.h
                ) {
                    overlaps = true;
                    break;
                }
            }
            if (!debugMode && overlaps && frameCount >= playerInvincibleUntil) {
                hitCount++;
                totalHitCount++;
                playerInvincibleUntil = frameCount + 60; // 約1秒（ゲーム内フレーム基準：ポーズ・倍速に追従）
                screenShakeTimer = 12;
                screenShakeMagnitude = 10;
                b.dead = true; // ループ中の splice を避け、後段の filter でまとめて除去
                if (hitCount >= MAX_PLAYER_HP) setGameState('GAMEOVER');
            }
        });

        playerBullets = playerBullets.filter(b => b.x > 0 && b.x < canvas.width);
        enemyBullets = enemyBullets.filter(b => !b.dead && b.x > -100 && b.x < canvas.width + 100 && b.y > -100 && b.y < canvas.height + 100);


    }
}
