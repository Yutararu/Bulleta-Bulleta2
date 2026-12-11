/**
 * 弾幕: 敵ごとの弾幕パターン生成
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === 弾幕生成処理 ===
function spawnEnemyBullets(enemy) {
    const ATTACK_PROFILE = {
        1:  { row: 1, type: 'target', speed: 1.9 },
        2:  { row: 2, type: 'ring',   speed: 1.45 },
        3:  { row: 3, type: 'fan',    speed: 2.15 },
        4:  { row: 4, type: 'line',   speed: 2.8 },
        5:  { row: 5, type: 'target', speed: 2.1 },
        6:  { row: 1, type: 'spiral', speed: 2.7 },
        7:  { row: 2, type: 'fan',    speed: 2.0 },
        8:  { row: 3, type: 'ring',   speed: 2.1 },
        9:  { row: 4, type: 'target', speed: 2.0 },
        10: { row: 5, type: 'spiral', speed: 2.4 },
        11: { row: 1, type: 'line',   speed: 3.0 }
    };

    const profile = { ...(ATTACK_PROFILE[enemy.id] || ATTACK_PROFILE[1]) };

let diffCountMult = 1.0;
    const isLeaderBar = stage === 1 && enemy.id === 9;
    const ZAKO_ATTACK_COOLDOWN = 90; // 約1.5秒。リードバーだけは例外。
    if (enemy.role === 'zako' && !isLeaderBar && enemy.attackCooldown > 0) return;

    if (enemy.role === 'midboss') profile.speed *= 1.35 * (enemy.midbossStage === 3 ? 1.12 : (enemy.midbossStage === 2 ? 1.0 : 1.0)) * ((enemy.midbossStage === 2 || enemy.midbossStage === 3) ? 1.08 : 1.0) * 1.15;
    if (enemy.role === 'boss') profile.speed *= 1.55 * (enemy.bossStage === 3 ? 1.18 : (enemy.bossStage === 2 ? 1.04 : 1.0)) * ((enemy.bossStage === 2 || enemy.bossStage === 3) ? 1.08 : 1.0) * 1.18;
    const stg = stage;
    const ex = enemy.x + enemy.w / 2;
    const ey = enemy.y + enemy.h / 2;
    const px = getPlayerHitboxCenterX();
    const py = getPlayerHitboxCenterY();

    let targetAngle = Math.atan2(py - ey, px - ex);

    // 雑魚の弾幕は短く、間隔を空ける。中ボス・ボスは連続的に圧をかける。
    const attackScale = enemy.role === 'boss' ? 1.0 : (enemy.role === 'midboss' ? 0.9 : 0.62);

    const TARGET_BULLETS = [2, 6, 10];               
    const RING_BULLETS   = [1, 5, 9, 3, 7, 11];       
    const LINE_BULLETS   = [4, 8, 12];                
    const FAN_BULLETS    = [1, 5, 9];                 
    const DROPDOWN_BULLETS = [3, 7, 11, 15, 19];      

    function getRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    function fireTargeting(speed = 3) {
        let f = (profile.row - 1) * 4 + 1;
        enemyBullets.push({ x: ex, y: ey, vx: Math.cos(targetAngle) * speed, vy: Math.sin(targetAngle) * speed, frame: f });
    }

    function fireRing(count = 8, speed = 2.5) {
        count = Math.max(3, Math.round(count * diffCountMult)); // 難易度による弾数補正
        let f = (profile.row - 1) * 4 + 2;
        for (let i = 0; i < count; i++) {
            let a = (Math.PI * 2 / count) * i;
            enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, frame: f });
        }
    }

    function fireLine(speed = 4.5) {
        let f = (profile.row - 1) * 4 + 4;
        enemyBullets.push({ x: ex, y: ey, vx: Math.cos(targetAngle) * speed, vy: Math.sin(targetAngle) * speed, frame: f });
    }

    function fireFan(count = 5, spread = 0.5, speed = 3.5) {
        count = Math.max(2, Math.round(count * diffCountMult)); // 難易度による弾数補正
        let f = (profile.row - 1) * 4 + 1;
        for (let i = 0; i < count; i++) {
            let a = targetAngle - (spread / 2) + (spread / Math.max(1, count - 1)) * i;
            enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, frame: f });
        }
    }

    function fireSpiral(speed = 4) {
        let f = (profile.row - 1) * 4 + 1;
        let baseA = frameCount * 0.2;
        const count = enemy.role === 'boss' ? 6 : (enemy.role === 'midboss' ? 5 : 2);
        for (let i = 0; i < count; i++) {
            let a = baseA + (Math.PI / 2) * i;
            enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, frame: f });
        }
    }

    function fireParticle(speed = 4.5) {
        let f = (profile.row - 1) * 4 + 3;
        let a = targetAngle + (Math.random() - 0.5) * 0.8;
        let s = speed * (0.8 + Math.random() * 0.4);
        enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * s, vy: Math.sin(a) * s, frame: f });
    }

    // 新しい通常敵用弾幕。すべて敵の中心(ex, ey)から発射する。
    function fireWaveFan(count = 9, spread = 1.0, speed = profile.speed) {
        const baseFrame = (profile.row - 1) * 4;
        for (let i = 0; i < count; i++) {
            const t = count <= 1 ? 0 : i / (count - 1);
            const a = targetAngle - spread / 2 + spread * t;
            const speedScale = 0.78 + Math.sin(t * Math.PI) * 0.42;
            enemyBullets.push({
                x: ex, y: ey,
                vx: Math.cos(a) * speed * speedScale,
                vy: Math.sin(a) * speed * speedScale,
                frame: baseFrame + (i % 4) + 1
            });
        }
    }

    function fireCrossBurst(speed = profile.speed) {
        const baseFrame = (profile.row - 1) * 4;
        for (let i = 0; i < 8; i++) {
            const a = targetAngle + (Math.PI * 2 / 8) * i;
            enemyBullets.push({
                x: ex, y: ey,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed,
                frame: baseFrame + (i % 4) + 1
            });
        }
    }

    function fireAimedBurst(count = 5, spread = 0.34, speed = profile.speed) {
        const baseFrame = (profile.row - 1) * 4;
        for (let i = 0; i < count; i++) {
            const t = count <= 1 ? 0.5 : i / (count - 1);
            const a = targetAngle - spread / 2 + spread * t;
            const speedScale = 0.88 + (i % 2) * 0.16;
            enemyBullets.push({
                x: ex, y: ey,
                vx: Math.cos(a) * speed * speedScale,
                vy: Math.sin(a) * speed * speedScale,
                frame: baseFrame + (i % 4) + 1
            });
        }
    }

    function fireDoubleSpiral(count = 5, speed = profile.speed) {
        const baseFrame = (profile.row - 1) * 4;
        for (let i = 0; i < count; i++) {
            const progress = i / Math.max(1, count - 1);
            for (let side = 0; side < 2; side++) {
                const a = targetAngle + (side === 0 ? 1 : -1) * (0.22 + progress * 0.72);
                const bulletSpeed = speed * (0.86 + progress * 0.22);
                enemyBullets.push({
                    x: ex, y: ey,
                    vx: Math.cos(a) * bulletSpeed,
                    vy: Math.sin(a) * bulletSpeed,
                    frame: baseFrame + (side === 0 ? 1 : 3)
                });
            }
        }
    }

    function fireSideSweep(count = 7, spread = 1.25, speed = profile.speed) {
        const baseFrame = (profile.row - 1) * 4;
        const sweepDirection = Math.sin(frameCount * 0.035) >= 0 ? 1 : -1;
        for (let i = 0; i < count; i++) {
            const t = count <= 1 ? 0.5 : i / (count - 1);
            const a = targetAngle + (t - 0.5) * spread * sweepDirection;
            enemyBullets.push({
                x: ex, y: ey,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed,
                frame: baseFrame + (i % 4) + 1
            });
        }
    }

    function fireDropDown() {
        let f = (profile.row - 1) * 4 + 3;
        let spawnX = Math.random() * (canvas.width - 100) + 50;
        // 画面上端から降る弾幕は使用しない。
    }

    // カモノマンナカ専用：弓を放った瞬間に、矢の弾幕を一斉発射する。
    // 4/8/12フレームを混ぜ、同じ瞬間に複数方向へ飛び出す「一撃の弾幕」にする。
    function fireKamonoBurst(speed = 3.0) {
        const arrowFrames = [4, 8, 12];
        const count = enemy.role === 'boss' ? 17 : (enemy.role === 'midboss' ? 15 : 11);
        const spread = enemy.role === 'boss' ? 0.92 : (enemy.role === 'midboss' ? 0.78 : 0.62);
        for (let i = 0; i < count; i++) {
            const t = count === 1 ? 0 : i / (count - 1);
            const a = targetAngle - spread / 2 + spread * t;
            const rowOffset = (i % 3) - 1;
            const s = speed * (1 + rowOffset * 0.06);
            enemyBullets.push({
                x: ex, y: ey,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s,
                frame: arrowFrames[i % arrowFrames.length]
            });
        }
    }

    if (enemy.id === 4 && enemy.role === 'zako') {
        fireKamonoBurst(2.85);
        return;
    }

    // ★追加：ステージ1の雑魚 enemy9 専用（前方に一定時間保持してプレイヤーへ発射）
    if (stage === 1 && enemy.id === 9 && enemy.role === 'zako') {
        enemyBullets.push({
            x: enemy.x - 24, // 敵の前方（左側）に配置
            y: ey,
            vx: 0,
            vy: 0,
            imgKey: 'enemy9Bullet', // 専用画像を使用
            owner: enemy,          // 追従する親の敵
            offsetX: -24,          // 敵の左端からの距離
            offsetY: enemy.h / 2,  // 敵の高さ中央
            holdTimer: 60,         // 保持時間（60フレーム = 約1秒）
            speed: 45             // 発射後の弾速
        });
        return;
    }

    // 雑魚敵は「1回の攻撃＝10発」で固定。
    // ステージ2は螺旋・扇・リング・狙い撃ちを組み合わせる。
    // リードバー（ステージ1）の連射仕様はそのまま維持する。
    if (enemy.role === 'zako' && !(stage === 1 && enemy.id === 9)) {
        if (stage === 2) {
            // ステージ2雑魚は現在の30%程度まで密度を落とし、1回3発に調整。
            // 攻撃の性格は残しつつ、前に出た弾幕を減らして避けやすくする。
            if (enemy.id === 1) {
                // 螺旋2 + 追尾1 = 3発
                const spiralCount = 2;
                for (let i = 0; i < spiralCount; i++) {
                    const a = frameCount * 0.16 + (Math.PI * 2 / spiralCount) * i;
                    enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * profile.speed, vy: Math.sin(a) * profile.speed, frame: (profile.row - 1) * 4 + 1 });
                }
                const a = targetAngle;
                enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * profile.speed * 1.08, vy: Math.sin(a) * profile.speed * 1.08, frame: (profile.row - 1) * 4 + 1 });
            } else if (enemy.id === 3) {
                // 扇2 + 螺旋1 = 3発
                fireFan(2, 0.92, profile.speed);
                const a = frameCount * 0.12 + 0.15;
                enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * profile.speed * 0.88, vy: Math.sin(a) * profile.speed * 0.88, frame: (profile.row - 1) * 4 + 1 });
            } else if (enemy.id === 5) {
                // リング2 + 追尾1 = 3発
                fireRing(2, profile.speed * 0.86);
                const a = targetAngle;
                enemyBullets.push({ x: ex, y: ey, vx: Math.cos(a) * profile.speed * 1.05, vy: Math.sin(a) * profile.speed * 1.05, frame: (profile.row - 1) * 4 + 1 });
            } else if (enemy.id === 2) {
                // 速度差のある狙い撃ち3発
                fireAimedBurst(3, 0.38, profile.speed);
            } else if (enemy.id === 6) {
                // 回転角度をずらした扇3発
                fireFan(3, 0.82, profile.speed * 1.05);
            } else if (enemy.id === 7) {
                // 左右に振れる扇3発
                fireSideSweep(3, 0.95, profile.speed);
            } else if (enemy.id === 8) {
                // 速度差のある波状弾3発
                fireWaveFan(3, 1.0, profile.speed);
            } else if (enemy.id === 10) {
                // 広がりを抑えた集中弾3発
                fireAimedBurst(3, 0.22, profile.speed * 1.12);
            } else if (enemy.id === 11) {
                // 広角に展開する3方向弾
                fireFan(3, 1.35, profile.speed * 0.92);
            } else {
                // その他のステージ2雑魚：広めの扇3発
                fireFan(3, 1.15, profile.speed);
            }
            enemy.attackCooldown = ZAKO_ATTACK_COOLDOWN;
            return;
        }

        // ステージ1・3の通常雑魚は、敵ごとに異なる弾幕を使用する。
        // どの弾幕も敵の位置から発射し、画面上端から出現する弾は使わない。
        if (enemy.id === 1) {
            // 速度に強弱をつけた波状扇弾
            fireWaveFan(9, 1.05, profile.speed);
        } else if (enemy.id === 2) {
            // 8方向へ広がる十字・斜め混合弾
            fireCrossBurst(profile.speed * 0.92);
        } else if (enemy.id === 3) {
            // 左右に広がる広角扇弾
            fireSideSweep(9, 1.35, profile.speed);
        } else if (enemy.id === 5) {
            // プレイヤーを狙う速度差付きの集中弾
            fireAimedBurst(7, 0.42, profile.speed * 1.08);
        } else if (enemy.id === 6) {
            // 回転しながら広がる螺旋弾
            const count = 10;
            for (let i = 0; i < count; i++) {
                const a = frameCount * 0.14 + (Math.PI * 2 / count) * i;
                enemyBullets.push({
                    x: ex, y: ey,
                    vx: Math.cos(a) * profile.speed,
                    vy: Math.sin(a) * profile.speed,
                    frame: (profile.row - 1) * 4 + (i % 4) + 1
                });
            }
        } else if (enemy.id === 7) {
            // 2本の軌道が交差する二重扇弾
            fireDoubleSpiral(5, profile.speed);
        } else if (enemy.id === 8) {
            // 広がりの大きい波状扇弾
            fireWaveFan(10, 1.45, profile.speed * 0.9);
        } else if (enemy.id === 10) {
            // 角度をずらした二重螺旋弾
            fireDoubleSpiral(6, profile.speed * 0.92);
        } else if (enemy.id === 11) {
            // 素早く狙いをつける集中弾
            fireAimedBurst(8, 0.58, profile.speed * 1.12);
        } else if (profile.type === 'ring') {
            fireRing(10, profile.speed);
        } else if (profile.type === 'fan') {
            fireFan(10, 1.05, profile.speed);
        } else if (profile.type === 'spiral') {
            fireDoubleSpiral(5, profile.speed);
        } else {
            fireFan(10, 0.72, profile.speed);
        }
        enemy.attackCooldown = ZAKO_ATTACK_COOLDOWN;
        return;
    }

    // 中ボス専用：ステージ1・2・3でそれぞれ完全に異なる専用弾幕セットを展開
    if (enemy.role === 'midboss') {
        const fTarget   = (profile.row - 1) * 4 + 1;
        const fRing     = (profile.row - 1) * 4 + 2;
        const fParticle = (profile.row - 1) * 4 + 3;
        const fLine     = (profile.row - 1) * 4 + 4;

        const isEnraged = enemy.hp <= enemy.maxHp * 0.5;
        const stgLevel = enemy.midbossStage || stage || 1;
        const speedMult = isEnraged ? 1.14 : 1.0;

        const addBullet = (a, speed, frame = fParticle) => {
            enemyBullets.push({
                x: ex,
                y: ey,
                vx: Math.cos(a) * speed * speedMult,
                vy: Math.sin(a) * speed * speedMult,
                frame
            });
        };

        // --- ステージ1 中ボス専用弾幕（通常10種＋発狂3種＝13種） ---
        if (stgLevel === 1) {
            const phaseCount = isEnraged ? 13 : 10;
            const phaseInterval = isEnraged ? 11 : 14;
            const phase = Math.floor(frameCount / phaseInterval) % phaseCount;
            const countBonus = isEnraged ? 2 : 0;

            if (phase === 0) {
                for (let i = -1; i <= 1; i++) addBullet(targetAngle + i * 0.08, 3.6, fTarget);
                const fanCount = 7 + countBonus;
                for (let i = 0; i < fanCount; i++) {
                    addBullet(targetAngle - 0.65 + (1.3 / Math.max(1, fanCount - 1)) * i, 2.8, fLine);
                }
            } else if (phase === 1) {
                const ringCount = 10 + countBonus;
                for (let i = 0; i < ringCount; i++) {
                    const baseA = (Math.PI * 2 / ringCount) * i;
                    addBullet(baseA + frameCount * 0.03, 2.5, fRing);
                    addBullet(baseA - frameCount * 0.03, 3.1, fParticle);
                }
                addBullet(targetAngle, 4.3, fTarget);
            } else if (phase === 2) {
                const burst = 5 + Math.floor(countBonus / 2);
                for (let k = 0; k < burst; k++) {
                    for (let side = -1; side <= 1; side += 2) {
                        addBullet(targetAngle + side * 0.14, 2.7 + k * 0.38, fLine);
                    }
                }
            } else if (phase === 3) {
                const arms = 6 + Math.floor(countBonus / 2);
                for (let i = 0; i < arms; i++) {
                    const a = frameCount * 0.15 + (Math.PI * 2 / arms) * i;
                    addBullet(a, 2.9, fParticle);
                    addBullet(-a, 2.4, fRing);
                }
                for (let i = -1; i <= 1; i++) addBullet(targetAngle + i * 0.16, 3.5, fTarget);
            } else if (phase === 4) {
                const petals = 6;
                const perPetal = 3 + Math.floor(countBonus / 2);
                for (let p = 0; p < petals; p++) {
                    const centerA = frameCount * 0.025 + (Math.PI * 2 / petals) * p;
                    for (let j = 0; j < perPetal; j++) {
                        addBullet(centerA + (j - (perPetal - 1) / 2) * 0.07, 2.6 + j * 0.25, fRing);
                    }
                }
            } else if (phase === 5) {
                const sideCount = 5 + Math.floor(countBonus / 2);
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 0; i < sideCount; i++) {
                        addBullet(targetAngle + side * (0.18 + i * 0.11), 3.0 + i * 0.15, fLine);
                    }
                }
            } else if (phase === 6) {
                const count = 12 + countBonus;
                for (let i = 0; i < count; i++) addBullet((Math.PI * 2 / count) * i - frameCount * 0.04, 2.6, fRing);
                for (let i = -2; i <= 2; i++) addBullet(targetAngle + i * 0.11, 3.8, fTarget);
            } else if (phase === 7) {
                const sweep = Math.sin(frameCount * 0.08) * 0.55;
                const rays = 7 + countBonus;
                for (let i = 0; i < rays; i++) addBullet(targetAngle + sweep - 0.5 + (1.0 / Math.max(1, rays - 1)) * i, 3.3, fLine);
            } else if (phase === 8) {
                for (let arm = 0; arm < 4; arm++) {
                    const baseA = frameCount * 0.06 + (Math.PI / 2) * arm;
                    for (let s = 0; s < 3 + Math.floor(countBonus / 2); s++) addBullet(baseA, 2.4 + s * 0.45, fLine);
                }
                for (let i = 0; i < 8; i++) addBullet((Math.PI * 2 / 8) * i, 2.2, fParticle);
            } else if (phase === 9) {
                const count = 14 + countBonus;
                for (let i = 0; i < count; i++) addBullet((Math.PI * 2 / count) * i + frameCount * 0.05, 3.1, i % 2 === 0 ? fRing : fParticle);
                for (let i = -2; i <= 2; i++) addBullet(targetAngle + i * 0.09, 4.1, fTarget);
            } else if (phase === 10) {
                for (let side = -1; side <= 1; side += 2) {
                    for (let k = 0; k < 5; k++) addBullet(targetAngle + side * (0.06 + k * 0.05), 3.4 + k * 0.35, fTarget);
                }
                for (let i = 0; i < 10; i++) addBullet((Math.PI * 2 / 10) * i + frameCount * 0.04, 2.5, fRing);
            } else if (phase === 11) {
                for (let arm = 0; arm < 6; arm++) {
                    const a = -frameCount * 0.07 + (Math.PI * 2 / 6) * arm;
                    for (let s = 0; s < 4; s++) addBullet(a, 2.5 + s * 0.42, fLine);
                }
            } else {
                const petals = 8;
                for (let p = 0; p < petals; p++) {
                    const centerA = frameCount * 0.04 + (Math.PI * 2 / petals) * p;
                    addBullet(centerA - 0.05, 2.9, fRing);
                    addBullet(centerA, 3.3, fParticle);
                    addBullet(centerA + 0.05, 2.9, fRing);
                }
                for (let i = -3; i <= 3; i++) addBullet(targetAngle + i * 0.08, 4.2, fTarget);
            }
            return;
        }

        // --- ステージ2 中ボス専用弾幕（幾何学・旋回・波状：通常10種＋発狂3種＝13種） ---
        if (stgLevel === 2) {
            const phaseCount = isEnraged ? 13 : 10;
            const phaseInterval = isEnraged ? 10 : 13;
            const phase = Math.floor(frameCount / phaseInterval) % phaseCount;

            if (phase === 0) {
                // 菱形（ダイヤモンド）形状バースト＋中央狙撃
                for (let side = -1; side <= 1; side += 2) {
                    for (let k = 0; k < 5; k++) {
                        addBullet(targetAngle + side * (k * 0.11), 3.9 - k * 0.25, fTarget);
                    }
                }
            } else if (phase === 1) {
                // サイン波（うねる帯状弾幕）
                const wave = Math.sin(frameCount * 0.14) * 0.42;
                for (let i = -4; i <= 4; i++) {
                    addBullet(targetAngle + wave + i * 0.09, 3.2 + Math.abs(i) * 0.12, fLine);
                }
            } else if (phase === 2) {
                // 3重螺旋（トリプル・ヘリックス）
                for (let arm = 0; arm < 3; arm++) {
                    const a = frameCount * 0.18 + (Math.PI * 2 / 3) * arm;
                    addBullet(a, 2.8, fRing);
                    addBullet(a + 0.15, 3.4, fParticle);
                }
                addBullet(targetAngle, 4.4, fTarget);
            } else if (phase === 3) {
                // 八角形（オクタゴン）幾何学リング＋4WAY狙撃
                for (let corner = 0; corner < 8; corner++) {
                    const baseA = frameCount * 0.03 + (Math.PI / 4) * corner;
                    addBullet(baseA, 3.3, fLine);
                    addBullet(baseA + Math.PI / 8, 2.7, fRing);
                }
                for (let i = -1; i <= 2; i++) addBullet(targetAngle + (i - 0.5) * 0.12, 3.9, fTarget);
            } else if (phase === 4) {
                // 左右交互スナイプ・ラダー（階段状弾幕）
                const dir = (Math.floor(frameCount / 6) % 2 === 0) ? 1 : -1;
                for (let i = 0; i < 6; i++) {
                    addBullet(targetAngle + dir * (0.08 + i * 0.13), 2.9 + i * 0.22, fParticle);
                }
            } else if (phase === 5) {
                // 6方向回転レーザー＋内側逆回転リング
                for (let arm = 0; arm < 6; arm++) {
                    const a = frameCount * 0.06 + (Math.PI / 3) * arm;
                    for (let s = 0; s < 3; s++) addBullet(a, 2.5 + s * 0.45, fLine);
                }
                for (let i = 0; i < 10; i++) addBullet(-frameCount * 0.05 + (Math.PI * 2 / 10) * i, 2.4, fRing);
            } else if (phase === 6) {
                // ダブルV字ピンサー（外側から内側に絞る弾幕）
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 0; i < 6; i++) {
                        addBullet(targetAngle + side * (0.65 - i * 0.09), 2.8 + i * 0.24, fLine);
                    }
                }
            } else if (phase === 7) {
                // 高速リング＋速度差5WAY狙い撃ち
                for (let i = 0; i < 14; i++) addBullet((Math.PI * 2 / 14) * i + frameCount * 0.04, 2.8, fRing);
                for (let k = 0; k < 3; k++) {
                    for (let i = -2; i <= 2; i++) addBullet(targetAngle + i * 0.12, 3.2 + k * 0.45, fTarget);
                }
            } else if (phase === 8) {
                // 蝶々展開（バタフライ・ウィング）
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 1; i <= 5; i++) {
                        addBullet(targetAngle + side * (0.2 + i * 0.14), 3.6 - i * 0.18, fParticle);
                        addBullet(targetAngle + Math.PI + side * (0.2 + i * 0.14), 2.8, fRing);
                    }
                }
            } else if (phase === 9) {
                // 幾何学スターバースト＋6WAY超狙撃
                for (let i = 0; i < 16; i++) {
                    const spd = (i % 2 === 0) ? 3.5 : 2.5;
                    addBullet((Math.PI * 2 / 16) * i - frameCount * 0.04, spd, i % 2 === 0 ? fLine : fRing);
                }
                for (let i = -2; i <= 3; i++) addBullet(targetAngle + (i - 0.5) * 0.1, 4.2, fTarget);
            } else if (phase === 10) {
                // 発狂限定11：高速二重スパイラル＋自機狙い連射
                for (let i = 0; i < 8; i++) {
                    const a = frameCount * 0.22 + (Math.PI * 2 / 8) * i;
                    addBullet(a, 3.5, fParticle);
                    addBullet(-a, 3.0, fRing);
                }
                for (let i = -2; i <= 2; i++) addBullet(targetAngle + i * 0.08, 4.5, fTarget);
            } else if (phase === 11) {
                // 発狂限定12：8方向回転ブレード
                for (let arm = 0; arm < 8; arm++) {
                    const a = -frameCount * 0.08 + (Math.PI / 4) * arm;
                    for (let s = 0; s < 4; s++) addBullet(a, 2.6 + s * 0.45, fLine);
                }
            } else {
                // 発狂限定13：ダイヤモンド嵐＋7WAY集中砲火
                for (let i = 0; i < 18; i++) addBullet((Math.PI * 2 / 18) * i + frameCount * 0.06, 3.4, fRing);
                for (let i = -3; i <= 3; i++) addBullet(targetAngle + i * 0.07, 4.6, fTarget);
            }
            return;
        }

        // --- ステージ3 中ボス専用弾幕（超密度・変則・高速：通常10種＋発狂3種＝13種） ---
        const phaseCount = isEnraged ? 13 : 10;
        const phaseInterval = isEnraged ? 24 : 32;
        const phase = Math.floor(frameCount / phaseInterval) % phaseCount;
        const leadAngle = targetAngle + Math.atan2(player.vy * 14, Math.max(120, Math.hypot(px - ex, py - ey)));

        if (phase === 0) {
            // 1. 高速7WAY×3段スナイプ＋背面20発リング
            for (let k = 0; k < 3; k++) {
                for (let i = -3; i <= 3; i++) addBullet(targetAngle + i * 0.085, 4.3 + k * 0.65, fTarget);
            }
            for (let i = 0; i < 20; i++) addBullet((Math.PI * 2 / 20) * i + frameCount * 0.05, 3.3, fRing);
        } else if (phase === 1) {
            // 2. 6重交差スパイラル＋偏差3WAY狙撃
            for (let arm = 0; arm < 6; arm++) {
                const a = frameCount * 0.22 + (Math.PI / 3) * arm;
                addBullet(a, 4.1, fParticle);
                addBullet(-a + 0.18, 3.5, fRing);
            }
            for (let i = -1; i <= 1; i++) addBullet(leadAngle + i * 0.11, 5.0, fTarget);
        } else if (phase === 2) {
            // 3. 28発二重速度星型バースト＋中央レーザー
            for (let i = 0; i < 28; i++) {
                const spd = (i % 2 === 0) ? 4.5 : 3.2;
                addBullet((Math.PI * 2 / 28) * i + frameCount * 0.04, spd, i % 2 === 0 ? fLine : fParticle);
            }
            for (let k = 0; k < 4; k++) addBullet(targetAngle, 4.2 + k * 0.45, fTarget);
        } else if (phase === 3) {
            // 4. 交差ダブルスウィープレーザー（左右から挟む高速振り子）
            const sweep = Math.sin(frameCount * 0.13) * 0.72;
            for (let i = -6; i <= 6; i++) {
                addBullet(targetAngle + sweep + i * 0.075, 4.4, fLine);
                addBullet(targetAngle - sweep + i * 0.075, 3.7, fParticle);
            }
        } else if (phase === 4) {
            // 5. 10方向回転カッター（5連弾）＋5WAY超狙撃
            for (let arm = 0; arm < 10; arm++) {
                const a = frameCount * 0.08 + (Math.PI * 2 / 10) * arm;
                for (let s = 0; s < 5; s++) addBullet(a, 3.1 + s * 0.48, fLine);
            }
            for (let i = -2; i <= 2; i++) addBullet(leadAngle + i * 0.09, 5.2, fTarget);
        } else if (phase === 5) {
            // 6. 収束クロスウェーブ＋9WAY扇弾
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < 9; i++) {
                    addBullet(targetAngle + side * (0.12 + i * 0.085), 3.8 + i * 0.18, fParticle);
                }
            }
            for (let i = -4; i <= 4; i++) addBullet(targetAngle + i * 0.1, 4.7, fTarget);
        } else if (phase === 6) {
            // 7. 逆回転トリプルリング（36発）
            for (let i = 0; i < 18; i++) {
                const base = (Math.PI * 2 / 18) * i;
                addBullet(base + frameCount * 0.06, 4.2, fRing);
                addBullet(base - frameCount * 0.06, 3.3, fParticle);
            }
            for (let i = -1; i <= 1; i++) addBullet(targetAngle + i * 0.08, 4.9, fTarget);
        } else if (phase === 7) {
            // 8. 槍衾（スピア・バラージ：11列×4段高速弾幕）
            for (let i = -5; i <= 5; i++) {
                for (let k = 0; k < 4; k++) {
                    addBullet(targetAngle + i * 0.11, 3.5 + k * 0.46, fLine);
                }
            }
        } else if (phase === 8) {
            // 9. 12弁フラワーバースト＋偏差5WAY
            const petals = 12;
            for (let p = 0; p < petals; p++) {
                const centerA = -frameCount * 0.045 + (Math.PI * 2 / petals) * p;
                addBullet(centerA - 0.05, 3.5, fRing);
                addBullet(centerA, 4.2, fParticle);
                addBullet(centerA + 0.05, 3.5, fRing);
            }
            for (let i = -2; i <= 2; i++) addBullet(leadAngle + i * 0.08, 5.1, fTarget);
        } else if (phase === 9) {
            // 10. 全方位30発総攻撃＋9WAY超高速狙撃
            for (let i = 0; i < 30; i++) addBullet((Math.PI * 2 / 30) * i + frameCount * 0.06, 4.0, i % 2 === 0 ? fRing : fParticle);
            for (let i = -4; i <= 4; i++) addBullet(targetAngle + i * 0.075, 5.2, fTarget);
        } else if (phase === 10) {
            // 発狂限定11：超高速V字レーザー×2＋全方位24発リング
            for (let side = -1; side <= 1; side += 2) {
                for (let k = 0; k < 8; k++) addBullet(targetAngle + side * (0.04 + k * 0.042), 4.3 + k * 0.35, fTarget);
            }
            for (let i = 0; i < 24; i++) addBullet((Math.PI * 2 / 24) * i - frameCount * 0.06, 3.6, fRing);
        } else if (phase === 11) {
            // 発狂限定12：12方向旋回レーザー嵐＋中央狙撃
            for (let arm = 0; arm < 12; arm++) {
                const a = frameCount * 0.095 + (Math.PI * 2 / 12) * arm;
                for (let s = 0; s < 5; s++) addBullet(a, 3.2 + s * 0.48, fLine);
            }
            for (let i = -2; i <= 2; i++) addBullet(leadAngle + i * 0.07, 5.4, fTarget);
        } else {
            // 発狂限定13：最終奥義・万華鏡バースト＋11WAY総狙撃
            for (let i = 0; i < 32; i++) {
                const a = frameCount * 0.19 + (Math.PI * 2 / 32) * i;
                addBullet(a, 4.3, fParticle);
                addBullet(-a, 3.6, fRing);
            }
            for (let i = -5; i <= 5; i++) addBullet(targetAngle + i * 0.065, 5.5, fTarget);
        }
        return;
    }

    // ボス専用：ステージ1・2・3でそれぞれ完全に異なる専用弾幕セットを展開
    if (enemy.role === 'boss') {
        const isEnraged = enemy.hp <= enemy.maxHp * 0.5;
        const stgLevel = enemy.bossStage || stage || 1;
        const fTarget   = (profile.row - 1) * 4 + 1;
        const fRing     = (profile.row - 1) * 4 + 2;
        const fParticle = (profile.row - 1) * 4 + 3;
        const fLine     = (profile.row - 1) * 4 + 4;
        const bs = profile.speed * (isEnraged ? 1.15 : 1.0);

        const add = (a, speed, frame = fParticle) => enemyBullets.push({
            x: ex,
            y: ey,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            frame
        });

        // --- ステージ1 ボス専用弾幕（通常18種＋発狂4種＝22種） ---
        if (stgLevel === 1) {
            const bossPhaseCount = isEnraged ? 22 : 18;
            const phaseInterval = isEnraged ? 24 : 32;
            const effectivePhase = Math.floor(frameCount / phaseInterval) % bossPhaseCount;
            const stageScale = isEnraged ? 1.15 : 1.0;

            if (effectivePhase === 0) {
                for (let k = 0; k < 4; k++) fireTargeting(bs * (1.0 + k * 0.08));
                const n = Math.round(11 * stageScale);
                for (let i = 0; i < n; i++) add(targetAngle - 0.8 + (1.6 / (n - 1)) * i, bs, fLine);
            } else if (effectivePhase === 1) {
                for (let r = 0; r < 3; r++) fireRing(Math.round(16 * stageScale), bs * (0.72 + r * 0.09));
                for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.09, bs * 1.15, fTarget);
            } else if (effectivePhase === 2) {
                for (let n = 0; n < 3; n++) fireFan(Math.round(11 * stageScale), 1.15, bs * (0.92 + n * 0.07));
            } else if (effectivePhase === 3) {
                for (let n = 0; n < 3; n++) fireSpiral(bs * (0.76 + n * 0.08));
                const n = Math.round(10 * stageScale);
                for (let i = 0; i < n; i++) add(-frameCount * 0.13 + i * Math.PI * 2 / n, bs * 0.78, fParticle);
            } else if (effectivePhase === 4) {
                const n = Math.round(30 * stageScale);
                for (let i = 0; i < n; i++) add(Math.PI * 2 * i / n + frameCount * 0.025, bs * 0.8, fRing);
                for (let i = 0; i < 7; i++) add(targetAngle + (i - 3) * 0.13, bs * 1.18, fTarget);
            } else if (effectivePhase === 5) {
                const n = Math.round(15 * stageScale);
                for (let i = 0; i < n; i++) add(targetAngle - 0.95 + (1.9 / (n - 1)) * i, bs * 1.02, fLine);
                for (let i = 0; i < n; i++) add(targetAngle + Math.PI - 0.95 + (1.9 / (n - 1)) * i, bs * 0.88, fParticle);
            } else if (effectivePhase === 6) {
                const n = Math.round(14 * stageScale);
                for (let i = 0; i < n; i++) add(frameCount * 0.11 + i * Math.PI * 2 / n, bs * 0.84, fParticle);
                for (let i = 0; i < n; i++) add(-frameCount * 0.11 + i * Math.PI * 2 / n, bs * 0.8, fRing);
            } else if (effectivePhase === 7) {
                const n = Math.round(22 * stageScale);
                for (let i = 0; i < n; i++) add(Math.PI * 2 * i / n + frameCount * 0.03, bs * 0.9, fRing);
                for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.1, bs * 1.18, fTarget);
            } else if (effectivePhase === 8) {
                const sideN = Math.round(10 * stageScale);
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 0; i < sideN; i++) add(targetAngle + side * (0.16 + i * 0.085), bs * (0.84 + i * 0.025), fLine);
                }
                for (let i = 0; i < 10; i++) add(frameCount * 0.12 + i * Math.PI * 2 / 10, bs * 0.75, fParticle);
            } else if (effectivePhase === 9) {
                const n = Math.round(28 * stageScale);
                for (let i = 0; i < n; i++) add(Math.PI * 2 * i / n - frameCount * 0.035, bs * 0.76, fRing);
                for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.11, bs * 1.22, fTarget);
            } else if (effectivePhase === 10) {
                const n = Math.round(16 * stageScale);
                for (let i = 0; i < n; i++) add(Math.PI * 2 * i / n + frameCount * 0.05, bs * 0.94, fParticle);
                for (let i = 0; i < n; i++) add(Math.PI * 2 * i / n + Math.PI / n - frameCount * 0.05, bs * 0.74, fRing);
            } else if (effectivePhase === 11) {
                for (let row = 0; row < 3; row++) {
                    const n = Math.round(8 * stageScale);
                    for (let i = 0; i < n; i++) add(targetAngle - (0.65 - row * 0.22) + i * 0.18, bs * (0.9 + row * 0.09), fLine);
                }
            } else if (effectivePhase === 12) {
                const n = Math.round(36 * stageScale);
                for (let i = 0; i < n; i++) add(Math.PI * 2 * i / n + frameCount * 0.03, bs * 0.7, fRing);
                for (let i = 0; i < 10; i++) add(-frameCount * 0.14 + i * Math.PI * 2 / 10, bs * 0.98, fParticle);
            } else if (effectivePhase === 13) {
                for (let i = 0; i < 12; i++) {
                    const a = targetAngle - 0.55 + i * 0.1;
                    add(a, bs * 1.06, fTarget);
                    add(a + Math.PI, bs * 0.9, fLine);
                    add(a + Math.PI / 2, bs * 0.76, fParticle);
                }
            } else if (effectivePhase === 14) {
                const arms = 6;
                const segs = Math.round(4 * stageScale);
                for (let arm = 0; arm < arms; arm++) {
                    const baseA = frameCount * 0.05 + (Math.PI * 2 / arms) * arm;
                    for (let s = 0; s < segs; s++) add(baseA, bs * (0.72 + s * 0.12), fLine);
                }
                for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.08, bs * 1.2, fTarget);
            } else if (effectivePhase === 15) {
                const petals = 8;
                const width = Math.round(4 * stageScale);
                for (let p = 0; p < petals; p++) {
                    const centerA = -frameCount * 0.03 + (Math.PI * 2 / petals) * p;
                    for (let w = 0; w < width; w++) add(centerA + (w - (width - 1) / 2) * 0.06, bs * (0.78 + w * 0.07), fRing);
                }
            } else if (effectivePhase === 16) {
                const sweep = Math.cos(frameCount * 0.09) * 0.65;
                const rays = Math.round(12 * stageScale);
                for (let i = 0; i < rays; i++) add(targetAngle + sweep - 0.6 + (1.2 / (rays - 1)) * i, bs * 1.05, fLine);
                const ringN = Math.round(20 * stageScale);
                for (let i = 0; i < ringN; i++) add((Math.PI * 2 / ringN) * i + frameCount * 0.04, bs * 0.72, fParticle);
            } else if (effectivePhase === 17) {
                const n = Math.round(20 * stageScale);
                for (let i = 0; i < n; i++) add(frameCount * 0.14 + i * Math.PI * 2 / n, bs * 0.86, fParticle);
                for (let i = 0; i < n; i++) add(-frameCount * 0.14 + i * Math.PI * 2 / n, bs * 0.82, fRing);
                for (let i = -4; i <= 4; i++) add(targetAngle + i * 0.1, bs * 1.22, fTarget);
            } else if (effectivePhase === 18) {
                for (let ring = 0; ring < 3; ring++) {
                    const n = Math.round(24 * stageScale);
                    const dir = ring % 2 === 0 ? 1 : -1;
                    for (let i = 0; i < n; i++) add((Math.PI * 2 / n) * i + dir * frameCount * 0.035, bs * (0.68 + ring * 0.14), ring === 1 ? fParticle : fRing);
                }
                for (let k = 0; k < 5; k++) add(targetAngle, bs * (0.95 + k * 0.09), fTarget);
            } else if (effectivePhase === 19) {
                const arms = 8;
                for (let arm = 0; arm < arms; arm++) {
                    const baseA = -frameCount * 0.065 + (Math.PI * 2 / arms) * arm;
                    for (let s = 0; s < 5; s++) add(baseA, bs * (0.7 + s * 0.11), fLine);
                }
                for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.09, bs * 1.24, fTarget);
            } else if (effectivePhase === 20) {
                const sideN = Math.round(14 * stageScale);
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 0; i < sideN; i++) add(targetAngle + side * (0.12 + i * 0.075), bs * (0.85 + i * 0.025), fLine);
                }
                for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.05, bs * 1.28, fTarget);
            } else {
                const n = Math.round(24 * stageScale);
                for (let i = 0; i < n; i++) {
                    const a1 = frameCount * 0.16 + (Math.PI * 2 / n) * i;
                    const a2 = -frameCount * 0.16 + (Math.PI * 2 / n) * i;
                    add(a1, bs * 0.92, fParticle);
                    add(a2, bs * 0.78, fRing);
                }
                for (let i = -5; i <= 5; i++) add(targetAngle + i * 0.09, bs * 1.25, fTarget);
            }
            return;
        }

        // --- ステージ2 ボス専用弾幕（密度を抑えて避けやすくしたバランス調整版） ---
        if (stgLevel === 2) {
            const bossPhaseCount = isEnraged ? 20 : 16;
            const phaseInterval = isEnraged ? 26 : 34;
            const effectivePhase = Math.floor(frameCount / phaseInterval) % bossPhaseCount;

            if (effectivePhase === 0) {
                // 1. 六角形二重リング＋3WAY狙撃
                for (let r = 0; r < 2; r++) {
                    for (let i = 0; i < 12; i++) add((Math.PI * 2 / 12) * i + r * 0.2, bs * (0.74 + r * 0.16), fRing);
                }
                for (let i = -1; i <= 1; i++) add(targetAngle + i * 0.13, bs * 1.12, fTarget);
            } else if (effectivePhase === 1) {
                // 2. 6方向回転レーザー陣＋自機狙い2点バースト
                for (let arm = 0; arm < 6; arm++) {
                    const a = frameCount * 0.045 + (Math.PI / 3) * arm;
                    for (let s = 0; s < 3; s++) add(a, bs * (0.72 + s * 0.13), fLine);
                }
                for (let k = 0; k < 2; k++) add(targetAngle, bs * (1.0 + k * 0.12), fTarget);
            } else if (effectivePhase === 2) {
                // 3. サイン波カーテン（弾数削減＆隙間確保）
                const wave = Math.sin(frameCount * 0.10) * 0.5;
                for (let i = -4; i <= 4; i++) {
                    add(targetAngle + wave + i * 0.13, bs * (0.86 + Math.abs(i) * 0.025), fLine);
                }
            } else if (effectivePhase === 3) {
                // 4. 3重螺旋＋10発リング
                for (let arm = 0; arm < 3; arm++) {
                    const a = frameCount * 0.14 + (Math.PI * 2 / 3) * arm;
                    add(a, bs * 0.88, fParticle);
                }
                for (let i = 0; i < 10; i++) add(-frameCount * 0.04 + (Math.PI * 2 / 10) * i, bs * 0.72, fRing);
            } else if (effectivePhase === 4) {
                // 5. ダイヤモンド幾何学バースト＋5WAY狙撃
                for (let side = -1; side <= 1; side += 2) {
                    for (let k = 0; k < 4; k++) add(targetAngle + side * (k * 0.14), bs * (1.08 - k * 0.06), fTarget);
                }
                for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.16, bs * 0.92, fLine);
            } else if (effectivePhase === 5) {
                // 6. 8弁ロータス
                const petals = 8;
                for (let p = 0; p < petals; p++) {
                    const centerA = frameCount * 0.03 + (Math.PI * 2 / petals) * p;
                    for (let w = -1; w <= 1; w++) add(centerA + w * 0.07, bs * (0.80 + Math.abs(w) * 0.07), fRing);
                }
            } else if (effectivePhase === 6) {
                // 7. 交差ジグザグ・クロスファイア
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 0; i < 7; i++) {
                        add(targetAngle + side * (0.15 + i * 0.12), bs * (0.80 + (i % 3) * 0.12), fLine);
                    }
                }
                add(targetAngle, bs * 1.15, fTarget);
            } else if (effectivePhase === 7) {
                // 8. 逆回転二重リング（14発×2層）＋中央2連弾
                for (let i = 0; i < 14; i++) {
                    const a = (Math.PI * 2 / 14) * i;
                    add(a + frameCount * 0.04, bs * 0.85, fParticle);
                    add(a - frameCount * 0.04, bs * 0.70, fRing);
                }
                for (let k = 0; k < 2; k++) add(targetAngle, bs * (0.98 + k * 0.1), fTarget);
            } else if (effectivePhase === 8) {
                // 9. 扇状スウィープ
                const s1 = Math.sin(frameCount * 0.08) * 0.55;
                for (let i = -3; i <= 3; i++) {
                    add(targetAngle + s1 + i * 0.13, bs * 0.98, fLine);
                    add(targetAngle - s1 + i * 0.13, bs * 0.82, fParticle);
                }
            } else if (effectivePhase === 9) {
                // 10. 8方向スターバースト＋3WAY狙撃
                for (let arm = 0; arm < 8; arm++) {
                    const a = -frameCount * 0.04 + (Math.PI / 4) * arm;
                    add(a, bs * 0.90, fLine);
                }
                for (let i = -1; i <= 1; i++) add(targetAngle + i * 0.12, bs * 1.15, fTarget);
            } else if (effectivePhase === 10) {
                // 11. バタフライ展開
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 1; i <= 5; i++) {
                        add(targetAngle + side * (0.18 + i * 0.15), bs * (1.02 - i * 0.04), fTarget);
                    }
                }
            } else if (effectivePhase === 11) {
                // 12. 同心円波紋（2重リップル）
                for (let r = 0; r < 2; r++) {
                    for (let i = 0; i < 14; i++) add((Math.PI * 2 / 14) * i + r * 0.12, bs * (0.68 + r * 0.16), r % 2 === 0 ? fRing : fParticle);
                }
            } else if (effectivePhase === 12) {
                // 13. ピンサー・トラップ
                for (let side = -1; side <= 1; side += 2) {
                    for (let i = 0; i < 5; i++) add(targetAngle + side * (0.85 - i * 0.13), bs * (0.78 + i * 0.06), fLine);
                }
                for (let i = -1; i <= 1; i++) add(targetAngle + i * 0.14, bs * 1.1, fTarget);
            } else if (effectivePhase === 13) {
                // 14. 4重スパイラル渦巻き＋5WAY扇弾
                for (let arm = 0; arm < 4; arm++) {
                    const a = frameCount * 0.15 + (Math.PI / 2) * arm;
                    add(a, bs * 0.88, fParticle);
                }
                for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.16, bs * 1.05, fTarget);
            } else if (effectivePhase === 14) {
                // 15. 回転十字＋斜めレーザー（6方向×4連）
                for (let arm = 0; arm < 6; arm++) {
                    const a = frameCount * 0.05 + (Math.PI / 3) * arm;
                    for (let s = 0; s < 4; s++) add(a, bs * (0.68 + s * 0.12), fLine);
                }
            } else if (effectivePhase === 15) {
                // 16. フィニッシュ幾何学陣（18発リング＋5WAY狙撃）
                for (let i = 0; i < 18; i++) add((Math.PI * 2 / 18) * i + frameCount * 0.04, bs * 0.82, fRing);
                for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.12, bs * 1.15, fTarget);
            } else if (effectivePhase === 16) {
                // 発狂限定17：サイン波レーザー＋14発リング
                const wave = Math.sin(frameCount * 0.14) * 0.6;
                for (let i = -4; i <= 4; i++) add(targetAngle + wave + i * 0.11, bs * 1.08, fLine);
                for (let i = 0; i < 14; i++) add((Math.PI * 2 / 14) * i - frameCount * 0.05, bs * 0.76, fRing);
            } else if (effectivePhase === 17) {
                // 発狂限定18：8方向回転レーザー陣＋3WAY狙撃
                for (let arm = 0; arm < 8; arm++) {
                    const a = -frameCount * 0.06 + (Math.PI / 4) * arm;
                    for (let s = 0; s < 3; s++) add(a, bs * (0.72 + s * 0.13), fLine);
                }
                for (let i = -1; i <= 1; i++) add(targetAngle + i * 0.11, bs * 1.18, fTarget);
            } else if (effectivePhase === 18) {
                // 発狂限定19：ダイヤモンド嵐＋12発リング
                for (let side = -1; side <= 1; side += 2) {
                    for (let k = 0; k < 5; k++) add(targetAngle + side * (k * 0.12), bs * (1.14 - k * 0.06), fTarget);
                }
                for (let i = 0; i < 12; i++) add((Math.PI * 2 / 12) * i + frameCount * 0.05, bs * 0.82, fParticle);
            } else {
                // 発狂限定20：ステージ2最終奥義（14発二重螺旋＋7WAY総攻撃）
                for (let i = 0; i < 14; i++) {
                    const a = frameCount * 0.15 + (Math.PI * 2 / 14) * i;
                    add(a, bs * 0.90, fParticle);
                    add(-a, bs * 0.76, fRing);
                }
                for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.11, bs * 1.18, fTarget);
            }
            return;
        }

        // --- ステージ3 ボス専用弾幕（ラストボスらしい見栄えを残しつつ隙間を確保） ---
        const bossPhaseCount = isEnraged ? 22 : 18;
        const phaseInterval = isEnraged ? 42 : 52;
        const effectivePhase = Math.floor(frameCount / phaseInterval) % bossPhaseCount;
        const leadAngle = targetAngle + Math.atan2(player.vy * 11, Math.max(140, Math.hypot(px - ex, py - ey)));

        if (effectivePhase === 0) {
            // 1. 5WAYスナイプ×2連＋22発外周リング
            for (let k = 0; k < 2; k++) {
                for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.12, bs * (1.02 + k * 0.12), fTarget);
            }
            for (let i = 0; i < 22; i++) add((Math.PI * 2 / 22) * i + frameCount * 0.035, bs * 0.78, fRing);
        } else if (effectivePhase === 1) {
            // 2. 8方向回転レーザー陣＋16発リング＋偏差3WAY
            for (let arm = 0; arm < 8; arm++) {
                const a = frameCount * 0.055 + (Math.PI / 4) * arm;
                for (let s = 0; s < 3; s++) add(a, bs * (0.74 + s * 0.13), fLine);
            }
            for (let i = 0; i < 16; i++) add(-frameCount * 0.05 + (Math.PI * 2 / 16) * i, bs * 0.74, fParticle);
            for (let i = -1; i <= 1; i++) add(leadAngle + i * 0.13, bs * 1.18, fTarget);
        } else if (effectivePhase === 2) {
            // 3. 万華鏡2重スパイラル（5アーム×2層）＋3WAY狙撃
            for (let arm = 0; arm < 5; arm++) {
                const base = (Math.PI * 2 / 5) * arm;
                add(base + frameCount * 0.16, bs * 0.96, fParticle);
                add(base - frameCount * 0.16, bs * 0.80, fRing);
            }
            for (let i = -1; i <= 1; i++) add(targetAngle + i * 0.12, bs * 1.18, fTarget);
        } else if (effectivePhase === 3) {
            // 4. 10弁大輪フラワー＋7WAY狙撃
            const petals = 10;
            for (let p = 0; p < petals; p++) {
                const centerA = frameCount * 0.04 + (Math.PI * 2 / petals) * p;
                for (let w = -1; w <= 1; w++) add(centerA + w * 0.065, bs * (0.82 + Math.abs(w) * 0.07), fRing);
            }
            for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.13, bs * 1.16, fTarget);
        } else if (effectivePhase === 4) {
            // 5. 広角クロスバインド（左右10発ずつ）＋偏差3WAYレーザー
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < 10; i++) add(targetAngle + side * (0.13 + i * 0.10), bs * (0.82 + i * 0.028), fLine);
            }
            for (let k = 0; k < 3; k++) {
                add(leadAngle, bs * (1.0 + k * 0.1), fTarget);
            }
        } else if (effectivePhase === 5) {
            // 6. 2重同心円ウェーブ（20発×2層）＋3WAY狙撃
            for (let ring = 0; ring < 2; ring++) {
                const dir = ring % 2 === 0 ? 1 : -1;
                for (let i = 0; i < 20; i++) {
                    add((Math.PI * 2 / 20) * i + dir * frameCount * 0.035, bs * (0.70 + ring * 0.16), ring % 2 === 0 ? fRing : fParticle);
                }
            }
            for (let i = -1; i <= 1; i++) add(targetAngle + i * 0.12, bs * 1.18, fTarget);
        } else if (effectivePhase === 6) {
            // 7. ダブルスウィープ（交差するレーザー扇）
            const sweep = Math.sin(frameCount * 0.10) * 0.65;
            for (let i = -5; i <= 5; i++) {
                add(targetAngle + sweep + i * 0.11, bs * 1.06, fLine);
                add(targetAngle - sweep + i * 0.11, bs * 0.88, fParticle);
            }
        } else if (effectivePhase === 7) {
            // 8. 6重螺旋＋7WAY扇弾
            for (let arm = 0; arm < 6; arm++) {
                const a = frameCount * 0.17 + (Math.PI / 3) * arm;
                add(a, bs * 0.92, fParticle);
                add(-a, bs * 0.78, fRing);
            }
            for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.14, bs * 1.16, fTarget);
        } else if (effectivePhase === 8) {
            // 9. スターダスト・ノヴァ（24発×3段階速度の全周爆発）
            for (let i = 0; i < 24; i++) {
                const tier = i % 3;
                const spd = tier === 0 ? 1.04 : (tier === 1 ? 0.85 : 0.68);
                const frm = tier === 0 ? fTarget : (tier === 1 ? fLine : fRing);
                add((Math.PI * 2 / 24) * i + frameCount * 0.04, bs * spd, frm);
            }
        } else if (effectivePhase === 9) {
            // 10. 8方向旋回ブレード＋5WAY偏差狙撃
            for (let arm = 0; arm < 8; arm++) {
                const a = -frameCount * 0.065 + (Math.PI / 4) * arm;
                for (let s = 0; s < 4; s++) add(a, bs * (0.72 + s * 0.12), fLine);
            }
            for (let i = -2; i <= 2; i++) add(leadAngle + i * 0.11, bs * 1.22, fTarget);
        } else if (effectivePhase === 10) {
            // 11. 逆位相サイン波ダブルカーテン＋12発リング
            const w1 = Math.sin(frameCount * 0.13) * 0.55;
            const w2 = Math.cos(frameCount * 0.13) * 0.55;
            for (let i = -4; i <= 4; i++) {
                add(targetAngle + w1 + i * 0.12, bs * 1.04, fLine);
                add(targetAngle + w2 + i * 0.12, bs * 0.86, fRing);
            }
            for (let i = 0; i < 12; i++) add((Math.PI * 2 / 12) * i, bs * 0.74, fParticle);
        } else if (effectivePhase === 11) {
            // 12. 10方向放射レーザー＋内側逆回転渦巻き
            for (let arm = 0; arm < 10; arm++) {
                const a = frameCount * 0.05 + (Math.PI * 2 / 10) * arm;
                add(a, bs * 0.98, fLine);
                add(a, bs * 0.78, fParticle);
            }
            for (let i = 0; i < 10; i++) add(-frameCount * 0.14 + (Math.PI * 2 / 10) * i, bs * 0.88, fTarget);
        } else if (effectivePhase === 12) {
            // 13. バタフライ・バースト＋5WAY連射
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 1; i <= 7; i++) {
                    add(targetAngle + side * (0.14 + i * 0.13), bs * (1.1 - i * 0.035), fTarget);
                }
            }
            for (let i = -2; i <= 2; i++) add(leadAngle + i * 0.13, bs * 1.18, fTarget);
        } else if (effectivePhase === 13) {
            // 14. 26発リング×2＋中央貫通レーザー
            for (let i = 0; i < 26; i++) {
                const a = (Math.PI * 2 / 26) * i;
                add(a + frameCount * 0.035, bs * 0.86, fRing);
                add(a - frameCount * 0.035, bs * 0.70, fParticle);
            }
            for (let k = 0; k < 4; k++) add(targetAngle, bs * (0.98 + k * 0.09), fTarget);
        } else if (effectivePhase === 14) {
            // 15. 10弁フラワー・マンダラ＋5WAY狙撃
            const petals = 10;
            for (let p = 0; p < petals; p++) {
                const centerA = -frameCount * 0.04 + (Math.PI * 2 / petals) * p;
                for (let w = -1; w <= 1; w++) add(centerA + w * 0.06, bs * (0.82 + Math.abs(w) * 0.07), fRing);
            }
            for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.12, bs * 1.18, fTarget);
        } else if (effectivePhase === 15) {
            // 16. 交差格子＋7WAY狙撃
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < 9; i++) add(targetAngle + side * (0.15 + i * 0.10), bs * (0.86 + (i % 3) * 0.10), fLine);
            }
            for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.12, bs * 1.18, fTarget);
        } else if (effectivePhase === 16) {
            // 17. スパイラル嵐（7アーム×2方向）＋3WAY偏差弾
            for (let arm = 0; arm < 7; arm++) {
                const a = frameCount * 0.18 + (Math.PI * 2 / 7) * arm;
                add(a, bs * 0.94, fParticle);
                add(-a, bs * 0.80, fRing);
            }
            for (let i = -1; i <= 1; i++) add(leadAngle + i * 0.12, bs * 1.2, fTarget);
        } else if (effectivePhase === 17) {
            // 18. 最終前哨・全周28発＋7WAY総狙撃
            for (let i = 0; i < 28; i++) add((Math.PI * 2 / 28) * i + frameCount * 0.04, bs * 0.82, fRing);
            for (let i = -3; i <= 3; i++) add(targetAngle + i * 0.11, bs * 1.2, fTarget);
        } else if (effectivePhase === 18) {
            // 発狂限定19：10方向回転レーザー陣＋5WAY狙撃
            for (let arm = 0; arm < 10; arm++) {
                const a = frameCount * 0.07 + (Math.PI * 2 / 10) * arm;
                for (let s = 0; s < 3; s++) add(a, bs * (0.74 + s * 0.13), fLine);
            }
            for (let i = -2; i <= 2; i++) add(targetAngle + i * 0.11, bs * 1.22, fTarget);
        } else if (effectivePhase === 19) {
            // 発狂限定20：2重同心円＋8アーム逆回転スパイラル
            for (let r = 0; r < 2; r++) {
                for (let i = 0; i < 20; i++) add((Math.PI * 2 / 20) * i + frameCount * 0.04, bs * (0.70 + r * 0.15), fRing);
            }
            for (let arm = 0; arm < 8; arm++) {
                add(-frameCount * 0.16 + (Math.PI / 4) * arm, bs * 0.96, fParticle);
            }
        } else if (effectivePhase === 20) {
            // 発狂限定21：広角クロスバインド＋9WAY扇弾
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < 11; i++) add(targetAngle + side * (0.10 + i * 0.09), bs * (0.86 + i * 0.028), fLine);
            }
            for (let i = -4; i <= 4; i++) add(targetAngle + i * 0.10, bs * 1.22, fTarget);
        } else {
            // 発狂限定22：ラストボス最終奥義・万華鏡の終焉（22発二重螺旋＋9WAY総攻撃）
            for (let i = 0; i < 22; i++) {
                const a = frameCount * 0.17 + (Math.PI * 2 / 22) * i;
                add(a, bs * 0.96, fParticle);
                add(-a, bs * 0.80, fRing);
            }
            for (let i = -4; i <= 4; i++) add(targetAngle + i * 0.10, bs * 1.25, fTarget);
        }
        return;
    }

    if (enemy.role === 'zako' && !isLeaderBar) enemy.attackCooldown = ZAKO_ATTACK_COOLDOWN;

    const density=1;
    for(let densityIndex=0;densityIndex<density;densityIndex++){
    switch (profile.type) {
        case 'target': fireTargeting(profile.speed); break;
        case 'ring':   fireRing(5, profile.speed); break;
        case 'line':   fireLine(profile.speed); break;
        case 'fan':    fireFan(3, 0.42, profile.speed); break;
        case 'spiral': fireSpiral(profile.speed); break;
        default:       fireTargeting(profile.speed); break;
    }
    }
}
