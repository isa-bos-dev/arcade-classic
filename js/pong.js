/**
 * Main game loop for Pong.
 * Handles physics, scoring, win condition and rendering per frame.
 */
export function pongLoop(canvas, ctx, updateScore, welcomeMessage, getGameRunning, setNextFrame, stopGame) {
    if (!getGameRunning()) return;
    if (!window.pongState) window.pongState = {};
    let { ball, leftPlayer, rightPlayer } = window.pongState;
    // Move paddles
    leftPlayer.y += leftPlayer.dy;
    rightPlayer.y += rightPlayer.dy;
    // Clamp paddles to canvas
    if (leftPlayer.y < 0) leftPlayer.y = 0;
    if (leftPlayer.y + leftPlayer.h > canvas.height) leftPlayer.y = canvas.height - leftPlayer.h;
    if (rightPlayer.y < 0) rightPlayer.y = 0;
    if (rightPlayer.y + rightPlayer.h > canvas.height) rightPlayer.y = canvas.height - rightPlayer.h;
    // Move ball
    ball.x += ball.dx;
    ball.y += ball.dy;
    // Ball collision with top/bottom
    if (ball.y + ball.r > canvas.height || ball.y - ball.r < 0) ball.dy *= -1;
    // Ball collision with paddles
    if (ball.dx < 0 && ball.x - ball.r < leftPlayer.x + leftPlayer.w && ball.y > leftPlayer.y && ball.y < leftPlayer.y + leftPlayer.h) ball.dx *= -1.1;
    if (ball.dx > 0 && ball.x + ball.r > rightPlayer.x && ball.y > rightPlayer.y && ball.y < rightPlayer.y + rightPlayer.h) ball.dx *= -1.1;
    // Score update
    if (ball.x + ball.r < 0) { rightPlayer.score++; resetBall(canvas, 1); } 
    else if (ball.x - ball.r > canvas.width) { leftPlayer.score++; resetBall(canvas, -1); }
    updateScore(`${leftPlayer.score} - ${rightPlayer.score}`);
    // Win condition
    if (leftPlayer.score >= 5 || rightPlayer.score >= 5) {
        stopGame();
        welcomeMessage.innerHTML = `<p>${leftPlayer.score >= 5 ? 'LEFT PLAYER WINS!' : 'RIGHT PLAYER WINS!'}</p>`;
        welcomeMessage.style.display = 'block';
    }
    drawPong(canvas, ctx, ball, leftPlayer, rightPlayer);
    setNextFrame();
}

/**
 * Renders paddles, ball, center line and score HUD.
 */
function drawPong(canvas, ctx, ball, leftPlayer, rightPlayer) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    // Draw ball
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    // Draw paddles
    ctx.fillRect(leftPlayer.x, leftPlayer.y, leftPlayer.w, leftPlayer.h);
    ctx.fillRect(rightPlayer.x, rightPlayer.y, rightPlayer.w, rightPlayer.h);
    // Draw center line
    ctx.strokeStyle = '#555';
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
    // Draw scores
    ctx.font = `${canvas.width * 0.05}px 'Press Start 2P'`;
    ctx.fillText(leftPlayer.score, canvas.width * 0.25, canvas.height * 0.2);
    ctx.fillText(rightPlayer.score, canvas.width * 0.75, canvas.height * 0.2);
}

/**
 * Re-centers the ball after a point and sets initial direction.
 * @param {HTMLCanvasElement} canvas
 * @param {number} direction -1 launches to right, 1 launches to left
 */
function resetBall(canvas, direction = -1) {
    let { ball } = window.pongState;
    ball.x = canvas.width / 2; ball.y = canvas.height / 2;
    ball.dx = direction * (canvas.width * 0.006);
    ball.dy = (Math.random() > 0.5 ? 1 : -1) * canvas.width * 0.003;
}

/**
 * Initializes / resets full Pong game state for a fresh match.
 */
export function resetPong(canvas, ctx, updateScore) {
    const paddleW = canvas.width * 0.02;
    const paddleH = canvas.height * 0.2;
    window.pongState = {
        ball: { x: canvas.width / 2, y: canvas.height / 2, r: canvas.width * 0.015, dx: canvas.width * 0.006, dy: canvas.width * 0.003 },
        leftPlayer: { x: 10, y: canvas.height / 2 - paddleH / 2, w: paddleW, h: paddleH, score: 0, dy: 0 },
        rightPlayer: { x: canvas.width - 10 - paddleW, y: canvas.height / 2 - paddleH / 2, w: paddleW, h: paddleH, score: 0, dy: 0 }
    };
    updateScore('0 - 0');
    drawPong(canvas, ctx, window.pongState.ball, window.pongState.leftPlayer, window.pongState.rightPlayer);
}

/**
 * Keyboard input handler for both paddles.
 * E/D control left paddle, O/L control right paddle.
 */
export function handlePongInput(e, type, canvas) {
    const speed = canvas.height * 0.03;
    let { leftPlayer, rightPlayer } = window.pongState;
    if (type === 'down') {
        // Left paddle: E (up), D (down)
        if (e.key === 'e' || e.key === 'E') leftPlayer.dy = -speed;
        else if (e.key === 'd' || e.key === 'D') leftPlayer.dy = speed;
        // Right paddle: O (up), L (down)
        else if (e.key === 'o' || e.key === 'O') rightPlayer.dy = -speed;
        else if (e.key === 'l' || e.key === 'L') rightPlayer.dy = speed;
    } else if (type === 'up') {
        if (e.key === 'e' || e.key === 'E' || e.key === 'd' || e.key === 'D') leftPlayer.dy = 0;
        else if (e.key === 'o' || e.key === 'O' || e.key === 'l' || e.key === 'L') rightPlayer.dy = 0;
    }
}
