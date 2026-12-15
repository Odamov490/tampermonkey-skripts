// ==UserScript==
// @name         TRIS Ariza Raqamlarini Nusxalash + Tetris, Snake, Shashka & 2048
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Jadvaldagi dublikatsiz ariza raqamlari va sertifikatlashtirish organi nomini nusxalaydi + Tetris, Iloncha, Shashka va 2048 o'yinlari (qisman kattalashtirish + Full Screen)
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

    /**
     * Har bir o'yin oynasi uchun qisman kattalashtirish (scale) va Full Screen boshqaruvi
     */
    function createWindowControls(overlay, modal, storageKey, onResizeCallback) {
        const scales = [0.85, 1.0, 1.2, 1.4];
        let scaleIdx = Number(localStorage.getItem(storageKey) ?? 1);
        if (scaleIdx < 0 || scaleIdx >= scales.length) scaleIdx = 1;

        const wrap = document.createElement('div');
        Object.assign(wrap.style, {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px'
        });

        const btnStyle = {
            background: 'rgba(30, 41, 59, 0.9)',
            color: '#e2e8f0',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            borderRadius: '7px',
            height: '30px',
            padding: '0 8px',
            cursor: 'pointer',
            fontSize: '11.5px',
            fontWeight: '700',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            userSelect: 'none'
        };

        const zoomOutBtn = document.createElement('button');
        zoomOutBtn.type = 'button';
        zoomOutBtn.innerText = '🔍-';
        zoomOutBtn.title = 'Qisman kichraytirish';
        Object.assign(zoomOutBtn.style, btnStyle);

        const zoomLabelBtn = document.createElement('button');
        zoomLabelBtn.type = 'button';
        zoomLabelBtn.title = '100% ga qaytarish';
        Object.assign(zoomLabelBtn.style, btnStyle);

        const zoomInBtn = document.createElement('button');
        zoomInBtn.type = 'button';
        zoomInBtn.innerText = '🔍+';
        zoomInBtn.title = 'Qisman kattalashtirish';
        Object.assign(zoomInBtn.style, btnStyle);

        const fullBtn = document.createElement('button');
        fullBtn.type = 'button';
        fullBtn.innerText = '⛶ Full';
        fullBtn.title = 'To‘liq ekran (Full Screen)';
        Object.assign(fullBtn.style, {
            ...btnStyle,
            background: 'rgba(37, 99, 235, 0.25)',
            border: '1px solid rgba(96, 165, 250, 0.45)',
            color: '#bfdbfe'
        });

        function isFullscreenActive() {
            return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
        }

        function applyScale() {
            const s = scales[scaleIdx];
            zoomLabelBtn.innerText = `${Math.round(s * 100)}%`;
            localStorage.setItem(storageKey, String(scaleIdx));

            if (isFullscreenActive()) {
                modal.style.transform = `scale(${Math.max(1, s)})`;
                modal.style.transformOrigin = 'center center';
            } else {
                modal.style.transform = s === 1 ? '' : `scale(${s})`;
                modal.style.transformOrigin = 'center center';
            }

            if (typeof onResizeCallback === 'function') {
                requestAnimationFrame(onResizeCallback);
            }
        }

        function syncFullscreenUI() {
            const active = isFullscreenActive();
            fullBtn.innerText = active ? '🗗 Exit' : '⛶ Full';
            fullBtn.style.background = active ? 'rgba(22, 163, 74, 0.35)' : 'rgba(37, 99, 235, 0.25)';
            fullBtn.style.borderColor = active ? 'rgba(74, 222, 128, 0.6)' : 'rgba(96, 165, 250, 0.45)';
            applyScale();
        }

        async function toggleFullscreen() {
            try {
                if (!isFullscreenActive()) {
                    const target = overlay;
                    if (target.requestFullscreen) {
                        await target.requestFullscreen();
                    } else if (target.webkitRequestFullscreen) {
                        target.webkitRequestFullscreen();
                    }
                } else {
                    if (document.exitFullscreen) {
                        await document.exitFullscreen();
                    } else if (document.webkitExitFullscreen) {
                        document.webkitExitFullscreen();
                    }
                }
            } catch (_) {
                // Fullscreen bloklangan holatda ham oynani kattalashtirish ishlashi uchun zaxira
                scaleIdx = scaleIdx === scales.length - 1 ? 1 : scales.length - 1;
                applyScale();
            }
        }

        zoomOutBtn.addEventListener('click', () => {
            if (scaleIdx > 0) {
                scaleIdx--;
                applyScale();
            }
        });

        zoomLabelBtn.addEventListener('click', () => {
            scaleIdx = 1;
            applyScale();
        });

        zoomInBtn.addEventListener('click', () => {
            if (scaleIdx < scales.length - 1) {
                scaleIdx++;
                applyScale();
            }
        });

        fullBtn.addEventListener('click', toggleFullscreen);
        document.addEventListener('fullscreenchange', syncFullscreenUI);
        document.addEventListener('webkitfullscreenchange', syncFullscreenUI);

        applyScale();
        wrap.appendChild(zoomOutBtn);
        wrap.appendChild(zoomLabelBtn);
        wrap.appendChild(zoomInBtn);
        wrap.appendChild(fullBtn);

        return {
            element: wrap,
            exitFullscreenIfNeeded: async () => {
                try {
                    if (isFullscreenActive()) {
                        if (document.exitFullscreen) await document.exitFullscreen();
                        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
                    }
                } catch (_) {}
            }
        };
    }

    function snakeOynasiniYopish() {
        const overlay = document.getElementById('tm-snake-overlay');
        if (overlay) {
            overlay.style.display = 'none';
            if (typeof overlay._tmPause === 'function') overlay._tmPause();
            if (typeof overlay._tmExitFull === 'function') overlay._tmExitFull();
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
            if (typeof overlay._tmExitFull === 'function') overlay._tmExitFull();
        }
        if (activeKeyHandler) {
            document.removeEventListener('keydown', activeKeyHandler);
            activeKeyHandler = null;
        }
    }

    function shashkaOynasiniYopish() {
        const overlay = document.getElementById('tm-checkers-overlay');
        if (overlay) {
            overlay.style.display = 'none';
            if (typeof overlay._tmCleanup === 'function') overlay._tmCleanup();
            if (typeof overlay._tmExitFull === 'function') overlay._tmExitFull();
        }
        if (activeKeyHandler) {
            document.removeEventListener('keydown', activeKeyHandler);
            activeKeyHandler = null;
        }
    }

    function game2048OynasiniYopish() {
        const overlay = document.getElementById('tm-2048-overlay');
        if (overlay) {
            overlay.style.display = 'none';
            if (typeof overlay._tmExitFull === 'function') overlay._tmExitFull();
        }
        if (activeKeyHandler) {
            document.removeEventListener('keydown', activeKeyHandler);
            activeKeyHandler = null;
        }
    }

    function barchaOyinlarniYopish() {
        tetrisOynasiniYopish();
        snakeOynasiniYopish();
        shashkaOynasiniYopish();
        game2048OynasiniYopish();
    }

    /**
     * 1. TETRIS O'YINI
     */
    function tetrisOynasiniOch() {
        barchaOyinlarniYopish();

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
            backgroundColor: 'rgba(2, 6, 23, 0.85)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            padding: '12px'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            position: 'relative',
            background: 'linear-gradient(145deg, #0f172a 0%, #111827 55%, #090d16 100%)',
            color: '#f8fafc',
            border: '1px solid rgba(99, 102, 241, 0.35)',
            borderRadius: '16px',
            padding: '18px 22px 22px',
            boxShadow: '0 25px 65px rgba(0, 0, 0, 0.75)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            overflow: 'auto',
            boxSizing: 'border-box'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
            flexWrap: 'wrap'
        });

        const titleWrap = document.createElement('div');
        titleWrap.innerHTML = `<strong style="font-size:16px;letter-spacing:0.6px;color:#93c5fd;">🎮 TETRIS</strong>`;

        const rightControls = document.createElement('div');
        Object.assign(rightControls.style, { display: 'flex', alignItems: 'center', gap: '6px' });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: 'rgba(30, 41, 59, 0.9)',
            color: '#cbd5e1',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            borderRadius: '7px',
            width: '30px',
            height: '30px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        const winCtrl = createWindowControls(overlay, modal, 'tm_tetris_scale');
        rightControls.appendChild(winCtrl.element);
        rightControls.appendChild(closeBtn);

        header.appendChild(titleWrap);
        header.appendChild(rightControls);

        const body = document.createElement('div');
        Object.assign(body.style, { display: 'flex', gap: '18px', alignItems: 'flex-start', flexWrap: 'wrap' });

        const canvas = document.createElement('canvas');
        const COLS = 10;
        const ROWS = 20;
        const BLOCK = 27;
        canvas.width = COLS * BLOCK;
        canvas.height = ROWS * BLOCK;
        Object.assign(canvas.style, { backgroundColor: '#030712', borderRadius: '9px', display: 'block' });
        const ctx = canvas.getContext('2d');

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, { display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '155px', fontSize: '13px' });

        const statsBox = document.createElement('div');
        Object.assign(statsBox.style, {
            background: 'rgba(30, 41, 59, 0.72)',
            border: '1px solid rgba(148, 163, 184, 0.14)',
            borderRadius: '10px',
            padding: '10px 12px',
            lineHeight: '1.75'
        });
        statsBox.innerHTML = `
            <div>Ball: <b id="tm-t-score" style="color:#38bdf8;">0</b></div>
            <div>Rekord: <b id="tm-t-best" style="color:#facc15;">0</b></div>
            <div>Qator: <b id="tm-t-lines" style="color:#4ade80;">0</b></div>
        `;

        const pauseBtn = document.createElement('button');
        pauseBtn.type = 'button';
        pauseBtn.innerText = '⏸ Pauza';
        Object.assign(pauseBtn.style, {
            padding: '8px 10px',
            backgroundColor: '#334155',
            color: '#f8fafc',
            border: '1px solid #475569',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '12px'
        });

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.innerText = '↻ Yangi';
        Object.assign(restartBtn.style, {
            padding: '8px 10px',
            background: 'linear-gradient(135deg, #16a34a, #15803d)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '12px'
        });

        const helpBox = document.createElement('div');
        Object.assign(helpBox.style, {
            background: 'rgba(30, 41, 59, 0.55)',
            border: '1px solid rgba(148, 163, 184, 0.12)',
            padding: '9px 11px',
            borderRadius: '10px',
            fontSize: '11.5px',
            color: '#cbd5e1',
            lineHeight: '1.6'
        });
        helpBox.innerHTML = `
            <div><b>← / →</b> : Chap / O‘ng</div>
            <div><b>↑</b> : Aylantirish</div>
            <div><b>↓</b> : Pastga</div>
            <div><b>P</b> : Pauza</div>
        `;

        sidebar.appendChild(statsBox);
        sidebar.appendChild(pauseBtn);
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
        const COLORS = ['#06b6d4', '#eab308', '#a855f7', '#3b82f6', '#f97316', '#22c55e', '#ef4444'];

        let board, current, score, bestScore, lines, dropCounter, dropInterval, lastTime, animId, gameOver, paused;
        bestScore = Number(localStorage.getItem('tm_tetris_best') || 0);

        const createBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));
        const randomPiece = () => {
            const i = Math.floor(Math.random() * SHAPES.length);
            const matrix = SHAPES[i].map(r => [...r]);
            return { matrix, color: COLORS[i], x: Math.floor(COLS / 2) - Math.floor(matrix[0].length / 2), y: 0 };
        };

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
            p.matrix.forEach((row, y) => row.forEach((v, x) => {
                if (v && p.y + y >= 0) b[p.y + y][p.x + x] = p.color;
            }));
        }

        function rotate(m) {
            return m[0].map((_, c) => m.map(r => r[c]).reverse());
        }

        function clearLines() {
            let cleared = 0;
            for (let y = ROWS - 1; y >= 0; y--) {
                if (board[y].every(Boolean)) {
                    board.splice(y, 1);
                    board.unshift(Array(COLS).fill(null));
                    cleared++;
                    y++;
                }
            }
            if (cleared) {
                score += cleared * 100;
                lines += cleared;
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
                dropInterval = Math.max(120, 750 - lines * 25);
                updateStats();
            }
        }

        function updateStats() {
            document.getElementById('tm-t-score').innerText = score;
            document.getElementById('tm-t-best').innerText = bestScore;
            document.getElementById('tm-t-lines').innerText = lines;
        }

        function stepDown() {
            current.y++;
            if (collide(board, current)) {
                current.y--;
                merge(board, current);
                clearLines();
                current = randomPiece();
                if (collide(board, current)) gameOver = true;
            }
            dropCounter = 0;
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (let y = 0; y < ROWS; y++) {
                for (let x = 0; x < COLS; x++) {
                    if (board[y][x]) {
                        ctx.fillStyle = board[y][x];
                        ctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
                    }
                }
            }
            if (current && !gameOver) {
                current.matrix.forEach((row, dy) => row.forEach((v, dx) => {
                    if (v) {
                        ctx.fillStyle = current.color;
                        ctx.fillRect((current.x + dx) * BLOCK + 1, (current.y + dy) * BLOCK + 1, BLOCK - 2, BLOCK - 2);
                    }
                }));
            }
            if (paused || gameOver) {
                ctx.fillStyle = 'rgba(2,6,23,0.78)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 20px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', canvas.width / 2, canvas.height / 2);
            }
        }

        function loop(time = 0) {
            if (overlay.style.display === 'none') return;
            const dt = time - lastTime;
            lastTime = time;
            if (!gameOver && !paused) {
                dropCounter += dt;
                if (dropCounter > dropInterval) stepDown();
            }
            draw();
            animId = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (gameOver) return;
            paused = !paused;
            pauseBtn.innerText = paused ? '▶ Davom' : '⏸ Pauza';
            draw();
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
            if (e.key === 'Escape') { tetrisOynasiniYopish(); return; }
            if (e.key.toLowerCase() === 'p') { togglePause(); return; }
            if (gameOver || paused) return;
            if (e.key === 'ArrowLeft') { current.x--; if (collide(board, current)) current.x++; }
            else if (e.key === 'ArrowRight') { current.x++; if (collide(board, current)) current.x--; }
            else if (e.key === 'ArrowDown') stepDown();
            else if (e.key === 'ArrowUp') {
                const old = current.matrix;
                current.matrix = rotate(current.matrix);
                if (collide(board, current)) current.matrix = old;
            }
        }

        function resetGame() {
            board = createBoard();
            current = randomPiece();
            score = 0;
            lines = 0;
            dropCounter = 0;
            dropInterval = 750;
            lastTime = performance.now();
            gameOver = false;
            paused = false;
            pauseBtn.innerText = '⏸ Pauza';
            updateStats();
            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(loop);
        }

        overlay._tmPause = () => { paused = true; pauseBtn.innerText = '▶ Davom'; cancelAnimationFrame(animId); };
        overlay._tmResume = () => {
            if (!gameOver) { paused = false; pauseBtn.innerText = '⏸ Pauza'; }
            lastTime = performance.now();
            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(loop);
        };
        overlay._tmExitFull = winCtrl.exitFullscreenIfNeeded;

        closeBtn.addEventListener('click', tetrisOynasiniYopish);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) tetrisOynasiniYopish(); });
        pauseBtn.addEventListener('click', togglePause);
        restartBtn.addEventListener('click', resetGame);
        resetGame();
    }

    /**
     * 2. SNAKE (ILONCHA) O'YINI
     */
    function snakeOynasiniOch() {
        barchaOyinlarniYopish();
        const existing = document.getElementById('tm-snake-overlay');
        if (existing) {
            existing.style.display = 'flex';
            if (typeof existing._tmResume === 'function') existing._tmResume();
            return;
        }

        const gridSize = 20;
        const size = 400;
        const tile = size / gridSize;

        const overlay = document.createElement('div');
        overlay.id = 'tm-snake-overlay';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            backgroundColor: 'rgba(9,12,8,0.85)',
            backdropFilter: 'blur(7px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            padding: '12px'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            background: '#121810',
            color: '#f4f6f0',
            border: '1px solid rgba(163,177,138,0.28)',
            borderRadius: '16px',
            padding: '18px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            overflow: 'auto'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap'
        });
        header.innerHTML = `<strong style="color:#ccd5ae;font-size:16px;">🐍 ILONCHA</strong>`;

        const rightControls = document.createElement('div');
        Object.assign(rightControls.style, { display: 'flex', alignItems: 'center', gap: '6px' });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: '#253022',
            color: '#fff',
            border: '1px solid rgba(163,177,138,0.3)',
            borderRadius: '7px',
            width: '30px',
            height: '30px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        const winCtrl = createWindowControls(overlay, modal, 'tm_snake_scale');
        rightControls.appendChild(winCtrl.element);
        rightControls.appendChild(closeBtn);
        header.appendChild(rightControls);

        const body = document.createElement('div');
        Object.assign(body.style, { display: 'flex', gap: '14px', alignItems: 'flex-start', flexWrap: 'wrap' });

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        Object.assign(canvas.style, { background: '#1a2116', borderRadius: '10px', border: '1px solid #33412b' });
        const ctx = canvas.getContext('2d');

        const side = document.createElement('div');
        Object.assign(side.style, { display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '145px', fontSize: '13px' });
        side.innerHTML = `
            <div style="background:#1e291c;padding:10px;border-radius:10px;line-height:1.75;">
                <div>Ball: <b id="tm-s-score" style="color:#b5c99a;">0</b></div>
                <div>Rekord: <b id="tm-s-best" style="color:#dda15e;">0</b></div>
            </div>
        `;

        const pauseBtn = document.createElement('button');
        pauseBtn.type = 'button';
        pauseBtn.innerText = '⏸ Pauza';
        Object.assign(pauseBtn.style, {
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid rgba(163,177,138,0.3)',
            cursor: 'pointer',
            background: '#253022',
            color: '#f4f6f0',
            fontWeight: '600',
            fontSize: '12px'
        });

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.innerText = '↻ Qayta';
        Object.assign(restartBtn.style, {
            padding: '8px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            background: '#a3b18a',
            color: '#131a11',
            fontWeight: '700',
            fontSize: '12px'
        });

        side.appendChild(pauseBtn);
        side.appendChild(restartBtn);
        body.appendChild(canvas);
        body.appendChild(side);
        modal.appendChild(header);
        modal.appendChild(body);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        let snake, dir, food, score, best, gameOver, paused, timer;
        best = Number(localStorage.getItem('iloncha_rekord') || 0);

        function placeFood() {
            while (true) {
                const x = Math.floor(Math.random() * gridSize);
                const y = Math.floor(Math.random() * gridSize);
                if (!snake.some(s => s.x === x && s.y === y)) { food = { x, y }; return; }
            }
        }

        function updateUI() {
            document.getElementById('tm-s-score').innerText = score;
            document.getElementById('tm-s-best').innerText = best;
        }

        function draw() {
            ctx.clearRect(0, 0, size, size);
            ctx.fillStyle = '#e63946';
            ctx.beginPath();
            ctx.arc((food.x + 0.5) * tile, (food.y + 0.5) * tile, tile * 0.38, 0, Math.PI * 2);
            ctx.fill();

            snake.forEach((s, i) => {
                ctx.fillStyle = i === 0 ? '#ccd5ae' : '#8a9b6e';
                ctx.fillRect(s.x * tile + 1, s.y * tile + 1, tile - 2, tile - 2);
            });

            if (paused || gameOver) {
                ctx.fillStyle = 'rgba(0,0,0,0.72)';
                ctx.fillRect(0, 0, size, size);
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 20px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', size / 2, size / 2);
            }
        }

        function tick() {
            if (gameOver || paused || overlay.style.display === 'none') return;
            const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
            if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize || snake.some(s => s.x === head.x && s.y === head.y)) {
                gameOver = true;
                draw();
                return;
            }
            snake.unshift(head);
            if (head.x === food.x && head.y === food.y) {
                score += 10;
                if (score > best) { best = score; localStorage.setItem('iloncha_rekord', String(best)); }
                updateUI();
                placeFood();
            } else {
                snake.pop();
            }
            draw();
        }

        function togglePause() {
            if (gameOver) return;
            paused = !paused;
            pauseBtn.innerText = paused ? '▶ Davom' : '⏸ Pauza';
            draw();
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            const k = e.key.toLowerCase();
            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) e.preventDefault();
            if (e.key === 'Escape') { snakeOynasiniYopish(); return; }
            if (k === 'p') { togglePause(); return; }
            if (gameOver || paused) return;
            if ((k === 'arrowup' || k === 'w') && dir.y !== 1) dir = { x: 0, y: -1 };
            else if ((k === 'arrowdown' || k === 's') && dir.y !== -1) dir = { x: 0, y: 1 };
            else if ((k === 'arrowleft' || k === 'a') && dir.x !== 1) dir = { x: -1, y: 0 };
            else if ((k === 'arrowright' || k === 'd') && dir.x !== -1) dir = { x: 1, y: 0 };
        }

        function resetGame() {
            clearInterval(timer);
            snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
            dir = { x: 1, y: 0 };
            score = 0;
            gameOver = false;
            paused = false;
            pauseBtn.innerText = '⏸ Pauza';
            placeFood();
            updateUI();
            draw();
            setActiveKeyHandler(handleKey);
            timer = setInterval(tick, 130);
        }

        overlay._tmPause = () => { paused = true; pauseBtn.innerText = '▶ Davom'; clearInterval(timer); };
        overlay._tmResume = () => {
            if (!gameOver) { paused = false; pauseBtn.innerText = '⏸ Pauza'; }
            setActiveKeyHandler(handleKey);
            clearInterval(timer);
            timer = setInterval(tick, 130);
        };
        overlay._tmExitFull = winCtrl.exitFullscreenIfNeeded;

        closeBtn.addEventListener('click', snakeOynasiniYopish);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) snakeOynasiniYopish(); });
        pauseBtn.addEventListener('click', togglePause);
        restartBtn.addEventListener('click', resetGame);
        resetGame();
    }

    /**
     * 3. SHASHKA O'YINI
     */
    const SH_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const SH_RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

    const sqToRC = sq => [Math.floor(sq / 8), sq % 8];
    const rcToSq = (r, c) => r * 8 + c;
    const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
    const pColor = p => (p ? p[0] : null);
    const isKing = p => (p ? p.length > 1 && p[1] === 'k' : false);

    const INITIAL_BOARD = () => {
        const b = Array(64).fill(null);
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 8; c++) {
                if ((r + c) % 2 === 1) b[rcToSq(r, c)] = 'b';
            }
        }
        for (let r = 5; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if ((r + c) % 2 === 1) b[rcToSq(r, c)] = 'w';
            }
        }
        return b;
    };

    function getRawMoves(board, sq, onlyCaptures = false) {
        const piece = board[sq];
        if (!piece) return [];
        const [r, c] = sqToRC(sq);
        const color = pColor(piece);
        const king = isKing(piece);
        const opp = color === 'w' ? 'b' : 'w';
        const dirs = [];

        if (color === 'b' || king) dirs.push([1, -1], [1, 1]);
        if (color === 'w' || king) dirs.push([-1, -1], [-1, 1]);

        const moves = [];

        dirs.forEach(([dr, dc]) => {
            if (king) {
                let nr = r + dr;
                let nc = c + dc;
                while (inBounds(nr, nc)) {
                    const tsq = rcToSq(nr, nc);
                    const tp = board[tsq];
                    if (tp) {
                        if (pColor(tp) === opp) {
                            const jr = nr + dr;
                            const jc = nc + dc;
                            if (inBounds(jr, jc) && !board[rcToSq(jr, jc)]) {
                                moves.push({ from: sq, to: rcToSq(jr, jc), capture: tsq });
                            }
                        }
                        break;
                    }
                    if (!onlyCaptures) moves.push({ from: sq, to: tsq });
                    nr += dr;
                    nc += dc;
                }
            } else {
                const nr = r + dr;
                const nc = c + dc;
                if (!inBounds(nr, nc)) return;
                const tsq = rcToSq(nr, nc);
                const tp = board[tsq];
                if (!tp) {
                    if (!onlyCaptures) moves.push({ from: sq, to: tsq });
                } else if (pColor(tp) === opp) {
                    const jr = nr + dr;
                    const jc = nc + dc;
                    if (inBounds(jr, jc) && !board[rcToSq(jr, jc)]) {
                        moves.push({ from: sq, to: rcToSq(jr, jc), capture: tsq });
                    }
                }
            }
        });

        return onlyCaptures ? moves.filter(m => m.capture !== undefined) : moves;
    }

    function hasAnyCapture(board, color) {
        for (let sq = 0; sq < 64; sq++) {
            if (pColor(board[sq]) === color && getRawMoves(board, sq, true).length > 0) {
                return true;
            }
        }
        return false;
    }

    function getLegalMoves(board, sq) {
        const piece = board[sq];
        if (!piece) return [];
        const color = pColor(piece);
        const mustEat = hasAnyCapture(board, color);
        const raw = getRawMoves(board, sq, mustEat);
        if (mustEat) return raw.filter(m => m.capture !== undefined);
        return raw;
    }

    function getAllLegalMoves(board, color) {
        const all = [];
        for (let sq = 0; sq < 64; sq++) {
            if (pColor(board[sq]) === color) {
                getLegalMoves(board, sq).forEach(m => all.push(m));
            }
        }
        return all;
    }

    function applyMove(board, move) {
        const b = [...board];
        const piece = b[move.from];
        b[move.to] = piece;
        b[move.from] = null;
        if (move.capture !== undefined) b[move.capture] = null;

        const [tr] = sqToRC(move.to);
        if (pColor(piece) === 'b' && tr === 7) b[move.to] = 'bk';
        if (pColor(piece) === 'w' && tr === 0) b[move.to] = 'wk';

        return b;
    }

    function moveNotation(move) {
        const [fr, fc] = sqToRC(move.from);
        const [tr, tc] = sqToRC(move.to);
        const from = SH_FILES[fc] + SH_RANKS[fr];
        const to = SH_FILES[tc] + SH_RANKS[tr];
        const cap = move.capture !== undefined ? 'x' : '-';
        return from + cap + to;
    }

    const BOARD_THEMES = [
        { name: 'Klassik', dark: '#1e3a28', light: '#c8a87a', accent: '#4a7c5a', border: '#162b1e' },
        { name: 'Okean', dark: '#1a3a5c', light: '#a8c8e8', accent: '#2a6c9a', border: '#102540' },
        { name: 'Atirgul', dark: '#5c1a3a', light: '#e8a8c8', accent: '#8a2a5c', border: '#3a0f25' },
        { name: 'Oltin', dark: '#3a2a0a', light: '#f0d080', accent: '#7a5a10', border: '#251a05' },
        { name: 'Tun', dark: '#111827', light: '#374151', accent: '#2d3f55', border: '#0a0f18' },
        { name: 'Ametist', dark: '#2d1b69', light: '#c4b5fd', accent: '#5b3fa8', border: '#1a0f40' }
    ];

    const PIECE_STYLES = [
        { id: 'classic', name: 'Klassik', wFrom: '#f5f5f5', wTo: '#d0d0d0', wRing: '#999999', bFrom: '#3a3a3a', bTo: '#111111', bRing: '#666666' },
        { id: 'wood', name: "Yog'och", wFrom: '#f0d9b5', wTo: '#d4a57a', wRing: '#b8860b', bFrom: '#b58863', bTo: '#5c3317', bRing: '#3d1f00' },
        { id: 'ruby', name: 'Yoqut', wFrom: '#fce7f3', wTo: '#f9a8d4', wRing: '#ec4899', bFrom: '#9f1239', bTo: '#7f1d1d', bRing: '#dc2626' },
        { id: 'neon', name: 'Neon', wFrom: '#d1fae5', wTo: '#6ee7b7', wRing: '#10b981', bFrom: '#4c1d95', bTo: '#2e1065', bRing: '#a855f7' },
        { id: 'gold', name: 'Oltin', wFrom: '#fff8e1', wTo: '#ffe082', wRing: '#ffc107', bFrom: '#78350f', bTo: '#451a03', bRing: '#d97706' },
        { id: 'royal', name: 'Shohona', wFrom: '#e8eaf6', wTo: '#9fa8da', wRing: '#5c6bc0', bFrom: '#1a237e', bTo: '#0d47a1', bRing: '#42a5f5' }
    ];

    const getPieceStyle = id => PIECE_STYLES.find(s => s.id === id) || PIECE_STYLES[0];

    function shashkaOynasiniOch() {
        barchaOyinlarniYopish();

        const existing = document.getElementById('tm-checkers-overlay');
        if (existing) {
            existing.style.display = 'flex';
            if (typeof existing._tmBindKeys === 'function') existing._tmBindKeys();
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'tm-checkers-overlay';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            backgroundColor: 'rgba(2, 6, 23, 0.85)',
            backdropFilter: 'blur(7px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
            padding: '12px'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            background: 'radial-gradient(ellipse at 20% 10%, #0f1d35 0%, #080e1a 60%, #040810 100%)',
            color: '#f1f5f9',
            border: '1px solid #1e293b',
            borderRadius: '18px',
            padding: '18px 22px 22px',
            boxShadow: '0 24px 75px rgba(0, 0, 0, 0.82)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            overflowY: 'auto'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            paddingBottom: '10px',
            borderBottom: '1px solid #1e293b',
            flexWrap: 'wrap'
        });
        header.innerHTML = `<strong style="font-size:17px;letter-spacing:0.5px;color:#f59e0b;">⬤ SHASHKA</strong>`;

        const rightControls = document.createElement('div');
        Object.assign(rightControls.style, { display: 'flex', alignItems: 'center', gap: '6px' });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: '#1e293b',
            color: '#94a3b8',
            border: '1px solid #334155',
            borderRadius: '7px',
            width: '30px',
            height: '30px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        const winCtrl = createWindowControls(overlay, modal, 'tm_checkers_scale');
        rightControls.appendChild(winCtrl.element);
        rightControls.appendChild(closeBtn);
        header.appendChild(rightControls);

        const body = document.createElement('div');
        Object.assign(body.style, { display: 'flex', gap: '18px', alignItems: 'flex-start', flexWrap: 'wrap' });

        const CELL = 52;
        const boardEl = document.createElement('div');
        Object.assign(boardEl.style, {
            display: 'grid',
            gridTemplateColumns: `repeat(8, ${CELL}px)`,
            gridTemplateRows: `repeat(8, ${CELL}px)`,
            borderRadius: '10px',
            overflow: 'hidden',
            boxShadow: '0 12px 45px rgba(0, 0, 0, 0.65)',
            userSelect: 'none'
        });

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: '185px',
            maxWidth: '220px',
            fontSize: '12.5px'
        });

        const modeRow = document.createElement('div');
        Object.assign(modeRow.style, { display: 'flex', gap: '6px' });

        const aiBtn = document.createElement('button');
        aiBtn.type = 'button';
        aiBtn.innerText = '1P (AI)';

        const pvpBtn = document.createElement('button');
        pvpBtn.type = 'button';
        pvpBtn.innerText = '2P';

        [aiBtn, pvpBtn].forEach(b => {
            Object.assign(b.style, {
                flex: '1',
                padding: '7px 8px',
                borderRadius: '8px',
                border: '1px solid #334155',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '12px'
            });
        });
        modeRow.appendChild(aiBtn);
        modeRow.appendChild(pvpBtn);

        const themeSelect = document.createElement('select');
        Object.assign(themeSelect.style, {
            padding: '7px 10px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
            background: '#0f172a',
            color: '#f1f5f9',
            fontSize: '12px',
            cursor: 'pointer'
        });
        BOARD_THEMES.forEach((t, idx) => {
            const opt = document.createElement('option');
            opt.value = String(idx);
            opt.innerText = `Doska: ${t.name}`;
            themeSelect.appendChild(opt);
        });

        const pieceSelect = document.createElement('select');
        Object.assign(pieceSelect.style, {
            padding: '7px 10px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
            background: '#0f172a',
            color: '#f1f5f9',
            fontSize: '12px',
            cursor: 'pointer'
        });
        PIECE_STYLES.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.innerText = `Tosh: ${s.name}`;
            pieceSelect.appendChild(opt);
        });

        const statusBox = document.createElement('div');
        Object.assign(statusBox.style, {
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid #1e293b',
            padding: '10px 12px',
            borderRadius: '10px',
            lineHeight: '1.7'
        });
        statusBox.innerHTML = `
            <div>Navbat: <b id="tm-sh-turn" style="color:#93c5fd;">Oqlar</b></div>
            <div>Oq yutgan: <b id="tm-sh-wcap" style="color:#facc15;">0</b></div>
            <div>Qora yutgan: <b id="tm-sh-bcap" style="color:#cbd5e1;">0</b></div>
            <div>Yurishlar: <b id="tm-sh-moves" style="color:#34d399;">0</b></div>
        `;

        const msgBox = document.createElement('div');
        Object.assign(msgBox.style, {
            background: 'rgba(59, 130, 246, 0.08)',
            border: '1px solid rgba(96, 165, 250, 0.25)',
            color: '#bfdbfe',
            padding: '8px 10px',
            borderRadius: '10px',
            fontSize: '12px',
            minHeight: '34px',
            display: 'flex',
            alignItems: 'center'
        });

        const historyBox = document.createElement('div');
        Object.assign(historyBox.style, {
            background: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid #1e293b',
            borderRadius: '10px',
            padding: '8px 10px',
            maxHeight: '72px',
            overflowY: 'auto',
            fontSize: '11.5px',
            color: '#94a3b8'
        });

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.innerText = '🔄 Yangi o‘yin';
        Object.assign(restartBtn.style, {
            padding: '9px 12px',
            background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
            color: '#fff',
            border: 'none',
            borderRadius: '10px',
            cursor: 'pointer',
            fontWeight: '700',
            fontSize: '12.5px'
        });

        sidebar.appendChild(modeRow);
        sidebar.appendChild(themeSelect);
        sidebar.appendChild(pieceSelect);
        sidebar.appendChild(statusBox);
        sidebar.appendChild(msgBox);
        sidebar.appendChild(historyBox);
        sidebar.appendChild(restartBtn);

        body.appendChild(boardEl);
        body.appendChild(sidebar);
        modal.appendChild(header);
        modal.appendChild(body);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        let board = INITIAL_BOARD();
        let turn = 'w';
        let vsAI = true;
        let selected = null;
        let legalMoves = [];
        let multiCapture = null;
        let history = [];
        let captured = { w: 0, b: 0 };
        let winner = null;
        let boardThemeIdx = Number(localStorage.getItem('sh_board') ?? 0);
        let pieceStyleId = localStorage.getItem('sh_piece') || 'classic';
        let aiTimer = null;

        themeSelect.value = String(boardThemeIdx);
        pieceSelect.value = pieceStyleId;

        function syncModeButtons() {
            aiBtn.style.background = vsAI ? '#2563eb' : '#0f172a';
            aiBtn.style.color = vsAI ? '#fff' : '#94a3b8';
            pvpBtn.style.background = !vsAI ? '#2563eb' : '#0f172a';
            pvpBtn.style.color = !vsAI ? '#fff' : '#94a3b8';
        }

        function updateUI(customMsg = '') {
            document.getElementById('tm-sh-turn').innerText = turn === 'w' ? 'Oqlar' : (vsAI ? 'Kompyuter (Qora)' : 'Qoralar');
            document.getElementById('tm-sh-wcap').innerText = String(captured.b || 0);
            document.getElementById('tm-sh-bcap').innerText = String(captured.w || 0);
            document.getElementById('tm-sh-moves').innerText = String(history.length);

            if (winner) {
                msgBox.innerText = winner === 'w' ? '🏆 Oqlar g‘alaba qozondi!' : '🏆 Qoralar g‘alaba qozondi!';
            } else if (customMsg) {
                msgBox.innerText = customMsg;
            } else if (multiCapture !== null) {
                msgBox.innerText = '⚡ Davomli urish! Shu tosh bilan davom eting.';
            } else if (hasAnyCapture(board, turn)) {
                msgBox.innerText = 'Majburiy urish imkoniyati bor!';
            } else {
                msgBox.innerText = turn === 'w' ? 'Oq toshni tanlang.' : 'Qora toshni tanlang.';
            }

            historyBox.innerText = history.length ? history.join(', ') : 'Yurishlar tarixi bo‘sh';
        }

        function finishIfNoMoves(nextPlayer) {
            const hasPieces = board.some(p => pColor(p) === nextPlayer);
            const hasMoves = hasPieces && getAllLegalMoves(board, nextPlayer).length > 0;
            if (!hasPieces || !hasMoves) {
                winner = nextPlayer === 'w' ? 'b' : 'w';
                return true;
            }
            return false;
        }

        function executeMove(move, isAI = false) {
            const notation = moveNotation(move);
            if (move.capture !== undefined) {
                const capColor = pColor(board[move.capture]);
                if (capColor) captured[capColor] = (captured[capColor] || 0) + 1;
            }

            board = applyMove(board, move);
            history.push(notation);

            const moreCaps = getRawMoves(board, move.to, true);
            if (move.capture !== undefined && moreCaps.length > 0) {
                multiCapture = move.to;
                selected = isAI ? null : move.to;
                legalMoves = isAI ? [] : getLegalMoves(board, move.to);
                renderBoard();
                updateUI('⚡ Davomli urish!');

                if (isAI && overlay.style.display !== 'none' && !winner) {
                    clearTimeout(aiTimer);
                    aiTimer = setTimeout(() => {
                        const nextCap = moreCaps[Math.floor(Math.random() * moreCaps.length)];
                        executeMove(nextCap, true);
                    }, 360);
                }
                return;
            }

            multiCapture = null;
            selected = null;
            legalMoves = [];
            const nextPlayer = turn === 'w' ? 'b' : 'w';
            turn = nextPlayer;

            finishIfNoMoves(nextPlayer);
            renderBoard();
            updateUI();

            if (!winner && vsAI && turn === 'b' && overlay.style.display !== 'none') {
                clearTimeout(aiTimer);
                aiTimer = setTimeout(runAIMove, 420);
            }
        }

        function runAIMove() {
            if (winner || turn !== 'b' || overlay.style.display === 'none') return;
            const moves = getAllLegalMoves(board, 'b');
            if (!moves.length) {
                winner = 'w';
                renderBoard();
                updateUI();
                return;
            }
            const scored = moves.map(m => {
                let s = m.capture !== undefined ? 25 : 0;
                const [tr] = sqToRC(m.to);
                if (tr === 7 && board[m.from] === 'b') s += 15;
                s += Math.random() * 4;
                return { move: m, score: s };
            });
            scored.sort((a, b) => b.score - a.score);
            executeMove(scored[0].move, true);
        }

        function handleCellClick(sq) {
            if (winner) return;
            if (vsAI && turn === 'b') return;

            if (selected !== null) {
                const move = legalMoves.find(m => m.to === sq);
                if (move) {
                    executeMove(move, false);
                    return;
                }
                if (multiCapture === null && pColor(board[sq]) === turn) {
                    const ml = getLegalMoves(board, sq);
                    selected = sq;
                    legalMoves = ml;
                    renderBoard();
                    updateUI();
                    return;
                }
                if (multiCapture === null) {
                    selected = null;
                    legalMoves = [];
                    renderBoard();
                }
            } else {
                if (pColor(board[sq]) !== turn) return;
                const ml = getLegalMoves(board, sq);
                if (!ml.length) return;
                selected = sq;
                legalMoves = ml;
                renderBoard();
                updateUI();
            }
        }

        function renderBoard() {
            const theme = BOARD_THEMES[boardThemeIdx] || BOARD_THEMES[0];
            const pStyle = getPieceStyle(pieceStyleId);
            boardEl.style.border = `3px solid ${theme.border}`;
            boardEl.innerHTML = '';

            const moveSqs = new Set(legalMoves.map(m => m.to));
            const captSqs = new Set(legalMoves.filter(m => m.capture !== undefined).map(m => m.to));

            for (let sq = 0; sq < 64; sq++) {
                const [row, col] = sqToRC(sq);
                const isDark = (row + col) % 2 === 1;
                const piece = board[sq];
                const pc = pColor(piece);
                const king = isKing(piece);
                const isSel = selected === sq;
                const isMulti = multiCapture === sq;
                const isMove = moveSqs.has(sq);
                const isCapt = captSqs.has(sq);

                let bg = isDark ? theme.dark : theme.light;
                if (isDark && (isSel || isMulti)) bg = theme.accent;

                const cell = document.createElement('div');
                Object.assign(cell.style, {
                    width: `${CELL}px`,
                    height: `${CELL}px`,
                    background: bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    cursor: isDark ? 'pointer' : 'default'
                });

                if (isMove && !piece) {
                    const dot = document.createElement('div');
                    Object.assign(dot.style, {
                        width: '13px',
                        height: '13px',
                        borderRadius: '50%',
                        background: 'rgba(74, 222, 128, 0.9)',
                        boxShadow: '0 0 8px rgba(74, 222, 128, 0.65)'
                    });
                    cell.appendChild(dot);
                }

                if (isCapt && piece) {
                    const ring = document.createElement('div');
                    Object.assign(ring.style, {
                        position: 'absolute',
                        inset: '3px',
                        border: '3px solid rgba(248, 113, 113, 0.92)',
                        borderRadius: '6px',
                        pointerEvents: 'none'
                    });
                    cell.appendChild(ring);
                }

                if (piece) {
                    const isW = pc === 'w';
                    const disc = document.createElement('div');
                    Object.assign(disc.style, {
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: `radial-gradient(circle at 35% 30%, ${isW ? pStyle.wFrom : pStyle.bFrom}, ${isW ? pStyle.wTo : pStyle.bTo})`,
                        boxShadow: isSel
                            ? '0 0 0 3px #facc15, 0 4px 12px rgba(0,0,0,0.5)'
                            : `0 0 0 2px ${isW ? pStyle.wRing : pStyle.bRing}, 0 4px 10px rgba(0,0,0,0.45)`,
                        transform: isSel ? 'translateY(-3px) scale(1.08)' : 'scale(1)',
                        transition: 'transform 0.15s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isW ? '#92400e' : '#facc15',
                        fontSize: '17px',
                        fontWeight: '900'
                    });
                    if (king) disc.innerText = '♛';
                    cell.appendChild(disc);
                }

                if (isDark) {
                    cell.addEventListener('click', () => handleCellClick(sq));
                }
                boardEl.appendChild(cell);
            }
        }

        function resetGame() {
            clearTimeout(aiTimer);
            board = INITIAL_BOARD();
            turn = 'w';
            selected = null;
            legalMoves = [];
            multiCapture = null;
            history = [];
            captured = { w: 0, b: 0 };
            winner = null;
            syncModeButtons();
            renderBoard();
            updateUI();
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            if (e.key === 'Escape') {
                e.preventDefault();
                shashkaOynasiniYopish();
            }
        }

        overlay._tmBindKeys = () => setActiveKeyHandler(handleKey);
        overlay._tmCleanup = () => clearTimeout(aiTimer);
        overlay._tmExitFull = winCtrl.exitFullscreenIfNeeded;

        themeSelect.addEventListener('change', () => {
            boardThemeIdx = Number(themeSelect.value);
            localStorage.setItem('sh_board', String(boardThemeIdx));
            renderBoard();
        });

        pieceSelect.addEventListener('change', () => {
            pieceStyleId = pieceSelect.value;
            localStorage.setItem('sh_piece', pieceStyleId);
            renderBoard();
        });

        aiBtn.addEventListener('click', () => { vsAI = true; resetGame(); });
        pvpBtn.addEventListener('click', () => { vsAI = false; resetGame(); });
        restartBtn.addEventListener('click', resetGame);
        closeBtn.addEventListener('click', shashkaOynasiniYopish);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) shashkaOynasiniYopish(); });

        setActiveKeyHandler(handleKey);
        resetGame();
    }

    /**
     * 4. 2048 O'YINI
     */
    const G2048_SIZE = 4;

    const G2048_TILE_CONFIG = {
        0:    { bg: 'transparent', text: 'transparent', fs: 0 },
        2:    { bg: '#FAEEDA',     text: '#412402',      fs: 30 },
        4:    { bg: '#FAC775',     text: '#412402',      fs: 30 },
        8:    { bg: '#EF9F27',     text: '#412402',      fs: 30 },
        16:   { bg: '#BA7517',     text: '#FAEEDA',      fs: 28 },
        32:   { bg: '#D85A30',     text: '#FAECE7',      fs: 28 },
        64:   { bg: '#993C1D',     text: '#F5C4B3',      fs: 28 },
        128:  { bg: '#5DCAA5',     text: '#04342C',      fs: 25 },
        256:  { bg: '#1D9E75',     text: '#E1F5EE',      fs: 25 },
        512:  { bg: '#0F6E56',     text: '#9FE1CB',      fs: 25 },
        1024: { bg: '#085041',     text: '#9FE1CB',      fs: 20 },
        2048: { bg: '#534AB7',     text: '#CECBF6',      fs: 20 },
        4096: { bg: '#3C3489',     text: '#EEEDFE',      fs: 18 },
        8192: { bg: '#26215C',     text: '#CECBF6',      fs: 17 }
    };

    const get2048TileConfig = val => G2048_TILE_CONFIG[val] || { bg: '#1a1240', text: '#AFA9EC', fs: 16 };

    const G2048_BOARD_THEMES = [
        { name: 'Tungi',    boardBg: '#0f172a', cellEmpty: '#1e293b', border: '#334155' },
        { name: 'Kulrang',  boardBg: '#1f2937', cellEmpty: '#374151', border: '#4b5563' },
        { name: "Ko'k",     boardBg: '#0c1a2e', cellEmpty: '#1e3a5f', border: '#2563eb' },
        { name: 'Yashil',   boardBg: '#052e16', cellEmpty: '#14532d', border: '#166534' },
        { name: "Qo'ng'ir", boardBg: '#1c0a00', cellEmpty: '#431407', border: '#7c2d12' },
        { name: 'Binafsha', boardBg: '#1e1b4b', cellEmpty: '#312e81', border: '#4338ca' }
    ];

    const g2048CreateEmpty = () => Array(G2048_SIZE).fill(null).map(() => Array(G2048_SIZE).fill(0));

    const g2048AddRandom = (grid) => {
        const g = grid.map(r => [...r]);
        const empty = [];
        g.forEach((row, i) => row.forEach((v, j) => { if (!v) empty.push([i, j]); }));
        if (!empty.length) return { grid: g, addedIdx: -1 };
        const [i, j] = empty[Math.floor(Math.random() * empty.length)];
        g[i][j] = Math.random() < 0.9 ? 2 : 4;
        return { grid: g, addedIdx: i * G2048_SIZE + j };
    };

    const g2048InitGrid = () => {
        let g = g2048CreateEmpty();
        g = g2048AddRandom(g).grid;
        g = g2048AddRandom(g).grid;
        return g;
    };

    const g2048MergeRow = (row) => {
        const arr = row.filter(v => v);
        let gained = 0;
        for (let i = 0; i < arr.length - 1; i++) {
            if (arr[i] === arr[i + 1]) {
                arr[i] *= 2;
                gained += arr[i];
                arr.splice(i + 1, 1);
            }
        }
        while (arr.length < G2048_SIZE) arr.push(0);
        return { row: arr, gained };
    };

    const g2048Transpose = g => g[0].map((_, c) => g.map(r => r[c]));
    const g2048ReverseRows = g => g.map(r => [...r].reverse());

    const g2048ApplyMove = (grid, dir) => {
        let g = grid.map(r => [...r]);
        let gained = 0;

        if (dir === 'right') g = g2048ReverseRows(g);
        if (dir === 'up')    g = g2048Transpose(g);
        if (dir === 'down')  g = g2048ReverseRows(g2048Transpose(g));

        g = g.map(row => {
            const m = g2048MergeRow(row);
            gained += m.gained;
            return m.row;
        });

        if (dir === 'right') g = g2048ReverseRows(g);
        if (dir === 'up')    g = g2048Transpose(g);
        if (dir === 'down')  g = g2048Transpose(g2048ReverseRows(g));

        return { grid: g, gained };
    };

    const g2048GridsEqual = (a, b) => a.every((row, i) => row.every((v, j) => v === b[i][j]));
    const g2048HasWon = (g) => g.some(row => row.some(v => v >= 2048));

    const g2048HasLost = (g) => {
        for (let r = 0; r < G2048_SIZE; r++) {
            for (let c = 0; c < G2048_SIZE; c++) {
                if (!g[r][c]) return false;
                if (c < G2048_SIZE - 1 && g[r][c] === g[r][c + 1]) return false;
                if (r < G2048_SIZE - 1 && g[r][c] === g[r + 1][c]) return false;
            }
        }
        return true;
    };

    function game2048OynasiniOch() {
        barchaOyinlarniYopish();

        if (!document.getElementById('tm-2048-anim-style')) {
            const styleEl = document.createElement('style');
            styleEl.id = 'tm-2048-anim-style';
            styleEl.textContent = `
                @keyframes tm2048Appear {
                    from { transform: scale(0) rotate(-8deg); opacity: 0; }
                    to   { transform: scale(1) rotate(0deg);  opacity: 1; }
                }
                @keyframes tm2048Pop {
                    0%   { transform: scale(1); }
                    45%  { transform: scale(1.18); }
                    100% { transform: scale(1); }
                }
            `;
            document.head.appendChild(styleEl);
        }

        const existing = document.getElementById('tm-2048-overlay');
        if (existing) {
            existing.style.display = 'flex';
            if (typeof existing._tmBindKeys === 'function') existing._tmBindKeys();
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'tm-2048-overlay';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            backgroundColor: 'rgba(2, 6, 23, 0.85)',
            backdropFilter: 'blur(7px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
            padding: '12px'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            background: 'radial-gradient(ellipse at 20% 10%, #0f1d35 0%, #080e1a 60%, #040810 100%)',
            color: '#f1f5f9',
            border: '1px solid #1e293b',
            borderRadius: '20px',
            padding: '18px 22px 22px',
            boxShadow: '0 24px 80px rgba(0, 0, 0, 0.8)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            width: '440px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            overflowY: 'auto'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap'
        });

        const titleBlock = document.createElement('div');
        titleBlock.innerHTML = `
            <div style="font-size:28px;font-weight:900;letter-spacing:-1px;line-height:1;background:linear-gradient(90deg,#f59e0b,#ef9f27,#d85a30);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">2048</div>
            <div style="color:#64748b;font-size:11.5px;margin-top:3px;">Eng yuqori katak: <b id="tm-g-max" style="color:#f59e0b;">0</b></div>
        `;

        const headerRight = document.createElement('div');
        Object.assign(headerRight.style, { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' });

        const themeSelect = document.createElement('select');
        Object.assign(themeSelect.style, {
            padding: '6px 8px',
            borderRadius: '7px',
            border: '1px solid #1e293b',
            background: '#0f172a',
            color: '#e2e8f0',
            fontSize: '11.5px',
            cursor: 'pointer'
        });
        G2048_BOARD_THEMES.forEach((t, idx) => {
            const opt = document.createElement('option');
            opt.value = String(idx);
            opt.innerText = `Taxta: ${t.name}`;
            themeSelect.appendChild(opt);
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: '#1e293b',
            color: '#94a3b8',
            border: '1px solid #334155',
            borderRadius: '7px',
            width: '30px',
            height: '30px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        const winCtrl = createWindowControls(overlay, modal, 'tm_2048_scale');
        headerRight.appendChild(themeSelect);
        headerRight.appendChild(winCtrl.element);
        headerRight.appendChild(closeBtn);
        header.appendChild(titleBlock);
        header.appendChild(headerRight);

        const scoreRow = document.createElement('div');
        Object.assign(scoreRow.style, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' });
        scoreRow.innerHTML = `
            <div style="background:rgba(15,23,42,0.72);border:1px solid #1e293b;border-radius:10px;padding:8px 12px;text-align:center;">
                <div style="color:#64748b;font-size:10.5px;text-transform:uppercase;">Ball</div>
                <div id="tm-g-score" style="color:#60a5fa;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;">0</div>
            </div>
            <div style="background:rgba(15,23,42,0.72);border:1px solid #1e293b;border-radius:10px;padding:8px 12px;text-align:center;">
                <div style="color:#64748b;font-size:10.5px;text-transform:uppercase;">Rekord</div>
                <div id="tm-g-best" style="color:#34d399;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;">0</div>
            </div>
        `;

        const ctrlRow = document.createElement('div');
        Object.assign(ctrlRow.style, { display: 'flex', gap: '8px' });

        const newBtn = document.createElement('button');
        newBtn.type = 'button';
        newBtn.innerText = "Yangi o'yin";
        Object.assign(newBtn.style, {
            flex: '2',
            padding: '8px 0',
            borderRadius: '9px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '13px',
            color: '#fff',
            background: 'linear-gradient(135deg,#2563eb,#1d4ed8)'
        });

        const undoBtn = document.createElement('button');
        undoBtn.type = 'button';
        undoBtn.innerText = '↩ Orqaga';
        Object.assign(undoBtn.style, {
            flex: '1',
            padding: '8px 0',
            borderRadius: '9px',
            border: '1px solid #1e293b',
            fontWeight: '600',
            fontSize: '13px'
        });

        const continueBtn = document.createElement('button');
        continueBtn.type = 'button';
        continueBtn.innerText = 'Davom etish';
        Object.assign(continueBtn.style, {
            flex: '1.5',
            padding: '8px 0',
            borderRadius: '9px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '13px',
            color: '#fff',
            background: 'linear-gradient(135deg,#059669,#047857)',
            display: 'none'
        });

        ctrlRow.appendChild(newBtn);
        ctrlRow.appendChild(undoBtn);
        ctrlRow.appendChild(continueBtn);

        const statusBanner = document.createElement('div');
        Object.assign(statusBanner.style, {
            padding: '8px 12px',
            borderRadius: '10px',
            textAlign: 'center',
            fontWeight: '700',
            fontSize: '13px',
            display: 'none'
        });

        const boardEl = document.createElement('div');
        Object.assign(boardEl.style, {
            borderRadius: '14px',
            padding: '8px',
            display: 'grid',
            gridTemplateColumns: `repeat(${G2048_SIZE}, 1fr)`,
            gap: '7px',
            touchAction: 'none',
            userSelect: 'none'
        });

        const arrowWrap = document.createElement('div');
        Object.assign(arrowWrap.style, { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' });

        function makeArrowBtn(label, dir) {
            const b = document.createElement('button');
            b.type = 'button';
            b.innerText = label;
            Object.assign(b.style, {
                width: '44px',
                height: '34px',
                borderRadius: '7px',
                cursor: 'pointer',
                border: '1px solid #1e293b',
                background: 'rgba(15,23,42,0.72)',
                color: '#94a3b8',
                fontSize: '14px',
                fontWeight: '600'
            });
            b.addEventListener('click', () => doMove(dir));
            return b;
        }

        const midArrows = document.createElement('div');
        Object.assign(midArrows.style, { display: 'flex', gap: '5px' });
        midArrows.appendChild(makeArrowBtn('◀', 'left'));
        midArrows.appendChild(makeArrowBtn('▼', 'down'));
        midArrows.appendChild(makeArrowBtn('▶', 'right'));

        arrowWrap.appendChild(makeArrowBtn('▲', 'up'));
        arrowWrap.appendChild(midArrows);

        modal.appendChild(header);
        modal.appendChild(scoreRow);
        modal.appendChild(ctrlRow);
        modal.appendChild(statusBanner);
        modal.appendChild(boardEl);
        modal.appendChild(arrowWrap);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        let grid = g2048InitGrid();
        let score = 0;
        let best = Number(localStorage.getItem('tm_2048_best') || 0);
        let prevState = null;
        let status = 'playing';
        let continueAfterWin = false;
        let themeIdx = Number(localStorage.getItem('2048theme') ?? 0);
        let newIdx = -1;
        let mergedSet = new Set();
        let touchStart = null;

        themeSelect.value = String(themeIdx);

        function updateUndoState() {
            undoBtn.disabled = !prevState;
            undoBtn.style.cursor = prevState ? 'pointer' : 'not-allowed';
            undoBtn.style.background = prevState ? 'rgba(15,23,42,0.72)' : 'rgba(15,23,42,0.3)';
            undoBtn.style.color = prevState ? '#cbd5e1' : '#475569';
        }

        function updateStatsAndStatus() {
            const maxTile = Math.max(...grid.flat());
            document.getElementById('tm-g-max').innerText = maxTile.toLocaleString();
            document.getElementById('tm-g-score').innerText = score.toLocaleString();
            document.getElementById('tm-g-best').innerText = best.toLocaleString();
            updateUndoState();

            continueBtn.style.display = (status === 'won' && !continueAfterWin) ? 'inline-block' : 'none';

            if (status === 'won' || status === 'lost') {
                statusBanner.style.display = 'block';
                if (status === 'won') {
                    statusBanner.style.border = '1px solid rgba(16,185,129,0.35)';
                    statusBanner.style.background = 'rgba(16,185,129,0.12)';
                    statusBanner.style.color = '#6ee7b7';
                    statusBanner.innerText = continueAfterWin
                        ? "🏆 Ajoyib! O'yin davom etmoqda"
                        : "🏆 2048! Siz g'alaba qozondingiz!";
                } else {
                    statusBanner.style.border = '1px solid rgba(239,68,68,0.35)';
                    statusBanner.style.background = 'rgba(239,68,68,0.12)';
                    statusBanner.style.color = '#fca5a5';
                    statusBanner.innerText = "💀 O'yin tugadi! Yangi o'yin boshlang";
                }
            } else {
                statusBanner.style.display = 'none';
            }
        }

        function renderBoard() {
            const theme = G2048_BOARD_THEMES[themeIdx] || G2048_BOARD_THEMES[0];
            boardEl.style.background = theme.boardBg;
            boardEl.style.border = `2px solid ${theme.border}`;
            boardEl.innerHTML = '';

            grid.flat().forEach((val, idx) => {
                const cell = document.createElement('div');
                Object.assign(cell.style, {
                    aspectRatio: '1',
                    borderRadius: '10px',
                    background: val ? 'transparent' : theme.cellEmpty,
                    border: `1px solid ${theme.border}`,
                    overflow: 'hidden',
                    position: 'relative'
                });

                if (val) {
                    const { bg, text, fs } = get2048TileConfig(val);
                    const isNew = idx === newIdx;
                    const isMerged = mergedSet.has(idx);
                    const anim = isNew
                        ? 'tm2048Appear 0.22s cubic-bezier(0.34,1.56,0.64,1) both'
                        : isMerged
                        ? 'tm2048Pop 0.24s cubic-bezier(0.34,1.56,0.64,1) both'
                        : 'none';

                    const tile = document.createElement('div');
                    Object.assign(tile.style, {
                        width: '100%',
                        height: '100%',
                        background: bg,
                        color: text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '800',
                        fontSize: `${fs}px`,
                        lineHeight: '1',
                        letterSpacing: '-0.03em',
                        animation: anim,
                        position: 'relative'
                    });
                    tile.innerText = val.toLocaleString();

                    if (val >= 2048) {
                        const star = document.createElement('span');
                        star.innerText = '✦';
                        Object.assign(star.style, {
                            position: 'absolute',
                            top: '5px',
                            left: '7px',
                            fontSize: '10px',
                            opacity: '0.75'
                        });
                        tile.appendChild(star);
                    }

                    cell.appendChild(tile);
                }

                boardEl.appendChild(cell);
            });
        }

        function doMove(dir) {
            if (status === 'lost') return;
            if (status === 'won' && !continueAfterWin) return;

            const { grid: next, gained } = g2048ApplyMove(grid, dir);
            if (g2048GridsEqual(grid, next)) return;

            prevState = { grid: grid.map(r => [...r]), score, status };

            const nextMerged = new Set();
            next.forEach((row, r) => row.forEach((v, c) => {
                if (v && v !== grid[r][c] && v === (grid[r][c] ?? 0) * 2) {
                    nextMerged.add(r * G2048_SIZE + c);
                }
            }));

            const added = g2048AddRandom(next);
            grid = added.grid;
            newIdx = added.addedIdx;
            mergedSet = nextMerged;

            score += gained;
            if (score > best) {
                best = score;
                localStorage.setItem('tm_2048_best', String(best));
            }

            if (!continueAfterWin && g2048HasWon(grid)) status = 'won';
            else if (g2048HasLost(grid)) status = 'lost';

            updateStatsAndStatus();
            renderBoard();

            setTimeout(() => {
                newIdx = -1;
                mergedSet = new Set();
            }, 250);
        }

        function newGame() {
            grid = g2048InitGrid();
            score = 0;
            status = 'playing';
            continueAfterWin = false;
            prevState = null;
            newIdx = -1;
            mergedSet = new Set();
            updateStatsAndStatus();
            renderBoard();
        }

        function undoMove() {
            if (!prevState) return;
            grid = prevState.grid;
            score = prevState.score;
            status = prevState.status;
            prevState = null;
            newIdx = -1;
            mergedSet = new Set();
            updateStatsAndStatus();
            renderBoard();
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            const key = e.key.toLowerCase();
            if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(key)) {
                e.preventDefault();
            }
            if (e.key === 'Escape') { game2048OynasiniYopish(); return; }
            if (e.key === 'ArrowLeft' || key === 'a') doMove('left');
            else if (e.key === 'ArrowRight' || key === 'd') doMove('right');
            else if (e.key === 'ArrowUp' || key === 'w') doMove('up');
            else if (e.key === 'ArrowDown' || key === 's') doMove('down');
        }

        boardEl.addEventListener('touchstart', (e) => {
            touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }, { passive: true });

        boardEl.addEventListener('touchend', (e) => {
            if (!touchStart) return;
            const dx = e.changedTouches[0].clientX - touchStart.x;
            const dy = e.changedTouches[0].clientY - touchStart.y;
            touchStart = null;
            if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
            if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
            else doMove(dy > 0 ? 'down' : 'up');
        });

        themeSelect.addEventListener('change', () => {
            themeIdx = Number(themeSelect.value);
            localStorage.setItem('2048theme', String(themeIdx));
            renderBoard();
        });

        newBtn.addEventListener('click', newGame);
        undoBtn.addEventListener('click', undoMove);
        continueBtn.addEventListener('click', () => {
            continueAfterWin = true;
            status = 'playing';
            updateStatsAndStatus();
        });
        closeBtn.addEventListener('click', game2048OynasiniYopish);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) game2048OynasiniYopish(); });

        overlay._tmBindKeys = () => setActiveKeyHandler(handleKey);
        overlay._tmExitFull = winCtrl.exitFullscreenIfNeeded;
        setActiveKeyHandler(handleKey);
        updateStatsAndStatus();
        renderBoard();
    }

    /**
     * SAHIFADAGI TUGMALAR VA TRIS ARIZA NUSXALASH
     */
    function tugmalarQoshish() {
        if (
            document.getElementById('tm-copy-ariza-btn') ||
            document.getElementById('tm-tetris-btn') ||
            document.getElementById('tm-snake-btn') ||
            document.getElementById('tm-checkers-btn') ||
            document.getElementById('tm-2048-btn')
        ) return;

        const buttons = Array.from(document.querySelectorAll('button, a'));
        const filtrBtn = buttons.find(el => el.innerText.trim() === 'Filtr');
        const exportBtn = buttons.find(el => el.innerText.trim() === 'Export');

        if (!filtrBtn || !exportBtn) return;

        const g2048Btn = document.createElement('button');
        g2048Btn.id = 'tm-2048-btn';
        g2048Btn.type = 'button';
        g2048Btn.innerText = '2048';
        birXilDizaynBer(g2048Btn, filtrBtn, '#7c3aed', '#6d28d9', '#6d28d9', 'left');
        g2048Btn.addEventListener('click', game2048OynasiniOch);

        const checkersBtn = document.createElement('button');
        checkersBtn.id = 'tm-checkers-btn';
        checkersBtn.type = 'button';
        checkersBtn.innerText = 'Shashka';
        birXilDizaynBer(checkersBtn, filtrBtn, '#d97706', '#b45309', '#b45309', 'left');
        checkersBtn.addEventListener('click', shashkaOynasiniOch);

        const snakeBtn = document.createElement('button');
        snakeBtn.id = 'tm-snake-btn';
        snakeBtn.type = 'button';
        snakeBtn.innerText = 'Snake';
        birXilDizaynBer(snakeBtn, filtrBtn, '#0d9488', '#0f766e', '#0f766e', 'left');
        snakeBtn.addEventListener('click', snakeOynasiniOch);

        const tetrisBtn = document.createElement('button');
        tetrisBtn.id = 'tm-tetris-btn';
        tetrisBtn.type = 'button';
        tetrisBtn.innerText = 'Tetris';
        birXilDizaynBer(tetrisBtn, filtrBtn, '#4f46e5', '#4338ca', '#4338ca', 'left');
        tetrisBtn.addEventListener('click', tetrisOynasiniOch);

        filtrBtn.parentNode.insertBefore(g2048Btn, filtrBtn);
        filtrBtn.parentNode.insertBefore(checkersBtn, filtrBtn);
        filtrBtn.parentNode.insertBefore(snakeBtn, filtrBtn);
        filtrBtn.parentNode.insertBefore(tetrisBtn, filtrBtn);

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