/**
 * 描画: デバッグ表示 / 演出 / draw()
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
function drawDebugOverlay() {
    if (!debugMode) return;

    const visiblePlatforms = getVisiblePlatformCount();
    const zeroGravityCombat = (stage >= 1 && stage <= 3) && /^(STAGE[123]_(MIDBOSS|BOSS))$/.test(waveState) && !tutorialActive;
    const rows = [
        `DEBUG MODE  [F3で切替]  /  Version: ${GAME_VERSION}`,
        `Stage: ${stage}  /  Wave: ${waveState}`,
        `足場: ${visiblePlatforms} / ${TARGET_VISIBLE_PLATFORMS}  (総数 ${platforms.length})`,
        `Player: x=${player.x.toFixed(1)}  y=${player.y.toFixed(1)}`,
        `Velocity: vx=${player.vx.toFixed(2)}  vy=${player.vy.toFixed(2)}`,
        `状態: ${zeroGravityCombat ? '無重力' : '重力'}  /  被弾 ${hitCount}/${MAX_PLAYER_HP}`,
        `Speed: x${gameSpeedMultiplier}  /  無敵: ${debugMode ? 'ON' : 'OFF'}`,
        `Enemies: ${enemies.length}  /  PlayerBullets: ${playerBullets.length}  /  EnemyBullets: ${enemyBullets.length}`
    ];

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    const panelW = Math.min(430, canvas.width - 20);
    const panelH = 24 + rows.length * 22;
    ctx.fillRect(10, 92, panelW, panelH);
    ctx.font = '16px GameFont, sans-serif';
    ctx.textAlign = 'left';
    rows.forEach((row, i) => {
        ctx.fillStyle = i === 0 ? '#ffff00' : '#ffffff';
        ctx.fillText(row, 20, 115 + i * 22);
    });

    // 当たり判定を可視化。
    platforms.forEach(p => {
        const r = platformActiveRect(p);
        if (r.x + r.w <= 0 || r.x >= canvas.width || r.y + r.h <= 0 || r.y >= canvas.height) return;
        ctx.strokeStyle = '#00ff66';
        ctx.lineWidth = 2;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
    });

    const playerHitbox = getPlayerHitboxRect();
    ctx.strokeStyle = '#ff3300';
    ctx.lineWidth = 2;
    ctx.strokeRect(playerHitbox.x, playerHitbox.y, playerHitbox.w, playerHitbox.h);

    enemies.forEach(e => {
        const ex = Math.max(0, Math.min(canvas.width - e.w, e.x));
        const ey = Math.max(0, Math.min(canvas.height - e.h, e.y));
        ctx.strokeStyle = e.isBoss ? '#ff00ff' : '#00aaff';
        ctx.lineWidth = 2;
        ctx.strokeRect(ex, ey, e.w, e.h);
    });

    // 敵弾の被弾判定は弾の中心座標1点。デバッグ時は、その判定点を小さな枠で表示する。
    enemyBullets.forEach(b => {
        if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) return;
        ctx.strokeStyle = '#ffcc00';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x - 4, b.y - 4, 8, 8);
        ctx.beginPath();
        ctx.moveTo(b.x - 7, b.y);
        ctx.lineTo(b.x + 7, b.y);
        ctx.moveTo(b.x, b.y - 7);
        ctx.lineTo(b.x, b.y + 7);
        ctx.stroke();
    });

    // 足場との干渉判定（プレイヤー表示サイズの半分）。
    const platformCollision = getPlayerPlatformCollisionRect();
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(platformCollision.x, platformCollision.y, platformCollision.w, platformCollision.h);

    ctx.restore();
}

function drawGravityTransitionEffect() {
    if (gravityTransitionTimer <= 0) return;
    const progress = 1 - gravityTransitionTimer / GRAVITY_TRANSITION_FRAMES;
    const alpha = Math.sin(Math.PI * progress);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = 70 + progress * 150;
    const label = gravityTransitionDirection > 0 ? '無重力' : '重力';
    const detail = gravityTransitionDirection > 0 ? 'GRAVITY OFF' : 'GRAVITY ON';

    ctx.save();
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = gravityTransitionDirection > 0 ? '#66ccff' : '#dc8c39';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = gravityTransitionDirection > 0 ? '#66ccff' : '#dc8c39';
    ctx.font = `${Math.min(44, canvas.width * 0.07)}px GameFont, sans-serif`;
    ctx.fillText(label, cx, cy - 8);
    ctx.fillStyle = '#fff';
    ctx.font = `${Math.min(18, canvas.width * 0.03)}px GameFont, sans-serif`;
    ctx.fillText(detail, cx, cy + 24);
    ctx.restore();
}

function drawStageTransitionEffect() {
    if (stageTransitionTimer <= 0) return;
    const progress = 1 - stageTransitionTimer / STAGE_TRANSITION_FRAMES;
    const alpha = Math.sin(Math.PI * progress);
    
    ctx.save();
    // 暗転背景で文字を見やすく
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha * 0.65})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc8c39';
    ctx.font = `bold ${Math.min(78, canvas.width * 0.12)}px GameFont, sans-serif`;
    ctx.fillText(`STAGE ${stageTransitionStage}`, canvas.width / 2, canvas.height * 0.44);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.min(26, canvas.width * 0.04)}px GameFont, sans-serif`;
    ctx.fillText('READY GO!', canvas.width / 2, canvas.height * 0.54);
    ctx.restore();
}

// === 描画処理 ===
function draw() {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    if (screenShakeTimer > 0) {
        const offsetX = (Math.random() - 0.5) * 2 * screenShakeMagnitude;
        const offsetY = (Math.random() - 0.5) * 2 * screenShakeMagnitude;
        ctx.translate(offsetX, offsetY);
        screenShakeTimer--;
    }

    if (imagesLoaded < totalImages) {
        ctx.fillStyle = '#fff';
        ctx.font = '20px GameFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Loading...', canvas.width/2, canvas.height/2);
        return;
    }

    if (gameState === 'TITLE') {
        if (introPhase !== 'TITLE_ANIM') {
            // 起動直後は完全な黒画面。ロゴだけがフェードイン／アウトする。
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            if (introPhase === 'LOGO_IN' || introPhase === 'LOGO_HOLD' || introPhase === 'LOGO_OUT') {
                if (logoImage.complete && logoImage.naturalWidth > 0) {
                    const logoScale = Math.min(canvas.width / logoImage.naturalWidth, canvas.height / logoImage.naturalHeight) * 0.72;
                    const logoW = logoImage.naturalWidth * logoScale;
                    const logoH = logoImage.naturalHeight * logoScale;
                    const logoX = (canvas.width - logoW) / 2;
                    const logoY = (canvas.height - logoH) / 2;
                    ctx.save();
                    ctx.globalAlpha = introLogoAlpha;
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(logoImage, logoX, logoY, logoW, logoH);
                    ctx.restore();
                }
            }
            return;
        }

        const cfg = SPRITE_CONFIG.titleAnim;
        if (images.titleAnim.complete && images.titleAnim.naturalWidth > 0) {
            const sw = images.titleAnim.naturalWidth / cfg.cols;
            const sh = images.titleAnim.naturalHeight / cfg.rows;
            const idx = titleAnimFrame - 1;
            // 枠外へのはみ出しを防ぐため、coverではなくcontainで全コマを画面内へ収める。
            const scale = Math.min(canvas.width / sw, canvas.height / sh) * 0.96;
            const dw = sw * scale, dh = sh * scale;
            const dx = Math.round((canvas.width - dw) / 2);
            const dy = Math.round((canvas.height - dh) / 2);
            ctx.drawImage(images.titleAnim, (idx % cfg.cols) * sw, Math.floor(idx / cfg.cols) * sh, sw, sh, dx, dy, dw, dh);
        }
        
        if (titleLogoStarted) {
            const r = getTitleButtonRect();
            const logoImg = images.titleLogo;
            const logoCfg = SPRITE_CONFIG.titleLogo;
            if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
                // 1. 全体のサイズを大きく設定（横枠に収まる最大サイズ）
                const lw = Math.min(560, canvas.width * 0.56);
                const lh = Math.min(170, canvas.height * 0.24);
                const l2w = lh * 0.78;
                const gap = -56; // 拡大に合わせてマイナス余白も調整

                // 2. 最初から「タイトル＋2」を1つのセットとみなして視覚的な中心に配置
                // （透明余白による左寄りを防ぐため、右側に少しオフセットして見た目の中央へ）
                const visualTotalW = lw + gap + l2w;
                const lx = (canvas.width - visualTotalW) / 2 - 28;
                const ly = Math.max(48, r.by - lh - 14);

                drawSprite(logoImg, logoCfg.cols, logoCfg.rows, titleLogoFrame, lx, ly, lw, lh);

                // 3. title_logo_animation が最終コマに達したら右側に 2_logo.png を描画
                if (titleLogoFrame >= logoCfg.totalFrames) {
                    const logo2Img = images.titleLogo2;
                    const logo2Cfg = SPRITE_CONFIG.titleLogo2;
                    if (logo2Img && logo2Img.complete && logo2Img.naturalWidth > 0) {
                        const l2x = lx + lw + gap;
                        const l2y = ly + (lh - l2w) / 2 + 6;
                        drawSprite(logo2Img, logo2Cfg.cols, logo2Cfg.rows, titleLogo2Frame, l2x, l2y, l2w, l2w);
                    }
                }
            }
        }

        if (isTitleAnimFinished) {
            ctx.save();
            ctx.globalAlpha = easeOutCubic(uiFadeProgress);
            ctx.textAlign = 'center';
            const r = getTitleButtonRect();
            ctx.fillStyle = '#dc8c39'; ctx.fillRect(r.bx, r.by, r.bw, r.bh);
            ctx.fillStyle = '#000000'; ctx.font = `${Math.min(26, r.bh * 0.48)}px GameFont, sans-serif`;
            ctx.fillText('START', canvas.width / 2, r.by + r.bh * 0.65);

            const hr = getHowToButtonRect();
            ctx.fillStyle = '#ffffff'; ctx.fillRect(hr.bx, hr.by, hr.bw, hr.bh);
            ctx.fillStyle = '#000000'; ctx.font = `${Math.min(24, hr.bh * 0.44)}px GameFont, sans-serif`;
            ctx.fillText('遊び方', canvas.width / 2, hr.by + hr.bh * 0.65);

            const cr = getCreditsButtonRect();
            ctx.fillStyle = '#ffffff'; ctx.fillRect(cr.bx, cr.by, cr.bw, cr.bh);
            ctx.fillStyle = '#000000'; ctx.font = `${Math.min(24, cr.bh * 0.44)}px GameFont, sans-serif`;
            ctx.fillText('クレジット', canvas.width / 2, cr.by + cr.bh * 0.65);

            // ★ タイトル画面右上に「全画面」ボタンを描画
            const fsr = getFullscreenButtonRect();
            const isFS = !!(document.fullscreenElement || document.webkitFullscreenElement);
            ctx.fillStyle = '#dc8c39';
            ctx.fillRect(fsr.bx, fsr.by, fsr.bw, fsr.bh);
            ctx.fillStyle = '#000000';
            ctx.font = `bold ${Math.min(18, fsr.bh * 0.48)}px GameFont, sans-serif`;
            ctx.fillText(isFS ? '画面解除' : '全画面', fsr.bx + fsr.bw / 2, fsr.by + fsr.bh * 0.65);

            ctx.font = `${Math.min(15, canvas.height * 0.024)}px GameFont, sans-serif`; ctx.fillStyle = '#000';
            ctx.fillText('Enter / クリックでSTART・「遊び方」「クレジット」で詳細表示', canvas.width / 2, Math.min(canvas.height - 10, cr.by + cr.bh + 20));
            ctx.restore();
        }

    } else if (gameState === 'HOW_TO_PLAY') {
        ctx.fillStyle='#000';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.save();
        ctx.globalAlpha = easeOutCubic(uiFadeProgress);
        ctx.textAlign='center';

        const isSmall = canvas.height < 700 || canvas.width < 700;
        const titleY = isSmall ? canvas.height*0.09 : canvas.height*0.08;
        ctx.fillStyle='#dc8c39';
        ctx.font=`${Math.min(42,canvas.width*0.07)}px GameFont, sans-serif`;
        ctx.fillText('遊び方',canvas.width/2,titleY);

        const left = Math.max(22, canvas.width*0.07);
        const right = canvas.width-left;
        const top = isSmall ? canvas.height*0.16 : canvas.height*0.15;
        const lineGap = isSmall ? 27 : 31;
        let y = top;
        ctx.textAlign='left';
        ctx.fillStyle='#dc8c39';
        ctx.font=`${Math.min(23,canvas.width*0.038)}px GameFont, sans-serif`;
        ctx.fillText('■ 基本操作',left,y); y += lineGap;
        ctx.fillStyle='#fff';
        ctx.font=`${Math.min(17,canvas.width*0.028)}px GameFont, sans-serif`;
        ctx.fillText('PC：A / D・← / → で左右移動　　W / ↑ でジャンプ',left,y); y += lineGap;
        ctx.fillText('スマホ・iPad：左スティックで移動　右の JUMP でジャンプ',left,y); y += lineGap*1.18;

        ctx.fillStyle='#dc8c39';
        ctx.font=`${Math.min(23,canvas.width*0.038)}px GameFont, sans-serif`;
        ctx.fillText('■ 攻撃',left,y); y += lineGap;
        ctx.fillStyle='#fff';
        ctx.font=`${Math.min(17,canvas.width*0.028)}px GameFont, sans-serif`;
        ctx.fillText('攻撃は自動です。自機が向いている方向へ弾を発射します。',left,y); y += lineGap*1.18;

        ctx.fillStyle='#dc8c39';
        ctx.font=`${Math.min(23,canvas.width*0.038)}px GameFont, sans-serif`;
        ctx.fillText('■ 重力と無重力',left,y); y += lineGap;
        ctx.fillStyle='#fff';
        ctx.font=`${Math.min(17,canvas.width*0.028)}px GameFont, sans-serif`;
        ctx.fillText('雑魚戦：通常の重力があります。足場を使って進みます。',left,y); y += lineGap;
        ctx.fillText('中ボス戦：無重力。W / ↑・S / ↓・A / ←・D / → で上下左右に自由移動。',left,y); y += lineGap;
        ctx.fillText('ボス戦：無重力。同じく上下左右に自由移動できます。',left,y); y += lineGap;
        ctx.fillText('※ステージ1・2・3の「中ボス」と「ボス」の戦闘中は無重力です。',left,y); y += lineGap;
        ctx.fillText('※無重力中は自機が常に右向きに固定されます。',left,y); y += lineGap*1.18;

        ctx.fillStyle='#dc8c39';
        ctx.font=`${Math.min(23,canvas.width*0.038)}px GameFont, sans-serif`;
        ctx.fillText('■ 足場とミス',left,y); y += lineGap;
        ctx.fillStyle='#fff';
        ctx.font=`${Math.min(17,canvas.width*0.028)}px GameFont, sans-serif`;
        ctx.fillText('足場の上に着地して、上へ進みましょう。道路まで落ちても復帰できます。',left,y); y += lineGap;
        ctx.fillText(`被弾できる回数は ${MAX_PLAYER_HP} 回です。上限に達するとゲームオーバーです。`,left,y);

        const br=getHowToBackButtonRect();
        ctx.fillStyle='#dc8c39';
        ctx.fillRect(br.bx,br.by,br.bw,br.bh);
        ctx.textAlign='center';
        ctx.fillStyle='#000';
        ctx.font=`${Math.min(24,br.bh*0.44)}px GameFont, sans-serif`;
        ctx.fillText('戻る',canvas.width/2,br.by+br.bh*0.65);
        ctx.fillStyle='#fff';
ctx.font=`${Math.min(15,canvas.width*0.024)}px GameFont, sans-serif`;
        ctx.fillText('Enter / Space / Escape / クリックで戻る',canvas.width/2,Math.min(canvas.height-8,br.by+br.bh+22));
        ctx.restore();
    } else if (gameState === 'CREDITS') {
        ctx.fillStyle='#000';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.save();
        ctx.globalAlpha = easeOutCubic(uiFadeProgress);
        ctx.textAlign='center';

        const isSmall = canvas.height < 700 || canvas.width < 700;
        const titleY = isSmall ? canvas.height*0.09 : canvas.height*0.08;
        ctx.fillStyle='#dc8c39';
        ctx.font=`${Math.min(42,canvas.width*0.07)}px GameFont, sans-serif`;
        ctx.fillText('CREDITS',canvas.width/2,titleY);

        const left = Math.max(22, canvas.width*0.07);
        const lineGap = isSmall ? 25 : 29;
        let y = isSmall ? canvas.height*0.16 : canvas.height*0.15;

        const creditsData = [
            { category: '【 ディレクター / 企画 】', members: '[ Yuta.N, Sota.K, Taichi.K ]' },
            { category: '【 グラフィックデザイン / ドット絵 】', members: '[ Sota.K, Yuta.N ]' },
            { category: '【 プログラミング 】', members: '[ Yuta.N, Taichi.K ]' },
            { category: '【 テストプレイヤー / デバッグ 】', members: '[ Haruki.T, Taichi.K, Sotaro.M ]' },
            { category: '【 スペシャルサンクス 】', members: '[ Mr.Yamashita, Yusei.Y, And you! ]' }
        ];

        ctx.textAlign='left';
        creditsData.forEach(item => {
            ctx.fillStyle='#dc8c39';
            ctx.font=`${Math.min(21,canvas.width*0.035)}px GameFont, sans-serif`;
            ctx.fillText(item.category, left, y); 
            y += lineGap;

            ctx.fillStyle='#fff';
            ctx.font=`${Math.min(18,canvas.width*0.03)}px GameFont, sans-serif`;
            ctx.fillText(item.members, left + 15, y); 
            y += lineGap * 1.2;
        });

        const br = getCreditsBackButtonRect();
        ctx.fillStyle='#dc8c39';
        ctx.fillRect(br.bx,br.by,br.bw,br.bh);
        ctx.textAlign='center';
        ctx.fillStyle='#000';
        ctx.font=`${Math.min(24,br.bh*0.44)}px GameFont, sans-serif`;
        ctx.fillText('戻る',canvas.width/2,br.by+br.bh*0.65);
        ctx.fillStyle='#fff';
        ctx.font=`${Math.min(15,canvas.width*0.024)}px GameFont, sans-serif`;
        ctx.fillText('Enter / Space / Escape / クリックで戻る',canvas.width/2,Math.min(canvas.height-8,br.by+br.bh+22));
        ctx.restore();
    } else if (gameState === 'TUTORIAL_CHOICE') {
        ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.save();
        ctx.globalAlpha = easeOutCubic(uiFadeProgress);
        ctx.textAlign='center';

        // タイトルテキスト
        ctx.fillStyle='#dc8c39';
        ctx.font=`bold ${Math.min(48,canvas.width*0.075)}px GameFont, sans-serif`;
        ctx.fillText('チュートリアルを開始しますか？',canvas.width/2,canvas.height*0.24);

        // 説明文（サイズを1.2倍程度に拡大＆bold指定）
        ctx.fillStyle='#fff';
        ctx.font=`bold ${Math.min(24,canvas.width*0.04)}px GameFont, sans-serif`;
        ctx.fillText('移動・ジャンプ・攻撃を実際に操作して学びます',canvas.width/2,canvas.height*0.33);

        // 選択ボタン
        const rs=getChoiceRects(), opts=['チュートリアルを開始','スキップしてステージ1へ'];
        opts.forEach((label,i)=>{
            const r=rs[i];
            ctx.fillStyle=choiceSelection===i?'#dc8c39':'#666';
            ctx.fillRect(r.bx,r.by,r.bw,r.bh);
            ctx.fillStyle='#000';
            // ボタン内の文字サイズを拡大して太字化
            ctx.font=`bold ${Math.min(28,r.bh*0.48)}px GameFont, sans-serif`;
            ctx.fillText((choiceSelection===i?'▶ ':'')+label,canvas.width/2,r.by+r.bh*0.63);
        });

        // 画面最下部の操作案内テキスト（サイズを18px→24pxへ大幅繰り上げし、潰れを解消）
        ctx.fillStyle='#fff';
        ctx.font=`bold ${Math.min(24,canvas.width*0.038)}px GameFont, sans-serif`;
        ctx.fillText('↑↓ / ←→で選択 ・ Enterで決定',canvas.width/2,canvas.height*0.84);

        ctx.restore();
    } else if (gameState === 'STAGE_CLEAR') {
        ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.save();
        ctx.globalAlpha = easeOutCubic(uiFadeProgress);
        ctx.textAlign='center';
        ctx.fillStyle='#ffff00';ctx.font=`${Math.min(82,canvas.width*0.13)}px GameFont, sans-serif`;ctx.fillText('Stage Clear!',canvas.width/2,canvas.height*0.36);
        ctx.fillStyle='#fff';ctx.font=`${Math.min(26,canvas.width*0.04)}px GameFont, sans-serif`;ctx.fillText(`Stage ${stage} クリア`,canvas.width/2,canvas.height*0.47);
        const r=getStageClearButtonRect();ctx.fillStyle='#dc8c39';ctx.fillRect(r.bx,r.by,r.bw,r.bh);ctx.fillStyle='#000';ctx.font=`${Math.min(28,r.bh*0.42)}px GameFont, sans-serif`;ctx.fillText(stage < 3 ? '次のステージへ' : 'ゲーム終了',canvas.width/2,r.by+r.bh*0.62);
        ctx.fillStyle='#fff';ctx.font=`${Math.min(18,canvas.width*0.032)}px GameFont, sans-serif`;ctx.fillText('Enter / クリックで決定',canvas.width/2,r.by+r.bh+34);
        ctx.restore();
    } else if (gameState === 'PLAYING') {
        // 背景
        let bgImg = images.bgAll;
        if (bgImg.complete && bgImg.naturalWidth > 0) {
            const bgSourceW = bgImg.naturalWidth;
            const bgSourceH = bgImg.naturalHeight / 3;
            const bgStageIndex = stage - 1;
            const bgSy = bgStageIndex * bgSourceH;
            const bgScale = canvas.height / bgSourceH;
            const tileW = bgSourceW * bgScale;
            const bgScrollSpeed = MAP_SCROLL_SPEED;
            const bgX = -((frameCount * bgScrollSpeed) % tileW);
            ctx.drawImage(bgImg, 0, bgSy, bgSourceW, bgSourceH, bgX, 0, tileW, canvas.height);
            ctx.drawImage(bgImg, 0, bgSy, bgSourceW, bgSourceH, bgX + tileW, 0, tileW, canvas.height);
            if (bgX + tileW < canvas.width) {
                ctx.drawImage(bgImg, 0, bgSy, bgSourceW, bgSourceH, bgX + tileW * 2, 0, tileW, canvas.height);
            }
        }

        // 地面の白線は背景画像に描かれている道路中央の白い点線をそのまま使用。

        // 空中足場：素材1コマの縦横比を維持したまま2.5倍（160x160）で描画。実際の足場部分も比例拡大。
        const platCfg = SPRITE_CONFIG.platforms;
        const platImg = images.platforms;
        platforms.forEach(p => {
            if (platImg.complete && platImg.naturalWidth > 0) {
                drawSprite(platImg, platCfg.cols, platCfg.rows, p.type, p.x, p.y, PLATFORM_CELL_SIZE, PLATFORM_CELL_SIZE);
            }
        });

        // 敵＆HPバー
        enemies.forEach(e => {
            let img = images[e.cfgKey];
            if (img && img.complete) {
                const drawX=Math.max(0,Math.min(canvas.width-e.w,e.x));
                const drawY=Math.max(0,Math.min(canvas.height-e.h,e.y));
                drawSprite(img,e.cols,e.rows,e.frame,drawX,drawY,e.w,e.h);
                if(e.isBoss){
                    const cx=drawX+e.w/2, cy=drawY+e.h/2;
                    const radius = Math.max(e.w, e.h) * 0.7;
                    const hpRatio = Math.max(0, e.hp / e.maxHp);

                    ctx.save();
                    if (hpRatio <= 0.5) {
                        const pulse = 0.45 + Math.sin(frameCount * 0.2) * 0.3;
                        ctx.lineWidth = 8;
                        ctx.beginPath();
                        ctx.arc(cx, cy, radius + 8 + Math.sin(frameCount * 0.2) * 4, 0, Math.PI * 2);
                        ctx.strokeStyle = `rgba(255, 40, 40, ${pulse})`;
                        ctx.stroke();
                    }

                    ctx.lineWidth = 5;
                    ctx.beginPath();
                    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
                    ctx.stroke();

                    ctx.beginPath();
                    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * hpRatio));
                    ctx.strokeStyle = hpRatio > 0.5 ? '#00ff66' : (hpRatio > 0.25 ? '#ffaa00' : '#ff2200');
                    ctx.stroke();
                    ctx.restore();
                }
            }
        });

        // 自機弾
        playerBullets.forEach(b => {
            const bCfg = SPRITE_CONFIG.bullets;
            let angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
            drawRotatedSprite(images.bullets, bCfg.cols, bCfg.rows, 17, b.x, b.y, 36, 36, angle);
        });

        // プレイヤー表示
        let pImg = zeroGravityActive
            ? images.playerFloat
            : (player.isJumping ? images.playerJump : images.playerWalk);
        let pCfg = zeroGravityActive
            ? SPRITE_CONFIG.playerFloat
            : (player.isJumping ? SPRITE_CONFIG.playerJump : SPRITE_CONFIG.playerWalk);
        let flip = player.dir === -1;
        
        ctx.save();
        drawSprite(pImg, pCfg.cols, pCfg.rows, player.animFrame, player.x, player.y, player.w, player.h, flip);
        ctx.restore();

        // 自機：プレイヤーより前面に表示（当たり判定もこのplayer_hitbox.pngのみを基準にする）
        const hitboxImg = images.hitbox;
        if (hitboxImg.complete && hitboxImg.naturalWidth > 0) {
            // 当たり判定画像もプレイヤーの向きに合わせて左右反転した位置へ表示する。
            // 描画サイズは実際の被弾判定と同じスケールに統一する。
            const hbScale = PLAYER_HITBOX_MARKER_SIZE / 64;
            const hbW = hitboxImg.naturalWidth * hbScale;
            const hbH = hitboxImg.naturalHeight * hbScale;
            const centerX = getPlayerHitboxCenterX();
            const bodyCenterY = getPlayerHitboxCenterY();

            ctx.save();
            ctx.drawImage(hitboxImg, centerX - hbW / 2, bodyCenterY - hbH / 2, hbW, hbH);
            ctx.restore();
        }

        // 敵弾レイヤー：プレイヤーより前面に描画する。
        enemyBullets.forEach(b => {
            // ★この if ブロックを追加してください
            if (b.imgKey && images[b.imgKey]) {
                // 元画像が「左向き」の場合、Math.PI（180度）を足すと進行方向に先端が向きます
                const drawAngle = (b.angle || 0) + Math.PI;
                
                // サイズを倍の 88, 88 にして描画
                drawRotatedSprite(images[b.imgKey], 1, 1, 1, b.x, b.y, 120, 120, drawAngle);
                return;
            }

            const bCfg = SPRITE_CONFIG.bullets;
            const frame = b.frame || 1;
            const col = ((frame - 1) % bCfg.cols) + 1; 
            
            let angle = 0;
            if (col === 1 || col === 4) {
                angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
            } else if (col === 2) {
                angle = 0;
            } else if (col === 3) {
                angle = Math.atan2(b.vy, b.vx) - Math.PI / 2;
            }

            drawRotatedSprite(images.bullets, bCfg.cols, bCfg.rows, frame, b.x, b.y, 36, 36, angle);
        });

// UI表示（bold を追加してピクセル表示時の細り・カスレを防止）
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 28px GameFont, sans-serif';
        ctx.textAlign = 'left';

        // 1. HPバー描画（上下の透明余白を完全カットして最上部・文字に密着）
        const currentHp = Math.max(0, MAX_PLAYER_HP - hitCount);
        let hpFrameIndex = 1; 
        if (currentHp === 0) {
            hpFrameIndex = 27; // 空枠
        } else {
            hpFrameIndex = (MAX_PLAYER_HP - currentHp) + 2; // 残量に応じたコマ
        }

        const hpBarImg = images.hpBar;
        let barHeight = 0;
        const barX = 15; // 左端固定
        const barY = 0;  // 上端密着

        if (hpBarImg && hpBarImg.complete && hpBarImg.naturalWidth > 0) {
            const hpCfg = SPRITE_CONFIG.hpBar;
            
            // 1コマあたりの基本サイズ
            const rawSw = hpBarImg.naturalWidth / hpCfg.cols;
            const rawSh = hpBarImg.naturalHeight / hpCfg.rows;
            const idx = Math.max(0, hpFrameIndex - 1);
            
            // 上下の透明な余白を完全に削り取るトリミング設定
            // 上部約22%をカット、全体の高さを約48%だけに絞り込んで下の空白も除去
            const cropTopRatio = 0.22;
            const cropHeightRatio = 0.48; 

            const sx = (idx % hpCfg.cols) * rawSw;
            const sy = Math.floor(idx / hpCfg.cols) * rawSh + (rawSh * cropTopRatio);
            const sw = rawSw;
            const sh = rawSh * cropHeightRatio;

            // 3.8倍で拡大描画
            const scale = 3.8;
            const dw = sw * scale;
            const dh = sh * scale;
            barHeight = dh;

            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(hpBarImg, sx, sy, sw, sh, barX, barY, dw, dh);
            ctx.restore();
        }

        // 2. ステージ名の取得
        const labels = {
            'STAGE1_ZAKO1': '',
            'STAGE1_ZAKO2': '',
            'STAGE1_MIDBOSS': '',
            'STAGE1_ZAKO3': '',
            'STAGE1_BOSS': '',
            'STAGE2_ZAKO1': '',
            'STAGE2_ZAKO2': '',
            'STAGE2_MIDBOSS': '',
            'STAGE2_ZAKO3': '',
            'STAGE2_BOSS': '',
            'STAGE3_ZAKO1': '',
            'STAGE3_ZAKO2': '',
            'STAGE3_MIDBOSS': '',
            'STAGE3_ZAKO3': '',
            'STAGE3_BOSS': ''
        };

        const phaseText = tutorialActive
            ? 'チュートリアル：基本操作を順番に練習しよう（攻撃は自動）'
            : (labels[waveState] || `Stage ${stage}`);

        // 3. テキストを描画（HPバーの下枠に隙間なくピッタリ密着）
        // 28pxフォントの描画ベースラインに合わせて、実描画領域のすぐ下に配置
        const textY = barHeight > 0 ? (barY + barHeight + 22) : 35;
        ctx.fillText(phaseText, 15, textY);
        // iPad / スマホ：左スティック（拡大版）、右ボタンでジャンプ
        const joyX = Math.min(150, canvas.width * 0.18);
        const joyY = canvas.height - 115;
        const joyR = Math.min(105, Math.max(72, canvas.width * 0.11)); // ★ 移動スティックのみサイズ拡大

        const jumpX = canvas.width - Math.min(88, canvas.width * 0.13);
        const jumpY = canvas.height - 92;
        const jumpR = Math.min(58, Math.max(44, canvas.width * 0.065));
        // コントローラー土台
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = '#dc8c39';
        ctx.beginPath();
        ctx.arc(joyX, joyY, joyR, 0, Math.PI * 2);
        ctx.fill();

        // 入力方向に応じたノブの移動計算
        let knobX = joyX + (input.touch.moveX || 0) * (joyR * 0.5);
        let knobY = joyY + (input.touch.moveY || 0) * (joyR * 0.5);

        // 指で倒している方向にノブを動かして描画
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(knobX, knobY, joyR * 0.4, 0, Math.PI * 2);
        ctx.fill();

        // ジャンプボタン（タップ時に明るくなる）
        ctx.globalAlpha = input.touch.jump ? 0.8 : 0.4;
        ctx.fillStyle = input.touch.jump ? '#ffffff' : '#dc8c39';
        ctx.beginPath();
        ctx.arc(jumpX, jumpY, jumpR, 0, Math.PI * 2);
        ctx.fill();

        // 文字表記
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.font = `bold ${Math.min(22, canvas.width * 0.04)}px GameFont, sans-serif`;
        ctx.fillText('移動', joyX, joyY + 7);
        ctx.fillText('JUMP', jumpX, jumpY + 7);
        if(tutorialActive){
            const tutorialTitles=[
                '1 / 5 移動',
                '2 / 5 ジャンプ',
                '3 / 5 自動攻撃',
                '4 / 5 弾幕を避ける',
                '5 / 5 実戦練習'
            ];
            const tutorialBodies=[
                'PC：A / D または ← / →  スマホ・iPad：左のスティック',
                'PC：W / ↑  スマホ・iPad：右の JUMP ボタン',
                '攻撃は自動です。敵の前まで進んで倒そう',
                '弾は移動して避けます。4秒間、動き続けてみよう',
                '最後の敵を倒せば基本操作チュートリアル完了！'
            ];
            const tutorialHints=[
                '目的：右へ進んで次の説明へ',
                '目的：ジャンプして着地する',
                '目的：自動攻撃だけで敵を倒す',
                '目的：4秒間、生き残る',
                '目的：敵を倒してステージ1へ'
            ];
            const panelW=Math.min(800,canvas.width*0.90);
            const panelH=Math.min(205,canvas.height*0.30);
            const panelX=(canvas.width-panelW)/2;
            const panelY=Math.min(24,canvas.height*0.04);
            ctx.fillStyle='rgba(0,0,0,0.82)';
            ctx.fillRect(panelX,panelY,panelW,panelH);
            ctx.textAlign='center';
            ctx.fillStyle='#dc8c39';
            ctx.font=`bold ${Math.min(30,canvas.width*0.052)}px GameFont, sans-serif`;
            ctx.fillText('チュートリアル '+(tutorialTitles[tutorialStep]||''),canvas.width/2,panelY+34);

            const barX=panelX+28, barY=panelY+50, barW=panelW-56, barH=10;
            ctx.fillStyle='#333'; ctx.fillRect(barX,barY,barW,barH);
            ctx.fillStyle='#dc8c39'; ctx.fillRect(barX,barY,barW*((tutorialStep+1)/5),barH);

            ctx.fillStyle='#fff';
            ctx.font=`bold ${Math.min(20,canvas.width*0.032)}px GameFont, sans-serif`;
            ctx.fillText(tutorialBodies[tutorialStep]||'',canvas.width/2,panelY+94);
            ctx.fillStyle='#ffff00';
            ctx.font=`bold ${Math.min(18,canvas.width*0.029)}px GameFont, sans-serif`;
            ctx.fillText(tutorialHints[tutorialStep]||'',canvas.width/2,panelY+127);

            ctx.fillStyle='#ddd';
            ctx.font=`bold ${Math.min(16,canvas.width*0.026)}px GameFont, sans-serif`;
            if(tutorialStep===0) ctx.fillText('右へ移動すると自動で次へ進みます',canvas.width/2,panelY+158);
            else if(tutorialStep===1) ctx.fillText('ジャンプして着地するまで次へ進みません',canvas.width/2,panelY+158);
            else if(tutorialStep===2) ctx.fillText('敵を倒すまで操作を続けよう',canvas.width/2,panelY+158);
            else if(tutorialStep===3) ctx.fillText(`練習時間：${Math.min(4,Math.floor((frameCount-tutorialDodgeStartFrame)/60))} / 4 秒`,canvas.width/2,panelY+158);
            else ctx.fillText('ここまでできたら、いよいよ本番です',canvas.width/2,panelY+158);

            ctx.fillStyle='#aaa';
            ctx.font=`bold ${Math.min(15,canvas.width*0.024)}px GameFont, sans-serif`;
            ctx.fillText('チュートリアル中は被弾しません ／スキップ不可',canvas.width/2,panelY+184);
        }

ctx.save();
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        /* 14px → 18px へ変更し bold を指定 */
        ctx.font = 'bold 18px GameFont, sans-serif';
        ctx.fillText(GAME_VERSION, canvas.width - 14, 24);
        ctx.restore();
        // --- ステージ1,2,3の時のみ右上に Start_Stop ボタンを描画 ---
        if ([1, 2, 3].includes(stage)) {
            const btnR = getMenuButtonRect();
            const btnImg = images.menuBtn;
            if (btnImg && btnImg.complete && btnImg.naturalWidth > 0) {
                // 通常時(1コマ目:再生/一時停止アイコン) と ポーズ時(2コマ目) で表示を切替
                const btnFrame = isPaused ? 1 : 2; 
                drawSprite(btnImg, 1, 2, btnFrame, btnR.bx, btnR.by, btnR.bw, btnR.bh);
            }
        }

       // --- ポーズ中の Menu ポップアップ表示 ---
        if (isPaused) {
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const popupImg = images.menuPopup;
            // 枠のサイズを 520x420 に拡大
            const { mx, my, mw, mh, resume: btnResume, restart: btnRestart, title: btnTitle } = getPauseMenuLayout();

            if (popupImg && popupImg.complete && popupImg.naturalWidth > 0) {
                ctx.drawImage(popupImg, mx, my, mw, mh);
            } else {
                ctx.fillStyle = '#222222';
                ctx.fillRect(mx, my, mw, mh);
            }

            // タイトル「PAUSE」（枠内の上部に余裕を持って配置）
            ctx.fillStyle = '#dc8c39';
            ctx.font = 'bold 42px GameFont, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('PAUSE', canvas.width / 2, my + 75);

            // ボタンの描画（ゆったりとした配置）
            const { bx, bw, bh } = btnResume;

            const buttons = [
                { label: 'ゲームに戻る', by: btnResume.by, color: '#dc8c39' },
                { label: '最初からやり直す', by: btnRestart.by, color: '#ffffff' },
                { label: 'タイトルへ戻る', by: btnTitle.by, color: '#ffffff' }
            ];

            buttons.forEach(btn => {
                ctx.fillStyle = btn.color;
                ctx.fillRect(bx, btn.by, bw, bh);

                ctx.fillStyle = '#000000';
                ctx.font = 'bold 24px GameFont, sans-serif';
                ctx.fillText(btn.label, canvas.width / 2, btn.by + bh * 0.65);
            });

            ctx.restore();
        }
