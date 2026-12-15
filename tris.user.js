// ==UserScript==
// @name         TRIS Ariza Raqamlarini Nusxalash + Tetris
// @namespace    http://tampermonkey.net/
// @version      1.3
// @description  Jadvaldagi dublikatsiz ariza raqamlari va sertifikatlashtirish organi nomini nusxalaydi + Tetris o'yini
// @match        *://labaratoriya.tris.uz/*
// @grant        GM_setClipboard
// @updateURL    https://raw.githubusercontent.com/Odamov490/tampermonkey-skripts/main/tris.user.js
// @downloadURL  https://raw.githubusercontent.com/Odamov490/tampermonkey-skripts/main/tris.user.js
// ==/UserScript==

(function () {
    'use strict';

    function birXilDizaynBer(btn, referenceBtn, bgColor, borderColor, hoverColor, marginSide = 'right') {
        const computed = window.getComputedStyle(referenceBtn);
        const rect = referenceBtn.getBoundingClientRect();

        Object.assign(btn.style, {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            verticalAlign: 'middle',
            height: rect.height > 0 ? `${rect.height}px` : computed.height,
            minHeight: rect.height > 0 ? `${rect.height}px` : computed.minHeight,
            lineHeight: '1',
            padding: '0 14px',
            marginLeft: marginSide === 'left' ? '0' : '8px',
            marginRight: marginSide === 'left' ? '8px' : '0',
            backgroundColor: bgColor,
            color: '#ffffff',
            border: `1px solid ${borderColor}`,
            borderRadius: computed.borderRadius || '6px',
            cursor: 'pointer',
            fontFamily: computed.fontFamily,
            fontSize: computed.fontSize,
            fontWeight: computed.fontWeight,
            boxSizing: 'border-box',
            whiteSpace: 'nowrap',
            transition: 'background-color 0.2s'
        });

        btn.onmouseover = () => {
            if (!btn.dataset.active) btn.style.backgroundColor = hoverColor;
        };
        btn.onmouseout = () => {
            if (!btn.dataset.active) btn.style.backgroundColor = bgColor;
        };
    }

    function tetrisOynasiniOch() {
        if (document.getElementById('tm-tetris-overlay')) {
            const existing = document.getElementById('tm-tetris-overlay');
            existing.style.display = 'flex';
            if (typeof existing._tmResume === 'function') existing._tmResume();
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'tm-tetris-overlay';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            backgroundColor: 'rgba(15, 23, 42, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            backgroundColor: '#0f172a',
            color: '#f8fafc',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '18px 22px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            minWidth: '340px'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
        });
        header.innerHTML = `<strong style="font-size:16px;">🎮 TETRIS</strong>`;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: '#1e293b',
            color: '#e2e8f0',
            border: '1px solid #475569',
            borderRadius: '6px',
            width: '30px',
            height: '30px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        header.appendChild(closeBtn);

        const body = document.createElement('div');
        Object.assign(body.style, {
            display: 'flex',
            gap: '16px',
            alignItems: 'flex-start'
        });

        const canvas = document.createElement('canvas');
        const COLS = 10;
        const ROWS = 20;
        const BLOCK = 24;
        canvas.width = COLS * BLOCK;
        canvas.height = ROWS * BLOCK;
        Object.assign(canvas.style, {
            backgroundColor: '#020617',
            border: '2px solid #334155',
            borderRadius: '6px',
            display: 'block'
        });
        const ctx = canvas.getContext('2d');

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: '125px',
            fontSize: '13px'
        });

        const scoreBox = document.createElement('div');
        Object.assign(scoreBox.style, {
            background: '#1e293b',
            padding: '10px',
            borderRadius: '8px',
            lineHeight: '1.6'
        });
        scoreBox.innerHTML = `
            <div>Ball: <b id="tm-t-score">0</b></div>
            <div>Qator: <b id="tm-t-lines">0</b></div>
            <div>Daraja: <b id="tm-t-level">1</b></div>
        `;

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.innerText = 'Qayta boshlash';
        Object.assign(restartBtn.style, {
            padding: '8px 10px',
            backgroundColor: '#16a34a',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600'
        });

        const helpBox = document.createElement('div');
        Object.assign(helpBox.style, {
            background: '#1e293b',
            padding: '10px',
            borderRadius: '8px',
            fontSize: '11.5px',
            color: '#cbd5e1',
            lineHeight: '1.5'
        });
        helpBox.innerHTML = `
            <div><b>← / →</b> : Chap / O‘ng</div>
            <div><b>↑ / X</b> : Aylantirish</div>
            <div><b>↓</b> : Tezroq tushirish</div>
            <div><b>Space</b> : Pastga tashlash</div>
            <div><b>P</b> : Pauza</div>
        `;

        sidebar.appendChild(scoreBox);
        sidebar.appendChild(restartBtn);
        sidebar.appendChild(helpBox);

        body.appendChild(canvas);
        body.appendChild(sidebar);

        modal.appendChild(header);
        modal.appendChild(body);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const SHAPES = [
            [[1, 1, 1, 1]],
            [[1, 1], [1, 1]],
            [[0, 1, 0], [1, 1, 1]],
            [[1, 0, 0], [1, 1, 1]],
            [[0, 0, 1], [1, 1, 1]],
            [[0, 1, 1], [1, 1, 0]],
            [[1, 1, 0], [0, 1, 1]]
        ];

        const COLORS = [
            '#06b6d4',
            '#eab308',
            '#a855f7',
            '#3b82f6',
            '#f97316',
            '#22c55e',
            '#ef4444'
        ];

        let board, current, score, lines, level, dropCounter, dropInterval, lastTime, animId, gameOver, paused;

        function createBoard() {
            return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        }

        function randomPiece() {
            const idx = Math.floor(Math.random() * SHAPES.length);
            const matrix = SHAPES[idx].map(r => [...r]);
            return {
                matrix,
                color: COLORS[idx],
                x: Math.floor(COLS / 2) - Math.floor(matrix[0].length / 2),
                y: 0
            };
        }

        function collide(b, p) {
            for (let y = 0; y < p.matrix.length; y++) {
                for (let x = 0; x < p.matrix[y].length; x++) {
                    if (p.matrix[y][x]) {
                        const nx = p.x + x;
                        const ny = p.y + y;
                        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
                        if (ny >= 0 && b[ny][nx]) return true;
                    }
                }
            }
            return false;
        }

        function merge(b, p) {
            p.matrix.forEach((row, y) => {
                row.forEach((val, x) => {
                    if (val && p.y + y >= 0) {
                        b[p.y + y][p.x + x] = p.color;
                    }
                });
            });
        }

        function rotateMatrix(matrix) {
            const rows = matrix.length;
            const cols = matrix[0].length;
            const res = Array.from({ length: cols }, () => Array(rows).fill(0));
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    res[x][rows - 1 - y] = matrix[y][x];
                }
            }
            return res;
        }

        function rotatePiece() {
            const old = current.matrix;
            current.matrix = rotateMatrix(current.matrix);
            if (collide(board, current)) {
                current.x += 1;
                if (collide(board, current)) {
                    current.x -= 2;
                    if (collide(board, current)) {
                        current.x += 1;
                        current.matrix = old;
                    }
                }
            }
        }

        function clearLines() {
            let cleared = 0;
            outer: for (let y = ROWS - 1; y >= 0; y--) {
                for (let x = 0; x < COLS; x++) {
                    if (!board[y][x]) continue outer;
                }
                const row = board.splice(y, 1)[0].fill(0);
                board.unshift(row);
                cleared++;
                y++;
            }
            if (cleared > 0) {
                const points = [0, 100, 300, 500, 800];
                score += (points[cleared] || cleared * 200) * level;
                lines += cleared;
                level = Math.floor(lines / 10) + 1;
                dropInterval = Math.max(120, 800 - (level - 1) * 70);
                statYangilash();
            }
        }

        function statYangilash() {
            document.getElementById('tm-t-score').innerText = score;
            document.getElementById('tm-t-lines').innerText = lines;
            document.getElementById('tm-t-level').innerText = level;
        }

        function spawnNext() {
            current = randomPiece();
            if (collide(board, current)) {
                gameOver = true;
            }
        }

        function hardDrop() {
            while (!collide(board, { ...current, y: current.y + 1 })) {
                current.y++;
                score += 2;
            }
            merge(board, current);
            clearLines();
            spawnNext();
            statYangilash();
        }

        function stepDown() {
            current.y++;
            if (collide(board, current)) {
                current.y--;
                merge(board, current);
                clearLines();
                spawnNext();
                statYangilash();
            }
            dropCounter = 0;
        }

        function drawCell(x, y, color) {
            ctx.fillStyle = color;
            ctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, 4);
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1;
            for (let x = 1; x < COLS; x++) {
                ctx.beginPath();
                ctx.moveTo(x * BLOCK, 0);
                ctx.lineTo(x * BLOCK, canvas.height);
                ctx.stroke();
            }
            for (let y = 1; y < ROWS; y++) {
                ctx.beginPath();
                ctx.moveTo(0, y * BLOCK);
                ctx.lineTo(canvas.width, y * BLOCK);
                ctx.stroke();
            }

            for (let y = 0; y < ROWS; y++) {
                for (let x = 0; x < COLS; x++) {
                    if (board[y][x]) drawCell(x, y, board[y][x]);
                }
            }

            if (current && !gameOver) {
                current.matrix.forEach((row, dy) => {
                    row.forEach((val, dx) => {
                        if (val && current.y + dy >= 0) {
                            drawCell(current.x + dx, current.y + dy, current.color);
                        }
                    });
                });
            }

            if (paused || gameOver) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 20px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', canvas.width / 2, canvas.height / 2 - 6);
                ctx.font = '13px system-ui, sans-serif';
                ctx.fillStyle = '#94a3b8';
                ctx.fillText(
                    gameOver ? '“Qayta boshlash”ni bosing' : 'Davom etish uchun P ni bosing',
                    canvas.width / 2,
                    canvas.height / 2 + 18
                );
            }
        }

        function loop(time = 0) {
            if (overlay.style.display === 'none') return;
            const delta = time - lastTime;
            lastTime = time;

            if (!gameOver && !paused) {
                dropCounter += delta;
                if (dropCounter > dropInterval) {
                    stepDown();
                }
            }

            draw();
            animId = requestAnimationFrame(loop);
        }

        function resetGame() {
            board = createBoard();
            score = 0;
            lines = 0;
            level = 1;
            dropCounter = 0;
            dropInterval = 800;
            lastTime = performance.now();
            gameOver = false;
            paused = false;
            statYangilash();
            spawnNext();
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(loop);
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', ' '].includes(e.key)) {
                e.preventDefault();
            }
            if (e.key === 'Escape') {
                yopish();
                return;
            }
            if (e.key === 'p' || e.key === 'P') {
                if (!gameOver) {
                    paused = !paused;
                    draw();
                }
                return;
            }
            if (gameOver || paused) return;

            if (e.key === 'ArrowLeft') {
                current.x--;
                if (collide(board, current)) current.x++;
            } else if (e.key === 'ArrowRight') {
                current.x++;
                if (collide(board, current)) current.x--;
            } else if (e.key === 'ArrowDown') {
                stepDown();
                score += 1;
                statYangilash();
            } else if (e.key === 'ArrowUp' || e.key === 'x' || e.key === 'X') {
                rotatePiece();
            } else if (e.key === ' ') {
                hardDrop();
            }
        }

        function yopish() {
            overlay.style.display = 'none';
            paused = true;
            cancelAnimationFrame(animId);
            document.removeEventListener('keydown', handleKey);
        }

        overlay._tmResume = () => {
            if (!gameOver) paused = false;
            lastTime = performance.now();
            document.removeEventListener('keydown', handleKey);
            document.addEventListener('keydown', handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(loop);
        };

        closeBtn.addEventListener('click', yopish);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) yopish();
        });
        restartBtn.addEventListener('click', resetGame);
        document.addEventListener('keydown', handleKey);

        resetGame();
    }

    function tugmalarQoshish() {
        if (document.getElementById('tm-copy-ariza-btn') || document.getElementById('tm-tetris-btn')) return;

        const buttons = Array.from(document.querySelectorAll('button, a'));
        const filtrBtn = buttons.find(el => el.innerText.trim() === 'Filtr');
        const exportBtn = buttons.find(el => el.innerText.trim() === 'Export');

        if (!filtrBtn || !exportBtn) return;

        // 1. Tetris tugmasi — "Filtr" tugmasidan chap tomonda
        const tetrisBtn = document.createElement('button');
        tetrisBtn.id = 'tm-tetris-btn';
        tetrisBtn.type = 'button';
        tetrisBtn.innerText = 'Tetris';
        birXilDizaynBer(tetrisBtn, filtrBtn, '#4f46e5', '#4338ca', '#4338ca', 'left');

        tetrisBtn.addEventListener('click', () => {
            tetrisOynasiniOch();
        });

        filtrBtn.parentNode.insertBefore(tetrisBtn, filtrBtn);

        // 2. Arizalarni nusxalash tugmasi — "Export" tugmasidan o'ng tomonda
        const copyBtn = document.createElement('button');
        copyBtn.id = 'tm-copy-ariza-btn';
        copyBtn.type = 'button';
        copyBtn.innerText = 'Arizalarni nusxalash';
        birXilDizaynBer(copyBtn, exportBtn, '#16a34a', '#15803d', '#15803d', 'right');

        copyBtn.addEventListener('click', () => {
            const rows = document.querySelectorAll('table tbody tr');
            const arizalar = new Set();
            const organlar = new Set();

            rows.forEach(row => {
                const cols = row.querySelectorAll('td');
                if (cols.length >= 7) {
                    const ariza = cols[4]?.innerText.trim();
                    const organ = cols[6]?.innerText.trim();

                    if (ariza && /^\d+$/.test(ariza)) {
                        arizalar.add(ariza);
                    }
                    if (organ && ariza && /^\d+$/.test(ariza)) {
                        organlar.add(organ);
                    }
                }
            });

            if (arizalar.size === 0) {
                alert('Jadvalda ariza raqamlari topilmadi!');
                return;
            }

            const natija = [...arizalar, ...organlar].join('\n');

            if (typeof GM_setClipboard !== 'undefined') {
                GM_setClipboard(natija);
            } else {
                navigator.clipboard.writeText(natija);
            }

            const aslMatn = copyBtn.innerText;
            copyBtn.dataset.active = '1';
            copyBtn.innerText = `✓ Nusxalandi (${arizalar.size} ta)`;
            copyBtn.style.backgroundColor = '#0284c7';
            copyBtn.style.borderColor = '#0369a1';

            setTimeout(() => {
                delete copyBtn.dataset.active;
                copyBtn.innerText = aslMatn;
                copyBtn.style.backgroundColor = '#16a34a';
                copyBtn.style.borderColor = '#15803d';
            }, 2500);
        });

        exportBtn.parentNode.insertBefore(copyBtn, exportBtn.nextSibling);
    }

    const observer = new MutationObserver(() => tugmalarQoshish());
    observer.observe(document.body, { childList: true, subtree: true });

    tugmalarQoshish();
})();