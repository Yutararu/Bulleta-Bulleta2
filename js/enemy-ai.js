/**
 * 敵AI: 敵のアニメーションと移動ロジック
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === 敵のアニメーション・移動ロジック ===
function updateEnemyAnimation(e) {
    e.animTimer++;
    if (e.attackCooldown > 0) e.attackCooldown--;

    // 退場中の場合は移動（待機）モーションを維持しながら左へ退避
    if (e.animState === 'RETREAT') {
        e.x -= 5;
        if (e.animTimer % 8 === 0) {
            let moveMaxFrame = 3;
            if (e.id === 2 || e.id === 5 || e.id === 7 || e.id === 9) moveMaxFrame = e.totalFrames;
            else if (e.id === 3 || e.id === 8) moveMaxFrame = 4;
            else if (e.id === 4 || e.id === 6) moveMaxFrame = 5;
            else if (e.id === 10) moveMaxFrame = 6;
            else if (e.id === 11) moveMaxFrame = 3; // ワカッタTVの待機コマは1〜3コマ目
            e.frame = (e.frame % moveMaxFrame) + 1;
        }
        if (e.x < -200) e.hasRetreated = true;
        return;
    }

    // 登場移動
    if (e.x > e.targetX) {
        e.x -= e.isBoss ? 1.5 : 3;
    } else if ([1,8,9].includes(e.id)) {
        e.y = e.baseY + Math.sin(frameCount * 0.05) * 12;
    } else {
        e.y = e.baseY;
    }

    e.baseY = safeEnemyY(e.baseY, e.h);
    e.y = safeEnemyY(e.y, e.h);
    if (e.x + e.w > 0 && e.x < canvas.width && e.y + e.h > 0 && e.y < canvas.height) {
        e.wasVisible = true;
        e.offscreenFrames = 0;
    } else if (e.wasVisible) {
        e.offscreenFrames++;
        if (e.offscreenFrames > 24) e.hasRetreated = true;
    }

    // キャラ固有のアニメーション制御
    switch (e.id) {
        case 1:
            if (stage === 2 && e.role === 'zako') {
                // ステージ2：螺旋＋狙い撃ちの短間隔連射。
                if (e.animTimer % 8 === 0) e.frame = (e.frame % 3) + 1;
                if (e.x <= e.targetX && e.animTimer % 12 === 0) {
                    e.animState = 'ATTACK';
                    e.frame = 6;
                    spawnEnemyBullets(e);
                }
                break;
            }
            if (e.animState === 'MOVE') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % 3) + 1;
                    if (Math.random() < (e.role === 'boss' ? 0.18 : (e.role === 'midboss' ? 0.14 : 0.07)) && e.x <= e.targetX) {
                        e.animState = 'ATTACK';
                        e.frame = 6;
                        spawnEnemyBullets(e);
                        e.attackDone = true;
                    }
                }
            } else if (e.animState === 'ATTACK') {
                if (e.animTimer > (e.role === 'boss' ? 28 : (e.role === 'midboss' ? 24 : 16))) {
                    e.frame = 1;
                    e.animState = e.retreatAfterAttack ? 'RETREAT' : 'MOVE';
                }
            }
            break;

        case 2:
            if (e.animTimer % 8 === 0) e.frame = (e.frame % e.totalFrames) + 1;
            if (e.animTimer % (e.role === 'boss' ? 38 : (e.role === 'midboss' ? 48 : 78)) === 0 && e.x <= e.targetX) spawnEnemyBullets(e);
            break;

        case 3:
            if (stage === 2 && e.role === 'zako') {
                // ステージ2：螺旋＋扇の連射。
                if (e.animTimer % 8 === 0) e.frame = (e.frame % 4) + 1;
                if (e.x <= e.targetX && e.animTimer % 14 === 0) {
                    e.animState = 'ATTACK';
                    e.frame = 10;
                    spawnEnemyBullets(e);
                }
                break;
            }
            // オトクガエル：待機モーションは1〜4フレーム。
            // 攻撃開始後は5→6→7→8→9→10と進み、10フレーム目で弾幕を発射。
            // 発射中は10フレーム目を維持し、終了後に10→9→8→7と逆再生してから1フレームへ戻る。
            if (e.animState === 'MOVE') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % 4) + 1;
                    const attackChance = e.role === 'boss' ? 0.055 : (e.role === 'midboss' ? 0.045 : 0.012);
                    if (Math.random() < attackChance && e.x <= e.targetX) {
                        e.animState = 'ATTACK';
                        e.frame = 5;
                        e.attackDone = false;
                        e.attackHoldTimer = 0;
                        e.animTimer = 0;
                    }
                }
            } else if (e.animState === 'ATTACK') {
                if (e.frame < 10 && e.animTimer % 6 === 0) {
                    e.frame++;
                    if (e.frame === 10) {
                        spawnEnemyBullets(e);
                        e.attackDone = true;
                        e.attackHoldTimer = 0;
                    }
                }

                // 弾幕発射中は最後のフレームを維持。
                if (e.frame === 10 && e.attackDone) {
                    e.attackHoldTimer++;
                    if (e.attackHoldTimer >= 30) {
                        e.animState = 'REVERSE';
                        e.animTimer = 0;
                    }
                }
            } else if (e.animState === 'REVERSE') {
                if (e.animTimer % 6 === 0) {
                    if (e.frame > 7) {
                        e.frame--;
                    } else {
                        e.frame = 1;
                        e.animState = 'MOVE';
                        e.animTimer = 0;
                    }
                }
            }
            break;

        case 4:
            // カモノマンナカ：弓を引く → 矢を放つ瞬間（9コマ目）に弾幕を発射。
            if (e.animState === 'MOVE') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % 5) + 1;
                    const attackInterval = e.role === 'midboss' ? 12 : (e.role === 'boss' ? 20 : 24);
                    if (e.x <= e.targetX && e.animTimer % attackInterval === 0) {
                        e.animState = 'ATTACK';
                        e.frame = 6;
                        e.attackDone = false;
                        e.attackHoldTimer = 0;
                        e.animTimer = 0;
                    }
                }
            } else if (e.animState === 'ATTACK') {
                if (e.frame < 9 && e.animTimer % 6 === 0) {
                    e.frame++;
                }
                if (e.frame === 9 && !e.attackDone) {
                    spawnEnemyBullets(e);
                    e.attackDone = true;
                    e.attackHoldTimer = 0;
                }
                if (e.frame === 9 && e.attackDone) {
                    e.attackHoldTimer++;
                    if (e.attackHoldTimer >= (e.role === 'midboss' ? 18 : (e.role === 'boss' ? 24 : 12))) {
                        e.animState = 'MOVE';
                        e.frame = 1;
                        e.animTimer = 0;
                    }
                }
            }
            break;

        case 5:
            if (stage === 2 && e.role === 'zako') {
                // ステージ2：リング＋狙い撃ちを一定間隔で連射。
                if (e.animTimer % 8 === 0) e.frame = (e.frame % e.totalFrames) + 1;
                if (e.x <= e.targetX && e.animTimer % 16 === 0) spawnEnemyBullets(e);
                break;
            }
            if (e.animTimer % 8 === 0) {
                e.frame = (e.frame % e.totalFrames) + 1;
                if (e.frame === 5 && e.x <= e.targetX) spawnEnemyBullets(e);
            }
            break;

        case 6:
            if (stage === 3 && (e.role === 'boss' || e.role === 'midboss')) {
                // ステージ3ボス専用：途切れなく高密度弾幕を展開（発狂時はさらに加速）
                const isEnraged6 = e.hp <= e.maxHp * 0.5;
                // 発狂時: 12 → 18（0.30秒）、通常時: 16 → 24（0.40秒）に変更
                const fireInterval6 = isEnraged6 ? 18 : 24;
                if (e.animTimer % 6 === 0) {
                    e.frame = e.animState === 'ATTACK' ? ((e.frame === 8) ? 7 : 8) : ((e.frame % 5) + 1);
                }
                if (e.x <= e.targetX && e.animTimer % fireInterval6 === 0) {
                    e.animState = 'ATTACK';
                    e.frame = 8;
                    spawnEnemyBullets(e);
                }
                break;
            }
            if (e.animState === 'MOVE') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % 5) + 1;
                    if (Math.random() < (e.role === 'boss' ? 0.18 : (e.role === 'midboss' ? 0.14 : 0.07)) && e.x <= e.targetX) {
                        e.animState = 'ATTACK';
                        e.frame = 6;
                    }
                }
            } else if (e.animState === 'ATTACK') {
                if (e.animTimer % 6 === 0) {
                    e.frame++;
                    if (e.frame === 8) spawnEnemyBullets(e);
                    if (e.frame > 8) {
                        e.frame = 1;
                        e.animState = 'MOVE';
                    }
                }
            }
            break;

        case 7:
            if (e.animState === 'MOVE') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % 5) + 1;
                    if (Math.random() < (e.role === 'boss' ? 0.18 : (e.role === 'midboss' ? 0.14 : 0.07)) && e.x <= e.targetX) {
                        e.animState = 'ATTACK';
                        e.frame = 9;
                        spawnEnemyBullets(e);
                    }
                }
            } else if (e.animState === 'ATTACK') {
                if (e.animTimer > (e.role === 'boss' ? 28 : (e.role === 'midboss' ? 24 : 16))) {
                    e.frame = 1;
                    e.animState = 'MOVE';
                }
            }
            break;

        case 8:
            if (e.animState === 'MOVE') {
                if (e.animTimer % 48 === 0) {
                    e.frame = (e.frame % 4) + 1;
                }
                // ボスの確率を 0.42 → 0.30 にダウン（中ボスをそのままにする場合は 0.35 を維持）
                const chance8 = e.role === 'boss' ? 0.30 : (e.role === 'midboss' ? 0.35 : 0.07);
                // 判定間隔を 10 → 12 フレームごとに変更（12 ÷ 0.30 = 平均40フレーム ≒ 0.67秒）
                if (e.animTimer % 12 === 0 && Math.random() < chance8 && e.x <= e.targetX) {
                    e.animState = 'ATTACK';
                    e.frame = 8;
                    spawnEnemyBullets(e);
                }
            } else if (e.animState === 'ATTACK') {
                if (e.animTimer > (e.role === 'boss' ? 24 : (e.role === 'midboss' ? 20 : 16))) {
                    e.frame = 1;
                    e.animState = 'MOVE';
                }
            }
            break;

        case 9:
            if (stage === 3 && (e.role === 'midboss' || e.role === 'boss')) {
                // ステージ3中ボス専用：連続的に弾幕を放ち続け、ステージ2以上の圧力を出す
                const isEnraged9 = e.hp <= e.maxHp * 0.5;
                const fireInterval9 = isEnraged9 ? 11 : 15;
                if (e.animTimer % 6 === 0) {
                    e.frame = (e.frame % e.totalFrames) + 1;
                }
                if (e.x <= e.targetX && e.animTimer % fireInterval9 === 0) {
                    e.frame = 5;
                    spawnEnemyBullets(e);
                }
                break;
            }
            if (stage === 1 && e.role === 'zako') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % e.totalFrames) + 1;
                }
                // ★変更：個体ごとのズレ（attackPhaseOffset）を加えてタイミングをバラけさせる
                if (e.x <= e.targetX && (e.animTimer + (e.attackPhaseOffset || 0)) % 120 === 0) {
                    spawnEnemyBullets(e);
                }
            } else if (e.animTimer % 8 === 0) {
                e.frame = (e.frame % e.totalFrames) + 1;
                if (e.frame === 5 && e.x <= e.targetX) {
                    spawnEnemyBullets(e);
                    if (e.retreatAfterAttack) e.animState = 'RETREAT';
                }
            }
            break;

        case 10:
            if (e.animState === 'MOVE') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % 6) + 1;
                    if (Math.random() < (e.role === 'boss' ? 0.18 : (e.role === 'midboss' ? 0.14 : 0.07)) && e.x <= e.targetX) {
                        e.animState = 'ATTACK';
                        e.frame = 9;
                        spawnEnemyBullets(e);
                    }
                }
            } else if (e.animState === 'ATTACK') {
                if (e.animTimer > (e.role === 'boss' ? 28 : (e.role === 'midboss' ? 24 : 16))) {
                    e.frame = 1;
                    e.animState = e.retreatAfterAttack ? 'RETREAT' : 'MOVE';
                }
            }
            break;

        case 11:
            // ワカッタTV (1〜3コマ：待機、5コマ目：攻撃)
            if (e.animState === 'MOVE') {
                if (e.animTimer % 8 === 0) {
                    e.frame = (e.frame % 3) + 1; // 1〜3コマ目をループ
                    if (Math.random() < (e.role === 'boss' ? 0.18 : (e.role === 'midboss' ? 0.14 : 0.07)) && e.x <= e.targetX) {
                        e.animState = 'ATTACK';
                        e.frame = 5; // 5コマ目で攻撃
                        spawnEnemyBullets(e);
                    }
                }
            } else if (e.animState === 'ATTACK') {
                if (e.animTimer > (e.role === 'boss' ? 28 : (e.role === 'midboss' ? 24 : 16))) {
                    e.frame = 1;
                    e.animState = e.retreatAfterAttack ? 'RETREAT' : 'MOVE';
                }
            }
            break;
    }
}