drawGravityTransitionEffect();
        drawStageTransitionEffect();
        drawDebugOverlay();

       const remainingHp = MAX_PLAYER_HP - hitCount;
        if (remainingHp <= 5 && remainingHp > 0) {
            const cx = canvas.width / 2;
            const cy = canvas.height / 2;
            const outerRadius = Math.max(canvas.width, canvas.height) * 0.7;

            // 心拍のようなドクドクした点滅
            const pulse = 0.35 + Math.sin(frameCount * 0.1) * 0.15;

            // 中心（透明）から画面端（赤）へのグラデーション
            const grad = ctx.createRadialGradient(cx, cy, outerRadius * 0.3, cx, cy, outerRadius);
            grad.addColorStop(0, 'rgba(255, 0, 0, 0)');
            grad.addColorStop(1, `rgba(255, 0, 0, ${pulse})`);

            ctx.save();
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
        }

} else if (gameState === 'GAMEOVER') {
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.globalAlpha = easeOutCubic(uiFadeProgress);
        ctx.fillStyle = '#dc8c39';
        ctx.font = '50px GameFont, sans-serif';
        ctx.textAlign = 'center';

        if (hitCount >= MAX_PLAYER_HP) {
            // ゲームオーバー時
            ctx.fillText('GAME OVER', canvas.width/2, canvas.height/2 - 42);
            const restartRect = getGameOverRestartButtonRect();
            ctx.fillStyle = '#dc8c39';
            ctx.fillRect(restartRect.bx, restartRect.by, restartRect.bw, restartRect.bh);
            ctx.fillStyle = '#000000';
            ctx.font = `${Math.min(28, restartRect.bh * 0.44)}px GameFont, sans-serif`;
            ctx.fillText('リスタート', canvas.width/2, restartRect.by + restartRect.bh * 0.63);
            ctx.fillStyle = '#fff';
            ctx.font = `${Math.min(18, canvas.width * 0.032)}px GameFont, sans-serif`;
        } else {
            // ステージ3（全クリア）時
            ctx.fillText('ALL CLEAR!', canvas.width/2, canvas.height/2 - 110);
            
            ctx.font = '26px GameFont, sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(`TIME  ${Math.floor(clearTimeMs / 60000)}:${String(Math.floor(clearTimeMs / 1000) % 60).padStart(2,'0')}`, canvas.width/2, canvas.height/2 - 40);
            ctx.fillText(`総被弾数  ${totalHitCount}`, canvas.width/2, canvas.height/2 + 10);
            
            // 評価ランクの表示（黄色で強調）
            const rank = getRank(totalHitCount);
            ctx.fillStyle = '#ffff00';
            ctx.font = 'bold 36px GameFont, sans-serif';
            ctx.fillText(`最終評価 : ${rank}`, canvas.width/2, canvas.height/2 + 75);

            // 操作案内
            ctx.fillStyle = '#aaaaaa';
            ctx.font = '18px GameFont, sans-serif';
        }
        ctx.restore();
    }

    // ★ ここに1行追加（画面揺れ用translateの解除）
    ctx.restore();

    // 画面遷移用の暗転。完全な黒を一度挟んでから次の画面へ。
    if (transitionActive && transitionAlpha > 0) {
        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.globalAlpha = transitionAlpha;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
    }
}
