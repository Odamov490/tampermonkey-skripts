// ==UserScript==
// @name         TRIS Ariza Raqamlarini Nusxalash + Tetris, Snake, Shashka & 2048
// @namespace    http://tampermonkey.net/
// @version      2.7
// @description  Jadvaldagi dublikatsiz ariza raqamlari va sertifikatlashtirish organi nomini nusxalaydi + Fotorealistik Iloncha (Snake), Tetris, Shashka va 2048 o'yinlari (qisman kattalashtirish + Full Screen)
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
                        await document.webkitExitFullscreen();
                    }
                }
            } catch (_) {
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
     * 1. TETRIS O'YINI (Ghost piece, Hold piece, Next piece preview, Hard drop, Level, Gradient/Glow grafikalar)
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
            backgroundColor: 'rgba(2, 6, 23, 0.86)',
            backdropFilter: 'blur(7px)',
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
            background: 'radial-gradient(circle at 20% 0%, #172554 0%, #0f172a 48%, #070b14 100%)',
            color: '#f8fafc',
            border: '1px solid rgba(129, 140, 248, 0.35)',
            borderRadius: '18px',
            padding: '18px 22px 22px',
            boxShadow: '0 25px 70px rgba(0, 0, 0, 0.8), 0 0 40px rgba(79, 70, 229, 0.22)',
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
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            flexWrap: 'wrap'
        });

        const titleWrap = document.createElement('div');
        titleWrap.innerHTML = `<strong style="font-size:17px;letter-spacing:0.6px;background:linear-gradient(90deg,#38bdf8,#a855f7,#f472b6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">🎮 TETRIS PRO</strong>`;

        const rightControls = document.createElement('div');
        Object.assign(rightControls.style, { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' });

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
        Object.assign(body.style, { display: 'flex', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' });

        const COLS = 10;
        const ROWS = 20;
        const BLOCK = 28;
        const canvas = document.createElement('canvas');
        canvas.width = COLS * BLOCK;
        canvas.height = ROWS * BLOCK;
        Object.assign(canvas.style, {
            backgroundColor: '#030712',
            borderRadius: '11px',
            display: 'block',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            boxShadow: 'inset 0 0 24px rgba(15, 23, 42, 0.9)'
        });
        const ctx = canvas.getContext('2d');

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '9px',
            minWidth: '155px',
            maxWidth: '175px',
            fontSize: '12.5px'
        });

        const miniRow = document.createElement('div');
        Object.assign(miniRow.style, { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' });

        function makeMiniBox(labelText, canvasId) {
            const box = document.createElement('div');
            Object.assign(box.style, {
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                borderRadius: '10px',
                padding: '6px',
                textAlign: 'center'
            });
            box.innerHTML = `<div style="font-size:10px;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">${labelText}</div>`;
            const c = document.createElement('canvas');
            c.id = canvasId;
            c.width = 64;
            c.height = 52;
            c.style.display = 'block';
            c.style.margin = '0 auto';
            box.appendChild(c);
            return { box, canvas: c, ctx: c.getContext('2d') };
        }

        const holdBox = makeMiniBox('Hold (C)', 'tm-t-hold');
        const nextBox = makeMiniBox('Keyingi', 'tm-t-next');
        miniRow.appendChild(holdBox.box);
        miniRow.appendChild(nextBox.box);

        const statsBox = document.createElement('div');
        Object.assign(statsBox.style, {
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: '10px',
            padding: '10px 12px',
            lineHeight: '1.75'
        });
        statsBox.innerHTML = `
            <div>Ball: <b id="tm-t-score" style="color:#38bdf8;">0</b></div>
            <div>Rekord: <b id="tm-t-best" style="color:#facc15;">0</b></div>
            <div>Daraja: <b id="tm-t-level" style="color:#c084fc;">1</b></div>
            <div>Qator: <b id="tm-t-lines" style="color:#4ade80;">0</b></div>
        `;

        const pauseBtn = document.createElement('button');
        pauseBtn.type = 'button';
        pauseBtn.innerText = '⏸ Pauza';
        Object.assign(pauseBtn.style, {
            padding: '8px 10px',
            backgroundColor: '#1e293b',
            color: '#f8fafc',
            border: '1px solid #475569',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '12px'
        });

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.innerText = '↻ Yangi o‘yin';
        Object.assign(restartBtn.style, {
            padding: '8px 10px',
            background: 'linear-gradient(135deg, #16a34a, #15803d)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '700',
            fontSize: '12px'
        });

        const helpBox = document.createElement('div');
        Object.assign(helpBox.style, {
            background: 'rgba(15, 23, 42, 0.65)',
            border: '1px solid rgba(148, 163, 184, 0.14)',
            padding: '9px 11px',
            borderRadius: '10px',
            fontSize: '11px',
            color: '#cbd5e1',
            lineHeight: '1.6'
        });
        helpBox.innerHTML = `
            <div><b>← / →</b> : Chap / O‘ng</div>
            <div><b>↑ / X</b> : Aylantirish</div>
            <div><b>↓</b> : Sekin pastga</div>
            <div><b>Space</b> : Tez tashlash</div>
            <div><b>C / Shift</b> : Saqlash (Hold)</div>
            <div><b>P</b> : Pauza</div>
        `;

        sidebar.appendChild(miniRow);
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

        const PIECES = [
            { name: 'I', matrix: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], main: '#06b6d4', light: '#67e8f9', dark: '#0e7490' },
            { name: 'O', matrix: [[1,1],[1,1]], main: '#eab308', light: '#fde047', dark: '#a16207' },
            { name: 'T', matrix: [[0,1,0],[1,1,1],[0,0,0]], main: '#a855f7', light: '#d8b4fe', dark: '#7e22ce' },
            { name: 'J', matrix: [[1,0,0],[1,1,1],[0,0,0]], main: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' },
            { name: 'L', matrix: [[0,0,1],[1,1,1],[0,0,0]], main: '#f97316', light: '#fdba74', dark: '#c2410c' },
            { name: 'S', matrix: [[0,1,1],[1,1,0],[0,0,0]], main: '#22c55e', light: '#86efac', dark: '#15803d' },
            { name: 'Z', matrix: [[1,1,0],[0,1,1],[0,0,0]], main: '#ef4444', light: '#fca5a5', dark: '#b91c1c' }
        ];

        let board, current, nextPiece, holdPiece, canHold, bag, score, bestScore, lines, level, dropCounter, dropInterval, lastTime, animId, gameOver, paused;
        bestScore = Number(localStorage.getItem('tm_tetris_best') || 0);

        const createBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));

        function refillBag() {
            const indices = [0, 1, 2, 3, 4, 5, 6];
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            bag.push(...indices);
        }

        function createPieceFromType(typeIdx) {
            const tpl = PIECES[typeIdx];
            const matrix = tpl.matrix.map(r => [...r]);
            return {
                typeIdx,
                matrix,
                main: tpl.main,
                light: tpl.light,
                dark: tpl.dark,
                x: Math.floor(COLS / 2) - Math.floor(matrix[0].length / 2),
                y: typeIdx === 0 ? -1 : 0
            };
        }

        function drawPiece(p) {
            if (!bag.length) refillBag();
            const idx = bag.shift();
            if (bag.length < 4) refillBag();
            return createPieceFromType(idx);
        }

        function collide(b, p, testX = p.x, testY = p.y, testMatrix = p.matrix) {
            for (let y = 0; y < testMatrix.length; y++) {
                for (let x = 0; x < testMatrix[y].length; x++) {
                    if (testMatrix[y][x]) {
                        const nx = testX + x;
                        const ny = testY + y;
                        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
                        if (ny >= 0 && b[ny][nx]) return true;
                    }
                }
            }
            return false;
        }

        function merge(b, p) {
            p.matrix.forEach((row, y) => row.forEach((v, x) => {
                if (v && p.y + y >= 0) {
                    b[p.y + y][p.x + x] = { main: p.main, light: p.light, dark: p.dark };
                }
            }));
        }

        function rotateMatrix(m) {
            return m[0].map((_, c) => m.map(r => r[c]).reverse());
        }

        function tryRotate() {
            const rotated = rotateMatrix(current.matrix);
            const kicks = [0, -1, 1, -2, 2];
            for (const dx of kicks) {
                if (!collide(board, current, current.x + dx, current.y, rotated)) {
                    current.matrix = rotated;
                    current.x += dx;
                    return;
                }
            }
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
            if (cleared > 0) {
                const linePoints = [0, 100, 300, 500, 800];
                score += (linePoints[cleared] || cleared * 200) * level;
                lines += cleared;
                level = Math.floor(lines / 10) + 1;
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
                dropInterval = Math.max(95, 760 - (level - 1) * 65);
                updateStats();
            }
        }

        function updateStats() {
            document.getElementById('tm-t-score').innerText = score.toLocaleString();
            document.getElementById('tm-t-best').innerText = bestScore.toLocaleString();
            document.getElementById('tm-t-level').innerText = String(level);
            document.getElementById('tm-t-lines').innerText = String(lines);
        }

        function spawnNextPiece() {
            current = nextPiece;
            nextPiece = drawPiece();
            canHold = true;
            if (collide(board, current)) {
                gameOver = true;
            }
            drawMini(nextBox.ctx, nextBox.canvas, nextPiece);
            drawMini(holdBox.ctx, holdBox.canvas, holdPiece);
        }

        function holdCurrentPiece() {
            if (!canHold || gameOver || paused) return;
            if (!holdPiece) {
                holdPiece = createPieceFromType(current.typeIdx);
                spawnNextPiece();
            } else {
                const prevHoldIdx = holdPiece.typeIdx;
                holdPiece = createPieceFromType(current.typeIdx);
                current = createPieceFromType(prevHoldIdx);
                if (collide(board, current)) {
                    gameOver = true;
                }
            }
            canHold = false;
            drawMini(holdBox.ctx, holdBox.canvas, holdPiece);
        }

        function stepDown(manual = false) {
            current.y++;
            if (collide(board, current)) {
                current.y--;
                merge(board, current);
                clearLines();
                spawnNextPiece();
            } else if (manual) {
                score += 1;
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
                updateStats();
            }
            dropCounter = 0;
        }

        function hardDrop() {
            if (gameOver || paused) return;
            let dropped = 0;
            while (!collide(board, current, current.x, current.y + 1)) {
                current.y++;
                dropped++;
            }
            if (dropped > 0) {
                score += dropped * 2;
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
                updateStats();
            }
            merge(board, current);
            clearLines();
            spawnNextPiece();
            dropCounter = 0;
        }

        function drawBevelBlock(targetCtx, px, py, size, cellData, alpha = 1, isGhost = false) {
            targetCtx.save();
            targetCtx.globalAlpha = alpha;
            if (isGhost) {
                targetCtx.strokeStyle = cellData.light;
                targetCtx.lineWidth = 1.5;
                targetCtx.setLineDash([3, 2]);
                targetCtx.strokeRect(px + 2, py + 2, size - 4, size - 4);
                targetCtx.fillStyle = cellData.main;
                targetCtx.globalAlpha = 0.16;
                targetCtx.fillRect(px + 2, py + 2, size - 4, size - 4);
                targetCtx.restore();
                return;
            }

            const grad = targetCtx.createLinearGradient(px, py, px + size, py + size);
            grad.addColorStop(0, cellData.light);
            grad.addColorStop(0.55, cellData.main);
            grad.addColorStop(1, cellData.dark);

            targetCtx.fillStyle = grad;
            targetCtx.beginPath();
            targetCtx.roundRect(px + 1, py + 1, size - 2, size - 2, 5);
            targetCtx.fill();

            targetCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
            targetCtx.fillRect(px + 3, py + 2, size - 6, 3);
            targetCtx.restore();
        }

        function drawMini(mCtx, mCanvas, piece) {
            mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
            if (!piece) return;
            const bSize = 12;
            const rows = piece.matrix.length;
            const cols = piece.matrix[0].length;
            const startX = Math.floor((mCanvas.width - cols * bSize) / 2);
            const startY = Math.floor((mCanvas.height - rows * bSize) / 2);

            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (piece.matrix[r][c]) {
                        drawBevelBlock(mCtx, startX + c * bSize, startY + r * bSize, bSize, piece, 1, false);
                    }
                }
            }
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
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
                    if (board[y][x]) {
                        drawBevelBlock(ctx, x * BLOCK, y * BLOCK, BLOCK, board[y][x], 1, false);
                    }
                }
            }

            if (current && !gameOver) {
                let ghostY = current.y;
                while (!collide(board, current, current.x, ghostY + 1)) {
                    ghostY++;
                }

                current.matrix.forEach((row, dy) => row.forEach((v, dx) => {
                    if (v && ghostY + dy >= 0) {
                        drawBevelBlock(ctx, (current.x + dx) * BLOCK, (ghostY + dy) * BLOCK, BLOCK, current, 1, true);
                    }
                }));

                current.matrix.forEach((row, dy) => row.forEach((v, dx) => {
                    if (v && current.y + dy >= 0) {
                        drawBevelBlock(ctx, (current.x + dx) * BLOCK, (current.y + dy) * BLOCK, BLOCK, current, 1, false);
                    }
                }));
            }

            if (paused || gameOver) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 22px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', canvas.width / 2, canvas.height / 2 - 6);
                if (gameOver) {
                    ctx.font = '13px Inter, sans-serif';
                    ctx.fillStyle = '#94a3b8';
                    ctx.fillText(`Ball: ${score.toLocaleString()}`, canvas.width / 2, canvas.height / 2 + 20);
                }
            }
        }

        function loop(time = 0) {
            if (overlay.style.display === 'none') return;
            const dt = time - lastTime;
            lastTime = time;
            if (!gameOver && !paused) {
                dropCounter += dt;
                if (dropCounter > dropInterval) stepDown(false);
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
            const k = e.key.toLowerCase();
            if (['arrowleft', 'arrowright', 'arrowdown', 'arrowup', ' '].includes(e.key)) e.preventDefault();
            if (e.key === 'Escape') { tetrisOynasiniYopish(); return; }
            if (k === 'p') { togglePause(); return; }
            if (gameOver || paused) return;

            if (e.key === 'ArrowLeft') {
                if (!collide(board, current, current.x - 1, current.y)) current.x--;
            } else if (e.key === 'ArrowRight') {
                if (!collide(board, current, current.x + 1, current.y)) current.x++;
            } else if (e.key === 'ArrowDown') {
                stepDown(true);
            } else if (e.key === 'ArrowUp' || k === 'x') {
                tryRotate();
            } else if (e.key === ' ') {
                hardDrop();
            } else if (k === 'c' || e.key === 'Shift') {
                holdCurrentPiece();
            }
        }

        function resetGame() {
            board = createBoard();
            bag = [];
            refillBag();
            nextPiece = drawPiece();
            holdPiece = null;
            canHold = true;
            current = drawPiece();
            score = 0;
            lines = 0;
            level = 1;
            dropCounter = 0;
            dropInterval = 760;
            lastTime = performance.now();
            gameOver = false;
            paused = false;
            pauseBtn.innerText = '⏸ Pauza';
            updateStats();
            drawMini(nextBox.ctx, nextBox.canvas, nextPiece);
            drawMini(holdBox.ctx, holdBox.canvas, holdPiece);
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
     * 2. FOTOREALISTIK ILONCHA (SNAKE) O'YINI
     * Web Audio API tovushlari + O'rmon tuprog'i/mox/tosh/barg teksturali maydoni +
     * Zanjirli Kinematika (Constant Arc-Length Spine) + Romb Tangachalar + Bosh/Ko'z/Til/Jag' + Oltin Meva
     */
    class SnakeSoundManager {
        constructor() {
            this.ctx = null;
            this.isMuted = localStorage.getItem('snake_muted') === 'true';
        }

        init() {
            if (!this.ctx) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) {
                    this.ctx = new AudioContext();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        toggleMute() {
            this.isMuted = !this.isMuted;
            localStorage.setItem('snake_muted', String(this.isMuted));
            return this.isMuted;
        }

        playEat(combo = 1) {
            if (this.isMuted) return;
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(160 + Math.min(combo * 5, 80), now);
            osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);

            gain.gain.setValueAtTime(0.28, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.16);

            const bufferSize = Math.floor(this.ctx.sampleRate * 0.09);
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
            }
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 950;

            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.22, now);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(this.ctx.destination);
            noise.start(now);
        }

        playTurn() {
            if (this.isMuted) return;
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;
            const bufferSize = Math.floor(this.ctx.sampleRate * 0.055);
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
            }

            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 520;
            filter.Q.value = 1.4;

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.075, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            noise.start(now);
        }

        playGameOver() {
            if (this.isMuted) return;
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(135, now);
            osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);

            gain.gain.setValueAtTime(0.35, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.48);
        }
    }

    function snakeOynasiniOch() {
        barchaOyinlarniYopish();

        const existing = document.getElementById('tm-snake-overlay');
        if (existing) {
            existing.style.display = 'flex';
            if (typeof existing._tmResume === 'function') existing._tmResume();
            return;
        }

        if (!document.getElementById('tm-snake-shake-style')) {
            const st = document.createElement('style');
            st.id = 'tm-snake-shake-style';
            st.textContent = `
                @keyframes tmSnakeShake {
                    10%, 90% { transform: translate3d(-2px, 0, 0); }
                    20%, 80% { transform: translate3d(3px, 0, 0); }
                    30%, 50%, 70% { transform: translate3d(-5px, 0, 0); }
                    40%, 60% { transform: translate3d(5px, 0, 0); }
                }
                .tm-snake-shake {
                    animation: tmSnakeShake 0.35s cubic-bezier(.36,.07,.19,.97) both;
                    border-color: #bc4749 !important;
                }
            `;
            document.head.appendChild(st);
        }

        const overlay = document.createElement('div');
        overlay.id = 'tm-snake-overlay';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            backgroundColor: 'rgba(6, 9, 5, 0.88)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
            padding: '12px'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            background: 'radial-gradient(circle at 20% 15%, rgba(88, 129, 87, 0.16) 0%, transparent 45%), radial-gradient(circle at 80% 85%, rgba(188, 108, 37, 0.14) 0%, transparent 45%), linear-gradient(to bottom, #0d120b, #141b13)',
            color: '#f4f6f0',
            border: '1px solid rgba(163, 177, 138, 0.28)',
            borderRadius: '20px',
            padding: '16px 20px 20px',
            boxShadow: '0 24px 75px rgba(0, 0, 0, 0.85)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            width: '490px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            overflowY: 'auto',
            boxSizing: 'border-box'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap'
        });

        const titleEl = document.createElement('div');
        titleEl.innerHTML = `<strong style="font-size:17px;letter-spacing:1.2px;background:linear-gradient(135deg,#d8e2dc 0%,#a3b18a 50%,#dda15e 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">🐍 ILONCHA O'YINI</strong>`;

        const rightControls = document.createElement('div');
        Object.assign(rightControls.style, { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' });

        const soundBtn = document.createElement('button');
        soundBtn.type = 'button';
        soundBtn.title = 'Ovozni yoqish / o‘chirish';
        Object.assign(soundBtn.style, {
            background: 'rgba(20, 27, 19, 0.9)',
            color: '#f4f6f0',
            border: '1px solid rgba(163, 177, 138, 0.28)',
            borderRadius: '7px',
            height: '30px',
            padding: '0 9px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: '700'
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: 'rgba(20, 27, 19, 0.9)',
            color: '#cbd5e1',
            border: '1px solid rgba(163, 177, 138, 0.28)',
            borderRadius: '7px',
            width: '30px',
            height: '30px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        const winCtrl = createWindowControls(overlay, modal, 'tm_snake_scale', () => resizeCanvas());
        rightControls.appendChild(soundBtn);
        rightControls.appendChild(winCtrl.element);
        rightControls.appendChild(closeBtn);
        header.appendChild(titleEl);
        header.appendChild(rightControls);

        const statsBar = document.createElement('div');
        Object.assign(statsBar.style, {
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px'
        });
        statsBar.innerHTML = `
            <div style="background:rgba(20,27,19,0.84);border:1px solid rgba(163,177,138,0.22);border-radius:12px;padding:8px 10px;text-align:center;">
                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;color:#9ca894;">Ball</div>
                <div id="tm-sn-score" style="font-size:18px;font-weight:700;color:#b5c99a;">0</div>
            </div>
            <div style="background:rgba(20,27,19,0.84);border:1px solid rgba(163,177,138,0.22);border-radius:12px;padding:8px 10px;text-align:center;">
                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;color:#9ca894;">Rekord</div>
                <div id="tm-sn-best" style="font-size:18px;font-weight:700;color:#dda15e;">0</div>
            </div>
            <div style="background:rgba(20,27,19,0.84);border:1px solid rgba(163,177,138,0.22);border-radius:12px;padding:8px 10px;text-align:center;">
                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;color:#9ca894;">Tezlik</div>
                <div id="tm-sn-speed" style="font-size:18px;font-weight:700;color:#e9edc9;">1.0x</div>
            </div>
        `;

        const wallModeRow = document.createElement('div');
        Object.assign(wallModeRow.style, {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px'
        });

        const solidWallBtn = document.createElement('button');
        solidWallBtn.type = 'button';
        solidWallBtn.innerText = '🧱 Qattiq devor';

        const wrapWallBtn = document.createElement('button');
        wrapWallBtn.type = 'button';
        wrapWallBtn.innerText = "🌀 Devordan o'tish";

        [solidWallBtn, wrapWallBtn].forEach(b => {
            Object.assign(b.style, {
                padding: '7px 10px',
                borderRadius: '10px',
                border: '1px solid rgba(163, 177, 138, 0.22)',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '700',
                transition: 'all 0.15s ease'
            });
        });

        wallModeRow.appendChild(solidWallBtn);
        wallModeRow.appendChild(wrapWallBtn);

        const boardContainer = document.createElement('div');
        Object.assign(boardContainer.style, {
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            background: '#141911',
            borderRadius: '16px',
            padding: '5px',
            border: '2px solid rgba(163, 177, 138, 0.3)',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.75), inset 0 0 24px rgba(0, 0, 0, 0.85)',
            overflow: 'hidden',
            boxSizing: 'border-box'
        });

        const canvas = document.createElement('canvas');
        Object.assign(canvas.style, {
            display: 'block',
            width: '100%',
            height: '100%',
            borderRadius: '12px',
            backgroundColor: '#1a2116'
        });
        const ctx = canvas.getContext('2d');

        function makeOverlayBox(id, badgeText, badgeDanger, titleText, descText, btnText, isGameOver = false) {
            const box = document.createElement('div');
            box.id = id;
            Object.assign(box.style, {
                position: 'absolute',
                inset: '0',
                background: 'rgba(11, 15, 10, 0.85)',
                backdropFilter: 'blur(7px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '20px',
                borderRadius: '14px',
                zIndex: '10'
            });

            const badge = document.createElement('span');
            badge.innerText = badgeText;
            Object.assign(badge.style, {
                background: badgeDanger ? 'rgba(188, 71, 73, 0.22)' : 'rgba(88, 129, 87, 0.22)',
                color: badgeDanger ? '#f28482' : '#ccd5ae',
                border: `1px solid ${badgeDanger ? 'rgba(188, 71, 73, 0.45)' : 'rgba(163, 177, 138, 0.35)'}`,
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: '700',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                marginBottom: '10px'
            });

            const h2 = document.createElement('h2');
            h2.innerText = titleText;
            Object.assign(h2.style, {
                fontSize: '26px',
                fontWeight: '800',
                marginBottom: '8px',
                color: '#f4f6f0'
            });

            const p = document.createElement('p');
            p.innerText = descText;
            Object.assign(p.style, {
                color: '#9ca894',
                fontSize: '13px',
                maxWidth: '290px',
                lineHeight: '1.5',
                marginBottom: '16px'
            });

            box.appendChild(badge);
            box.appendChild(h2);
            box.appendChild(p);

            let newRecEl = null;
            let finalStatsEl = null;

            if (isGameOver) {
                newRecEl = document.createElement('div');
                newRecEl.innerText = "🏆 Yangi rekord o'rnatildi!";
                Object.assign(newRecEl.style, {
                    color: '#dda15e',
                    fontWeight: '700',
                    fontSize: '13px',
                    marginBottom: '10px',
                    display: 'none'
                });

                finalStatsEl = document.createElement('div');
                Object.assign(finalStatsEl.style, {
                    display: 'flex',
                    gap: '20px',
                    background: 'rgba(255, 255, 255, 0.04)',
                    padding: '10px 20px',
                    borderRadius: '12px',
                    marginBottom: '16px',
                    border: '1px solid rgba(163, 177, 138, 0.22)'
                });
                finalStatsEl.innerHTML = `
                    <div>
                        <span style="display:block;font-size:11px;color:#9ca894;">To'plangan ball</span>
                        <strong id="tm-sn-final-score" style="font-size:20px;color:#b5c99a;">0</strong>
                    </div>
                    <div>
                        <span style="display:block;font-size:11px;color:#9ca894;">Eng yaxshi rekord</span>
                        <strong id="tm-sn-final-best" style="font-size:20px;color:#dda15e;">0</strong>
                    </div>
                `;
                box.appendChild(newRecEl);
                box.appendChild(finalStatsEl);
            }

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.innerText = btnText;
            Object.assign(btn.style, {
                fontWeight: '700',
                fontSize: '14px',
                color: '#131a11',
                background: 'linear-gradient(135deg, #ccd5ae 0%, #a3b18a 100%)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                padding: '12px 26px',
                borderRadius: '12px',
                cursor: 'pointer',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)'
            });

            box.appendChild(btn);
            return { box, btn, newRecEl, descEl: p };
        }

        const startOV = makeOverlayBox(
            'tm-sn-start',
            'Yovvoyi Tabiat',
            false,
            "Iloncha o'yini",
            "O'rmon mevalarini ovlab ilonni o'stiring. Tosh devorlar va o'z tanangizga urilib ketmang!",
            '▶ Boshlash'
        );
        const pauseOV = makeOverlayBox(
            'tm-sn-pause',
            "To'xtatilgan",
            false,
            'Pauza',
            "O'yin vaqtincha to'xtatildi. Davom ettirish uchun tugmani bosing.",
            'Davom ettirish'
        );
        pauseOV.box.style.display = 'none';

        const overOV = makeOverlayBox(
            'tm-sn-gameover',
            "To'qnashuv",
            true,
            "O'yin tugadi!",
            "Yovvoyi o'rmonda sinov yakunlandi.",
            "↻ Qayta o'ynash",
            true
        );
        overOV.box.style.display = 'none';

        boardContainer.appendChild(canvas);
        boardContainer.appendChild(startOV.box);
        boardContainer.appendChild(pauseOV.box);
        boardContainer.appendChild(overOV.box);

        const dpadWrap = document.createElement('div');
        Object.assign(dpadWrap.style, {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px'
        });

        const dpadGrid = document.createElement('div');
        Object.assign(dpadGrid.style, {
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 58px)',
            gridTemplateRows: 'repeat(2, 46px)',
            gap: '8px',
            justifyContent: 'center'
        });

        function makeDpadBtn(label, dx, dy, gridArea) {
            const b = document.createElement('button');
            b.type = 'button';
            b.innerText = label;
            Object.assign(b.style, {
                gridColumn: gridArea.col,
                gridRow: gridArea.row,
                background: 'linear-gradient(180deg, rgba(32, 41, 29, 0.92), rgba(18, 24, 17, 0.96))',
                border: '1px solid rgba(163, 177, 138, 0.24)',
                borderBottom: '3px solid rgba(163, 177, 138, 0.35)',
                borderRadius: '12px',
                color: '#f4f6f0',
                fontSize: '16px',
                fontWeight: '700',
                cursor: 'pointer'
            });
            b.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                queueDirection(dx, dy);
            });
            return b;
        }

        dpadGrid.appendChild(makeDpadBtn('▲', 0, -1, { col: '2', row: '1' }));
        dpadGrid.appendChild(makeDpadBtn('◀', -1, 0, { col: '1', row: '2' }));
        dpadGrid.appendChild(makeDpadBtn('▼', 0, 1, { col: '2', row: '2' }));
        dpadGrid.appendChild(makeDpadBtn('▶', 1, 0, { col: '3', row: '2' }));

        const hintEl = document.createElement('div');
        hintEl.innerText = 'WASD / Strelkalar yoki tugmalar • P / Space: Pauza • Esc: Chiqish';
        Object.assign(hintEl.style, { fontSize: '11px', color: '#9ca894', textAlign: 'center' });

        dpadWrap.appendChild(dpadGrid);
        dpadWrap.appendChild(hintEl);

        modal.appendChild(header);
        modal.appendChild(statsBar);
        modal.appendChild(wallModeRow);
        modal.appendChild(boardContainer);
        modal.appendChild(dpadWrap);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const sound = new SnakeSoundManager();
        const gridSize = 20;
        let tileSize = 20;
        let logicalSize = 400;

        let wrapWalls = localStorage.getItem('snake_wrap_walls') === 'true';
        const getHighScoreKey = () => (wrapWalls ? 'iloncha_rekord_wrap' : 'iloncha_rekord');

        let state = 'IDLE';
        let score = 0;
        let highScore = parseInt(localStorage.getItem(getHighScoreKey())) || 0;
        let snake = [];
        let prevSnake = [];
        let direction = { x: 1, y: 0 };
        let inputQueue = [];
        let food = { x: 15, y: 10, isGolden: false };
        let particles = [];
        let swallowBulges = [];
        let headAngle = 0;
        let mouthOpenAmount = 0;
        let slitherPhase = 0;

        const arenaCanvas = document.createElement('canvas');
        const arenaCtx = arenaCanvas.getContext('2d');

        const baseInterval = 135;
        let currentInterval = baseInterval;
        let lastTickTime = 0;
        let lastFrameTime = 0;
        let animId = null;
        let gameOverTimer = null;
        let touchStartX = 0;
        let touchStartY = 0;

        function syncSoundBtn() {
            soundBtn.innerText = sound.isMuted ? '🔇 Ovoz o‘chiq' : '🔊 Ovoz yoqiq';
        }

        function syncWallModeUI() {
            const activeStyle = {
                background: 'linear-gradient(135deg, rgba(163, 177, 138, 0.28), rgba(88, 129, 87, 0.28))',
                color: '#f4f6f0',
                borderColor: 'rgba(163, 177, 138, 0.55)'
            };
            const activeWrapStyle = {
                background: 'linear-gradient(135deg, rgba(45, 212, 191, 0.22), rgba(13, 148, 136, 0.28))',
                color: '#ccfbf1',
                borderColor: 'rgba(94, 234, 212, 0.55)'
            };
            const inactiveStyle = {
                background: 'rgba(20, 27, 19, 0.84)',
                color: '#9ca894',
                borderColor: 'rgba(163, 177, 138, 0.18)'
            };

            Object.assign(solidWallBtn.style, wrapWalls ? inactiveStyle : activeStyle);
            Object.assign(wrapWallBtn.style, wrapWalls ? activeWrapStyle : inactiveStyle);

            boardContainer.style.borderStyle = wrapWalls ? 'dashed' : 'solid';
            boardContainer.style.borderColor = wrapWalls ? 'rgba(94, 234, 212, 0.45)' : 'rgba(163, 177, 138, 0.3)';

            if (startOV.descEl) {
                startOV.descEl.innerText = wrapWalls
                    ? "O'rmon mevalarini ovlab ilonni o'stiring. Bir devordan kirib qarama-qarshi tomondan chiqing — faqat o'z tanangizga urilmang!"
                    : "O'rmon mevalarini ovlab ilonni o'stiring. Tosh devorlar va o'z tanangizga urilib ketmang!";
            }
        }

        function setWallMode(isWrap) {
            if (wrapWalls === isWrap) return;
            wrapWalls = isWrap;
            localStorage.setItem('snake_wrap_walls', String(wrapWalls));
            highScore = parseInt(localStorage.getItem(getHighScoreKey())) || 0;
            syncWallModeUI();
            updateStatsUI();
        }

        function buildForestFloorTexture(size, dpr) {
            arenaCanvas.width = size * dpr;
            arenaCanvas.height = size * dpr;
            const actx = arenaCtx;
            actx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const ts = size / gridSize;

            const bgGrad = actx.createRadialGradient(
                size * 0.45, size * 0.45, size * 0.08,
                size * 0.5, size * 0.5, size * 0.8
            );
            bgGrad.addColorStop(0, '#2a3123');
            bgGrad.addColorStop(0.55, '#1e2419');
            bgGrad.addColorStop(1, '#12160f');
            actx.fillStyle = bgGrad;
            actx.fillRect(0, 0, size, size);

            let seed = 1337;
            const rand = () => {
                seed = (seed * 1664525 + 1013904223) % 4294967296;
                return seed / 4294967296;
            };

            for (let i = 0; i < 1600; i++) {
                const x = rand() * size;
                const y = rand() * size;
                const r = 0.6 + rand() * 2.4;
                const tone = rand();
                if (tone < 0.35) actx.fillStyle = 'rgba(14, 18, 11, 0.35)';
                else if (tone < 0.7) actx.fillStyle = 'rgba(72, 92, 54, 0.14)';
                else actx.fillStyle = 'rgba(115, 96, 68, 0.12)';
                actx.beginPath();
                actx.arc(x, y, r, 0, Math.PI * 2);
                actx.fill();
            }

            actx.strokeStyle = 'rgba(180, 195, 160, 0.032)';
            actx.lineWidth = 1;
            for (let i = 1; i < gridSize; i++) {
                const pos = i * ts;
                actx.beginPath();
                actx.moveTo(pos, 0);
                actx.lineTo(pos, size);
                actx.moveTo(0, pos);
                actx.lineTo(size, pos);
                actx.stroke();
            }

            for (let i = 0; i < 48; i++) {
                const px = rand() * size;
                const py = rand() * size;
                const rx = 1.5 + rand() * 3.2;
                const ry = 1.2 + rand() * 2.4;
                const rot = rand() * Math.PI;

                actx.save();
                actx.translate(px, py);
                actx.rotate(rot);

                actx.fillStyle = 'rgba(0, 0, 0, 0.38)';
                actx.beginPath();
                actx.ellipse(1, 1.5, rx, ry, 0, 0, Math.PI * 2);
                actx.fill();

                actx.fillStyle = rand() > 0.5 ? '#4a4e45' : '#5c584c';
                actx.beginPath();
                actx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                actx.fill();

                actx.fillStyle = 'rgba(220, 225, 210, 0.18)';
                actx.beginPath();
                actx.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.5, ry * 0.4, 0, 0, Math.PI * 2);
                actx.fill();
                actx.restore();
            }

            for (let i = 0; i < 26; i++) {
                const lx = rand() * size;
                const ly = rand() * size;
                const lLen = 4 + rand() * 6;
                const lRot = rand() * Math.PI * 2;

                actx.save();
                actx.translate(lx, ly);
                actx.rotate(lRot);
                actx.fillStyle = rand() > 0.4 ? 'rgba(110, 74, 42, 0.28)' : 'rgba(84, 108, 56, 0.24)';
                actx.beginPath();
                actx.ellipse(0, 0, lLen, lLen * 0.42, 0, 0, Math.PI * 2);
                actx.fill();
                actx.restore();
            }

            const vig = actx.createRadialGradient(
                size * 0.5, size * 0.5, size * 0.36,
                size * 0.5, size * 0.5, size * 0.72
            );
            vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
            vig.addColorStop(1, 'rgba(5, 8, 4, 0.55)');
            actx.fillStyle = vig;
            actx.fillRect(0, 0, size, size);
        }

        function resizeCanvas() {
            const rect = canvas.parentElement.getBoundingClientRect();
            const size = Math.max(240, Math.floor(rect.width - 10));
            const dpr = window.devicePixelRatio || 1;

            canvas.width = size * dpr;
            canvas.height = size * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            logicalSize = size;
            tileSize = size / gridSize;
            buildForestFloorTexture(size, dpr);
        }

        function updateStatsUI() {
            document.getElementById('tm-sn-score').innerText = String(score);
            document.getElementById('tm-sn-best').innerText = String(highScore);
            const mult = (baseInterval / currentInterval).toFixed(1);
            document.getElementById('tm-sn-speed').innerText = `${mult}x`;
        }

        function spawnFood() {
            let valid = false;
            let newX = 0, newY = 0;
            while (!valid) {
                newX = Math.floor(Math.random() * gridSize);
                newY = Math.floor(Math.random() * gridSize);
                valid = !snake.some(seg => seg.x === newX && seg.y === newY);
            }
            const isGolden = score > 0 && (score / 10) % 5 === 4;
            food = { x: newX, y: newY, isGolden };
        }

        function resetGameData() {
            const startX = Math.floor(gridSize / 2);
            const startY = Math.floor(gridSize / 2);
            snake = [];
            for (let i = 0; i < 6; i++) {
                snake.push({ x: startX - i, y: startY });
            }
            prevSnake = snake.map(s => ({ ...s }));
            direction = { x: 1, y: 0 };
            headAngle = 0;
            mouthOpenAmount = 0;
            inputQueue = [];
            score = 0;
            currentInterval = baseInterval;
            particles = [];
            swallowBulges = [];
            updateStatsUI();
            spawnFood();
        }

        function createParticles(gridX, gridY, color) {
            const centerX = (gridX + 0.5) * tileSize;
            const centerY = (gridY + 0.5) * tileSize;
            for (let i = 0; i < 16; i++) {
                const angle = (Math.PI * 2 * i) / 16 + (Math.random() * 0.4);
                const speed = 1.2 + Math.random() * 3.2;
                particles.push({
                    x: centerX,
                    y: centerY,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    alpha: 1,
                    size: 2 + Math.random() * 2.8,
                    color
                });
            }
        }

        function updateParticles() {
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vx *= 0.92;
                p.vy *= 0.92;
                p.alpha -= 0.036;
                if (p.alpha <= 0) particles.splice(i, 1);
            }
        }

        function togglePause() {
            if (state === 'PLAYING') {
                state = 'PAUSED';
                pauseOV.box.style.display = 'flex';
            } else if (state === 'PAUSED') {
                state = 'PLAYING';
                pauseOV.box.style.display = 'none';
                const now = performance.now();
                lastTickTime = now;
                lastFrameTime = now;
            }
        }

        function startGame() {
            clearTimeout(gameOverTimer);
            sound.init();
            boardContainer.classList.remove('tm-snake-shake');
            resetGameData();

            state = 'PLAYING';
            startOV.box.style.display = 'none';
            pauseOV.box.style.display = 'none';
            overOV.box.style.display = 'none';

            const now = performance.now();
            lastTickTime = now;
            lastFrameTime = now;
        }

        function queueDirection(x, y) {
            if (state !== 'PLAYING') return;
            const lastDir = inputQueue.length > 0 ? inputQueue[inputQueue.length - 1] : direction;
            if (lastDir.x + x === 0 && lastDir.y + y === 0) return;
            if (lastDir.x === x && lastDir.y === y) return;
            if (inputQueue.length < 2) {
                inputQueue.push({ x, y });
                sound.playTurn();
            }
        }

        function triggerGameOver() {
            state = 'GAMEOVER';
            sound.playGameOver();
            boardContainer.classList.add('tm-snake-shake');

            const head = snake[0];
            createParticles(head.x, head.y, '#716143');

            const isNewRecord = score > 0 && score >= highScore;
            if (overOV.newRecEl) {
                overOV.newRecEl.style.display = isNewRecord ? 'block' : 'none';
            }
            document.getElementById('tm-sn-final-score').innerText = String(score);
            document.getElementById('tm-sn-final-best').innerText = String(highScore);

            clearTimeout(gameOverTimer);
            gameOverTimer = setTimeout(() => {
                if (overlay.style.display !== 'none') {
                    overOV.box.style.display = 'flex';
                }
            }, 320);
        }

        function step() {
            prevSnake = snake.map(seg => ({ x: seg.x, y: seg.y }));
            if (inputQueue.length > 0) direction = inputQueue.shift();

            const head = snake[0];
            const newHead = { x: head.x + direction.x, y: head.y + direction.y };

            if (wrapWalls) {
                newHead.x = (newHead.x + gridSize) % gridSize;
                newHead.y = (newHead.y + gridSize) % gridSize;
            } else if (newHead.x < 0 || newHead.x >= gridSize || newHead.y < 0 || newHead.y >= gridSize) {
                triggerGameOver();
                return;
            }
            if (snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
                triggerGameOver();
                return;
            }

            snake.unshift(newHead);

            for (let i = swallowBulges.length - 1; i >= 0; i--) {
                swallowBulges[i] += 0.85;
                if (swallowBulges[i] >= snake.length - 1.5) swallowBulges.splice(i, 1);
            }

            if (newHead.x === food.x && newHead.y === food.y) {
                const bonus = food.isGolden ? 20 : 10;
                score += bonus;
                const eatenCount = Math.floor(score / 10);
                sound.playEat(eatenCount);
                createParticles(food.x, food.y, food.isGolden ? '#eab308' : '#b91c1c');
                swallowBulges.push(1.1);
                currentInterval = Math.max(62, baseInterval - eatenCount * 3);

                if (score > highScore) {
                    highScore = score;
                    localStorage.setItem(getHighScoreKey(), String(highScore));
                }
                updateStatsUI();
                spawnFood();
            } else {
                snake.pop();
            }
        }

        function drawFood(timestamp) {
            const ts = tileSize;
            const cx = (food.x + 0.5) * ts;
            const cy = (food.y + 0.5) * ts;
            const pulse = Math.sin(timestamp * 0.0045) * 0.8;
            const radius = Math.max(5.5, ts * 0.38 + pulse);
            const isGold = food.isGolden;

            ctx.save();

            const shadowGrad = ctx.createRadialGradient(
                cx + 2.5, cy + radius * 0.72, radius * 0.1,
                cx + 2.5, cy + radius * 0.72, radius * 1.15
            );
            shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
            shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = shadowGrad;
            ctx.beginPath();
            ctx.ellipse(cx + 2.5, cy + radius * 0.72, radius * 1.05, radius * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();

            const grad = ctx.createRadialGradient(
                cx - radius * 0.35, cy - radius * 0.35, radius * 0.08,
                cx, cy, radius * 1.15
            );
            if (isGold) {
                grad.addColorStop(0, '#fef08a');
                grad.addColorStop(0.35, '#d97706');
                grad.addColorStop(0.8, '#92400e');
                grad.addColorStop(1, '#451a03');
            } else {
                grad.addColorStop(0, '#fca5a5');
                grad.addColorStop(0.3, '#b91c1c');
                grad.addColorStop(0.78, '#7f1d1d');
                grad.addColorStop(1, '#3b0707');
            }

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx, cy - radius * 0.68);
            ctx.bezierCurveTo(
                cx + radius * 1.18, cy - radius * 1.02,
                cx + radius * 1.12, cy + radius * 0.88,
                cx, cy + radius * 0.9
            );
            ctx.bezierCurveTo(
                cx - radius * 1.12, cy + radius * 0.88,
                cx - radius * 1.18, cy - radius * 1.02,
                cx, cy - radius * 0.68
            );
            ctx.fill();

            ctx.fillStyle = isGold ? 'rgba(255, 255, 255, 0.35)' : 'rgba(254, 202, 202, 0.25)';
            ctx.beginPath();
            ctx.arc(cx + radius * 0.32, cy + radius * 0.1, 0.9, 0, Math.PI * 2);
            ctx.arc(cx + radius * 0.18, cy + radius * 0.35, 0.8, 0, Math.PI * 2);
            ctx.arc(cx - radius * 0.22, cy + radius * 0.28, 0.9, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#3e2713';
            ctx.lineWidth = Math.max(1.8, ts * 0.085);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, cy - radius * 0.62);
            ctx.quadraticCurveTo(cx + 1.2, cy - radius * 1.12, cx + 3.8, cy - radius * 1.22);
            ctx.stroke();

            const leafGrad = ctx.createLinearGradient(cx, cy - radius, cx + radius * 0.75, cy - radius * 0.6);
            leafGrad.addColorStop(0, '#65a30d');
            leafGrad.addColorStop(1, '#1a2e05');
            ctx.fillStyle = leafGrad;
            ctx.beginPath();
            ctx.ellipse(cx + radius * 0.44, cy - radius * 0.9, radius * 0.38, radius * 0.19, -0.45, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
            ctx.beginPath();
            ctx.ellipse(cx - radius * 0.35, cy - radius * 0.26, radius * 0.22, radius * 0.11, -0.6, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }

        function getFoodVectorFrom(hx, hy) {
            const ts = tileSize;
            const foodPx = (food.x + 0.5) * ts;
            const foodPy = (food.y + 0.5) * ts;
            let fdx = foodPx - hx;
            let fdy = foodPy - hy;
            if (wrapWalls && logicalSize > 0) {
                const modX = ((hx % logicalSize) + logicalSize) % logicalSize;
                const modY = ((hy % logicalSize) + logicalSize) % logicalSize;
                fdx = foodPx - modX;
                fdy = foodPy - modY;
                if (fdx > logicalSize / 2) fdx -= logicalSize;
                else if (fdx < -logicalSize / 2) fdx += logicalSize;
                if (fdy > logicalSize / 2) fdy -= logicalSize;
                else if (fdy < -logicalSize / 2) fdy += logicalSize;
            }
            return { fdx, fdy, dist: Math.hypot(fdx, fdy) };
        }

        function drawHyperRealisticHead(hx, hy, angle, timestamp, foodVec) {
            const ts = tileSize;
            const headLen = ts * 0.74;
            const headWidth = ts * 0.52;

            const distToFood = foodVec.dist;
            const nearThreshold = ts * 3.0;

            ctx.save();
            ctx.translate(hx, hy);
            ctx.rotate(angle);

            const tongueFreq = distToFood < nearThreshold * 1.5 ? 0.018 : 0.0085;
            const tongueWave = Math.sin(timestamp * tongueFreq);
            if (tongueWave > 0.1 && state !== 'GAMEOVER') {
                const ext = ((tongueWave - 0.1) / 0.9) * (ts * 0.72);
                const flutter = Math.sin(timestamp * 0.055) * (ts * 0.07);
                const startX = headLen * 0.88;
                const forkBaseX = startX + ext;

                ctx.strokeStyle = '#6b0f1a';
                ctx.lineWidth = Math.max(1.4, ts * 0.065);
                ctx.lineCap = 'round';

                ctx.beginPath();
                ctx.moveTo(startX, 0);
                ctx.quadraticCurveTo(startX + ext * 0.5, flutter, forkBaseX, flutter * 0.5);
                ctx.moveTo(forkBaseX, flutter * 0.5);
                ctx.lineTo(forkBaseX + ts * 0.18, flutter * 0.5 - ts * 0.11);
                ctx.moveTo(forkBaseX, flutter * 0.5);
                ctx.lineTo(forkBaseX + ts * 0.18, flutter * 0.5 + ts * 0.11);
                ctx.stroke();
            }

            if (mouthOpenAmount > 0.04) {
                const m = mouthOpenAmount;

                ctx.fillStyle = '#5c4d36';
                ctx.beginPath();
                ctx.ellipse(headLen * 0.38, 0, headLen * 0.68 * m, headWidth * 0.76 * m, 0, 0, Math.PI * 2);
                ctx.fill();

                const mouthGrad = ctx.createRadialGradient(headLen * 0.25, 0, 1, headLen * 0.35, 0, headLen * 0.65 * m);
                mouthGrad.addColorStop(0, '#3b0710');
                mouthGrad.addColorStop(0.7, '#881337');
                mouthGrad.addColorStop(1, '#be123c');
                ctx.fillStyle = mouthGrad;
                ctx.beginPath();
                ctx.ellipse(headLen * 0.36, 0, headLen * 0.62 * m, headWidth * 0.66 * m, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#f8fafc';
                const fangLen = ts * 0.18 * m;
                const fx = headLen * 0.72;
                const fy = headWidth * 0.36 * m;

                [-1, 1].forEach(side => {
                    ctx.beginPath();
                    ctx.moveTo(fx, fy * side);
                    ctx.quadraticCurveTo(fx - fangLen * 0.5, fy * side * 0.85, fx - fangLen, fy * side * 0.55);
                    ctx.lineTo(fx - fangLen * 0.25, fy * side * 0.42);
                    ctx.closePath();
                    ctx.fill();
                });
            }

            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath();
            ctx.moveTo(headLen + 2.5, 3.5);
            ctx.bezierCurveTo(headLen * 0.45, -headWidth * 1.15 + 3.5, -headLen * 0.45, -headWidth * 1.12 + 3.5, -headLen * 0.62, 3.5);
            ctx.bezierCurveTo(-headLen * 0.45, headWidth * 1.12 + 3.5, headLen * 0.45, headWidth * 1.15 + 3.5, headLen + 2.5, 3.5);
            ctx.fill();

            const headGrad = ctx.createRadialGradient(headLen * 0.05, -headWidth * 0.2, 2, 0, 0, headLen * 1.15);
            headGrad.addColorStop(0, '#b6a47e');
            headGrad.addColorStop(0.5, '#786747');
            headGrad.addColorStop(0.88, '#3b3120');
            headGrad.addColorStop(1, '#1c160d');

            ctx.fillStyle = headGrad;
            ctx.beginPath();
            ctx.moveTo(headLen, 0);
            ctx.bezierCurveTo(
                headLen * 0.52, -headWidth * 1.06,
                -headLen * 0.38, -headWidth * 1.08,
                -headLen * 0.58, 0
            );
            ctx.bezierCurveTo(
                -headLen * 0.38, headWidth * 1.08,
                headLen * 0.52, headWidth * 1.06,
                headLen, 0
            );
            ctx.fill();

            ctx.strokeStyle = 'rgba(20, 15, 8, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-headLen * 0.32, 0);
            ctx.lineTo(headLen * 0.48, 0);
            ctx.moveTo(headLen * 0.12, -headWidth * 0.34);
            ctx.quadraticCurveTo(headLen * 0.34, 0, headLen * 0.12, headWidth * 0.34);
            ctx.moveTo(-headLen * 0.15, -headWidth * 0.45);
            ctx.quadraticCurveTo(headLen * 0.05, 0, -headLen * 0.15, headWidth * 0.45);
            ctx.stroke();

            ctx.fillStyle = 'rgba(30, 22, 13, 0.58)';
            ctx.beginPath();
            ctx.moveTo(headLen * 0.08, 0);
            ctx.lineTo(-headLen * 0.36, -headWidth * 0.52);
            ctx.lineTo(-headLen * 0.22, 0);
            ctx.lineTo(-headLen * 0.36, headWidth * 0.52);
            ctx.closePath();
            ctx.fill();

            const eyeX = headLen * 0.24;
            const eyeY = headWidth * 0.54;
            const eyeR = Math.max(2.6, ts * 0.155);

            const localFoodAngle = Math.atan2(foodVec.fdy, foodVec.fdx) - angle;
            const pupilShiftX = Math.cos(localFoodAngle) * (eyeR * 0.22);
            const pupilShiftY = Math.sin(localFoodAngle) * (eyeR * 0.22);

            [-1, 1].forEach(side => {
                const ey = eyeY * side;

                ctx.fillStyle = '#4a3d28';
                ctx.beginPath();
                ctx.ellipse(eyeX - 0.5, ey + side * 1.1, eyeR * 1.45, eyeR * 1.15, side * 0.25, 0, Math.PI * 2);
                ctx.fill();

                const irisGrad = ctx.createRadialGradient(eyeX, ey, 0.4, eyeX, ey, eyeR);
                irisGrad.addColorStop(0, '#fef08a');
                irisGrad.addColorStop(0.55, '#d97706');
                irisGrad.addColorStop(0.9, '#78350f');
                irisGrad.addColorStop(1, '#1c1005');

                ctx.fillStyle = irisGrad;
                ctx.beginPath();
                ctx.arc(eyeX, ey, eyeR, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#050504';
                ctx.beginPath();
                ctx.ellipse(
                    eyeX + pupilShiftX,
                    ey + pupilShiftY,
                    eyeR * 0.26,
                    eyeR * 0.88,
                    0, 0, Math.PI * 2
                );
                ctx.fill();

                ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.beginPath();
                ctx.arc(eyeX - eyeR * 0.3, ey - eyeR * 0.3, eyeR * 0.25, 0, Math.PI * 2);
                ctx.fill();
            });

            ctx.fillStyle = '#140f08';
            ctx.beginPath();
            ctx.arc(headLen * 0.78, -headWidth * 0.16, Math.max(1.1, ts * 0.042), 0, Math.PI * 2);
            ctx.arc(headLen * 0.78, headWidth * 0.16, Math.max(1.1, ts * 0.042), 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }

        function drawSnake(timestamp, interp) {
            const ts = tileSize;
            const count = snake.length;
            if (count === 0) return;

            const rawPoints = [];
            const ptsGrid = [];
            for (let i = 0; i < count; i++) {
                const curr = snake[i];
                const prev = prevSnake[i] || curr;
                let dx = curr.x - prev.x;
                let dy = curr.y - prev.y;
                if (wrapWalls) {
                    if (dx > gridSize / 2) dx -= gridSize;
                    else if (dx < -gridSize / 2) dx += gridSize;
                    if (dy > gridSize / 2) dy -= gridSize;
                    else if (dy < -gridSize / 2) dy += gridSize;
                }
                let gx = prev.x + dx * interp;
                let gy = prev.y + dy * interp;
                if (wrapWalls && i > 0) {
                    const ref = ptsGrid[i - 1];
                    while (gx - ref.x > gridSize / 2) gx -= gridSize;
                    while (gx - ref.x < -gridSize / 2) gx += gridSize;
                    while (gy - ref.y > gridSize / 2) gy -= gridSize;
                    while (gy - ref.y < -gridSize / 2) gy += gridSize;
                }
                ptsGrid.push({ x: gx, y: gy });
                rawPoints.push({
                    x: (gx + 0.5) * ts,
                    y: (gy + 0.5) * ts
                });
            }

            const tail = rawPoints[rawPoints.length - 1];
            const beforeTail = rawPoints[rawPoints.length - 2] || tail;
            const tdx = tail.x - beforeTail.x;
            const tdy = tail.y - beforeTail.y;
            const tlen = Math.hypot(tdx, tdy) || 1;
            rawPoints.push({
                x: tail.x + (tdx / tlen) * (ts * 0.55),
                y: tail.y + (tdy / tlen) * (ts * 0.55)
            });

            const denseCurve = [];
            const subSamples = 10;
            for (let i = 0; i < rawPoints.length - 1; i++) {
                const p0 = rawPoints[Math.max(0, i - 1)];
                const p1 = rawPoints[i];
                const p2 = rawPoints[i + 1];
                const p3 = rawPoints[Math.min(rawPoints.length - 1, i + 2)];

                for (let s = 0; s < subSamples; s++) {
                    const t = s / subSamples;
                    const t2 = t * t;
                    const t3 = t2 * t;
                    const x = 0.5 * (
                        (2 * p1.x) +
                        (-p0.x + p2.x) * t +
                        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
                        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3
                    );
                    const y = 0.5 * (
                        (2 * p1.y) +
                        (-p0.y + p2.y) * t +
                        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
                        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
                    );
                    denseCurve.push({ x, y, segIndex: i + t });
                }
            }
            denseCurve.push({ ...rawPoints[rawPoints.length - 1], segIndex: rawPoints.length - 1 });

            const nodeSpacing = Math.max(2.2, ts * 0.14);
            const spine = [{ ...denseCurve[0], arcDist: 0 }];
            let accumulatedDist = 0;

            for (let i = 1; i < denseCurve.length; i++) {
                const prev = denseCurve[i - 1];
                const curr = denseCurve[i];
                const segDist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
                accumulatedDist += segDist;

                while (accumulatedDist >= nodeSpacing) {
                    const overshoot = accumulatedDist - nodeSpacing;
                    const ratio = segDist > 0 ? 1 - (overshoot / segDist) : 1;
                    const nx = prev.x + (curr.x - prev.x) * ratio;
                    const ny = prev.y + (curr.y - prev.y) * ratio;
                    const nSeg = prev.segIndex + (curr.segIndex - prev.segIndex) * ratio;

                    spine.push({
                        x: nx,
                        y: ny,
                        segIndex: nSeg,
                        arcDist: spine.length * nodeSpacing
                    });
                    accumulatedDist -= nodeSpacing;
                }
            }

            const totalNodes = spine.length;
            if (totalNodes < 3) return;

            const undulatedSpine = spine.map((pt, idx) => {
                const prevPt = spine[Math.max(0, idx - 1)];
                const nextPt = spine[Math.min(totalNodes - 1, idx + 1)];
                const tangent = Math.atan2(nextPt.y - prevPt.y, nextPt.x - prevPt.x);
                const normal = tangent + Math.PI / 2;

                const progress = idx / (totalNodes - 1);
                const envelope = Math.sin(Math.min(1, progress * 3.0) * (Math.PI * 0.5)) * (1 - progress * 0.25);
                const wave = Math.sin(slitherPhase - pt.arcDist / (ts * 0.72)) * (ts * 0.14) * envelope;

                return {
                    x: pt.x + Math.cos(normal) * wave,
                    y: pt.y + Math.sin(normal) * wave,
                    arcDist: pt.arcDist,
                    segIndex: pt.segIndex,
                    progress
                };
            });

            for (let i = 0; i < totalNodes; i++) {
                const prev = undulatedSpine[Math.max(0, i - 1)];
                const next = undulatedSpine[Math.min(totalNodes - 1, i + 1)];
                undulatedSpine[i].angle = Math.atan2(next.y - prev.y, next.x - prev.x);
            }

            const getBodyRadius = (node) => {
                const p = node.progress;
                let r;
                if (p < 0.09) {
                    r = ts * (0.28 + (p / 0.09) * 0.14);
                } else if (p < 0.52) {
                    r = ts * 0.42;
                } else {
                    const tailT = (p - 0.52) / 0.48;
                    r = ts * 0.42 * Math.pow(1 - tailT, 1.45);
                }

                let bulge = 0;
                for (const bPos of swallowBulges) {
                    const dist = Math.abs(node.segIndex - (bPos + interp));
                    if (dist < 1.35) {
                        bulge += Math.cos((dist / 1.35) * (Math.PI * 0.5)) * (ts * 0.15);
                    }
                }

                return Math.max(1.0, r + bulge);
            };

            const headNode = undulatedSpine[0];
            const neckNode = undulatedSpine[Math.min(4, totalNodes - 1)];
            const targetAngle = Math.atan2(headNode.y - neckNode.y, headNode.x - neckNode.x);

            let angleDiff = targetAngle - headAngle;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            headAngle += angleDiff * 0.45;

            const foodVec = getFoodVectorFrom(headNode.x, headNode.y);
            const nearThreshold = ts * 3.0;
            const targetMouth = (state === 'PLAYING' && foodVec.dist < nearThreshold)
                ? Math.max(0, 1 - foodVec.dist / nearThreshold)
                : 0;
            mouthOpenAmount += (targetMouth - mouthOpenAmount) * 0.26;

            let oxMin = 0, oxMax = 0, oyMin = 0, oyMax = 0;
            if (wrapWalls && logicalSize > 0) {
                let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                for (let i = 0; i < totalNodes; i++) {
                    const n = undulatedSpine[i];
                    if (n.x < minX) minX = n.x;
                    if (n.x > maxX) maxX = n.x;
                    if (n.y < minY) minY = n.y;
                    if (n.y > maxY) maxY = n.y;
                }
                const margin = ts * 1.6;
                oxMin = Math.ceil((-margin - maxX) / logicalSize);
                oxMax = Math.floor((logicalSize + margin - minX) / logicalSize);
                oyMin = Math.ceil((-margin - maxY) / logicalSize);
                oyMax = Math.floor((logicalSize + margin - minY) / logicalSize);
            }

            for (let ox = oxMin; ox <= oxMax; ox++) {
                for (let oy = oyMin; oy <= oyMax; oy++) {
                    ctx.save();
                    if (ox !== 0 || oy !== 0) {
                        ctx.translate(ox * logicalSize, oy * logicalSize);
                    }

                    for (let i = totalNodes - 1; i >= 0; i--) {
                        const node = undulatedSpine[i];
                        const r = getBodyRadius(node);
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
                        ctx.beginPath();
                        ctx.arc(node.x + ts * 0.14, node.y + ts * 0.2, r * 1.06, 0, Math.PI * 2);
                        ctx.fill();
                    }

                    for (let i = totalNodes - 1; i >= 0; i--) {
                        const node = undulatedSpine[i];
                        const r = getBodyRadius(node);

                        const skinGrad = ctx.createRadialGradient(
                            node.x - r * 0.28, node.y - r * 0.32, r * 0.08,
                            node.x, node.y, r
                        );
                        skinGrad.addColorStop(0, '#b6a47e');
                        skinGrad.addColorStop(0.55, '#786747');
                        skinGrad.addColorStop(1, '#2b2416');

                        ctx.fillStyle = skinGrad;
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
                        ctx.fill();
                    }

                    for (let i = totalNodes - 2; i >= 1; i--) {
                        const node = undulatedSpine[i];
                        const r = getBodyRadius(node);
                        if (r < 2.2) continue;

                        ctx.save();
                        ctx.translate(node.x, node.y);
                        ctx.rotate(node.angle);

                        const patternCycle = Math.sin((node.arcDist / (ts * 0.68)) * Math.PI);
                        const isDarkSaddle = patternCycle > 0.22 && node.progress > 0.05 && node.progress < 0.93;
                        const isCreamBorder = Math.abs(patternCycle - 0.22) < 0.18 && node.progress > 0.05 && node.progress < 0.93;

                        const rowOffsets = [-0.68, -0.35, 0, 0.35, 0.68];
                        const scaleLen = Math.max(2.0, r * 0.42);
                        const scaleWid = Math.max(1.5, r * 0.32);

                        for (let rowIdx = 0; rowIdx < rowOffsets.length; rowIdx++) {
                            const latFactor = rowOffsets[rowIdx];
                            const staggerX = (rowIdx % 2 === 0) ? 0 : scaleLen * 0.35;
                            const sy = latFactor * r * 0.85;

                            let baseColor, highlightColor;
                            if (isDarkSaddle && Math.abs(latFactor) < 0.55) {
                                baseColor = '#261e14';
                                highlightColor = 'rgba(130, 108, 76, 0.45)';
                            } else if (isCreamBorder && Math.abs(latFactor) < 0.65) {
                                baseColor = '#cbb994';
                                highlightColor = 'rgba(255, 248, 225, 0.55)';
                            } else if (Math.abs(latFactor) > 0.55 && patternCycle < -0.35) {
                                baseColor = '#33281b';
                                highlightColor = 'rgba(145, 122, 88, 0.35)';
                            } else {
                                baseColor = Math.abs(latFactor) < 0.2 ? '#988662' : '#7a6949';
                                highlightColor = 'rgba(235, 222, 192, 0.32)';
                            }

                            ctx.fillStyle = 'rgba(12, 9, 5, 0.55)';
                            ctx.beginPath();
                            ctx.moveTo(staggerX + scaleLen + 0.8, sy);
                            ctx.lineTo(staggerX, sy - scaleWid);
                            ctx.lineTo(staggerX - scaleLen * 0.7, sy);
                            ctx.lineTo(staggerX, sy + scaleWid);
                            ctx.closePath();
                            ctx.fill();

                            ctx.fillStyle = baseColor;
                            ctx.beginPath();
                            ctx.moveTo(staggerX + scaleLen, sy);
                            ctx.lineTo(staggerX, sy - scaleWid * 0.92);
                            ctx.lineTo(staggerX - scaleLen * 0.65, sy);
                            ctx.lineTo(staggerX, sy + scaleWid * 0.92);
                            ctx.closePath();
                            ctx.fill();

                            if (r > 4.5) {
                                ctx.strokeStyle = highlightColor;
                                ctx.lineWidth = 0.75;
                                ctx.beginPath();
                                ctx.moveTo(staggerX - scaleLen * 0.3, sy);
                                ctx.lineTo(staggerX + scaleLen * 0.65, sy);
                                ctx.stroke();
                            }
                        }

                        ctx.fillStyle = 'rgba(255, 245, 220, 0.12)';
                        ctx.beginPath();
                        ctx.ellipse(0, -r * 0.22, r * 0.35, r * 0.28, 0, 0, Math.PI * 2);
                        ctx.fill();

                        ctx.restore();
                    }

                    drawHyperRealisticHead(headNode.x, headNode.y, headAngle, timestamp, foodVec);

                    ctx.restore();
                }
            }
        }

        function drawParticles() {
            particles.forEach(p => {
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }

        function renderLoop(timestamp) {
            if (overlay.style.display === 'none') return;
            if (!lastFrameTime) lastFrameTime = timestamp;
            const dt = (timestamp - lastFrameTime) / 1000;
            lastFrameTime = timestamp;

            if (state === 'PLAYING') {
                slitherPhase += dt * (9.5 + (baseInterval / currentInterval) * 3.8);
                if (timestamp - lastTickTime >= currentInterval) {
                    step();
                    lastTickTime = timestamp;
                }
            } else if (state === 'IDLE') {
                slitherPhase += dt * 4.2;
            }

            const interp = state === 'PLAYING'
                ? Math.min(1, Math.max(0, (timestamp - lastTickTime) / currentInterval))
                : 1;

            updateParticles();

            ctx.clearRect(0, 0, logicalSize, logicalSize);
            ctx.drawImage(arenaCanvas, 0, 0, logicalSize, logicalSize);
            drawFood(timestamp);
            drawSnake(timestamp, interp);
            drawParticles();

            animId = requestAnimationFrame(renderLoop);
        }

        function handleKey(e) {
            if (overlay.style.display === 'none') return;
            const key = e.key.toLowerCase();
            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
                e.preventDefault();
            }
            if (e.key === 'Escape') {
                snakeOynasiniYopish();
                return;
            }
            if (key === ' ' || key === 'p') {
                if (state === 'PLAYING' || state === 'PAUSED') togglePause();
                return;
            }
            if (key === 'enter' && (state === 'IDLE' || state === 'GAMEOVER')) {
                startGame();
                return;
            }
            if (key === 'arrowup' || key === 'w') queueDirection(0, -1);
            else if (key === 'arrowdown' || key === 's') queueDirection(0, 1);
            else if (key === 'arrowleft' || key === 'a') queueDirection(-1, 0);
            else if (key === 'arrowright' || key === 'd') queueDirection(1, 0);
        }

        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length > 0) {
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
            }
        }, { passive: true });

        canvas.addEventListener('touchend', (e) => {
            if (e.changedTouches.length > 0) {
                const dx = e.changedTouches[0].clientX - touchStartX;
                const dy = e.changedTouches[0].clientY - touchStartY;
                if (Math.max(Math.abs(dx), Math.abs(dy)) > 25) {
                    if (Math.abs(dx) > Math.abs(dy)) queueDirection(dx > 0 ? 1 : -1, 0);
                    else queueDirection(0, dy > 0 ? 1 : -1);
                }
            }
        }, { passive: true });

        soundBtn.addEventListener('click', () => {
            sound.toggleMute();
            syncSoundBtn();
        });
        solidWallBtn.addEventListener('click', () => setWallMode(false));
        wrapWallBtn.addEventListener('click', () => setWallMode(true));

        startOV.btn.addEventListener('click', startGame);
        overOV.btn.addEventListener('click', startGame);
        pauseOV.btn.addEventListener('click', togglePause);
        closeBtn.addEventListener('click', snakeOynasiniYopish);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) snakeOynasiniYopish(); });

        overlay._tmPause = () => {
            cancelAnimationFrame(animId);
            if (state === 'PLAYING') {
                state = 'PAUSED';
                pauseOV.box.style.display = 'flex';
            }
        };
        overlay._tmResume = () => {
            resizeCanvas();
            const now = performance.now();
            lastTickTime = now;
            lastFrameTime = now;
            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(renderLoop);
        };
        overlay._tmExitFull = winCtrl.exitFullscreenIfNeeded;

        syncSoundBtn();
        syncWallModeUI();
        resizeCanvas();
        resetGameData();
        setActiveKeyHandler(handleKey);
        lastFrameTime = performance.now();
        animId = requestAnimationFrame(renderLoop);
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
        Object.assign(rightControls.style, { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' });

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
    let gamesMenuListenersBound = false;

    function closeGamesDropdown() {
        const dd = document.getElementById('tm-games-dropdown');
        if (dd) {
            dd.style.display = 'none';
            dd.style.opacity = '0';
            dd.style.transform = 'translateX(10px)';
        }
    }

    function tugmalarQoshish() {
        if (
            document.getElementById('tm-copy-ariza-btn') ||
            document.getElementById('tm-games-menu-btn')
        ) return;

        const buttons = Array.from(document.querySelectorAll('button, a'));
        const filtrBtn = buttons.find(el => el.innerText.trim() === 'Filtr');
        const exportBtn = buttons.find(el => el.innerText.trim() === 'Export');

        if (!filtrBtn || !exportBtn) return;

        const menuBtn = document.createElement('button');
        menuBtn.id = 'tm-games-menu-btn';
        menuBtn.type = 'button';
        menuBtn.innerText = '⋮';
        menuBtn.title = "O'yinlar menyusi";
        birXilDizaynBer(menuBtn, filtrBtn, '#1e293b', '#334155', '#334155', 'left');
        menuBtn.style.padding = '0 10px';
        menuBtn.style.minWidth = '34px';
        menuBtn.style.fontSize = '18px';
        menuBtn.style.fontWeight = '700';

        let dropdown = document.getElementById('tm-games-dropdown');
        if (!dropdown) {
            dropdown = document.createElement('div');
            dropdown.id = 'tm-games-dropdown';
            Object.assign(dropdown.style, {
                position: 'fixed',
                display: 'none',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 6px',
                background: 'rgba(15, 23, 42, 0.96)',
                border: '1px solid rgba(148, 163, 184, 0.28)',
                borderRadius: '10px',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
                zIndex: '999998',
                whiteSpace: 'nowrap',
                opacity: '0',
                transform: 'translateX(10px)',
                transition: 'opacity 0.16s ease, transform 0.16s ease',
                fontFamily: 'system-ui, -apple-system, sans-serif'
            });

            const fComputed = window.getComputedStyle(filtrBtn);
            const fRect = filtrBtn.getBoundingClientRect();
            const btnHeight = fRect.height > 0 ? `${fRect.height}px` : fComputed.height;

            const gamesList = [
                { id: 'tm-2048-btn', label: '2048', bg: '#7c3aed', hover: '#6d28d9', onClick: game2048OynasiniOch },
                { id: 'tm-checkers-btn', label: 'Shashka', bg: '#d97706', hover: '#b45309', onClick: shashkaOynasiniOch },
                { id: 'tm-snake-btn', label: 'Snake', bg: '#0d9488', hover: '#0f766e', onClick: snakeOynasiniOch },
                { id: 'tm-tetris-btn', label: 'Tetris', bg: '#4f46e5', hover: '#4338ca', onClick: tetrisOynasiniOch }
            ];

            gamesList.forEach(item => {
                const itemBtn = document.createElement('button');
                itemBtn.id = item.id;
                itemBtn.type = 'button';
                itemBtn.innerText = item.label;
                Object.assign(itemBtn.style, {
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: btnHeight,
                    minHeight: btnHeight,
                    padding: '0 12px',
                    backgroundColor: item.bg,
                    color: '#ffffff',
                    border: `1px solid ${item.hover}`,
                    borderRadius: fComputed.borderRadius || '6px',
                    fontFamily: fComputed.fontFamily,
                    fontSize: fComputed.fontSize || '12.5px',
                    fontWeight: fComputed.fontWeight || '600',
                    lineHeight: '1',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'background-color 0.15s'
                });
                itemBtn.addEventListener('mouseover', () => {
                    itemBtn.style.backgroundColor = item.hover;
                });
                itemBtn.addEventListener('mouseout', () => {
                    itemBtn.style.backgroundColor = item.bg;
                });
                itemBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    closeGamesDropdown();
                    item.onClick();
                });
                dropdown.appendChild(itemBtn);
            });

            document.body.appendChild(dropdown);
        }

        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = dropdown.style.display === 'flex';
            if (isOpen) {
                closeGamesDropdown();
                return;
            }
            const rect = menuBtn.getBoundingClientRect();
            dropdown.style.display = 'flex';
            const ddWidth = dropdown.offsetWidth || 290;
            const ddHeight = dropdown.offsetHeight || rect.height || 36;
            const top = Math.max(8, Math.min(rect.top + (rect.height - ddHeight) / 2, window.innerHeight - ddHeight - 8));
            const leftCandidate = rect.left - ddWidth - 8;
            const left = leftCandidate >= 8
                ? leftCandidate
                : Math.max(8, Math.min(rect.right + 8, window.innerWidth - ddWidth - 8));
            dropdown.style.top = `${top}px`;
            dropdown.style.left = `${left}px`;
            requestAnimationFrame(() => {
                dropdown.style.opacity = '1';
                dropdown.style.transform = 'translateX(0)';
            });
        });

        if (!gamesMenuListenersBound) {
            gamesMenuListenersBound = true;
            document.addEventListener('click', (e) => {
                const dd = document.getElementById('tm-games-dropdown');
                const btn = document.getElementById('tm-games-menu-btn');
                if (!dd || dd.style.display === 'none') return;
                if (!dd.contains(e.target) && (!btn || !btn.contains(e.target))) {
                    closeGamesDropdown();
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') closeGamesDropdown();
            });
            window.addEventListener('resize', closeGamesDropdown);
            window.addEventListener('scroll', closeGamesDropdown, { passive: true });
        }

        filtrBtn.parentNode.insertBefore(menuBtn, filtrBtn);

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