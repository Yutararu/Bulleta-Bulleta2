/**
 * 音声: BGM のロードと再生管理
 * （index.html から読み込み順に連結して動作する通常スクリプト。順序を変えないこと）
 */
// === 音声（BGM）ロードと管理 ===
const bgmTracks = {
    title: new Audio('Time_Travel.mp3'),
    stage1_2: new Audio('Deckrail.mp3'),
    stage3: new Audio('Existential_Depth.mp3')
};

// ループ設定
Object.values(bgmTracks).forEach(audio => {
    audio.loop = true;
    audio.volume = 0.5; // 音量はここで調整（0.0 〜 1.0）
});

let currentBGMKey = null;

function playBGM(key) {
    if (currentBGMKey === key) return; // すでに同じ曲が流れていればスキップ
    
    // 現在再生中のBGMがあれば停止
    if (currentBGMKey && bgmTracks[currentBGMKey]) {
        bgmTracks[currentBGMKey].pause();
        bgmTracks[currentBGMKey].currentTime = 0;
    }
    
    currentBGMKey = key;
    if (bgmTracks[key]) {
        bgmTracks[key].play().catch(e => console.log('BGM Play Blocked:', e));
    }
}
