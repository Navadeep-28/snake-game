// Get canvas and context
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Game variables
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameOver = false;
let gameStarted = false;
let animationFrameId;

// Grid settings
let gridSize = 20; // This will be adjusted based on canvas size
const tileCount = 25; // Fixed number of tiles regardless of canvas size

// Snake initial position and properties
let snake = [
    { x: 10, y: 10 } // Head of the snake
];
let velocityX = 0;
let velocityY = 0;
let snakeSpeed = 7; // Frames per second
let frameCount = 0;

// Food initial position
let food = generateFood();

// Colors
const snakeColor = '#4CAF50';
const snakeHeadColor = '#388E3C';
const foodColor = '#FF5722';
const gridColor = '#2C3A47';

// DOM elements
const scoreElement = document.querySelector('.score');
const highScoreElement = document.querySelector('.high-score');
const restartButton = document.getElementById('restart-button');
const upButton = document.getElementById('up-button');
const downButton = document.getElementById('down-button');
const leftButton = document.getElementById('left-button');
const rightButton = document.getElementById('right-button');

// Event listeners
window.addEventListener('keydown', changeDirection);
restartButton.addEventListener('click', resetGame);

// Touch controls event listeners
upButton.addEventListener('click', () => changeDirectionTouch('up'));
downButton.addEventListener('click', () => changeDirectionTouch('down'));
leftButton.addEventListener('click', () => changeDirectionTouch('left'));
rightButton.addEventListener('click', () => changeDirectionTouch('right'));

// Swipe detection for mobile
let touchStartX = 0;
let touchStartY = 0;
let touchEndX = 0;
let touchEndY = 0;

canvas.addEventListener('touchstart', function(e) {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
    e.preventDefault();
}, { passive: false });

canvas.addEventListener('touchend', function(e) {
    touchEndX = e.changedTouches[0].screenX;
    touchEndY = e.changedTouches[0].screenY;
    handleSwipe();
    e.preventDefault();
}, { passive: false });

function handleSwipe() {
    const swipeThreshold = 30; // Minimum distance for a swipe
    const deltaX = touchEndX - touchStartX;
    const deltaY = touchEndY - touchStartY;
    
    // Determine if the swipe is horizontal or vertical
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal swipe
        if (Math.abs(deltaX) > swipeThreshold) {
            if (deltaX > 0) {
                changeDirectionTouch('right');
            } else {
                changeDirectionTouch('left');
            }
        }
    } else {
        // Vertical swipe
        if (Math.abs(deltaY) > swipeThreshold) {
            if (deltaY > 0) {
                changeDirectionTouch('down');
            } else {
                changeDirectionTouch('up');
            }
        }
    }
}

// Initialize game
initGame();

function initGame() {
    // Make canvas responsive
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    updateScoreDisplay();
    gameLoop();
}

function resizeCanvas() {
    const container = document.querySelector('.play-board');
    const containerWidth = container.clientWidth;
    
    // Set canvas dimensions to match container
    canvas.width = containerWidth;
    canvas.height = containerWidth;
    
    // Adjust grid size based on canvas size
    const newGridSize = canvas.width / tileCount;
    
    // Only update if there's a significant change
    if (Math.abs(newGridSize - gridSize) > 0.5) {
        // Redraw everything with new dimensions
        ctx.fillStyle = gridColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawGrid();
        drawSnake();
        drawFood();
    }
}

function gameLoop() {
    if (gameOver) {
        drawGameOver();
        return;
    }

    animationFrameId = requestAnimationFrame(gameLoop);
    
    // Control game speed
    frameCount++;
    if (frameCount < 60 / snakeSpeed) return;
    frameCount = 0;
    
    // Clear canvas
    ctx.fillStyle = gridColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    drawGrid();
    
    // Update snake position
    if (velocityX !== 0 || velocityY !== 0) {
        gameStarted = true;
        moveSnake();
    }
    
    // Check collisions
    if (checkCollision()) {
        gameOver = true;
        return;
    }
    
    // Check food collision
    checkFoodCollision();
    
    // Draw food
    drawFood();
    
    // Draw snake
    drawSnake();
}

