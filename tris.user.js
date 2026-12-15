// ==UserScript==
// @name         TRIS Ariza Raqamlarini Nusxalash + Tetris, Snake & Shashka
// @namespace    http://tampermonkey.net/
// @version      1.7
// @description  Jadvaldagi dublikatsiz ariza raqamlari va sertifikatlashtirish organi nomini nusxalaydi + Tetris, fotorealistik Iloncha va Shashka o'yinlari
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
     * Web Audio API orqali tabiiy sudralish va ovqatlanish tovushlari
     */
    class SoundManager {
        constructor() {
            this.ctx = null;
            this.isMuted = localStorage.getItem('tm_snake_muted') === 'true';
        }

        init() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        toggleMute() {
            this.isMuted = !this.isMuted;
            localStorage.setItem('tm_snake_muted', String(this.isMuted));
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

    function shashkaOynasiniYopish() {
        const overlay = document.getElementById('tm-checkers-overlay');
        if (overlay) {
            overlay.style.display = 'none';
            if (typeof overlay._tmCleanup === 'function') overlay._tmCleanup();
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
    }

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
            backgroundColor: 'rgba(2, 6, 23, 0.82)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            position: 'relative',
            background: 'linear-gradient(145deg, #0f172a 0%, #111827 55%, #090d16 100%)',
            color: '#f8fafc',
            border: '1px solid rgba(99, 102, 241, 0.35)',
            borderRadius: '16px',
            padding: '18px 22px 24px',
            boxShadow: '0 25px 65px rgba(0, 0, 0, 0.75), 0 0 35px rgba(79, 70, 229, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            overflow: 'hidden',
            boxSizing: 'border-box'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.15)'
        });

        const titleWrap = document.createElement('div');
        Object.assign(titleWrap.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
        });
        titleWrap.innerHTML = `
            <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#6366f1,#06b6d4);font-size:15px;">🎮</span>
            <strong style="font-size:16px;letter-spacing:0.6px;background:linear-gradient(90deg,#f8fafc,#93c5fd);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">TETRIS</strong>
        `;

        const sizePresets = document.createElement('div');
        Object.assign(sizePresets.style, {
            display: 'inline-flex',
            gap: '5px',
            marginLeft: '6px'
        });

        const presets = [
            { label: 'S', title: 'Kichik o‘lcham', block: 20 },
            { label: 'M', title: 'O‘rta o‘lcham', block: 27 },
            { label: 'L', title: 'Katta o‘lcham', block: 34 },
            { label: 'XL', title: 'Juda katta o‘lcham', block: 40 }
        ];

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: 'rgba(30, 41, 59, 0.85)',
            color: '#cbd5e1',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            cursor: 'pointer',
            fontWeight: 'bold',
            transition: 'all 0.15s'
        });

        header.appendChild(titleWrap);
        header.appendChild(closeBtn);

        const body = document.createElement('div');
        Object.assign(body.style, {
            display: 'flex',
            gap: '18px',
            alignItems: 'flex-start',
            flexWrap: 'wrap'
        });

        const canvasWrap = document.createElement('div');
        Object.assign(canvasWrap.style, {
            padding: '4px',
            borderRadius: '12px',
            background: 'linear-gradient(145deg, rgba(99,102,241,0.4), rgba(6,182,212,0.25))',
            boxShadow: 'inset 0 0 12px rgba(0,0,0,0.6)'
        });

        const canvas = document.createElement('canvas');
        const COLS = 10;
        const ROWS = 20;
        let BLOCK = 27;
        canvas.width = COLS * BLOCK;
        canvas.height = ROWS * BLOCK;
        Object.assign(canvas.style, {
            backgroundColor: '#030712',
            borderRadius: '9px',
            display: 'block'
        });
        const ctx = canvas.getContext('2d');
        canvasWrap.appendChild(canvas);

        const nextCanvas = document.createElement('canvas');
        nextCanvas.width = 4 * 22;
        nextCanvas.height = 4 * 22;
        Object.assign(nextCanvas.style, {
            backgroundColor: '#030712',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            borderRadius: '8px',
            display: 'block',
            marginTop: '6px'
        });
        const nextCtx = nextCanvas.getContext('2d');

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: '165px',
            fontSize: '13px'
        });

        const statsGrid = document.createElement('div');
        Object.assign(statsGrid.style, {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px'
        });

        function createStatCard(label, id, accent) {
            const card = document.createElement('div');
            Object.assign(card.style, {
                background: 'rgba(30, 41, 59, 0.72)',
                border: '1px solid rgba(148, 163, 184, 0.14)',
                borderRadius: '10px',
                padding: '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px'
            });
            card.innerHTML = `
                <span style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.5px;color:#94a3b8;">${label}</span>
                <strong id="${id}" style="font-size:16px;color:${accent};font-variant-numeric:tabular-nums;">0</strong>
            `;
            return card;
        }

        statsGrid.appendChild(createStatCard('Ball', 'tm-t-score', '#38bdf8'));
        statsGrid.appendChild(createStatCard('Rekord', 'tm-t-best', '#facc15'));
        statsGrid.appendChild(createStatCard('Qator', 'tm-t-lines', '#4ade80'));
        statsGrid.appendChild(createStatCard('Daraja', 'tm-t-level', '#c084fc'));

        const nextBox = document.createElement('div');
        Object.assign(nextBox.style, {
            background: 'rgba(30, 41, 59, 0.72)',
            border: '1px solid rgba(148, 163, 184, 0.14)',
            padding: '10px',
            borderRadius: '10px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
        });
        nextBox.innerHTML = `<div style="font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#94a3b8;">Keyingi figura</div>`;
        nextBox.appendChild(nextCanvas);

        const btnRow = document.createElement('div');
        Object.assign(btnRow.style, {
            display: 'flex',
            gap: '6px'
        });

        const pauseBtn = document.createElement('button');
        pauseBtn.type = 'button';
        pauseBtn.innerText = '⏸ Pauza';
        Object.assign(pauseBtn.style, {
            flex: '1',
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
            flex: '1',
            padding: '8px 10px',
            background: 'linear-gradient(135deg, #16a34a, #15803d)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '12px'
        });

        btnRow.appendChild(pauseBtn);
        btnRow.appendChild(restartBtn);

        const helpBox = document.createElement('div');
        Object.assign(helpBox.style, {
            background: 'rgba(30, 41, 59, 0.55)',
            border: '1px solid rgba(148, 163, 184, 0.12)',
            padding: '10px 11px',
            borderRadius: '10px',
            fontSize: '11.5px',
            color: '#cbd5e1',
            lineHeight: '1.6'
        });
        helpBox.innerHTML = `
            <div style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.5px;color:#94a3b8;margin-bottom:4px;">Boshqaruv</div>
            <div><b style="color:#f8fafc;">← / →</b> : Chap / O‘ng</div>
            <div><b style="color:#38bdf8;">Space</b> : Tez tushirish</div>
            <div><b style="color:#f8fafc;">↑ / X</b> : Aylantirish</div>
            <div><b style="color:#f8fafc;">↓</b> : Sekin tushirish</div>
            <div><b style="color:#f8fafc;">P</b> : Pauza</div>
        `;

        sidebar.appendChild(statsGrid);
        sidebar.appendChild(nextBox);
        sidebar.appendChild(btnRow);
        sidebar.appendChild(helpBox);

        body.appendChild(canvasWrap);
        body.appendChild(sidebar);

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

        const presetButtons = [];
        presets.forEach(p => {
            const b = document.createElement('button');
            b.type = 'button';
            b.innerText = p.label;
            b.title = p.title;
            b.dataset.block = String(p.block);
            Object.assign(b.style, {
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: '700',
                backgroundColor: p.block === BLOCK ? '#4f46e5' : '#1e293b',
                color: '#f8fafc',
                border: `1px solid ${p.block === BLOCK ? '#6366f1' : '#475569'}`,
                borderRadius: '6px',
                cursor: 'pointer'
            });
            b.addEventListener('click', () => applyBlockSize(p.block));
            presetButtons.push(b);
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

        const PALETTE = [
            { main: '#06b6d4', light: '#67e8f9', dark: '#0e7490' },
            { main: '#eab308', light: '#fde047', dark: '#a16207' },
            { main: '#a855f7', light: '#d8b4fe', dark: '#7e22ce' },
            { main: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' },
            { main: '#f97316', light: '#fdba74', dark: '#c2410c' },
            { main: '#22c55e', light: '#86efac', dark: '#15803d' },
            { main: '#ef4444', light: '#fca5a5', dark: '#b91c1c' }
        ];

        let board, current, nextPieceObj, score, bestScore, lines, level, dropCounter, dropInterval, lastTime, animId, gameOver, paused, flashRows, flashTimer;
        bestScore = Number(localStorage.getItem('tm_tetris_best') || 0);
        flashRows = [];
        flashTimer = 0;

        function updatePresetHighlight() {
            presetButtons.forEach(btn => {
                const active = Number(btn.dataset.block) === BLOCK;
                btn.style.backgroundColor = active ? '#4f46e5' : '#1e293b';
                btn.style.borderColor = active ? '#6366f1' : '#475569';
            });
        }

        function applyBlockSize(newBlock) {
            const maxByHeight = Math.floor((window.innerHeight * 0.78) / ROWS);
            const maxByWidth = Math.floor((window.innerWidth * 0.62) / COLS);
            const clamped = Math.max(15, Math.min(44, newBlock, maxByHeight, maxByWidth));
            BLOCK = clamped;
            canvas.width = COLS * BLOCK;
            canvas.height = ROWS * BLOCK;
            updatePresetHighlight();
            draw();
            drawNext();
        }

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
            return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
        }

        function randomPiece() {
            const idx = Math.floor(Math.random() * SHAPES.length);
            const matrix = SHAPES[idx].map(r => [...r]);
            return {
                matrix,
                palette: PALETTE[idx],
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
                        b[p.y + y][p.x + x] = p.palette;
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
            const fullRows = [];
            for (let y = ROWS - 1; y >= 0; y--) {
                if (board[y].every(cell => cell !== null)) {
                    fullRows.push(y);
                }
            }

            if (fullRows.length > 0) {
                flashRows = [...fullRows];
                flashTimer = 140;
                fullRows.sort((a, b) => a - b).forEach(rowIdx => {
                    board.splice(rowIdx, 1);
                    board.unshift(Array(COLS).fill(null));
                });

                const cleared = fullRows.length;
                const points = [0, 100, 300, 500, 800];
                score += (points[cleared] || cleared * 200) * level;
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
                lines += cleared;
                level = Math.floor(lines / 10) + 1;
                dropInterval = Math.max(105, 780 - (level - 1) * 68);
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
            let dropped = 0;
            while (!collide(board, { ...current, y: current.y + 1 })) {
                current.y++;
                dropped++;
            }
            if (dropped > 0) {
                score += dropped * 2;
                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('tm_tetris_best', String(bestScore));
                }
            }
            merge(board, current);
            clearLines();
            spawnNext();
            statYangilash();
            dropCounter = 0;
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

        function drawStyledCell(targetCtx, x, y, pal, size) {
            const px = x * size + 1;
            const py = y * size + 1;
            const s = size - 2;
            const r = Math.max(2, Math.floor(size * 0.16));

            const grad = targetCtx.createLinearGradient(px, py, px + s, py + s);
            grad.addColorStop(0, pal.light);
            grad.addColorStop(0.45, pal.main);
            grad.addColorStop(1, pal.dark);

            targetCtx.fillStyle = grad;
            targetCtx.beginPath();
            if (targetCtx.roundRect) {
                targetCtx.roundRect(px, py, s, s, r);
            } else {
                targetCtx.rect(px, py, s, s);
            }
            targetCtx.fill();

            targetCtx.fillStyle = 'rgba(255, 255, 255, 0.32)';
            targetCtx.fillRect(px + 2, py + 1.5, Math.max(2, s - 4), Math.max(2, Math.floor(size * 0.14)));

            targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
            targetCtx.lineWidth = 1;
            targetCtx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
        }

        function drawNext() {
            nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
            if (!nextPieceObj) return;
            const s = 20;
            const offsetX = (4 - nextPieceObj.matrix[0].length) / 2;
            const offsetY = (4 - nextPieceObj.matrix.length) / 2;
            nextPieceObj.matrix.forEach((row, y) => {
                row.forEach((val, x) => {
                    if (val) drawStyledCell(nextCtx, x + offsetX, y + offsetY, nextPieceObj.palette, s);
                });
            });
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)';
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

            if (current && !gameOver) {
                let ghostY = current.y;
                while (!collide(board, { ...current, y: ghostY + 1 })) {
                    ghostY++;
                }
                current.matrix.forEach((row, dy) => {
                    row.forEach((val, dx) => {
                        if (val && ghostY + dy >= 0) {
                            const gx = (current.x + dx) * BLOCK + 2;
                            const gy = (ghostY + dy) * BLOCK + 2;
                            const gs = BLOCK - 4;
                            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
                            ctx.fillRect(gx, gy, gs, gs);
                            ctx.strokeStyle = current.palette.light;
                            ctx.globalAlpha = 0.45;
                            ctx.lineWidth = 1.5;
                            ctx.strokeRect(gx, gy, gs, gs);
                            ctx.globalAlpha = 1;
                        }
                    });
                });
            }

            for (let y = 0; y < ROWS; y++) {
                for (let x = 0; x < COLS; x++) {
                    if (board[y][x]) drawStyledCell(ctx, x, y, board[y][x], BLOCK);
                }
            }

            if (current && !gameOver) {
                current.matrix.forEach((row, dy) => {
                    row.forEach((val, dx) => {
                        if (val && current.y + dy >= 0) {
                            drawStyledCell(ctx, current.x + dx, current.y + dy, current.palette, BLOCK);
                        }
                    });
                });
            }

            if (flashTimer > 0 && flashRows.length > 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, flashTimer / 300)})`;
                flashRows.forEach(r => {
                    ctx.fillRect(0, r * BLOCK, canvas.width, BLOCK);
                });
            }

            if (paused || gameOver) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#f8fafc';
                ctx.font = `bold ${Math.max(16, Math.round(BLOCK * 0.76))}px Inter, system-ui, sans-serif`;
                ctx.textAlign = 'center';
                ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', canvas.width / 2, canvas.height / 2 - 8);
                ctx.font = '13px Inter, system-ui, sans-serif';
                ctx.fillStyle = '#94a3b8';
                ctx.fillText(
                    gameOver ? '“↻ Yangi” tugmasini bosing' : 'Davom etish uchun P ni bosing',
                    canvas.width / 2,
                    canvas.height / 2 + 18
                );
            }
        }

        function loop(time = 0) {
            if (overlay.style.display === 'none') return;
            const delta = time - lastTime;
            lastTime = time;

            if (flashTimer > 0) {
                flashTimer = Math.max(0, flashTimer - delta);
                if (flashTimer === 0) flashRows = [];
            }

            if (!gameOver && !paused) {
                dropCounter += delta;
                if (dropCounter > dropInterval) {
                    stepDown();
                }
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

        function resetGame() {
            board = createBoard();
            score = 0;
            lines = 0;
            level = 1;
            dropCounter = 0;
            dropInterval = 780;
            lastTime = performance.now();
            gameOver = false;
            paused = false;
            flashRows = [];
            flashTimer = 0;
            pauseBtn.innerText = '⏸ Pauza';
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
                togglePause();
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
            } else if (e.key === ' ' || e.key === 'Spacebar') {
                hardDrop();
            } else if (e.key === 'ArrowUp' || e.key === 'x' || e.key === 'X') {
                rotatePiece();
            }
        }

        overlay._tmPause = () => {
            paused = true;
            pauseBtn.innerText = '▶ Davom';
            cancelAnimationFrame(animId);
        };

        overlay._tmResume = () => {
            if (!gameOver) {
                paused = false;
                pauseBtn.innerText = '⏸ Pauza';
            }
            lastTime = performance.now();
            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(loop);
        };

        closeBtn.addEventListener('click', tetrisOynasiniYopish);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) tetrisOynasiniYopish();
        });
        pauseBtn.addEventListener('click', togglePause);
        restartBtn.addEventListener('click', resetGame);

        resetGame();
    }

    /**
     * Fotorealistik O'rmon Iloni (Viper/Python) Kinematikasi va Render Tizimi
     */
    function snakeOynasiniOch() {
        barchaOyinlarniYopish();

        const existing = document.getElementById('tm-snake-overlay');
        if (existing) {
            existing.style.display = 'flex';
            if (typeof existing._tmResume === 'function') existing._tmResume();
            return;
        }

        const sound = new SoundManager();
        const gridSize = 20;
        const logicalSize = 420;
        let tileSize = logicalSize / gridSize;

        const overlay = document.createElement('div');
        overlay.id = 'tm-snake-overlay';
        Object.assign(overlay.style, {
            position: 'fixed',
            inset: '0',
            backgroundColor: 'rgba(9, 12, 8, 0.85)',
            backdropFilter: 'blur(7px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            background: 'linear-gradient(145deg, rgba(20, 27, 19, 0.96), rgba(10, 14, 9, 0.98))',
            color: '#f4f6f0',
            border: '1px solid rgba(163, 177, 138, 0.28)',
            borderRadius: '18px',
            padding: '18px 22px 22px',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.8)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            boxSizing: 'border-box'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(163, 177, 138, 0.16)'
        });
        header.innerHTML = `<strong style="font-size:16px;letter-spacing:0.8px;color:#ccd5ae;">🐍 ILONCHA O‘YINI</strong>`;

        const headerBtns = document.createElement('div');
        Object.assign(headerBtns.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
        });

        const muteBtn = document.createElement('button');
        muteBtn.type = 'button';
        muteBtn.title = 'Ovozni yoqish / o‘chirish';
        Object.assign(muteBtn.style, {
            background: 'rgba(30, 41, 28, 0.9)',
            color: '#f4f6f0',
            border: '1px solid rgba(163, 177, 138, 0.28)',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            cursor: 'pointer',
            fontSize: '14px'
        });

        function updateMuteLabel() {
            muteBtn.innerText = sound.isMuted ? '🔇' : '🔊';
        }
        updateMuteLabel();

        muteBtn.addEventListener('click', () => {
            sound.toggleMute();
            updateMuteLabel();
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: 'rgba(30, 41, 28, 0.9)',
            color: '#e2e8f0',
            border: '1px solid rgba(163, 177, 138, 0.28)',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        headerBtns.appendChild(muteBtn);
        headerBtns.appendChild(closeBtn);
        header.appendChild(headerBtns);

        const body = document.createElement('div');
        Object.assign(body.style, {
            display: 'flex',
            gap: '16px',
            alignItems: 'flex-start',
            flexWrap: 'wrap'
        });

        const boardWrap = document.createElement('div');
        Object.assign(boardWrap.style, {
            position: 'relative',
            width: `${logicalSize}px`,
            height: `${logicalSize}px`,
            maxWidth: '72vw',
            maxHeight: '72vw',
            padding: '4px',
            borderRadius: '16px',
            background: '#141911',
            border: '2px solid rgba(163, 177, 138, 0.3)',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.7), inset 0 0 20px rgba(0, 0, 0, 0.8)',
            boxSizing: 'border-box'
        });

        const canvas = document.createElement('canvas');
        canvas.width = logicalSize;
        canvas.height = logicalSize;
        Object.assign(canvas.style, {
            width: '100%',
            height: '100%',
            borderRadius: '12px',
            display: 'block',
            backgroundColor: '#1a2116'
        });
        const ctx = canvas.getContext('2d');
        boardWrap.appendChild(canvas);

        const arenaCanvas = document.createElement('canvas');
        arenaCanvas.width = logicalSize;
        arenaCanvas.height = logicalSize;
        const arenaCtx = arenaCanvas.getContext('2d');

        function buildForestFloorTexture(size) {
            const ts = size / gridSize;
            const bgGrad = arenaCtx.createRadialGradient(
                size * 0.45, size * 0.45, size * 0.08,
                size * 0.5, size * 0.5, size * 0.8
            );
            bgGrad.addColorStop(0, '#2a3123');
            bgGrad.addColorStop(0.55, '#1e2419');
            bgGrad.addColorStop(1, '#12160f');
            arenaCtx.fillStyle = bgGrad;
            arenaCtx.fillRect(0, 0, size, size);

            let seed = 1337;
            const rand = () => {
                seed = (seed * 1664525 + 1013904223) % 4294967296;
                return seed / 4294967296;
            };

            for (let i = 0; i < 1400; i++) {
                const x = rand() * size;
                const y = rand() * size;
                const r = 0.6 + rand() * 2.2;
                const tone = rand();
                if (tone < 0.35) {
                    arenaCtx.fillStyle = 'rgba(14, 18, 11, 0.35)';
                } else if (tone < 0.7) {
                    arenaCtx.fillStyle = 'rgba(72, 92, 54, 0.14)';
                } else {
                    arenaCtx.fillStyle = 'rgba(115, 96, 68, 0.12)';
                }
                arenaCtx.beginPath();
                arenaCtx.arc(x, y, r, 0, Math.PI * 2);
                arenaCtx.fill();
            }

            arenaCtx.strokeStyle = 'rgba(180, 195, 160, 0.032)';
            arenaCtx.lineWidth = 1;
            for (let i = 1; i < gridSize; i++) {
                const pos = i * ts;
                arenaCtx.beginPath();
                arenaCtx.moveTo(pos, 0);
                arenaCtx.lineTo(pos, size);
                arenaCtx.moveTo(0, pos);
                arenaCtx.lineTo(size, pos);
                arenaCtx.stroke();
            }

            for (let i = 0; i < 42; i++) {
                const px = rand() * size;
                const py = rand() * size;
                const rx = 1.5 + rand() * 3.0;
                const ry = 1.2 + rand() * 2.2;
                const rot = rand() * Math.PI;

                arenaCtx.save();
                arenaCtx.translate(px, py);
                arenaCtx.rotate(rot);

                arenaCtx.fillStyle = 'rgba(0, 0, 0, 0.38)';
                arenaCtx.beginPath();
                arenaCtx.ellipse(1, 1.5, rx, ry, 0, 0, Math.PI * 2);
                arenaCtx.fill();

                arenaCtx.fillStyle = rand() > 0.5 ? '#4a4e45' : '#5c584c';
                arenaCtx.beginPath();
                arenaCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                arenaCtx.fill();

                arenaCtx.fillStyle = 'rgba(220, 225, 210, 0.18)';
                arenaCtx.beginPath();
                arenaCtx.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.5, ry * 0.4, 0, 0, Math.PI * 2);
                arenaCtx.fill();
                arenaCtx.restore();
            }

            for (let i = 0; i < 24; i++) {
                const lx = rand() * size;
                const ly = rand() * size;
                const lLen = 4 + rand() * 5.5;
                const lRot = rand() * Math.PI * 2;

                arenaCtx.save();
                arenaCtx.translate(lx, ly);
                arenaCtx.rotate(lRot);
                arenaCtx.fillStyle = rand() > 0.4 ? 'rgba(110, 74, 42, 0.28)' : 'rgba(84, 108, 56, 0.24)';
                arenaCtx.beginPath();
                arenaCtx.ellipse(0, 0, lLen, lLen * 0.42, 0, 0, Math.PI * 2);
                arenaCtx.fill();
                arenaCtx.restore();
            }

            const vig = arenaCtx.createRadialGradient(
                size * 0.5, size * 0.5, size * 0.36,
                size * 0.5, size * 0.5, size * 0.72
            );
            vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
            vig.addColorStop(1, 'rgba(5, 8, 4, 0.55)');
            arenaCtx.fillStyle = vig;
            arenaCtx.fillRect(0, 0, size, size);
        }

        buildForestFloorTexture(logicalSize);

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: '155px',
            fontSize: '13px'
        });

        const scoreBox = document.createElement('div');
        Object.assign(scoreBox.style, {
            background: 'rgba(30, 41, 28, 0.78)',
            border: '1px solid rgba(163, 177, 138, 0.2)',
            padding: '10px 12px',
            borderRadius: '12px',
            lineHeight: '1.75'
        });
        scoreBox.innerHTML = `
            <div>Ball: <b id="tm-s-score" style="color:#b5c99a;">0</b></div>
            <div>Rekord: <b id="tm-s-best" style="color:#dda15e;">0</b></div>
            <div>Tezlik: <b id="tm-s-speed" style="color:#e9edc9;">1.0x</b></div>
        `;

        const pauseBtn = document.createElement('button');
        pauseBtn.type = 'button';
        pauseBtn.innerText = '⏸ Pauza';
        Object.assign(pauseBtn.style, {
            padding: '8px 10px',
            backgroundColor: '#253022',
            color: '#f4f6f0',
            border: '1px solid rgba(163, 177, 138, 0.3)',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '12px'
        });

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.innerText = '↻ Qayta boshlash';
        Object.assign(restartBtn.style, {
            padding: '8px 10px',
            background: 'linear-gradient(135deg, #ccd5ae 0%, #a3b18a 100%)',
            color: '#131a11',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '700',
            fontSize: '12px'
        });

        const helpBox = document.createElement('div');
        Object.assign(helpBox.style, {
            background: 'rgba(30, 41, 28, 0.58)',
            border: '1px solid rgba(163, 177, 138, 0.16)',
            padding: '10px 11px',
            borderRadius: '12px',
            fontSize: '11.5px',
            color: '#b7c2ae',
            lineHeight: '1.6'
        });
        helpBox.innerHTML = `
            <div><b>← ↑ ↓ →</b> yoki <b>WASD</b></div>
            <div><b>P</b> : Pauza</div>
            <div><b>Esc</b> : Yopish</div>
            <div style="margin-top:4px;color:#dda15e;">Har 5-meva — <b>+20 ball</b></div>
        `;

        sidebar.appendChild(scoreBox);
        sidebar.appendChild(pauseBtn);
        sidebar.appendChild(restartBtn);
        sidebar.appendChild(helpBox);

        body.appendChild(boardWrap);
        body.appendChild(sidebar);
        modal.appendChild(header);
        modal.appendChild(body);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const baseInterval = 135;
        let currentInterval = baseInterval;
        let score = 0;
        let bestScore = Number(localStorage.getItem('iloncha_rekord') || 0);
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
        let gameOver = false;
        let paused = false;
        let lastTickTime = 0;
        let lastFrameTime = 0;
        let animId = null;

        function updateStats() {
            document.getElementById('tm-s-score').innerText = score;
            document.getElementById('tm-s-best').innerText = bestScore;
            document.getElementById('tm-s-speed').innerText = `${(baseInterval / currentInterval).toFixed(1)}x`;
        }

        function spawnFood() {
            let valid = false;
            let newX = 0;
            let newY = 0;
            while (!valid) {
                newX = Math.floor(Math.random() * gridSize);
                newY = Math.floor(Math.random() * gridSize);
                valid = !snake.some(seg => seg.x === newX && seg.y === newY);
            }
            const isGolden = score > 0 && (score / 10) % 5 === 4;
            food = { x: newX, y: newY, isGolden };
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

        function queueDirection(x, y) {
            if (gameOver || paused) return;
            const lastDir = inputQueue.length > 0 ? inputQueue[inputQueue.length - 1] : direction;
            if (lastDir.x + x === 0 && lastDir.y + y === 0) return;
            if (lastDir.x === x && lastDir.y === y) return;
            if (inputQueue.length < 2) {
                inputQueue.push({ x, y });
                sound.playTurn();
            }
        }

        function triggerGameOver() {
            gameOver = true;
            sound.playGameOver();
            const head = snake[0];
            if (head) createParticles(head.x, head.y, '#716143');
        }

        function step() {
            prevSnake = snake.map(seg => ({ x: seg.x, y: seg.y }));
            if (inputQueue.length > 0) {
                direction = inputQueue.shift();
            }

            const head = snake[0];
            const newHead = {
                x: head.x + direction.x,
                y: head.y + direction.y
            };

            if (
                newHead.x < 0 ||
                newHead.x >= gridSize ||
                newHead.y < 0 ||
                newHead.y >= gridSize ||
                snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)
            ) {
                triggerGameOver();
                return;
            }

            snake.unshift(newHead);

            for (let i = swallowBulges.length - 1; i >= 0; i--) {
                swallowBulges[i] += 0.85;
                if (swallowBulges[i] >= snake.length - 1.5) {
                    swallowBulges.splice(i, 1);
                }
            }

            if (newHead.x === food.x && newHead.y === food.y) {
                score += food.isGolden ? 20 : 10;
                const eatenCount = Math.floor(score / 10);
                sound.playEat(eatenCount);
                createParticles(food.x, food.y, food.isGolden ? '#eab308' : '#b91c1c');
                swallowBulges.push(1.1);
                currentInterval = Math.max(62, baseInterval - eatenCount * 3);

                if (score > bestScore) {
                    bestScore = score;
                    localStorage.setItem('iloncha_rekord', String(bestScore));
                }
                updateStats();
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

        function drawHyperRealisticHead(hx, hy, angle, timestamp) {
            const ts = tileSize;
            const headLen = ts * 0.74;
            const headWidth = ts * 0.52;

            const foodPx = (food.x + 0.5) * ts;
            const foodPy = (food.y + 0.5) * ts;
            const distToFood = Math.hypot(foodPx - hx, foodPy - hy);
            const nearThreshold = ts * 3.0;

            const targetMouth = (!gameOver && !paused && distToFood < nearThreshold)
                ? Math.max(0, 1 - distToFood / nearThreshold)
                : 0;
            mouthOpenAmount += (targetMouth - mouthOpenAmount) * 0.26;

            ctx.save();
            ctx.translate(hx, hy);
            ctx.rotate(angle);

            const tongueFreq = distToFood < nearThreshold * 1.5 ? 0.018 : 0.0085;
            const tongueWave = Math.sin(timestamp * tongueFreq);
            if (tongueWave > 0.1 && !gameOver) {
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

            const localFoodAngle = Math.atan2(foodPy - hy, foodPx - hx) - angle;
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
            for (let i = 0; i < count; i++) {
                const curr = snake[i];
                const prev = prevSnake[i] || curr;
                rawPoints.push({
                    x: (prev.x + (curr.x - prev.x) * interp + 0.5) * ts,
                    y: (prev.y + (curr.y - prev.y) * interp + 0.5) * ts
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
                    spine.push({
                        x: prev.x + (curr.x - prev.x) * ratio,
                        y: prev.y + (curr.y - prev.y) * ratio,
                        segIndex: prev.segIndex + (curr.segIndex - prev.segIndex) * ratio,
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

            ctx.save();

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

            const headNode = undulatedSpine[0];
            const neckNode = undulatedSpine[Math.min(4, totalNodes - 1)];
            const targetAngle = Math.atan2(headNode.y - neckNode.y, headNode.x - neckNode.x);

            let angleDiff = targetAngle - headAngle;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            headAngle += angleDiff * 0.45;

            drawHyperRealisticHead(headNode.x, headNode.y, headAngle, timestamp);
            ctx.restore();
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

        function drawOverlayMessage() {
            if (!paused && !gameOver) return;
            ctx.fillStyle = 'rgba(11, 15, 10, 0.76)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = gameOver ? '#f28482' : '#f4f6f0';
            ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(gameOver ? 'O‘YIN TUGADI!' : 'PAUZA', canvas.width / 2, canvas.height / 2 - 8);
            ctx.font = '13px system-ui, -apple-system, sans-serif';
            ctx.fillStyle = '#b7c2ae';
            ctx.fillText(
                gameOver ? '“↻ Qayta boshlash” tugmasini bosing' : 'Davom etish uchun P ni bosing',
                canvas.width / 2,
                canvas.height / 2 + 18
            );
        }

        function renderLoop(timestamp) {
            if (overlay.style.display === 'none') return;
            if (!lastFrameTime) lastFrameTime = timestamp;
            const dt = (timestamp - lastFrameTime) / 1000;
            lastFrameTime = timestamp;

            const rect = boardWrap.getBoundingClientRect();
            const currentSize = Math.max(220, Math.floor(rect.width - 8));
            tileSize = currentSize / gridSize;

            if (!gameOver && !paused) {
                slitherPhase += dt * (9.5 + (baseInterval / currentInterval) * 3.8);
                if (timestamp - lastTickTime >= currentInterval) {
                    step();
                    lastTickTime = timestamp;
                }
            }

            const interp = (!gameOver && !paused)
                ? Math.min(1, Math.max(0, (timestamp - lastTickTime) / currentInterval))
                : 1;

            updateParticles();

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(arenaCanvas, 0, 0, canvas.width, canvas.height);
            drawFood(timestamp);
            drawSnake(timestamp, interp);
            drawParticles();
            drawOverlayMessage();

            animId = requestAnimationFrame(renderLoop);
        }

        function togglePause() {
            if (gameOver) return;
            paused = !paused;
            pauseBtn.innerText = paused ? '▶ Davom' : '⏸ Pauza';
            const now = performance.now();
            lastTickTime = now;
            lastFrameTime = now;
        }

        function resetGame() {
            const startX = Math.floor(gridSize / 2);
            const startY = Math.floor(gridSize / 2);
            snake = [];
            for (let i = 0; i < 6; i++) {
                snake.push({ x: startX - i, y: startY });
            }
            prevSnake = snake.map(s => ({ ...s }));
            direction = { x: 1, y: 0 };
            inputQueue = [];
            headAngle = 0;
            mouthOpenAmount = 0;
            slitherPhase = 0;
            score = 0;
            currentInterval = baseInterval;
            particles = [];
            swallowBulges = [];
            gameOver = false;
            paused = false;
            pauseBtn.innerText = '⏸ Pauza';
            spawnFood();
            updateStats();

            const now = performance.now();
            lastTickTime = now;
            lastFrameTime = now;

            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(renderLoop);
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
                togglePause();
                return;
            }
            if (gameOver || paused) return;

            if (key === 'arrowup' || key === 'w') queueDirection(0, -1);
            else if (key === 'arrowdown' || key === 's') queueDirection(0, 1);
            else if (key === 'arrowleft' || key === 'a') queueDirection(-1, 0);
            else if (key === 'arrowright' || key === 'd') queueDirection(1, 0);
        }

        overlay._tmPause = () => {
            paused = true;
            pauseBtn.innerText = '▶ Davom';
            cancelAnimationFrame(animId);
        };

        overlay._tmResume = () => {
            if (!gameOver) {
                paused = false;
                pauseBtn.innerText = '⏸ Pauza';
            }
            const now = performance.now();
            lastTickTime = now;
            lastFrameTime = now;
            setActiveKeyHandler(handleKey);
            cancelAnimationFrame(animId);
            animId = requestAnimationFrame(renderLoop);
        };

        closeBtn.addEventListener('click', snakeOynasiniYopish);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) snakeOynasiniYopish();
        });
        pauseBtn.addEventListener('click', togglePause);
        restartBtn.addEventListener('click', resetGame);

        resetGame();
    }

    /**
     * Shashka (8x8) o'yini: 1 o'yinchi (AI) va 2 o'yinchi rejimlari, majburiy urish va damka
     */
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
            backgroundColor: 'rgba(2, 6, 23, 0.82)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '999999',
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
        });

        const modal = document.createElement('div');
        Object.assign(modal.style, {
            background: 'linear-gradient(145deg, #1e1b18 0%, #141210 60%, #0d0c0b 100%)',
            color: '#f8fafc',
            border: '1px solid rgba(217, 119, 6, 0.35)',
            borderRadius: '16px',
            padding: '18px 22px 22px',
            boxShadow: '0 25px 65px rgba(0, 0, 0, 0.78)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            maxWidth: '96vw',
            maxHeight: '95vh',
            boxSizing: 'border-box'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingBottom: '10px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)'
        });
        header.innerHTML = `<strong style="font-size:16px;letter-spacing:0.6px;color:#fbbf24;">♟️ SHASHKA</strong>`;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.innerText = '✕';
        Object.assign(closeBtn.style, {
            background: '#292524',
            color: '#e7e5e4',
            border: '1px solid #57534e',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });
        header.appendChild(closeBtn);

        const body = document.createElement('div');
        Object.assign(body.style, {
            display: 'flex',
            gap: '18px',
            alignItems: 'flex-start',
            flexWrap: 'wrap'
        });

        const SIZE = 8;
        const CELL = 52;
        const boardEl = document.createElement('div');
        Object.assign(boardEl.style, {
            display: 'grid',
            gridTemplateColumns: `repeat(${SIZE}, ${CELL}px)`,
            gridTemplateRows: `repeat(${SIZE}, ${CELL}px)`,
            border: '3px solid #78350f',
            borderRadius: '10px',
            overflow: 'hidden',
            boxShadow: '0 14px 32px rgba(0, 0, 0, 0.65)',
            userSelect: 'none'
        });

        const sidebar = document.createElement('div');
        Object.assign(sidebar.style, {
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: '175px',
            fontSize: '13px'
        });

        const modeRow = document.createElement('div');
        Object.assign(modeRow.style, {
            display: 'flex',
            gap: '6px'
        });

        const aiModeBtn = document.createElement('button');
        aiModeBtn.type = 'button';
        aiModeBtn.innerText = '1P (AI)';

        const pvpModeBtn = document.createElement('button');
        pvpModeBtn.type = 'button';
        pvpModeBtn.innerText = '2P';

        [aiModeBtn, pvpModeBtn].forEach(b => {
            Object.assign(b.style, {
                flex: '1',
                padding: '7px 8px',
                borderRadius: '8px',
                border: '1px solid #57534e',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '12px'
            });
        });
        modeRow.appendChild(aiModeBtn);
        modeRow.appendChild(pvpModeBtn);

        const statusBox = document.createElement('div');
        Object.assign(statusBox.style, {
            background: 'rgba(41, 37, 36, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            padding: '10px 12px',
            borderRadius: '10px',
            lineHeight: '1.7'
        });
        statusBox.innerHTML = `
            <div>Navbat: <b id="tm-c-turn" style="color:#fef3c7;">Oqlar</b></div>
            <div>Oq yutdi: <b id="tm-c-wcap" style="color:#fde68a;">0</b></div>
            <div>Qora yutdi: <b id="tm-c-bcap" style="color:#cbd5e1;">0</b></div>
        `;

        const msgBox = document.createElement('div');
        Object.assign(msgBox.style, {
            background: 'rgba(120, 53, 15, 0.25)',
            border: '1px solid rgba(251, 191, 36, 0.28)',
            color: '#fde68a',
            padding: '9px 11px',
            borderRadius: '10px',
            fontSize: '12px',
            minHeight: '36px',
            display: 'flex',
            alignItems: 'center'
        });

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.innerText = '↻ Yangi o‘yin';
        Object.assign(restartBtn.style, {
            padding: '9px 12px',
            background: 'linear-gradient(135deg, #d97706, #b45309)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: '700',
            fontSize: '12.5px'
        });

        const ruleBox = document.createElement('div');
        Object.assign(ruleBox.style, {
            background: 'rgba(41, 37, 36, 0.55)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '10px 11px',
            borderRadius: '10px',
            fontSize: '11.5px',
            color: '#d6d3d1',
            lineHeight: '1.55'
        });
        ruleBox.innerHTML = `
            <div>• Urish imkoniyati bo‘lsa, urish majburiy</div>
            <div>• Oxirgi qatorga chiqqan dona <b>👑 Damka</b> bo‘ladi</div>
            <div>• <b>Esc</b> : Yopish</div>
        `;

        sidebar.appendChild(modeRow);
        sidebar.appendChild(statusBox);
        sidebar.appendChild(msgBox);
        sidebar.appendChild(restartBtn);
        sidebar.appendChild(ruleBox);

        body.appendChild(boardEl);
        body.appendChild(sidebar);
        modal.appendChild(header);
        modal.appendChild(body);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // 'w', 'W' (oq / oq damka), 'b', 'B' (qora / qora damka)
        let boardState = [];
        let turn = 'w';
        let vsAI = true;
        let selected = null;
        let validMoves = [];
        let forcedPiece = null;
        let whiteCaptured = 0;
        let blackCaptured = 0;
        let winner = null;
        let aiTimer = null;

        function updateModeButtons() {
            aiModeBtn.style.backgroundColor = vsAI ? '#d97706' : '#292524';
            aiModeBtn.style.color = vsAI ? '#fff' : '#d6d3d1';
            pvpModeBtn.style.backgroundColor = !vsAI ? '#d97706' : '#292524';
            pvpModeBtn.style.color = !vsAI ? '#fff' : '#d6d3d1';
        }

        function isWhite(p) { return p === 'w' || p === 'W'; }
        function isBlack(p) { return p === 'b' || p === 'B'; }
        function isKing(p) { return p === 'W' || p === 'B'; }
        function ownerOf(p) {
            if (isWhite(p)) return 'w';
            if (isBlack(p)) return 'b';
            return null;
        }
        function inBounds(r, c) { return r >= 0 && r < SIZE && c >= 0 && c < SIZE; }

        function createInitialBoard() {
            const b = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
            for (let r = 0; r < 3; r++) {
                for (let c = 0; c < SIZE; c++) {
                    if ((r + c) % 2 === 1) b[r][c] = 'b';
                }
            }
            for (let r = 5; r < SIZE; r++) {
                for (let c = 0; c < SIZE; c++) {
                    if ((r + c) % 2 === 1) b[r][c] = 'w';
                }
            }
            return b;
        }

        function getMovesForPiece(b, r, c, onlyCaptures = false) {
            const piece = b[r][c];
            if (!piece) return [];
            const player = ownerOf(piece);
            const king = isKing(piece);
            const captures = [];
            const normals = [];
            const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

            for (const [dr, dc] of dirs) {
                if (king) {
                    let cr = r + dr;
                    let cc = c + dc;
                    let foundEnemy = null;
                    while (inBounds(cr, cc)) {
                        const cell = b[cr][cc];
                        if (!cell) {
                            if (foundEnemy) {
                                captures.push({
                                    fromR: r, fromC: c,
                                    toR: cr, toC: cc,
                                    capR: foundEnemy.r, capC: foundEnemy.c,
                                    isCapture: true
                                });
                            } else if (!onlyCaptures) {
                                normals.push({
                                    fromR: r, fromC: c,
                                    toR: cr, toC: cc,
                                    capR: -1, capC: -1,
                                    isCapture: false
                                });
                            }
                        } else {
                            if (ownerOf(cell) === player) break;
                            if (foundEnemy) break;
                            foundEnemy = { r: cr, c: cc };
                        }
                        cr += dr;
                        cc += dc;
                    }
                } else {
                    const mr = r + dr;
                    const mc = c + dc;
                    const jr = r + dr * 2;
                    const jc = c + dc * 2;
                    if (inBounds(jr, jc) && inBounds(mr, mc) && b[mr][mc] && ownerOf(b[mr][mc]) !== player && !b[jr][jc]) {
                        captures.push({
                            fromR: r, fromC: c,
                            toR: jr, toC: jc,
                            capR: mr, capC: mc,
                            isCapture: true
                        });
                    }

                    const forwardOk = (player === 'w' && dr === -1) || (player === 'b' && dr === 1);
                    if (!onlyCaptures && forwardOk && inBounds(mr, mc) && !b[mr][mc]) {
                        normals.push({
                            fromR: r, fromC: c,
                            toR: mr, toC: mc,
                            capR: -1, capC: -1,
                            isCapture: false
                        });
                    }
                }
            }

            return captures.length > 0 ? captures : normals;
        }

        function getAllLegalMoves(b, player, forcedPos = null) {
            if (forcedPos) {
                return getMovesForPiece(b, forcedPos.r, forcedPos.c, true);
            }

            const allCaptures = [];
            const allNormals = [];

            for (let r = 0; r < SIZE; r++) {
                for (let c = 0; c < SIZE; c++) {
                    if (ownerOf(b[r][c]) === player) {
                        const pMoves = getMovesForPiece(b, r, c, false);
                        pMoves.forEach(m => {
                            if (m.isCapture) allCaptures.push(m);
                            else allNormals.push(m);
                        });
                    }
                }
            }

            return allCaptures.length > 0 ? allCaptures : allNormals;
        }

        function applyMoveToBoard(b, move) {
            const nextB = b.map(row => [...row]);
            let piece = nextB[move.fromR][move.fromC];
            nextB[move.fromR][move.fromC] = null;

            if (move.isCapture && inBounds(move.capR, move.capC)) {
                nextB[move.capR][move.capC] = null;
            }

            nextB[move.toR][move.toC] = piece;

            let promoted = false;
            if (piece === 'w' && move.toR === 0) {
                nextB[move.toR][move.toC] = 'W';
                promoted = true;
            } else if (piece === 'b' && move.toR === SIZE - 1) {
                nextB[move.toR][move.toC] = 'B';
                promoted = true;
            }

            return { nextB, promoted };
        }

        function checkWinner() {
            const wMoves = getAllLegalMoves(boardState, 'w', null);
            const bMoves = getAllLegalMoves(boardState, 'b', null);
            let wCount = 0;
            let bCount = 0;
            for (let r = 0; r < SIZE; r++) {
                for (let c = 0; c < SIZE; c++) {
                    if (isWhite(boardState[r][c])) wCount++;
                    if (isBlack(boardState[r][c])) bCount++;
                }
            }
            if (wCount === 0 || (turn === 'w' && wMoves.length === 0)) {
                winner = 'b';
                return true;
            }
            if (bCount === 0 || (turn === 'b' && bMoves.length === 0)) {
                winner = 'w';
                return true;
            }
            return false;
        }

        function updateUI(customMsg = '') {
            document.getElementById('tm-c-turn').innerText = turn === 'w' ? 'Oqlar' : (vsAI ? 'Kompyuter (Qora)' : 'Qoralar');
            document.getElementById('tm-c-wcap').innerText = String(whiteCaptured);
            document.getElementById('tm-c-bcap').innerText = String(blackCaptured);

            if (winner) {
                msgBox.innerText = winner === 'w' ? '🏆 Oqlar g‘alaba qozondi!' : '🏆 Qoralar g‘alaba qozondi!';
                return;
            }
            if (customMsg) {
                msgBox.innerText = customMsg;
                return;
            }

            const legal = getAllLegalMoves(boardState, turn, forcedPiece);
            const mustCapture = legal.some(m => m.isCapture);
            if (forcedPiece) {
                msgBox.innerText = 'Davomiy urish imkoniyati bor — shu dona bilan uring!';
            } else if (mustCapture) {
                msgBox.innerText = 'Diqqat: raqib donasini urish majburiy!';
            } else {
                msgBox.innerText = turn === 'w' ? 'Oq donani tanlang va yuring.' : 'Qora donani tanlang va yuring.';
            }
        }

        function executeHumanOrAIMove(move, isAI = false) {
            const { nextB, promoted } = applyMoveToBoard(boardState, move);
            boardState = nextB;

            if (move.isCapture) {
                if (turn === 'w') whiteCaptured++;
                else blackCaptured++;
            }

            const moreCaptures = move.isCapture && !promoted
                ? getMovesForPiece(boardState, move.toR, move.toC, true)
                : [];

            if (moreCaptures.length > 0) {
                forcedPiece = { r: move.toR, c: move.toC };
                selected = isAI ? null : { r: move.toR, c: move.toC };
                validMoves = isAI ? [] : moreCaptures;
                renderBoard();
                updateUI('Ketma-ket urish davom etmoqda!');

                if (isAI && overlay.style.display !== 'none' && !winner) {
                    clearTimeout(aiTimer);
                    aiTimer = setTimeout(() => {
                        const chainMove = moreCaptures[Math.floor(Math.random() * moreCaptures.length)];
                        executeHumanOrAIMove(chainMove, true);
                    }, 360);
                }
                return;
            }

            forcedPiece = null;
            selected = null;
            validMoves = [];
            turn = turn === 'w' ? 'b' : 'w';

            checkWinner();
            renderBoard();
            updateUI();

            if (!winner && vsAI && turn === 'b' && overlay.style.display !== 'none') {
                clearTimeout(aiTimer);
                aiTimer = setTimeout(runAIMove, 420);
            }
        }

        function runAIMove() {
            if (winner || turn !== 'b' || overlay.style.display === 'none') return;
            const moves = getAllLegalMoves(boardState, 'b', forcedPiece);
            if (moves.length === 0) {
                winner = 'w';
                renderBoard();
                updateUI();
                return;
            }

            // Eng foydali yurishni tanlash (urish va damkaga chiqish ustuvor)
            const scored = moves.map(m => {
                let s = m.isCapture ? 25 : 0;
                if (m.toR === SIZE - 1 && boardState[m.fromR][m.fromC] === 'b') s += 15;
                if (m.toC === 0 || m.toC === SIZE - 1) s += 3;
                s += Math.random() * 4;
                return { move: m, score: s };
            });
            scored.sort((a, b) => b.score - a.score);
            executeHumanOrAIMove(scored[0].move, true);
        }

        function handleCellClick(r, c) {
            if (winner) return;
            if (vsAI && turn === 'b') return;

            const chosenMove = validMoves.find(m => m.toR === r && m.toC === c);
            if (chosenMove) {
                executeHumanOrAIMove(chosenMove, false);
                return;
            }

            if (forcedPiece) return;

            const piece = boardState[r][c];
            if (piece && ownerOf(piece) === turn) {
                const allLegal = getAllLegalMoves(boardState, turn, null);
                const mustCapture = allLegal.some(m => m.isCapture);
                const pMoves = getMovesForPiece(boardState, r, c, mustCapture);

                if (pMoves.length === 0) {
                    selected = { r, c };
                    validMoves = [];
                    renderBoard();
                    updateUI(mustCapture ? 'Bu dona ura olmaydi — urish mumkin bo‘lgan donani tanlang!' : 'Bu dona uchun yurish yo‘q.');
                    return;
                }

                selected = { r, c };
                validMoves = pMoves;
                renderBoard();
                updateUI();
            } else {
                selected = null;
                validMoves = [];
                renderBoard();
            }
        }

        function renderBoard() {
            boardEl.innerHTML = '';
            for (let r = 0; r < SIZE; r++) {
                for (let c = 0; c < SIZE; c++) {
                    const isDarkSquare = (r + c) % 2 === 1;
                    const cell = document.createElement('div');
                    Object.assign(cell.style, {
                        width: `${CELL}px`,
                        height: `${CELL}px`,
                        backgroundColor: isDarkSquare ? '#78350f' : '#fef3c7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        cursor: isDarkSquare ? 'pointer' : 'default'
                    });

                    const isSelected = selected && selected.r === r && selected.c === c;
                    const isForced = forcedPiece && forcedPiece.r === r && forcedPiece.c === c;
                    if (isSelected || isForced) {
                        cell.style.boxShadow = 'inset 0 0 0 3px #38bdf8';
                    }

                    const moveTarget = validMoves.find(m => m.toR === r && m.toC === c);
                    if (moveTarget) {
                        const dot = document.createElement('div');
                        Object.assign(dot.style, {
                            width: moveTarget.isCapture ? '22px' : '15px',
                            height: moveTarget.isCapture ? '22px' : '15px',
                            borderRadius: '50%',
                            backgroundColor: moveTarget.isCapture ? 'rgba(239, 68, 68, 0.85)' : 'rgba(34, 197, 94, 0.85)',
                            border: '2px solid #ffffff',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.45)',
                            zIndex: '2'
                        });
                        cell.appendChild(dot);
                    }

                    const piece = boardState[r][c];
                    if (piece) {
                        const w = isWhite(piece);
                        const k = isKing(piece);
                        const disc = document.createElement('div');
                        Object.assign(disc.style, {
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            background: w
                                ? 'radial-gradient(circle at 30% 30%, #ffffff, #e5e7eb 65%, #9ca3af)'
                                : 'radial-gradient(circle at 30% 30%, #4b5563, #1f2937 70%, #090d16)',
                            border: w ? '2px solid #d1d5db' : '2px solid #030712',
                            boxShadow: '0 4px 10px rgba(0, 0, 0, 0.55)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: w ? '#b45309' : '#fbbf24',
                            fontWeight: '900',
                            fontSize: '16px',
                            zIndex: '1'
                        });
                        if (k) disc.innerText = '👑';
                        cell.appendChild(disc);
                    }

                    cell.addEventListener('click', () => handleCellClick(r, c));
                    boardEl.appendChild(cell);
                }
            }
        }

        function resetGame() {
            clearTimeout(aiTimer);
            boardState = createInitialBoard();
            turn = 'w';
            selected = null;
            validMoves = [];
            forcedPiece = null;
            whiteCaptured = 0;
            blackCaptured = 0;
            winner = null;
            updateModeButtons();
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

        overlay._tmBindKeys = () => {
            setActiveKeyHandler(handleKey);
        };

        overlay._tmCleanup = () => {
            clearTimeout(aiTimer);
        };

        aiModeBtn.addEventListener('click', () => {
            vsAI = true;
            resetGame();
        });
        pvpModeBtn.addEventListener('click', () => {
            vsAI = false;
            resetGame();
        });
        restartBtn.addEventListener('click', resetGame);
        closeBtn.addEventListener('click', shashkaOynasiniYopish);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) shashkaOynasiniYopish();
        });

        setActiveKeyHandler(handleKey);
        resetGame();
    }

    function tugmalarQoshish() {
        if (
            document.getElementById('tm-copy-ariza-btn') ||
            document.getElementById('tm-tetris-btn') ||
            document.getElementById('tm-snake-btn') ||
            document.getElementById('tm-checkers-btn')
        ) return;

        const buttons = Array.from(document.querySelectorAll('button, a'));
        const filtrBtn = buttons.find(el => el.innerText.trim() === 'Filtr');
        const exportBtn = buttons.find(el => el.innerText.trim() === 'Export');

        if (!filtrBtn || !exportBtn) return;

        // 1. Shashka tugmasi — "Filtr" tugmasidan chap tomonda
        const checkersBtn = document.createElement('button');
        checkersBtn.id = 'tm-checkers-btn';
        checkersBtn.type = 'button';
        checkersBtn.innerText = 'Shashka';
        birXilDizaynBer(checkersBtn, filtrBtn, '#d97706', '#b45309', '#b45309', 'left');
        checkersBtn.addEventListener('click', shashkaOynasiniOch);

        // 2. Snake tugmasi — "Filtr" tugmasidan chap tomonda
        const snakeBtn = document.createElement('button');
        snakeBtn.id = 'tm-snake-btn';
        snakeBtn.type = 'button';
        snakeBtn.innerText = 'Snake';
        birXilDizaynBer(snakeBtn, filtrBtn, '#0d9488', '#0f766e', '#0f766e', 'left');
        snakeBtn.addEventListener('click', snakeOynasiniOch);

        // 3. Tetris tugmasi — "Filtr" tugmasidan chap tomonda
        const tetrisBtn = document.createElement('button');
        tetrisBtn.id = 'tm-tetris-btn';
        tetrisBtn.type = 'button';
        tetrisBtn.innerText = 'Tetris';
        birXilDizaynBer(tetrisBtn, filtrBtn, '#4f46e5', '#4338ca', '#4338ca', 'left');
        tetrisBtn.addEventListener('click', tetrisOynasiniOch);

        filtrBtn.parentNode.insertBefore(checkersBtn, filtrBtn);
        filtrBtn.parentNode.insertBefore(snakeBtn, filtrBtn);
        filtrBtn.parentNode.insertBefore(tetrisBtn, filtrBtn);

        // 4. Arizalarni nusxalash tugmasi — "Export" tugmasidan o'ng tomonda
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