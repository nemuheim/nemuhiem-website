// タグによるフィルタリング処理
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