function drawGrid() {
    ctx.strokeStyle = '#2C3A47';
    ctx.lineWidth = 0.5;
    
    for (let i = 0; i < tileCount; i++) {
        // Draw vertical lines
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        
        // Draw horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }
}

function drawSnake() {
    // Draw snake body
    for (let i = 0; i < snake.length; i++) {
        // Use different color for head
        ctx.fillStyle = i === 0 ? snakeHeadColor : snakeColor;
        
        // Draw rounded rectangle for snake parts
        const x = snake[i].x * gridSize;
        const y = snake[i].y * gridSize;
        
        ctx.beginPath();
        ctx.roundRect(x, y, gridSize, gridSize, 5);
        ctx.fill();
        
        // Add eyes to the head
        if (i === 0) {
            // Determine eye positions based on direction
            const eyeSize = 3;
            let eyeX1, eyeY1, eyeX2, eyeY2;
            
            if (velocityX === 1) { // Moving right
                eyeX1 = x + gridSize - 6;
                eyeY1 = y + 5;
                eyeX2 = x + gridSize - 6;
                eyeY2 = y + gridSize - 5;
            } else if (velocityX === -1) { // Moving left
                eyeX1 = x + 6;
                eyeY1 = y + 5;
                eyeX2 = x + 6;
                eyeY2 = y + gridSize - 5;
            } else if (velocityY === 1) { // Moving down
                eyeX1 = x + 5;
                eyeY1 = y + gridSize - 6;
                eyeX2 = x + gridSize - 5;
                eyeY2 = y + gridSize - 6;
            } else { // Moving up or default
                eyeX1 = x + 5;
                eyeY1 = y + 6;
                eyeX2 = x + gridSize - 5;
                eyeY2 = y + 6;
            }
            
            // Draw eyes
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(eyeX1, eyeY1, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(eyeX2, eyeY2, eyeSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawFood() {
    ctx.fillStyle = foodColor;
    const x = food.x * gridSize;
    const y = food.y * gridSize;
    
    // Draw apple-like shape
    ctx.beginPath();
    ctx.arc(x + gridSize/2, y + gridSize/2, gridSize/2 - 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw stem
    ctx.fillStyle = '#795548';
    ctx.fillRect(x + gridSize/2 - 1, y + 2, 2, 4);
}

function moveSnake() {
    // Create new head based on velocity
    const head = { 
        x: snake[0].x + velocityX, 
        y: snake[0].y + velocityY 
    };
    
    // Add new head to beginning of snake array
    snake.unshift(head);
    
    // Remove tail unless food was eaten
    if (head.x === food.x && head.y === food.y) {
        // Food eaten, don't remove tail
        score++;
        updateScoreDisplay();
        food = generateFood();
        
        // Increase speed slightly with each food eaten
        if (snakeSpeed < 15) {
            snakeSpeed += 0.2;
        }
    } else {
        // No food eaten, remove tail
        snake.pop();
    }
}

function generateFood() {
    let newFood;
    let foodOnSnake;
    
    // Keep generating until food is not on snake
    do {
        foodOnSnake = false;
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        
        // Check if food is on snake
        for (let i = 0; i < snake.length; i++) {
            if (snake[i].x === newFood.x && snake[i].y === newFood.y) {
                foodOnSnake = true;
                break;
            }
        }
    } while (foodOnSnake);
    
    return newFood;
}

function checkCollision() {
    const head = snake[0];
    
    // Check wall collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        return true;
    }
    
    // Check self collision (start from 4th segment since it's impossible to collide with the first 3)
    for (let i = 4; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    
    return false;
}

function checkFoodCollision() {
    const head = snake[0];
    if (head.x === food.x && head.y === food.y) {
        // Food eaten, generate new food
        food = generateFood();
        return true;
    }
    return false;
}

function changeDirection(event) {
    // Prevent reverse direction
    if (!gameStarted) {
        // Start game with any arrow key
        switch(event.key) {
            case 'ArrowUp':
                velocityX = 0;
                velocityY = -1;
                break;
            case 'ArrowDown':
                velocityX = 0;
                velocityY = 1;
                break;
            case 'ArrowLeft':
                velocityX = -1;
                velocityY = 0;
                break;
            case 'ArrowRight':
                velocityX = 1;
                velocityY = 0;
                break;
        }
        return;
    }
    
    // Prevent reverse direction (can't go opposite direction)
    switch(event.key) {
        case 'ArrowUp':
            if (velocityY !== 1) { // Not going down
                velocityX = 0;
                velocityY = -1;
            }
            break;
        case 'ArrowDown':
            if (velocityY !== -1) { // Not going up
                velocityX = 0;
                velocityY = 1;
            }
            break;
        case 'ArrowLeft':
            if (velocityX !== 1) { // Not going right
                velocityX = -1;
                velocityY = 0;
            }
            break;
        case 'ArrowRight':
            if (velocityX !== -1) { // Not going left
                velocityX = 1;
                velocityY = 0;
            }
            break;
    }
}

function changeDirectionTouch(direction) {
    // Start game with any direction if not started
    if (!gameStarted) {
        switch(direction) {
            case 'up':
                velocityX = 0;
                velocityY = -1;
                break;
            case 'down':
                velocityX = 0;
                velocityY = 1;
                break;
            case 'left':
                velocityX = -1;
                velocityY = 0;
                break;
            case 'right':
                velocityX = 1;
                velocityY = 0;
                break;
        }
        return;
    }
    
    // Prevent reverse direction (can't go opposite direction)
    switch(direction) {
        case 'up':
            if (velocityY !== 1) { // Not going down
                velocityX = 0;
                velocityY = -1;
            }
            break;
        case 'down':
            if (velocityY !== -1) { // Not going up
                velocityX = 0;
                velocityY = 1;
            }
            break;
        case 'left':
            if (velocityX !== 1) { // Not going right
                velocityX = -1;
                velocityY = 0;
            }
            break;
        case 'right':
            if (velocityX !== -1) { // Not going left
                velocityX = 1;
                velocityY = 0;
            }
            break;
    }
}

function updateScoreDisplay() {
    scoreElement.textContent = `Score: ${score}`;
    
    // Update high score if needed
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
    }
    
    highScoreElement.textContent = `High Score: ${highScore}`;
}

function drawGameOver() {
    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Game over text
    ctx.fillStyle = 'white';
    ctx.font = '36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 20);
    
    // Score text
    ctx.font = '24px Arial';
    ctx.fillText(`Score: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
    
    // Instruction text
    ctx.font = '18px Arial';
    ctx.fillText('Press the Restart button to play again', canvas.width / 2, canvas.height / 2 + 60);
}

function resetGame() {
    // Reset game variables
    snake = [{ x: 10, y: 10 }];
    velocityX = 0;
    velocityY = 0;
    snakeSpeed = 7;
    frameCount = 0;
    score = 0;
    gameOver = false;
    gameStarted = false;
    food = generateFood();
    
    // Update score display
    updateScoreDisplay();
    
    // Cancel previous animation frame if exists
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    
    // Start game loop
    gameLoop();
}