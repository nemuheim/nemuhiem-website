// =====================================================
// FORTUNE 本体
// ・結果イラストは最大18種（res1.png 〜 res18.png）
// ・ページを開いた時点でアニメーションGIFと結果画像を先読みする。
//   先読みできた結果画像だけを抽選対象にするので、
//   画像がまだ無い番号（例：res13〜18 未追加）が混ざっても壊れない。
// ・GIFは Blob URL で再生し、毎回アニメーションが頭から始まるようにする。
// ・占い中は連打しても受け付けない（結果表示の予約は1回分だけ）。
//   読み込みが遅くて何度もタップされても、画像がポンポン入れ替わることはない。
// =====================================================

const FORTUNE_MAX = 18;          // 用意したい結果イラストの最大数
const ANIMATION_TIME = 2000;     // アニメーション表示時間（ミリ秒）

// 季節ごとの差し替え設定。
// 期間中は images/<folder>/ の中の res1.png〜 を優先して出す（無ければ通常版に自動で戻る）。
// 季節を増やすときは、このリストに1行足すだけ。
const SEASONS = [
    { folder: 'christmas', from: [12, 1], to: [12, 25] }, // クリスマス：12/1〜12/25
];

let resultBase = 'images/';     // 結果画像の置き場所（季節中は季節フォルダに切り替わる）

// 今日が季節期間中なら、そのフォルダ名を返す（期間外は null）
function getSeasonFolder() {
    const now = new Date();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    for (const s of SEASONS) {
        const afterFrom = (m > s.from[0]) || (m === s.from[0] && d >= s.from[1]);
        const beforeTo = (m < s.to[0]) || (m === s.to[0] && d <= s.to[1]);
        if (afterFrom && beforeTo) return s.folder;
    }
    return null;
}

let availableResults = [];       // 先読みに成功した結果画像の番号
let animationUrl = null;         // GIF の Blob URL（取得できなければ通常URLを使う）
let isDrawing = false;           // 占い中フラグ（連打防止）
let drawSerial = 0;              // 抽選ごとの通し番号（古い予約の無効化用）

// ページ読み込み時に先読みを開始する
window.addEventListener('DOMContentLoaded', () => {
    preloadAnimation();
    preloadResults();
});

// アニメーションGIFを先読みし、Blob URL 化しておく
function preloadAnimation() {
    fetch('images/fortune-animation.gif')
        .then(res => res.blob())
        .then(blob => { animationUrl = URL.createObjectURL(blob); })
        .catch(() => { animationUrl = null; }); // 失敗時は通常のURLで再生する
}

// 結果画像を先読みし、読み込めた番号だけを抽選対象に残す
function preloadResults() {
    const season = getSeasonFolder();
    if (season) {
        resultBase = `images/${season}/`;
        probeResults(resultBase).then(found => {
            if (found.length > 0) {
                availableResults = found;
            } else {
                // 季節フォルダに画像が無ければ通常版を使う
                resultBase = 'images/';
                probeResults(resultBase).then(list => { availableResults = list; });
            }
        });
    } else {
        probeResults(resultBase).then(list => { availableResults = list; });
    }
}

// base フォルダ内の res1.png 〜 resMAX.png のうち、実在する番号を返す
function probeResults(base) {
    const jobs = [];
    for (let i = 1; i <= FORTUNE_MAX; i++) {
        jobs.push(new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(i);
            img.onerror = () => resolve(null);
            img.src = `${base}res${i}.png`;
        }));
    }
    return Promise.all(jobs).then(list => list.filter(n => n !== null));
}

function startFortune() {
    if (isDrawing) return; // 占い中のタップは無視する（連打で結果が何重にも出るのを防ぐ）
    isDrawing = true;
    const mySerial = ++drawSerial;
    let resultScheduled = false;

    const koalaImg = document.getElementById('koala-img');

    // 0. 結果を先に決めて、アニメーションの裏で読み込み＋デコードまで済ませておく
    //    （切り替えの瞬間に読み込み待ちやGIFのチラつきが出ないように）
    const pool = availableResults.length > 0
        ? availableResults
        : Array.from({ length: 12 }, (_, i) => i + 1);
    const num = pool[Math.floor(Math.random() * pool.length)];
    const resultImg = new Image();
    resultImg.src = `${resultBase}res${num}.png`;
    if (resultImg.decode) resultImg.decode().catch(() => {});

    // 1. アニメーションGIFに切り替え（Blob URL なら毎回頭から再生される）
    koalaImg.src = animationUrl || 'images/fortune-animation.gif';
    koalaImg.alt = '占い中';

    // 2. 結果表示の予約はこの抽選につき1回だけ（onload と保険タイマーが重なっても二重に予約しない）
    const scheduleResult = () => {
        if (mySerial !== drawSerial || resultScheduled) return;
        resultScheduled = true;
        koalaImg.onload = null;
        setTimeout(() => {
            if (mySerial !== drawSerial) return;
            // デコード済みの結果へ一気に切り替える
            koalaImg.src = resultImg.src;
            koalaImg.alt = '今日のラッキーイラスト';

            // 投稿案内は、用意してある場所に初回だけ表示する（場所は確保済みなので画面はズレない）
            const message = document.getElementById('fortune-message');
            if (message && !message.dataset.shown) {
                message.dataset.shown = '1';
                message.innerHTML = `
                    今日のラッキーイラストを<br>
                    インスタグラムに投稿しよう！
                `;
            }
            isDrawing = false;
        }, ANIMATION_TIME);
    };

    // GIF の読み込み完了を待ってから予約する（読み込み待ちでアニメーションが飛ぶのを防ぐ）
    if (koalaImg.complete && koalaImg.naturalWidth > 0) {
        scheduleResult();
    } else {
        koalaImg.onload = scheduleResult;
        // 万一 onload が来なくても 4 秒で予約に進む（保険）。scheduleResult 内で二重予約は防がれる
        setTimeout(scheduleResult, 4000);
    }

    // 最終保険：最悪の正常ルート（保険タイマー4秒＋アニメーション2秒＝6秒）を超えたら、
    // タップを受け付ける状態に戻す
    setTimeout(() => {
        if (mySerial === drawSerial) isDrawing = false;
    }, 6000);
}