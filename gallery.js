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

// 画像タップ時のポップアップに出すタイトルと情報。
// 画像を増やしたら、ここに1行ずつ足していく（無くても画像だけは表示される）。
// info は \n で改行できる（2行くらいがおすすめ）。
const GALLERY_INFO = {
    // 'school1':   { title: 'タイトル', info: '情報1行目\n情報2行目' },
    // 'nemuheim1': { title: 'タイトル', info: '情報1行目\n情報2行目' },
    // 'client1':   { title: 'タイトル', info: '情報1行目\n情報2行目' },
};

window.addEventListener('DOMContentLoaded', () => {
    buildGallery();
    setupFilter();
});

// 画像を探してグリッドを組み立てる
async function buildGallery() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;

    // 3カテゴリを並行して探し、結果が揃ってからカテゴリ順に並べる（表示が速くなる）
    const results = await Promise.all(GALLERY_CATEGORIES.map(cat => probeCategory(cat)));
    GALLERY_CATEGORIES.forEach((cat, idx) => {
        const found = results[idx];
        if (found.length === 0) {
            grid.appendChild(makeItem(cat, 'images/under-construction.png', `${cat.alt}（準備中）`));
        } else {
            found.forEach(num => {
                grid.appendChild(makeItem(cat, `images/${cat.prefix}${num}.png`, `${cat.alt} ${num}`));
            });
        }
    });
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
    // ファイル名（school1 など）からタイトル・情報を引く
    const base = src.split('/').pop().replace('.png', '');
    const info = GALLERY_INFO[base] || null;
    img.onclick = () => openModal(img, info);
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

// モーダル（画像＋タイトル・情報のポップアップ）
function openModal(imgElement, info) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';

    const box = document.createElement('div');
    box.className = 'modal-box';

    const img = document.createElement('img');
    img.src = imgElement.src;
    img.alt = imgElement.alt || '';
    img.className = 'modal-img';
    box.appendChild(img);

    // タイトル・情報が登録されている場合だけ、説明の枠を出す
    if (info && (info.title || info.info)) {
        const caption = document.createElement('div');
        caption.className = 'modal-caption';
        if (info.title) {
            const title = document.createElement('p');
            title.className = 'modal-title';
            title.textContent = info.title;
            caption.appendChild(title);
        }
        if (info.info) {
            const text = document.createElement('p');
            text.className = 'modal-info';
            text.textContent = info.info;
            caption.appendChild(text);
        }
        box.appendChild(caption);
    }

    modal.appendChild(box);
    modal.onclick = () => modal.remove(); // 枠の外クリックで閉じる
    box.onclick = e => e.stopPropagation(); // 枠の中のクリックでは閉じない
    document.body.appendChild(modal);
}