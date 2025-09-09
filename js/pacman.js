/**
 * Pac-Man implementation (single level) with pellets, power pellets, basic chase/escape ghost AI
 * and strict grid alignment for crisp movement. Rendering kept intentionally simple for retro feel.
 */

const CELL_SIZE = 20;
const MAZE_WIDTH = 19;
const MAZE_HEIGHT = 21;

// Maze layout: 1 = wall, 0 = pellet, 2 = power pellet, 3 = empty, 4 = ghost start
const MAZE = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,2,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,2,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,0,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,1,1,1,0,1,1,1,3,1,3,1,1,1,0,1,1,1,1],
    [3,3,3,1,0,1,3,3,3,3,3,3,3,1,0,1,3,3,3],
    [1,1,1,1,0,1,3,1,4,4,4,1,3,1,0,1,1,1,1],
    [3,3,3,3,0,3,3,1,4,4,4,1,3,3,0,3,3,3,3],
    [1,1,1,1,0,1,3,1,4,4,4,1,3,1,0,1,1,1,1],
    [3,3,3,1,0,1,3,1,1,1,1,1,3,1,0,1,3,3,3],
    [1,1,1,1,0,1,3,3,3,3,3,3,3,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,2,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,2,1],
    [1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

/**
 * Main game loop for Pac-Man. Advances timers, handles movement / collisions / win & loss, then renders.
 */
export function pacmanLoop(canvas, ctx, updateScore, welcomeMessage, getGameRunning, setNextFrame, stopGame) {
    if (!getGameRunning()) return;
    if (!window.pacmanState) return;
    
    let { pacman, ghosts, maze, score, lives, powerPelletTime, pelletsLeft } = window.pacmanState;

    // Update power pellet effect
    if (powerPelletTime > 0) {
        window.pacmanState.powerPelletTime--;
        if (window.pacmanState.powerPelletTime <= 0) {
            ghosts.forEach(ghost => ghost.vulnerable = false);
        }
    }

    // Attempt queued direction change only when sufficiently centered in current cell
    if (pacman.nextDirection) {
        const currentCellX = Math.round(pacman.x / CELL_SIZE);
        const currentCellY = Math.round(pacman.y / CELL_SIZE);
        
        // Check if we're close enough to the center of current cell
        const isNearCenterX = Math.abs(pacman.x - currentCellX * CELL_SIZE) < CELL_SIZE * 0.2;
        const isNearCenterY = Math.abs(pacman.y - currentCellY * CELL_SIZE) < CELL_SIZE * 0.2;
        
        // Check if the next move is valid
        const nextX = currentCellX + pacman.nextDirection.dx;
        const nextY = currentCellY + pacman.nextDirection.dy;
        
        if (isValidMove(nextX, nextY)) {
            // Allow direction change based on current movement
            let canChange = false;
            
            if (pacman.direction.dx !== 0) {
                // Currently moving horizontally, can change if near Y-center
                canChange = isNearCenterY;
            } else if (pacman.direction.dy !== 0) {
                // Currently moving vertically, can change if near X-center
                canChange = isNearCenterX;
            } else {
                // Not moving, can change if near both centers
                canChange = isNearCenterX && isNearCenterY;
            }
            
            if (canChange) {
                // Force perfect alignment before changing direction
                pacman.x = currentCellX * CELL_SIZE;
                pacman.y = currentCellY * CELL_SIZE;
                pacman.direction = { ...pacman.nextDirection };
                pacman.nextDirection = null;
            }
        }
    }

    // Move Pac-Man with continuous lane centering enforcement
    const speed = 2.5;
    let newX = pacman.x;
    let newY = pacman.y;
    
    // Calculate next position
    newX += pacman.direction.dx * speed;
    newY += pacman.direction.dy * speed;
    
    // Check potential collision before applying movement
    const cellX = Math.floor((newX + CELL_SIZE/2) / CELL_SIZE);
    const cellY = Math.floor((newY + CELL_SIZE/2) / CELL_SIZE);
    
    if (isValidMove(cellX, cellY)) {
        pacman.x = newX;
        pacman.y = newY;
        
    // Horizontal wrap tunnel
        if (pacman.x < -CELL_SIZE/2) pacman.x = (MAZE_WIDTH - 0.5) * CELL_SIZE;
        if (pacman.x >= (MAZE_WIDTH - 0.5) * CELL_SIZE) pacman.x = -CELL_SIZE/2;
        
    // Force re-alignment toward lane center while moving
        if (pacman.direction.dx !== 0) {
            // Moving horizontally - force to exact center of vertical lane
            const targetY = Math.round(pacman.y / CELL_SIZE) * CELL_SIZE;
            const yDiff = targetY - pacman.y;
            if (Math.abs(yDiff) > 0.5) {
                pacman.y += Math.sign(yDiff) * Math.min(Math.abs(yDiff), speed * 0.5);
            } else {
                pacman.y = targetY; // Snap to exact center
            }
        } else if (pacman.direction.dy !== 0) {
            // Moving vertically - force to exact center of horizontal lane
            const targetX = Math.round(pacman.x / CELL_SIZE) * CELL_SIZE;
            const xDiff = targetX - pacman.x;
            if (Math.abs(xDiff) > 0.5) {
                pacman.x += Math.sign(xDiff) * Math.min(Math.abs(xDiff), speed * 0.5);
            } else {
                pacman.x = targetX; // Snap to exact center
            }
        }
    } else {
    // Hit wall: snap to grid and stop
        pacman.x = Math.round(pacman.x / CELL_SIZE) * CELL_SIZE;
        pacman.y = Math.round(pacman.y / CELL_SIZE) * CELL_SIZE;
        pacman.direction = { dx: 0, dy: 0 };
    }

    // Pellet / power pellet collection (center-based)
    const pacmanCellX = Math.floor((pacman.x + CELL_SIZE/2) / CELL_SIZE);
    const pacmanCellY = Math.floor((pacman.y + CELL_SIZE/2) / CELL_SIZE);
    
    if (maze[pacmanCellY] && maze[pacmanCellY][pacmanCellX] === 0) {
        maze[pacmanCellY][pacmanCellX] = 3; // empty
        window.pacmanState.score += 10;
        window.pacmanState.pelletsLeft--;
        updateScore(window.pacmanState.score);
    } else if (maze[pacmanCellY] && maze[pacmanCellY][pacmanCellX] === 2) {
        maze[pacmanCellY][pacmanCellX] = 3; // empty
        window.pacmanState.score += 50;
        window.pacmanState.pelletsLeft--;
        updateScore(window.pacmanState.score);
        // Activate power pellet
        window.pacmanState.powerPelletTime = 300; // 5 seconds at 60fps
        ghosts.forEach(ghost => ghost.vulnerable = true);
    }

    // Move ghosts & detect encounters
    ghosts.forEach((ghost, index) => {
        moveGhost(ghost, pacman, index);
        
        // Check collision with Pac-Man (more precise)
        const distance = Math.sqrt(
            Math.pow(ghost.x - pacman.x, 2) + Math.pow(ghost.y - pacman.y, 2)
        );
        if (distance < CELL_SIZE * 0.8) {
            if (ghost.vulnerable) {
                // Eat ghost
                window.pacmanState.score += 200;
                updateScore(window.pacmanState.score);
                resetGhostPosition(ghost, index);
                ghost.vulnerable = false;
            } else {
                // Pac-Man dies
                window.pacmanState.lives--;
                if (window.pacmanState.lives <= 0) {
                    stopGame();
                    welcomeMessage.innerHTML = `<p>GAME OVER!<br>Final Score: ${window.pacmanState.score}</p>`;
                    welcomeMessage.style.display = 'block';
                    return;
                } else {
                    resetPositions();
                    window.pacmanState.powerPelletTime = 0;
                }
            }
        }
    });

    // Win condition
    if (window.pacmanState.pelletsLeft <= 0) {
        stopGame();
        welcomeMessage.innerHTML = `<p>🎉 CONGRATULATIONS! 🎉<br>YOU CLEARED THE MAZE!<br>Final Score: ${window.pacmanState.score}</p>`;
        welcomeMessage.style.display = 'block';
        return;
    }

    drawPacman(canvas, ctx);
    setTimeout(() => { if (getGameRunning()) setNextFrame(); }, 60); // ~16 FPS for smoother gameplay
}

/** Returns true if target cell is traversable (handles tunnel bounds). */
function isValidMove(cellX, cellY) {
    if (cellY < 0 || cellY >= MAZE_HEIGHT || cellX < 0 || cellX >= MAZE_WIDTH) {
        return cellY === 9 && (cellX === -1 || cellX === MAZE_WIDTH); // tunnel
    }
    return MAZE[cellY][cellX] !== 1;
}

/**
 * Updates ghost direction (simple chase / flee heuristic with randomness) then applies movement & tunnel wrap.
 */
function moveGhost(ghost, pacman, ghostIndex) {
    const directions = [
        { dx: 0, dy: -1 }, // up
        { dx: 1, dy: 0 },  // right
        { dx: 0, dy: 1 },  // down
        { dx: -1, dy: 0 }  // left
    ];

    // Initialize direction if not set
    if (!ghost.direction) {
        ghost.direction = directions[Math.floor(Math.random() * directions.length)];
    }

    // Decision counter to make ghosts change direction more frequently
    if (!ghost.moveCounter) ghost.moveCounter = 0;
    ghost.moveCounter++;
    
    // Change direction more frequently and when hitting walls
    if (ghost.moveCounter > 20 || Math.random() < 0.15 || !canMove(ghost, ghost.direction)) {
        ghost.moveCounter = 0;
        const validDirections = directions.filter(dir => canMove(ghost, dir));
        
        if (validDirections.length > 0) {
            if (ghost.vulnerable) {
                // Run away from Pac-Man more actively
                const pacmanCellX = Math.floor(pacman.x / CELL_SIZE);
                const pacmanCellY = Math.floor(pacman.y / CELL_SIZE);
                const ghostCellX = Math.floor(ghost.x / CELL_SIZE);
                const ghostCellY = Math.floor(ghost.y / CELL_SIZE);
                
                const awayDirections = validDirections.filter(dir => {
                    const nextX = ghostCellX + dir.dx;
                    const nextY = ghostCellY + dir.dy;
                    const currentDistance = Math.abs(pacmanCellX - ghostCellX) + Math.abs(pacmanCellY - ghostCellY);
                    const nextDistance = Math.abs(pacmanCellX - nextX) + Math.abs(pacmanCellY - nextY);
                    return nextDistance > currentDistance;
                });
                
                ghost.direction = awayDirections.length > 0 ? 
                    awayDirections[Math.floor(Math.random() * awayDirections.length)] :
                    validDirections[Math.floor(Math.random() * validDirections.length)];
            } else {
                // Chase Pac-Man more aggressively
                if (Math.random() < 0.7) {
                    const pacmanCellX = Math.floor(pacman.x / CELL_SIZE);
                    const pacmanCellY = Math.floor(pacman.y / CELL_SIZE);
                    const ghostCellX = Math.floor(ghost.x / CELL_SIZE);
                    const ghostCellY = Math.floor(ghost.y / CELL_SIZE);
                    
                    const chaseDirections = validDirections.filter(dir => {
                        const nextX = ghostCellX + dir.dx;
                        const nextY = ghostCellY + dir.dy;
                        const currentDistance = Math.abs(pacmanCellX - ghostCellX) + Math.abs(pacmanCellY - ghostCellY);
                        const nextDistance = Math.abs(pacmanCellX - nextX) + Math.abs(pacmanCellY - nextY);
                        return nextDistance < currentDistance;
                    });
                    
                    ghost.direction = chaseDirections.length > 0 ? 
                        chaseDirections[Math.floor(Math.random() * chaseDirections.length)] :
                        validDirections[Math.floor(Math.random() * validDirections.length)];
                } else {
                    ghost.direction = validDirections[Math.floor(Math.random() * validDirections.length)];
                }
            }
        }
    }

    // Move ghost with consistent speed
    const speed = ghost.vulnerable ? 1.2 : 1.8; // Increased ghost speed to match faster Pac-Man
    ghost.x += ghost.direction.dx * speed;
    ghost.y += ghost.direction.dy * speed;

    // Tunnel effect
    if (ghost.x < -CELL_SIZE/2) ghost.x = (MAZE_WIDTH - 0.5) * CELL_SIZE;
    if (ghost.x >= (MAZE_WIDTH - 0.5) * CELL_SIZE) ghost.x = -CELL_SIZE/2;
}

/** True if ghost can proceed in proposed direction without hitting a wall next step. */
function canMove(ghost, direction) {
    const nextX = ghost.x + direction.dx * CELL_SIZE * 0.6;
    const nextY = ghost.y + direction.dy * CELL_SIZE * 0.6;
    const cellX = Math.floor((nextX + CELL_SIZE/2) / CELL_SIZE);
    const cellY = Math.floor((nextY + CELL_SIZE/2) / CELL_SIZE);
    return isValidMove(cellX, cellY);
}

/** Repositions ghost inside house row based on index. */
function resetGhostPosition(ghost, index) {
    ghost.x = (8 + index) * CELL_SIZE;
    ghost.y = 9 * CELL_SIZE;
    ghost.direction = { dx: 0, dy: -1 };
}

/** Renders maze, entities and HUD. */
function drawPacman(canvas, ctx) {
    if (!window.pacmanState) return;
    const { pacman, ghosts, maze, lives, powerPelletTime } = window.pacmanState;
    
    // Set canvas size to match maze
    canvas.width = MAZE_WIDTH * CELL_SIZE;
    canvas.height = MAZE_HEIGHT * CELL_SIZE + 40; // extra space for UI
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Maze & pellets
    for (let y = 0; y < MAZE_HEIGHT; y++) {
        for (let x = 0; x < MAZE_WIDTH; x++) {
            const cell = maze[y][x];
            const pixelX = x * CELL_SIZE;
            const pixelY = y * CELL_SIZE;
            
            if (cell === 1) { // wall
                ctx.fillStyle = '#0000FF';
                ctx.fillRect(pixelX + 1, pixelY + 1, CELL_SIZE - 2, CELL_SIZE - 2);
            } else if (cell === 0) { // pellet
                ctx.fillStyle = '#FFFF00';
                ctx.beginPath();
                ctx.arc(pixelX + CELL_SIZE/2, pixelY + CELL_SIZE/2, 2, 0, Math.PI * 2);
                ctx.fill();
            } else if (cell === 2) { // power pellet
                if (Math.floor(Date.now() / 200) % 2) {
                    ctx.fillStyle = '#FFFF00';
                    ctx.beginPath();
                    ctx.arc(pixelX + CELL_SIZE/2, pixelY + CELL_SIZE/2, 6, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }
    
    // Pac-Man (directional mouth animation)
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    
    const centerX = pacman.x + CELL_SIZE/2;
    const centerY = pacman.y + CELL_SIZE/2;
    const radius = CELL_SIZE/2 - 1;
    
    // Animate mouth only while moving
    if (pacman.direction.dx !== 0 || pacman.direction.dy !== 0) {
        // Create smooth mouth animation (opens and closes)
        const mouthCycle = (Date.now() / 120) % (Math.PI * 2);
        const mouthOpenness = Math.abs(Math.sin(mouthCycle)) * 0.7 + 0.1; // 0.1 to 0.8
        
        let baseAngle = 0;
        
        // Set mouth direction based on movement
        if (pacman.direction.dx > 0) { // moving right
            baseAngle = 0;
        } else if (pacman.direction.dx < 0) { // moving left
            baseAngle = Math.PI;
        } else if (pacman.direction.dy < 0) { // moving up
            baseAngle = Math.PI * 1.5;
        } else if (pacman.direction.dy > 0) { // moving down
            baseAngle = Math.PI * 0.5;
        }
        
        const mouthAngle = mouthOpenness * 0.8; // Max mouth angle
        const startAngle = baseAngle - mouthAngle/2;
        const endAngle = baseAngle + mouthAngle/2;
        
        // Draw Pac-Man with mouth
        ctx.arc(centerX, centerY, radius, endAngle, startAngle);
        ctx.lineTo(centerX, centerY);
    } else {
        // Draw closed circle when not moving
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    }
    
    ctx.fill();
    
    // Outline for clarity
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Ghosts (updated simple style)
    ghosts.forEach((ghost, index) => {
        const colors = ['#FF0000', '#FFB8FF', '#00FFFF', '#FFB852'];
        const bodyColor = ghost.vulnerable ? 
            (powerPelletTime > 60 || Math.floor(Date.now() / 200) % 2 ? '#0000FF' : '#FFFFFF') : 
            colors[index];
        const gx = ghost.x; // top-left origin
        const gy = ghost.y;
        const w = CELL_SIZE; // full cell width
        const h = CELL_SIZE; // full cell height
        const radius = w * 0.5 * 0.9; // slightly smaller arc
        const centerX = gx + w / 2;
        const arcTop = gy + h * 0.48; // where arc meets body

        // Body: semi-circle top + rectangle bottom (no waves)
        ctx.beginPath();
        ctx.fillStyle = bodyColor;
        ctx.arc(centerX, gy + radius, radius, Math.PI, 0, false);
        ctx.rect(gx + (w/2 - radius), gy + radius, radius * 2, h - radius);
        ctx.fill();

        // Eyes (always drawn, but change pupil color when vulnerable)
        const eyeRadius = w * 0.12;
        const eyeOffsetX = w * 0.18;
        const eyeOffsetY = h * 0.28;
        const pupilRadius = eyeRadius * 0.55;
        const pupilOffset = ghost.vulnerable ? 0 : 2; // direction hint could be added later

        // Eye whites
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(centerX - eyeOffsetX, gy + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
        ctx.arc(centerX + eyeOffsetX, gy + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
        ctx.fill();

        // Pupils
        ctx.fillStyle = ghost.vulnerable ? '#000088' : '#000000';
        ctx.beginPath();
        ctx.arc(centerX - eyeOffsetX + pupilOffset * (ghost.direction?.dx || 0), gy + eyeOffsetY + pupilOffset * (ghost.direction?.dy || 0), pupilRadius, 0, Math.PI * 2);
        ctx.arc(centerX + eyeOffsetX + pupilOffset * (ghost.direction?.dx || 0), gy + eyeOffsetY + pupilOffset * (ghost.direction?.dy || 0), pupilRadius, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // HUD
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillText(`Lives: ${lives}`, 10, canvas.height - 25);
    ctx.fillText(`Score: ${window.pacmanState.score}`, 120, canvas.height - 25);
    
    // Pellets remaining indicator
    ctx.fillText(`Pellets Left: ${window.pacmanState.pelletsLeft}`, 250, canvas.height - 25);
    
    if (powerPelletTime > 0) {
        ctx.fillStyle = '#00FF00';
        ctx.fillText(`POWER: ${Math.ceil(powerPelletTime / 60)}s`, 10, canvas.height - 8);
    }
}

/** Resets Pac-Man & ghost positions after life lost, clearing vulnerability. */
function resetPositions() {
    const { pacman, ghosts } = window.pacmanState;
    
    // Reset Pac-Man to perfect center of cell
    pacman.x = 9 * CELL_SIZE; // Exactly at center of cell 9
    pacman.y = 15 * CELL_SIZE; // Exactly at center of cell 15
    pacman.direction = { dx: 0, dy: 0 };
    pacman.nextDirection = null;
    
    // Reset ghosts to perfect centers
    ghosts.forEach((ghost, index) => {
        resetGhostPosition(ghost, index);
        ghost.vulnerable = false;
        ghost.moveCounter = 0;
    });
}

/** Initializes full Pac-Man game state (single level). */
export function resetPacman(canvas, ctx, updateScore) {
    // Create a copy of the maze for game state
    const maze = MAZE.map(row => [...row]);
    
    // Count pellets for win condition
    let pelletsLeft = 0;
    for (let y = 0; y < MAZE_HEIGHT; y++) {
        for (let x = 0; x < MAZE_WIDTH; x++) {
            if (maze[y][x] === 0 || maze[y][x] === 2) {
                pelletsLeft++;
            }
        }
    }
    
    window.pacmanState = {
        pacman: {
            x: 9 * CELL_SIZE,
            y: 15 * CELL_SIZE,
            direction: { dx: 0, dy: 0 },
            nextDirection: null
        },
        ghosts: [
            { x: 8 * CELL_SIZE, y: 9 * CELL_SIZE, direction: { dx: 0, dy: -1 }, vulnerable: false, moveCounter: 0 },
            { x: 9 * CELL_SIZE, y: 9 * CELL_SIZE, direction: { dx: 1, dy: 0 }, vulnerable: false, moveCounter: 0 },
            { x: 10 * CELL_SIZE, y: 9 * CELL_SIZE, direction: { dx: 0, dy: 1 }, vulnerable: false, moveCounter: 0 },
            { x: 11 * CELL_SIZE, y: 9 * CELL_SIZE, direction: { dx: -1, dy: 0 }, vulnerable: false, moveCounter: 0 }
        ],
        maze,
        score: 0,
        lives: 3,
        powerPelletTime: 0,
        pelletsLeft,
        gameStarted: false
    };
    
    updateScore(0);
    drawPacman(canvas, ctx);
}

/** Keyboard handler: queues next direction (Arrow or WASD). */
export function handlePacmanInput(e, type) {
    if (type !== 'down' || !window.pacmanState) return;
    
    let { pacman } = window.pacmanState;
    
    // Mark game as started on first input
    if (!window.pacmanState.gameStarted) {
        window.pacmanState.gameStarted = true;
    }
    
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            pacman.nextDirection = { dx: 0, dy: -1 };
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            pacman.nextDirection = { dx: 0, dy: 1 };
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            pacman.nextDirection = { dx: -1, dy: 0 };
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            pacman.nextDirection = { dx: 1, dy: 0 };
            break;
    }
}
