/**
 * Main loop for Snake. Advances the snake, handles growth, collisions, win/lose state and dynamic speed.
 */
export function snakeLoop(canvas, ctx, updateScore, welcomeMessage, getGameRunning, setNextFrame, stopGame) {
    if (!getGameRunning()) return;
    if (!window.snakeState) window.snakeState = {};
    let { snake, food, snakeDx, snakeDy, gridSize, score, speed } = window.snakeState;
    const head = { x: snake[0].x + snakeDx, y: snake[0].y + snakeDy };
    snake.unshift(head);
    const cols = Math.floor(canvas.width / gridSize);
    const rows = Math.floor(canvas.height / gridSize);
    // Win condition: fill the board (snake length equals total cells)
    if (snake.length === cols * rows) {
        stopGame();
        welcomeMessage.innerHTML = `<p>YOU WIN!</p>`;
        welcomeMessage.style.display = 'block';
        drawSnake(canvas, ctx, snake, food, gridSize);
        return;
    }
    if (head.x === food.x && head.y === food.y) {
        window.snakeState.score++;
        updateScore(window.snakeState.score);
        // Increase speed, but limit to a minimum interval (max speed)
        window.snakeState.speed = Math.max(40, window.snakeState.speed - 5);
        placeFood(canvas, gridSize);
    } else {
        snake.pop();
    }
    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || checkCollision(snake)) {
        stopGame();
        welcomeMessage.innerHTML = `<p>GAME OVER!</p>`;
        welcomeMessage.style.display = 'block';
        drawSnake(canvas, ctx, snake, food, gridSize);
        return;
    }
    drawSnake(canvas, ctx, snake, food, gridSize);
    // Use dynamic speed
    setTimeout(() => { if (getGameRunning()) setNextFrame(); }, window.snakeState.speed);
}

/**
 * Renders snake segments and food.
 */
function drawSnake(canvas, ctx, snake, food, gridSize) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? '#00ff00' : '#00aa00'; // Head is brighter
        ctx.fillRect(s.x * gridSize, s.y * gridSize, gridSize - 2, gridSize - 2);
    });
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize, gridSize);
}

/** Randomly places food on the grid. */
function placeFood(canvas, gridSize) {
    const cols = Math.floor(canvas.width / gridSize);
    const rows = Math.floor(canvas.height / gridSize);
    window.snakeState.food = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
}

/** Returns true if snake head collides with any body segment. */
function checkCollision(snake) {
    for (let i = 1; i < snake.length; i++) if (snake[i].x === snake[0].x && snake[i].y === snake[0].y) return true;
    return false;
}

/** Initializes Snake game state for a new match. */
export function resetSnake(canvas, ctx, updateScore) {
    const gridSize = 20;
    window.snakeState = {
        snake: [{ x: 10, y: 10 }],
        food: { x: 0, y: 0 },
        snakeDx: 1,
        snakeDy: 0,
        gridSize,
        score: 0,
        speed: 100 // Initial speed (ms per move)
    };
    placeFood(canvas, gridSize);
    updateScore(0);
    drawSnake(canvas, ctx, window.snakeState.snake, window.snakeState.food, gridSize);
}

/** Keyboard handler for direction changes (no reversal allowed). */
export function handleSnakeInput(e, type) {
    if (type !== 'down') return;
    let { snakeDx, snakeDy } = window.snakeState;
    if (e.key === 'ArrowUp' && snakeDy === 0) { window.snakeState.snakeDx = 0; window.snakeState.snakeDy = -1; }
    else if (e.key === 'ArrowDown' && snakeDy === 0) { window.snakeState.snakeDx = 0; window.snakeState.snakeDy = 1; }
    else if (e.key === 'ArrowLeft' && snakeDx === 0) { window.snakeState.snakeDx = -1; window.snakeState.snakeDy = 0; }
    else if (e.key === 'ArrowRight' && snakeDx === 0) { window.snakeState.snakeDx = 1; window.snakeState.snakeDy = 0; }
}
