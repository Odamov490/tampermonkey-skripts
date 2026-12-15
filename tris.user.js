// ==UserScript==
// @name         TRIS Ariza Raqamlarini Nusxalash + Tetris & Snake
// @namespace    http://tampermonkey.net/
// @version      1.4
// @description  Jadvaldagi dublikatsiz ariza raqamlari va sertifikatlashtirish organi nomini nusxalaydi + rivojlangan Tetris va Snake o'yinlari
// @match        *://labaratoriya.tris.uz/*
// @grant        GM_setClipboard
// @updateURL    https://raw.githubusercontent.com/Odamov490/tampermonkey-skripts/main/tris.user.js
// @downloadURL  https://raw.githubusercontent.com/Odamov490/tampermonkey-skripts/main/tris.user.js
// ==/UserScript==

(function () {
    'use strict';

    let activeKeyHandler = null;

    function setActiveKeyHandler(fn) {
        if (activeKeyHandler) {
            document.removeEventListener('keydown', activeKeyHandler);
            activeKeyHandler = null;
        }
        if (fn) {
            activeKeyHandler = fn;
            document.addEventListener('keydown', activeKeyHandler);
        }
    }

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

    function snakeOynasiniYopish() {
        const overlay = document.getElementById('tm-snake-overlay');
        if (overlay) {
            overlay.style.display = 'none';
            if (typeof overlay._tmPause === 'function') overlay._tmPause();
        }
        if (activeKeyHandler) {
            document.removeEventListener('keydown', activeKeyHandler);
            activeKeyHandler = null;
        }
    }

    function tetrisOynasiniYopish() {
        const overlay = document.getElementById('tm-tetris-overlay');
        if (overlay) {
            overlay.style.display = 'none';
            if (typeof overlay._tmPause === 'function') overlay._tmPause();
        }
        if (activeKeyHandler) {
            document.removeEventListener('keydown', activeKeyHandler);
            activeKeyHandler = null;
        }
    }

    function tetrisOynasiniOch() {
        snakeOynasiniYopish();

        const existing = document.getElementById('tm-tetris-overlay');
        if (existing) {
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
            position: 'relative',
            backgroundColor: '#0f172a',
            color: '#f8fafc',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '16px 20px 22px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            maxWidth: '95vw',
            maxHeight: '94vh',
            overflow: 'hidden',
            boxSizing: 'border-box'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap'
        });

        const titleWrap = document.createElement('div');
        Object.assign(titleWrap.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
        });
        titleWrap.innerHTML = `<strong style="font-size:16px;">🎮 TETRIS</strong>`;

        const sizePresets = document.createElement('div');
        Object.assign(sizePresets.style, {
            display: 'inline-flex',
            gap: '4px'
        });

        const presets = [
            { label: 'S', title: 'Kichik o‘lcham', block: 20 },
            { label: 'M', title: 'O‘rta o‘lcham', block: 26 },
            { label: 'L', title: 'Katta o‘lcham', block: 34 }
        ];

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

        header.appendChild(titleWrap);
        header.appendChild(closeBtn);

        const body = document.createElement('div');
        Object.assign(body.style, {
            display: 'flex',
            gap: '16px',
            alignItems: 'flex-start',
            flexWrap: 'wrap'
        });

        const canvas = document.createElement('canvas');
        const COLS = 10;
        const ROWS = 20;
        let BLOCK = 26;
        canvas.width = COLS * BLOCK;
        canvas.height = ROWS * BLOCK;
        Object.assign(canvas.style, {
            backgroundColor: '#020617',
            border: '2px solid #334155',
            borderRadius: '6px',
            display: 'block'
        });
        const ctx = canvas.getContext('2d');

        const nextCanvas = document.createElement('canvas');
        nextCanvas.width = 4 * 20;
        nextCanvas.height = 4 * 20;
        Object.assign(nextCanvas.style, {
            backgroundColor: '#020617',
            border: '1px solid #334155',
            borderRadius: '6px',
            display: 'block',
            marginTop: '6px'
        });
        const nextCtx = nextCanvas.getContext('2d');

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: '140px',
            fontSize: '13px'
        });

        const scoreBox = document.createElement('div');
        Object.assign(scoreBox.style, {
            background: '#1e293b',
            padding: '10px',
            borderRadius: '8px',
            lineHeight: '1.65'
        });
        scoreBox.innerHTML = `
            <div>Ball: <b id="tm-t-score">0</b></div>
            <div>Rekord: <b id="tm-t-best">0</b></div>
            <div>Qator: <b id="tm-t-lines">0</b></div>
            <div>Daraja: <b id="tm-t-level">1</b></div>
        `;

        const nextBox = document.createElement('div');
        Object.assign(nextBox.style, {
            background: '#1e293b',
            padding: '10px',
            borderRadius: '8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
        });
        nextBox.innerHTML = `<div style="font-size:12px;color:#cbd5e1;">Keyingi figura</div>`;
        nextBox.appendChild(nextCanvas);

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
            lineHeight: '1.55'
        });
        helpBox.innerHTML = `
            <div><b>← / →</b> : Chap / O‘ng</div>
            <div><b>Space / ↑ / X</b> : Aylantirish</div>
            <div><b>↓</b> : Tezroq tushirish</div>
            <div><b>Enter</b> : Pastga tashlash</div>
            <div><b>P</b> : Pauza</div>
        `;

        sidebar.appendChild(scoreBox);
        sidebar.appendChild(nextBox);
        sidebar.appendChild(restartBtn);
        sidebar.appendChild(helpBox);

        body.appendChild(canvas);
        body.appendChild(sidebar);

        // Burchakdan o'lchamni tortib o'zgartirish tutqichi
        const resizeHandle = document.createElement('div');
        resizeHandle.title = 'O‘lchamni o‘zgartirish uchun torting';
        resizeHandle.innerText = '⤢';
        Object.assign(resizeHandle.style, {
            position: 'absolute',
            right: '6px',
            bottom: '4px',
            width: '22px',
            height: '22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#94a3b8',
            fontSize: '14px',
            cursor: 'nwse-resize',
            userSelect: 'none'
        });

        presets.forEach(p => {
            const b = document.createElement('button');
            b.type = 'button';
            b.innerText = p.label;
            b.title = p.title;
            Object.assign(b.style, {
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: '700',
                backgroundColor: '#1e293b',
                color: '#e2e8f0',
                border: '1px solid #475569',
                borderRadius: '5px',
                cursor: 'pointer'
            });
            b.addEventListener('click', () => applyBlockSize(p.block));
            sizePresets.appendChild(b);
        });
        titleWrap.appendChild(sizePresets);

        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(resizeHandle);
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

        let board, current, nextPieceObj, score, bestScore, lines, level, dropCounter, dropInterval, lastTime, animId, gameOver, paused;
        bestScore = Number(localStorage.getItem('tm_tetris_best') || 0);

        function applyBlockSize(newBlock) {
            const maxByHeight = Math.floor((window.innerHeight * 0.76) / ROWS);
            const maxByWidth = Math.floor((window.innerWidth * 0.58) / COLS);
            const clamped = Math.max(15, Math.min(40, newBlock, maxByHeight, maxByWidth));
            BLOCK = clamped;
            canvas.width = COLS * BLOCK;
            canvas.height = ROWS * BLOCK;
            draw();
            drawNext();
        }

        // Sichqoncha bilan tortib o'lchamni o'zgartirish
        let resizing = false;
        let startX = 0;
        let startY = 0;
        let startBlock = BLOCK;

        resizeHandle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            resizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startBlock = BLOCK;
        });

        window.addEventListener('mousemove', (e) => {
            if (!resizing) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const delta = Math.max(dx / COLS, dy / ROWS);
            applyBlockSize(Math.round(startBlock + delta));
        });

        window.addEventListener('mouseup', () => {
            resizing = false;
        });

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
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
                lines += cleared;
                level = Math.floor(lines / 10) + 1;
                dropInterval = Math.max(110, 800 - (level - 1) * 70);
                statYangilash();
            }
        }

        function statYangilash() {
            document.getElementById('tm-t-score').innerText = score;
            document.getElementById('tm-t-best').innerText = bestScore;
            document.getElementById('tm-t-lines').innerText = lines;
            document.getElementById('tm-t-level').innerText = level;
        }

        function spawnNext() {
            current = nextPieceObj || randomPiece();
            current.x = Math.floor(COLS / 2) - Math.floor(current.matrix[0].length / 2);
            current.y = 0;
            nextPieceObj = randomPiece();
            drawNext();
            if (collide(board, current)) {
                gameOver = true;
            }
        }

        function hardDrop() {
            while (!collide(board, { ...current, y: current.y + 1 })) {
                current.y++;
                score += 2;
            }
            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem('tm_tetris_best', String(bestScore));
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

        function drawCell(targetCtx, x, y, color, size) {
            targetCtx.fillStyle = color;
            targetCtx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
            targetCtx.fillStyle = 'rgba(255,255,255,0.22)';
            targetCtx.fillRect(x * size + 1, y * size + 1, size - 2, Math.max(2, Math.floor(size * 0.16)));
        }

        function drawNext() {
            nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
            if (!nextPieceObj) return;
            const s = 18;
            const offsetX = Math.floor((4 - nextPieceObj.matrix[0].length) / 2);
            const offsetY = Math.floor((4 - nextPieceObj.matrix.length) / 2);
            nextPieceObj.matrix.forEach((row, y) => {
                row.forEach((val, x) => {
                    if (val) drawCell(nextCtx, x + offsetX, y + offsetY, nextPieceObj.color, s);
                });
            });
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

            // Ghost (tushish nuqtasi soyasi)
            if (current && !gameOver) {
                let ghostY = current.y;
                while (!collide(board, { ...current, y: ghostY + 1 })) {
                    ghostY++;
                }
                current.matrix.forEach((row, dy) => {
                    row.forEach((val, dx) => {
                        if (val && ghostY + dy >= 0) {
                            ctx.strokeStyle = current.color;
                            ctx.lineWidth = 1.5;
                            ctx.strokeRect(
                                (current.x + dx) * BLOCK + 2,
                                (ghostY + dy) * BLOCK + 2,
                                BLOCK - 4,
                                BLOCK - 4
                            );
                        }
                    });
                });
            }

            for (let y = 0; y < ROWS; y++) {
                for (let x = 0; x < COLS; x++) {
                    if (board[y][x]) drawCell(ctx, x, y, board[y][x], BLOCK);
                }
            }

            if (current && !gameOver) {
                current.matrix.forEach((row, dy) => {
                    row.forEach((val, dx) => {
                        if (val && current.y + dy >= 0) {
                            drawCell(ctx, current.x + dx, current.y + dy, current.color, BLOCK);
                        }
                    });
                });
            }

            if (paused || gameOver) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.74)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#f8fafc';
                ctx.font = `bold ${Math.max(16, Math.round(BLOCK * 0.75))}px system-ui, sans-serif`;
                ctx.textAlign = 'center';
                ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', canvas.width / 2, canvas.height / 2 - 8);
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
            nextPieceObj = randomPiece();
            statYangilash();
            spawnNext();
            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(loop);
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' ', 'Spacebar', 'Enter'].includes(e.key)) {
                e.preventDefault();
            }
            if (e.key === 'Escape') {
                tetrisOynasiniYopish();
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
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
                statYangilash();
            } else if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'ArrowUp' || e.key === 'x' || e.key === 'X') {
                rotatePiece();
            } else if (e.key === 'Enter') {
                hardDrop();
            }
        }

        overlay._tmPause = () => {
            paused = true;
            cancelAnimationFrame(animId);
        };

        overlay._tmResume = () => {
            if (!gameOver) paused = false;
            lastTime = performance.now();
            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(loop);
        };

        closeBtn.addEventListener('click', tetrisOynasiniYopish);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) tetrisOynasiniYopish();
        });
        restartBtn.addEventListener('click', resetGame);

        resetGame();
    }

    function snakeOynasiniOch() {
        tetrisOynasiniYopish();

        const existing = document.getElementById('tm-snake-overlay');
        if (existing) {
            existing.style.display = 'flex';
            if (typeof existing._tmResume === 'function') existing._tmResume();
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'tm-snake-overlay';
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
            padding: '16px 20px 20px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
        });
        header.innerHTML = `<strong style="font-size:16px;">🐍 SNAKE</strong>`;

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

        const GRID = 20;
        const CELL = 22;
        const canvas = document.createElement('canvas');
        canvas.width = GRID * CELL;
        canvas.height = GRID * CELL;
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
            minWidth: '130px',
            fontSize: '13px'
        });

        const scoreBox = document.createElement('div');
        Object.assign(scoreBox.style, {
            background: '#1e293b',
            padding: '10px',
            borderRadius: '8px',
            lineHeight: '1.65'
        });
        scoreBox.innerHTML = `
            <div>Ball: <b id="tm-s-score">0</b></div>
            <div>Rekord: <b id="tm-s-best">0</b></div>
            <div>Uzunlik: <b id="tm-s-len">3</b></div>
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
            lineHeight: '1.55'
        });
        helpBox.innerHTML = `
            <div><b>← ↑ ↓ →</b> yoki <b>WASD</b></div>
            <div><b>P</b> : Pauza</div>
            <div><b>Esc</b> : Yopish</div>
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

        let snake, dir, nextDir, food, score, bestScore, gameOver, paused, timerId;
        bestScore = Number(localStorage.getItem('tm_snake_best') || 0);

        function spawnFood() {
            while (true) {
                const candidate = {
                    x: Math.floor(Math.random() * GRID),
                    y: Math.floor(Math.random() * GRID)
                };
                if (!snake.some(seg => seg.x === candidate.x && seg.y === candidate.y)) {
                    return candidate;
                }
            }
        }

        function statYangilash() {
            document.getElementById('tm-s-score').innerText = score;
            document.getElementById('tm-s-best').innerText = bestScore;
            document.getElementById('tm-s-len').innerText = snake.length;
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1;
            for (let i = 1; i < GRID; i++) {
                ctx.beginPath();
                ctx.moveTo(i * CELL, 0);
                ctx.lineTo(i * CELL, canvas.height);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(0, i * CELL);
                ctx.lineTo(canvas.width, i * CELL);
                ctx.stroke();
            }

            // Ovqat
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.38, 0, Math.PI * 2);
            ctx.fill();

            // Ilon
            snake.forEach((seg, idx) => {
                ctx.fillStyle = idx === 0 ? '#4ade80' : '#16a34a';
                ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
            });

            if (paused || gameOver) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.74)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 20px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', canvas.width / 2, canvas.height / 2 - 8);
                ctx.font = '13px system-ui, sans-serif';
                ctx.fillStyle = '#94a3b8';
                ctx.fillText(
                    gameOver ? '“Qayta boshlash”ni bosing' : 'Davom etish uchun P ni bosing',
                    canvas.width / 2,
                    canvas.height / 2 + 18
                );
            }
        }

        function tick() {
            if (overlay.style.display === 'none' || gameOver || paused) return;

            dir = nextDir;
            const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

            if (
                head.x < 0 ||
                head.x >= GRID ||
                head.y < 0 ||
                head.y >= GRID ||
                snake.some(seg => seg.x === head.x && seg.y === head.y)
            ) {
                gameOver = true;
                draw();
                return;
            }

            snake.unshift(head);

            if (head.x === food.x && head.y === food.y) {
                score += 10;
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_snake_best', String(bestScore));
                }
                food = spawnFood();
                statYangilash();
            } else {
                snake.pop();
            }

            draw();
        }

        function startLoop() {
            clearInterval(timerId);
            timerId = setInterval(tick, 125);
        }

        function resetGame() {
            snake = [
                { x: 10, y: 10 },
                { x: 9, y: 10 },
                { x: 8, y: 10 }
            ];
            dir = { x: 1, y: 0 };
            nextDir = { x: 1, y: 0 };
            score = 0;
            gameOver = false;
            paused = false;
            food = spawnFood();
            statYangilash();
            setActiveKeyHandler(handleKey);
            draw();
            startLoop();
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            const key = e.key.toLowerCase();
            if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', ' '].includes(key)) {
                e.preventDefault();
            }
            if (e.key === 'Escape') {
                snakeOynasiniYopish();
                return;
            }
            if (key === 'p') {
                if (!gameOver) {
                    paused = !paused;
                    draw();
                }
                return;
            }
            if (gameOver || paused) return;

            if ((key === 'arrowleft' || key === 'a') && dir.x !== 1) {
                nextDir = { x: -1, y: 0 };
            } else if ((key === 'arrowright' || key === 'd') && dir.x !== -1) {
                nextDir = { x: 1, y: 0 };
            } else if ((key === 'arrowup' || key === 'w') && dir.y !== 1) {
                nextDir = { x: 0, y: -1 };
            } else if ((key === 'arrowdown' || key === 's') && dir.y !== -1) {
                nextDir = { x: 0, y: 1 };
            }
        }

        overlay._tmPause = () => {
            paused = true;
            clearInterval(timerId);
        };

        overlay._tmResume = () => {
            if (!gameOver) paused = false;
            setActiveKeyHandler(handleKey);
            draw();
            startLoop();
        };

        closeBtn.addEventListener('click', snakeOynasiniYopish);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) snakeOynasiniYopish();
        });
        restartBtn.addEventListener('click', resetGame);

        resetGame();
    }

    function tugmalarQoshish() {
        if (
            document.getElementById('tm-copy-ariza-btn') ||
            document.getElementById('tm-tetris-btn') ||
            document.getElementById('tm-snake-btn')
        ) return;

        const buttons = Array.from(document.querySelectorAll('button, a'));
        const filtrBtn = buttons.find(el => el.innerText.trim() === 'Filtr');
        const exportBtn = buttons.find(el => el.innerText.trim() === 'Export');

        if (!filtrBtn || !exportBtn) return;

        // 1. Snake tugmasi — "Filtr" tugmasidan chap tomonda (eng chapda)
        const snakeBtn = document.createElement('button');
        snakeBtn.id = 'tm-snake-btn';
        snakeBtn.type = 'button';
        snakeBtn.innerText = 'Snake';
        birXilDizaynBer(snakeBtn, filtrBtn, '#0d9488', '#0f766e', '#0f766e', 'left');
        snakeBtn.addEventListener('click', snakeOynasiniOch);

        // 2. Tetris tugmasi — "Filtr" tugmasidan chap tomonda (Snake yonida)
        const tetrisBtn = document.createElement('button');
        tetrisBtn.id = 'tm-tetris-btn';
        tetrisBtn.type = 'button';
        tetrisBtn.innerText = 'Tetris';
        birXilDizaynBer(tetrisBtn, filtrBtn, '#4f46e5', '#4338ca', '#4338ca', 'left');
        tetrisBtn.addEventListener('click', tetrisOynasiniOch);

        filtrBtn.parentNode.insertBefore(snakeBtn, filtrBtn);
        filtrBtn.parentNode.insertBefore(tetrisBtn, filtrBtn);

        // 3. Arizalarni nusxalash tugmasi — "Export" tugmasidan o'ng tomonda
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