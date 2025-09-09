// Only contains the main logic and references to the games
import { pongLoop, resetPong, handlePongInput } from './pong.js';
import { snakeLoop, resetSnake, handleSnakeInput } from './snake.js';
import { breakoutLoop, resetBreakout, handleBreakoutInput } from './breakout.js';
import { pacmanLoop, resetPacman, handlePacmanInput } from './pacman.js';

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('score');
    const gameContainer = document.getElementById('game-container');
    const gameSelection = document.getElementById('game-selection');
    const gameTitle = document.getElementById('game-title');
    const welcomeMessage = document.getElementById('welcome-message');
    const startBtn = document.getElementById('start-btn');
    const resetBtn = document.getElementById('reset-btn');
    const rulesBtn = document.getElementById('rules-btn');
    const rulesModal = document.getElementById('rules-modal');
    const rulesTitle = document.getElementById('rules-title');
    const rulesText = document.getElementById('rules-text');
    const closeRulesBtn = document.getElementById('close-rules-btn');

    /** @type {number} */
    let score = 0;
    /** requestAnimationFrame id */
    let gameLoop;
    /** current selected game key */
    let currentGame = null;
    /** whether the active game loop should progress */
    let gameRunning = false;

    /**
     * Central configuration per game.
     * Each entry supplies: title, rules (HTML allowed via <br>), loop wrapper, reset function and input handler.
     */
    const gameConfig = {
        pong: {
            title: '🏓 Pong',
            rules: `Players:<br>Left: E / D<br>Right: O / L<br>First to 5 points wins. Prevent the ball from passing your paddle.`,
            loop: () => pongLoop(
                canvas, ctx, updateScore, welcomeMessage,
                () => gameRunning,
                () => { gameLoop = requestAnimationFrame(gameConfig.pong.loop); },
                () => { gameRunning = false; }
            ),
            reset: () => resetPong(canvas, ctx, updateScore),
            handler: (e, type) => handlePongInput(e, type, canvas)
        },
        snake: {
            title: '🐍 Snake',
            rules: 'Move with Arrow Keys. Eat food to grow. Avoid walls and yourself. Fill the board to win.',
            loop: () => snakeLoop(
                canvas, ctx, updateScore, welcomeMessage,
                () => gameRunning,
                () => { gameLoop = requestAnimationFrame(gameConfig.snake.loop); },
                () => { gameRunning = false; }
            ),
            reset: () => resetSnake(canvas, ctx, updateScore),
            handler: (e, type) => handleSnakeInput(e, type)
        },
        breakout: {
            title: '🧱 Breakout',
            rules: 'Left / Right Arrows move the paddle. Destroy all bricks. Do not let the ball fall.',
            loop: () => breakoutLoop(
                canvas, ctx, updateScore, welcomeMessage,
                () => gameRunning,
                () => { gameLoop = requestAnimationFrame(gameConfig.breakout.loop); },
                () => { gameRunning = false; }
            ),
            reset: () => resetBreakout(canvas, ctx, updateScore),
            handler: (e, type) => handleBreakoutInput(e, type, canvas)
        },
        pacman: {
            title: '👻 Pac-Man',
            rules: 'Arrow Keys move Pac-Man. Eat all pellets. Power Pellets turn ghosts vulnerable briefly.',
            loop: () => pacmanLoop(
                canvas, ctx, updateScore, welcomeMessage,
                () => gameRunning,
                () => { gameLoop = requestAnimationFrame(gameConfig.pacman.loop); },
                () => { gameRunning = false; }
            ),
            reset: () => resetPacman(canvas, ctx, updateScore),
            handler: (e, type) => handlePacmanInput(e, type)
        }
    };

    /**
     * Initializes selection of a game, preparing canvas and hiding the selection menu.
     * @param {keyof typeof gameConfig} gameKey
     */
    function selectGame(gameKey) {
        if (gameLoop) cancelAnimationFrame(gameLoop);
        document.querySelectorAll('#game-selection button').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-game="${gameKey}"]`).classList.add('active');
        currentGame = gameKey;
        gameRunning = false;
        gameContainer.classList.remove('hidden');
        welcomeMessage.classList.remove('hidden');
        gameTitle.textContent = gameConfig[currentGame].title;
        resizeCanvas();
        gameConfig[currentGame].reset();
        // Hide game selection when a game is selected
        gameSelection.classList.add('hidden');
    }

    /** Starts the active game loop if a game is selected and not already running. */
    function startGame() {
        if (!currentGame || gameRunning) return;
        gameRunning = true;
        welcomeMessage.classList.add('hidden');
        gameLoop = requestAnimationFrame(gameConfig[currentGame].loop);
    }

    /** Resets current game state while keeping the user inside the game view. */
    function resetGame() {
        if (!currentGame) return;
        gameRunning = false;
        cancelAnimationFrame(gameLoop);
        gameConfig[currentGame].reset();
        welcomeMessage.classList.remove('hidden');
        welcomeMessage.innerHTML = `<p>Ready for another round? Press Start.</p>`;
        // Do NOT show game selection or hide game container here
    }

    /** Returns to game selection screen, stopping any running loop. */
    function goHome() {
        gameRunning = false;
        cancelAnimationFrame(gameLoop);
        gameSelection.classList.remove('hidden');
        gameContainer.classList.add('hidden');
        currentGame = null;
    }

    /** Updates on–screen score text. */
    function updateScore(newScore) {
        score = newScore;
        scoreElement.textContent = score;
    }

    /** Resizes the canvas proportionally and resets current game for consistent scaling. */
    function resizeCanvas() {
        const containerWidth = gameContainer.clientWidth;
        const aspectRatio = 2;
        canvas.width = Math.min(containerWidth, 800);
        canvas.height = canvas.width / aspectRatio;
        if (currentGame) {
            gameConfig[currentGame].reset();
        }
    }

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('keydown', e => {
        if (currentGame && gameConfig[currentGame].handler) gameConfig[currentGame].handler(e, 'down');
    });
    window.addEventListener('keyup', e => {
        if (currentGame && gameConfig[currentGame].handler) gameConfig[currentGame].handler(e, 'up');
    });

    gameSelection.addEventListener('click', e => {
        if (e.target.tagName === 'BUTTON') selectGame(e.target.dataset.game);
    });


    startBtn.addEventListener('click', startGame);
    resetBtn.addEventListener('click', resetGame);
    document.getElementById('home-btn').addEventListener('click', goHome);

    rulesBtn.addEventListener('click', () => {
        if (!currentGame) return;
        rulesTitle.textContent = `Rules for ${gameConfig[currentGame].title}`;
        rulesText.innerHTML = gameConfig[currentGame].rules;
        rulesModal.classList.remove('hidden');
    });
    closeRulesBtn.addEventListener('click', () => rulesModal.classList.add('hidden'));
});