/**
 * Main loop for Breakout. Updates ball physics, paddle movement, brick collisions,
 * scoring and win/lose evaluation then renders the frame.
 */
export function breakoutLoop(canvas, ctx, updateScore, welcomeMessage, getGameRunning, setNextFrame, stopGame) {
    if (!getGameRunning()) return;
    if (!window.breakoutState) window.breakoutState = {};
    let { breakoutBall, paddle, bricks, brickRowCount, brickColumnCount, score } = window.breakoutState;
    breakoutBall.x += breakoutBall.dx;
    breakoutBall.y += breakoutBall.dy;
    paddle.x += paddle.dx;
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x + paddle.w > canvas.width) paddle.x = canvas.width - paddle.w;
    if (breakoutBall.x + breakoutBall.r > canvas.width || breakoutBall.x - breakoutBall.r < 0) breakoutBall.dx *= -1;
    if (breakoutBall.y - breakoutBall.r < 0) breakoutBall.dy *= -1;
    if (breakoutBall.y + breakoutBall.r > canvas.height - paddle.h && breakoutBall.x > paddle.x && breakoutBall.x < paddle.x + paddle.w) breakoutBall.dy *= -1;
    if (breakoutBall.y + breakoutBall.r > canvas.height) {
    stopGame();
    welcomeMessage.innerHTML = `<p>GAME OVER!</p>`;
        welcomeMessage.style.display = 'block';
        return;
    }
    let totalBricks = brickColumnCount * brickRowCount;
    let brokenBricks = 0;
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            const b = bricks[c][r];
            if (b.status === 1) {
                if (breakoutBall.x > b.x && breakoutBall.x < b.x + b.w && breakoutBall.y > b.y && breakoutBall.y < b.y + b.h) {
                    breakoutBall.dy *= -1;
                    b.status = 0;
                    window.breakoutState.score += 10;
                    updateScore(window.breakoutState.score);
                }
            } else { brokenBricks++; }
        }
    }
    if (brokenBricks === totalBricks) {
    stopGame();
    welcomeMessage.innerHTML = `<p>YOU WIN!</p>`;
        welcomeMessage.style.display = 'block';
        return;
    }
    drawBreakout(canvas, ctx, paddle, breakoutBall, bricks, brickRowCount, brickColumnCount);
    setNextFrame();
}

/**
 * Renders paddle, ball and remaining bricks.
 */
function drawBreakout(canvas, ctx, paddle, breakoutBall, bricks, brickRowCount, brickColumnCount) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#eee';
    ctx.fillRect(paddle.x, canvas.height - paddle.h, paddle.w, paddle.h);
    ctx.beginPath();
    ctx.arc(breakoutBall.x, breakoutBall.y, breakoutBall.r, 0, Math.PI * 2);
    ctx.fill();
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            if (bricks[c][r].status === 1) {
                const b = bricks[c][r];
                ctx.fillStyle = b.color;
                ctx.fillRect(b.x, b.y, b.w, b.h);
            }
        }
    }
}

/**
 * Initializes / resets Breakout game state and draws initial frame.
 */
export function resetBreakout(canvas, ctx, updateScore) {
    const paddle = { w: canvas.width * 0.2, h: canvas.height * 0.04, x: canvas.width / 2 - (canvas.width * 0.2) / 2, speed: canvas.width * 0.015, dx: 0 };
    const breakoutBall = { x: canvas.width / 2, y: canvas.height - paddle.h - 20, r: canvas.width * 0.015, dx: canvas.width * 0.004, dy: -(canvas.width * 0.004) };
    const brickRowCount = 5; const brickColumnCount = 8;
    const bricks = [];
    const colors = ['#ff4136', '#ff851b', '#ffdc00', '#2ecc40', '#0074d9'];
    const columnCellWidth = canvas.width / brickColumnCount;
    const brickWidth = columnCellWidth * 0.9;
    const brickPadding = columnCellWidth * 0.1;
    const brickHeight = canvas.height * 0.05;
    const brickOffsetTop = 30;
    const brickOffsetLeft = brickPadding / 2;
    for (let c = 0; c < brickColumnCount; c++) {
        bricks[c] = [];
        for (let r = 0; r < brickRowCount; r++) {
            let brickX = (c * (brickWidth + brickPadding)) + brickOffsetLeft;
            let brickY = (r * (brickHeight + brickPadding * 0.5)) + brickOffsetTop;
            bricks[c][r] = { x: brickX, y: brickY, w: brickWidth, h: brickHeight, status: 1, color: colors[r] };
        }
    }
    window.breakoutState = { breakoutBall, paddle, bricks, brickRowCount, brickColumnCount, score: 0 };
    updateScore(0);
    drawBreakout(canvas, ctx, paddle, breakoutBall, bricks, brickRowCount, brickColumnCount);
}

/**
 * Keyboard handler for paddle movement (ArrowLeft / ArrowRight).
 */
export function handleBreakoutInput(e, type, canvas) {
    let { paddle } = window.breakoutState;
    if (type === 'down') {
        if (e.key === 'ArrowRight') paddle.dx = paddle.speed;
        else if (e.key === 'ArrowLeft') paddle.dx = -paddle.speed;
    } else if (type === 'up') {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') paddle.dx = 0;
    }
}
