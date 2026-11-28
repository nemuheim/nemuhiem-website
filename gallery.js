// =====================================================
// GALLERY 本体
// ・images フォルダにルール通りの名前で画像を入れるだけで、自動で一覧に追加される。
//   命名ルール: school1.png〜（イラストスクール）
//               nemuheim1.png〜（nemuheim.）
//               client1.png〜（クライアントワーク）
// ・静的サイトはフォルダの中身を一覧できないので、1〜MAX_PER_CATEGORY まで
//   「あるかどうか」を順に確かめて、存在した画像だけを表示する（FORTUNE と同じ方式）。
//   番号が飛んでいても（例：school3 が無くて school4 がある）大丈夫。
// ・カテゴリに画像が1枚も無い場合は、under-construction.png を仮表示する。
// =====================================================

const GALLERY_CATEGORIES = [
    { key: 'school',   prefix: 'school',   alt: 'イラストスクール課題' },
    { key: 'nemuheim', prefix: 'nemuheim', alt: 'nemuheim.作品' },
    { key: 'client',   prefix: 'client',   alt: 'クライアントワーク' },
];
const MAX_PER_CATEGORY = 30; // 1カテゴリあたりの最大枚数（増えたらここを上げる）

window.addEventListener('DOMContentLoaded', () => {
    buildGallery();
    setupFilter();
});

// 画像を探してグリッドを組み立てる
async function buildGallery() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;

    for (const cat of GALLERY_CATEGORIES) {
        const found = await probeCategory(cat);
        if (found.length === 0) {
            grid.appendChild(makeItem(cat, 'images/under-construction.png', `${cat.alt}（準備中）`));
        } else {
            found.forEach(num => {
                grid.appendChild(makeItem(cat, `images/${cat.prefix}${num}.png`, `${cat.alt} ${num}`));
            });
        }
    }
}

// prefix1.png 〜 prefixMAX.png のうち、実在する番号を返す
function probeCategory(cat) {
    const jobs = [];
    for (let i = 1; i <= MAX_PER_CATEGORY; i++) {
        jobs.push(new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(i);
            img.onerror = () => resolve(null);
            img.src = `images/${cat.prefix}${i}.png`;
        }));
    }
    return Promise.all(jobs).then(list => list.filter(n => n !== null));
}

// ギャラリーの1枠を作る
function makeItem(cat, src, alt) {
    const div = document.createElement('div');
    div.className = `gallery-item ${cat.key}`;
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    img.onclick = () => openModal(img);
    div.appendChild(img);
    return div;
}

// タグによるフィルタリング処理
function setupFilter() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter');
            document.querySelectorAll('.gallery-item').forEach(item => {
                // 'all'なら全表示、それ以外はクラス名で絞り込み
                if (filter === 'all' || item.classList.contains(filter)) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });
}

// モーダル（画像拡大）の処理
function openModal(imgElement) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';

    const img = document.createElement('img');
    img.src = imgElement.src;
    img.alt = imgElement.alt || '';
    img.className = 'modal-img';

    modal.appendChild(img);
    modal.onclick = () => modal.remove(); // クリックで閉じる
    document.body.appendChild(modal);
}