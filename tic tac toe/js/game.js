// ============================================
//   TIC TAC TOE - ULTIMATE EDITION
//   Full Game Logic with All Features
// ============================================

(function () {
    'use strict';

    // ==================
    //   GAME STATE
    // ==================
    const State = {
        board: Array(9).fill(null),
        currentPlayer: 'X',
        gameActive: false,
        scores: { X: 0, O: 0, draws: 0 },
        players: { X: 'Player 1', O: 'Player 2' },
        moveHistory: [],
        moveCount: 0,
        round: 1,
        timer: null,
        seconds: 0,
        soundEnabled: true,
        theme: 'neon'
    };

    // Winning combinations
    const WIN_COMBOS = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
        [0, 4, 8], [2, 4, 6]              // Diagonals
    ];

    // Position labels for move log
    const POS_LABELS = [
        'Top-Left', 'Top-Center', 'Top-Right',
        'Mid-Left', 'Center', 'Mid-Right',
        'Bot-Left', 'Bot-Center', 'Bot-Right'
    ];

    // ==================
    //   DOM ELEMENTS
    // ==================
    const DOM = {
        // Screens
        welcomeScreen: document.getElementById('welcome-screen'),
        gameScreen: document.getElementById('game-screen'),

        // Welcome
        player1Input: document.getElementById('player1-name'),
        player2Input: document.getElementById('player2-name'),
        startBtn: document.getElementById('start-btn'),
        errorMsg: document.getElementById('error-message'),
        soundToggle: document.getElementById('sound-toggle'),
        themeBtns: document.querySelectorAll('.theme-btn'),

        // Game
        cells: document.querySelectorAll('.cell'),
        statusMessage: document.getElementById('status-message'),
        statusText: document.getElementById('status-text'),
        displayNameX: document.getElementById('display-name-x'),
        displayNameO: document.getElementById('display-name-o'),
        xScore: document.getElementById('x-score'),
        oScore: document.getElementById('o-score'),
        drawScore: document.getElementById('draw-score'),
        scoreCardX: document.getElementById('score-x'),
        scoreCardO: document.getElementById('score-o'),
        restartBtn: document.getElementById('restart-btn'),
        undoBtn: document.getElementById('undo-btn'),
        resetBtn: document.getElementById('reset-btn'),
        backBtn: document.getElementById('back-btn'),
        soundBtn: document.getElementById('sound-btn'),
        soundIcon: document.getElementById('sound-icon'),
        timerDisplay: document.getElementById('timer-display'),
        moveLog: document.getElementById('move-log'),

        // Modal
        modalOverlay: document.getElementById('modal-overlay'),
        modalIcon: document.getElementById('modal-icon'),
        modalTitle: document.getElementById('modal-title'),
        modalSubtitle: document.getElementById('modal-subtitle'),
        modalMoves: document.getElementById('modal-moves'),
        modalTime: document.getElementById('modal-time'),
        modalRound: document.getElementById('modal-round'),
        modalPlayAgain: document.getElementById('modal-play-again'),
        modalMenu: document.getElementById('modal-menu'),
        confettiContainer: document.getElementById('confetti-container'),
        winLine: document.getElementById('win-line')
    };

    // ==================
    //   AUDIO (Web Audio API - no files needed)
    // ==================
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let audioCtx = null;

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new AudioCtx();
        }
    }

    function playTone(frequency, duration, type = 'sine', volume = 0.15) {
        if (!State.soundEnabled || !audioCtx) return;
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = type;
            osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
            gain.gain.setValueAtTime(volume, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.start(audioCtx.currentTime);
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) { /* Ignore audio errors */ }
    }

    function playMoveSound() {
        playTone(600, 0.1, 'sine', 0.12);
        setTimeout(() => playTone(800, 0.1, 'sine', 0.08), 50);
    }

    function playWinSound() {
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
            setTimeout(() => playTone(freq, 0.3, 'sine', 0.15), i * 150);
        });
    }

    function playDrawSound() {
        playTone(400, 0.3, 'triangle', 0.1);
        setTimeout(() => playTone(350, 0.4, 'triangle', 0.08), 200);
    }

    function playClickSound() {
        playTone(500, 0.08, 'square', 0.06);
    }

    function playErrorSound() {
        playTone(200, 0.2, 'sawtooth', 0.08);
    }

    function playUndoSound() {
        playTone(700, 0.1, 'sine', 0.1);
        setTimeout(() => playTone(500, 0.1, 'sine', 0.08), 80);
    }

    // ==================
    //   THEME
    // ==================
    function setTheme(theme) {
        State.theme = theme;
        document.body.setAttribute('data-theme', theme);

        DOM.themeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === theme);
        });
    }

    // ==================
    //   TIMER
    // ==================
    function startTimer() {
        State.seconds = 0;
        updateTimerDisplay();
        clearInterval(State.timer);
        State.timer = setInterval(() => {
            State.seconds++;
            updateTimerDisplay();
        }, 1000);
    }

    function stopTimer() {
        clearInterval(State.timer);
    }

    function updateTimerDisplay() {
        const mins = Math.floor(State.seconds / 60).toString().padStart(2, '0');
        const secs = (State.seconds % 60).toString().padStart(2, '0');
        DOM.timerDisplay.textContent = `${mins}:${secs}`;
    }

    function getTimeString() {
        const mins = Math.floor(State.seconds / 60).toString().padStart(2, '0');
        const secs = (State.seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    }

    // ==================
    //   CONFETTI
    // ==================
    function createConfetti() {
        DOM.confettiContainer.innerHTML = '';
        const colors = ['#ff2d55', '#00d4ff', '#7c3aed', '#00e676', '#ffab00', '#e040fb', '#ff6b35', '#f7c948'];

        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDuration = (Math.random() * 2 + 1.5) + 's';
            confetti.style.animationDelay = Math.random() * 1.5 + 's';
            confetti.style.width = (Math.random() * 8 + 4) + 'px';
            confetti.style.height = (Math.random() * 8 + 4) + 'px';
            confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
            DOM.confettiContainer.appendChild(confetti);
        }
    }

    // ==================
    //   MOVE LOG
    // ==================
    function addMoveLog(player, position) {
        const logEmpty = DOM.moveLog.querySelector('.log-empty');
        if (logEmpty) logEmpty.remove();

        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.innerHTML = `
            <span class="log-number">${State.moveCount}</span>
            <span class="log-player ${player.toLowerCase()}-log">${player}</span>
            <span class="log-text">${State.players[player]} → ${POS_LABELS[position]}</span>
        `;
        DOM.moveLog.appendChild(entry);
        DOM.moveLog.scrollTop = DOM.moveLog.scrollHeight;
    }

    function removeLastMoveLog() {
        const entries = DOM.moveLog.querySelectorAll('.log-entry');
        if (entries.length > 0) {
            entries[entries.length - 1].remove();
        }
        if (DOM.moveLog.children.length === 0) {
            DOM.moveLog.innerHTML = '<p class="log-empty">No moves yet...</p>';
        }
    }

    function clearMoveLog() {
        DOM.moveLog.innerHTML = '<p class="log-empty">No moves yet...</p>';
    }

    // ==================
    //   SCREEN MANAGEMENT
    // ==================
    function showScreen(screen) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        screen.classList.add('active');
    }

    // ==================
    //   START GAME
    // ==================
    function startGame() {
        const name1 = DOM.player1Input.value.trim();
        const name2 = DOM.player2Input.value.trim();

        // Validate names
        if (!name1 && !name2) {
            showError('Please enter both player names!');
            playErrorSound();
            shakeElement(DOM.player1Input.closest('.input-wrapper'));
            shakeElement(DOM.player2Input.closest('.input-wrapper'));
            return;
        }
        if (!name1) {
            showError('Please enter Player 1 name!');
            playErrorSound();
            shakeElement(DOM.player1Input.closest('.input-wrapper'));
            DOM.player1Input.focus();
            return;
        }
        if (!name2) {
            showError('Please enter Player 2 name!');
            playErrorSound();
            shakeElement(DOM.player2Input.closest('.input-wrapper'));
            DOM.player2Input.focus();
            return;
        }
        if (name1.toLowerCase() === name2.toLowerCase()) {
            showError('Player names must be different!');
            playErrorSound();
            return;
        }

        // Set player names
        State.players.X = name1;
        State.players.O = name2;
        DOM.displayNameX.textContent = name1;
        DOM.displayNameO.textContent = name2;

        // Init audio
        initAudio();
        playClickSound();

        // Switch to game screen
        showScreen(DOM.gameScreen);
        initRound();
    }

    function showError(msg) {
        DOM.errorMsg.textContent = msg;
        DOM.errorMsg.style.opacity = 1;
        setTimeout(() => {
            DOM.errorMsg.style.opacity = 0;
        }, 3000);
    }

    function shakeElement(el) {
        el.style.animation = 'none';
        el.offsetHeight; // Force reflow
        el.style.animation = 'shake 0.5s ease';
        setTimeout(() => el.style.animation = '', 500);
    }

    // Add shake keyframes dynamically
    const shakeStyle = document.createElement('style');
    shakeStyle.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-8px); }
            40% { transform: translateX(8px); }
            60% { transform: translateX(-5px); }
            80% { transform: translateX(5px); }
        }
    `;
    document.head.appendChild(shakeStyle);

    // ==================
    //   INIT ROUND
    // ==================
    function initRound() {
        State.board = Array(9).fill(null);
        State.currentPlayer = 'X';
        State.gameActive = true;
        State.moveHistory = [];
        State.moveCount = 0;

        // Clear cells
        DOM.cells.forEach(cell => {
            const content = cell.querySelector('.cell-content');
            content.textContent = '';
            cell.className = 'cell';
        });

        // Clear win line
        DOM.winLine.className = 'win-line';
        DOM.winLine.style = '';

        // Reset UI
        updateStatusDisplay();
        updateActiveScoreCard();
        updateUndoBtn();
        clearMoveLog();
        startTimer();
    }

    // ==================
    //   CELL CLICK
    // ==================
    function handleCellClick(e) {
        const cell = e.currentTarget;
        const index = parseInt(cell.dataset.index);

        if (State.board[index] || !State.gameActive) return;

        makeMove(index);
    }

    function makeMove(index) {
        const player = State.currentPlayer;
        State.moveCount++;

        // Update board
        State.board[index] = player;
        State.moveHistory.push({ index, player });

        // Update cell UI
        const cell = DOM.cells[index];
        const content = cell.querySelector('.cell-content');
        content.textContent = player;
        cell.classList.add(player.toLowerCase() + '-cell', 'taken');

        playMoveSound();
        addMoveLog(player, index);
        updateUndoBtn();

        // Check win
        const winCombo = checkWinner();
        if (winCombo) {
            handleWin(player, winCombo);
            return;
        }

        // Check draw
        if (isDraw()) {
            handleDraw();
            return;
        }

        // Switch player
        switchPlayer();
    }

    // ==================
    //   UNDO MOVE
    // ==================
    function undoMove() {
        if (State.moveHistory.length === 0 || !State.gameActive) return;

        const lastMove = State.moveHistory.pop();
        State.board[lastMove.index] = null;
        State.moveCount--;

        // Reset cell
        const cell = DOM.cells[lastMove.index];
        const content = cell.querySelector('.cell-content');
        content.textContent = '';
        cell.className = 'cell';

        // Switch back to previous player
        State.currentPlayer = lastMove.player;

        playUndoSound();
        removeLastMoveLog();
        updateStatusDisplay();
        updateActiveScoreCard();
        updateUndoBtn();
    }

    // ==================
    //   GAME CHECKS
    // ==================
    function checkWinner() {
        for (const combo of WIN_COMBOS) {
            const [a, b, c] = combo;
            if (State.board[a] && State.board[a] === State.board[b] && State.board[a] === State.board[c]) {
                return combo;
            }
        }
        return null;
    }

    function isDraw() {
        return State.board.every(cell => cell !== null);
    }

    // ==================
    //   WIN / DRAW HANDLING
    // ==================
    function handleWin(player, combo) {
        State.gameActive = false;
        stopTimer();

        // Highlight winning cells
        combo.forEach(idx => {
            DOM.cells[idx].classList.add('winner-cell');
        });

        // Update score
        State.scores[player]++;
        updateScoreDisplay(player);

        // Status
        DOM.statusText.textContent = `${State.players[player]} Wins! 🎉`;
        DOM.statusMessage.className = 'status-message win-status';

        playWinSound();

        // Show modal
        setTimeout(() => {
            const icon = player === 'X' ? '🏆' : '👑';
            DOM.modalIcon.textContent = icon;
            DOM.modalTitle.textContent = `${State.players[player]} Wins!`;
            DOM.modalTitle.style.color = player === 'X' ? 'var(--accent-x)' : 'var(--accent-o)';
            DOM.modalSubtitle.textContent = `Amazing victory! Congratulations! 🎊`;
            DOM.modalMoves.textContent = State.moveCount;
            DOM.modalTime.textContent = getTimeString();
            DOM.modalRound.textContent = State.round;
            createConfetti();
            showModal();
        }, 700);
    }

    function handleDraw() {
        State.gameActive = false;
        stopTimer();

        State.scores.draws++;
        updateScoreDisplay('draw');

        DOM.statusText.textContent = "It's a Draw! 🤝";
        DOM.statusMessage.className = 'status-message draw-status';

        playDrawSound();

        setTimeout(() => {
            DOM.modalIcon.textContent = '🤝';
            DOM.modalTitle.textContent = "It's a Draw!";
            DOM.modalTitle.style.color = 'var(--warning)';
            DOM.modalSubtitle.textContent = 'Great battle! No one wins this time.';
            DOM.modalMoves.textContent = State.moveCount;
            DOM.modalTime.textContent = getTimeString();
            DOM.modalRound.textContent = State.round;
            DOM.confettiContainer.innerHTML = '';
            showModal();
        }, 500);
    }

    // ==================
    //   PLAYER SWITCH
    // ==================
    function switchPlayer() {
        State.currentPlayer = State.currentPlayer === 'X' ? 'O' : 'X';
        updateStatusDisplay();
        updateActiveScoreCard();
    }

    // ==================
    //   UI UPDATES
    // ==================
    function updateStatusDisplay() {
        const player = State.currentPlayer;
        DOM.statusText.textContent = `${State.players[player]}'s Turn`;
        DOM.statusMessage.className = 'status-message ' + (player === 'X' ? 'x-turn' : 'o-turn');
    }

    function updateActiveScoreCard() {
        const isX = State.currentPlayer === 'X';
        DOM.scoreCardX.classList.toggle('active', isX);
        DOM.scoreCardO.classList.toggle('active', !isX);
    }

    function updateScoreDisplay(who) {
        DOM.xScore.textContent = State.scores.X;
        DOM.oScore.textContent = State.scores.O;
        DOM.drawScore.textContent = State.scores.draws;

        // Pulse animation
        let el;
        if (who === 'X') el = DOM.xScore;
        else if (who === 'O') el = DOM.oScore;
        else el = DOM.drawScore;

        el.classList.remove('pulse');
        void el.offsetWidth;
        el.classList.add('pulse');
    }

    function updateUndoBtn() {
        DOM.undoBtn.disabled = State.moveHistory.length === 0 || !State.gameActive;
    }

    function updateSoundBtn() {
        DOM.soundIcon.className = State.soundEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    }

    // ==================
    //   MODAL
    // ==================
    function showModal() {
        DOM.modalOverlay.classList.add('show');
    }

    function hideModal() {
        DOM.modalOverlay.classList.remove('show');
    }

    // ==================
    //   RESTART / RESET
    // ==================
    function restartRound() {
        playClickSound();
        State.round++;
        hideModal();
        initRound();
    }

    function resetAll() {
        playClickSound();
        State.scores = { X: 0, O: 0, draws: 0 };
        State.round = 1;
        DOM.xScore.textContent = '0';
        DOM.oScore.textContent = '0';
        DOM.drawScore.textContent = '0';
        hideModal();
        initRound();
    }

    function goToMenu() {
        playClickSound();
        stopTimer();
        hideModal();
        State.scores = { X: 0, O: 0, draws: 0 };
        State.round = 1;
        DOM.xScore.textContent = '0';
        DOM.oScore.textContent = '0';
        DOM.drawScore.textContent = '0';
        showScreen(DOM.welcomeScreen);
    }

    // ==================
    //   EVENT LISTENERS
    // ==================

    // Welcome screen
    DOM.startBtn.addEventListener('click', startGame);

    DOM.player1Input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') DOM.player2Input.focus();
    });

    DOM.player2Input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') startGame();
    });

    DOM.soundToggle.addEventListener('change', () => {
        State.soundEnabled = DOM.soundToggle.checked;
        updateSoundBtn();
        if (State.soundEnabled) {
            initAudio();
            playClickSound();
        }
    });

    DOM.themeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            setTheme(btn.dataset.theme);
            playClickSound();
        });
    });

    // Game screen
    DOM.cells.forEach(cell => cell.addEventListener('click', handleCellClick));
    DOM.restartBtn.addEventListener('click', restartRound);
    DOM.undoBtn.addEventListener('click', undoMove);
    DOM.resetBtn.addEventListener('click', resetAll);
    DOM.backBtn.addEventListener('click', goToMenu);

    DOM.soundBtn.addEventListener('click', () => {
        State.soundEnabled = !State.soundEnabled;
        DOM.soundToggle.checked = State.soundEnabled;
        updateSoundBtn();
        if (State.soundEnabled) {
            initAudio();
            playClickSound();
        }
    });

    // Modal
    DOM.modalPlayAgain.addEventListener('click', restartRound);
    DOM.modalMenu.addEventListener('click', goToMenu);

    DOM.modalOverlay.addEventListener('click', (e) => {
        if (e.target === DOM.modalOverlay) hideModal();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Number keys 1-9 for cell selection (only on game screen)
        if (DOM.gameScreen.classList.contains('active')) {
            const num = parseInt(e.key);
            if (num >= 1 && num <= 9 && State.gameActive) {
                const index = num - 1;
                if (!State.board[index]) {
                    makeMove(index);
                }
            }

            // R = restart
            if (e.key === 'r' || e.key === 'R') {
                if (!e.ctrlKey) restartRound();
            }

            // Z = undo
            if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey) {
                undoMove();
            }

            // Escape = close modal or go to menu
            if (e.key === 'Escape') {
                if (DOM.modalOverlay.classList.contains('show')) {
                    hideModal();
                }
            }
        }

        // Enter on welcome screen
        if (DOM.welcomeScreen.classList.contains('active') && e.key === 'Enter') {
            startGame();
        }
    });

    // ==================
    //   INIT
    // ==================
    setTheme('neon');
    DOM.player1Input.focus();

})();