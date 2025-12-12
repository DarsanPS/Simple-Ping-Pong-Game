// Simple Pong game

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const playerScoreEl = document.getElementById('playerScore');
const aiScoreEl = document.getElementById('aiScore');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

// Game objects
const paddle = {
  width: 12,
  height: 110,
  x: 20,
  y: (HEIGHT - 110) / 2,
  speed: 6,
  dy: 0
};

const ai = {
  width: 12,
  height: 110,
  x: WIDTH - 20 - 12,
  y: (HEIGHT - 110) / 2,
  speed: 5
};

const ball = {
  r: 8,
  x: WIDTH / 2,
  y: HEIGHT / 2,
  speed: 6,
  dx: 0,
  dy: 0
};

let playerScore = 0;
let aiScore = 0;
let running = true;
let lastTime = 0;
let keyState = { ArrowUp: false, ArrowDown: false };

// Initialize ball with random direction
function startBall(towardsRight = true) {
  ball.x = WIDTH / 2;
  ball.y = HEIGHT / 2;
  const angle = (Math.random() * Math.PI / 3) - (Math.PI / 6); // -30deg .. 30deg
  const dir = towardsRight ? 1 : -1;
  ball.dx = Math.cos(angle) * ball.speed * dir;
  ball.dy = Math.sin(angle) * ball.speed;
}

// Utility: clamp
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

// Mouse control
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const y = e.clientY - rect.top;
  // center paddle on mouse y
  paddle.y = clamp(y - paddle.height / 2, 0, HEIGHT - paddle.height);
});

// Keyboard control
window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
    keyState[e.code] = true;
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
    keyState[e.code] = false;
    e.preventDefault();
  }
});

// Pause/resume on click
canvas.addEventListener('click', () => {
  running = !running;
  if (running) {
    // resume loop
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }
});

// Collision detection: circle vs rect (approx)
// returns true if ball collides with rect
function circleRectCollision(cx, cy, r, rx, ry, rw, rh) {
  // find closest point on rect to circle center
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx * dx + dy * dy) <= (r * r);
}

function update(delta) {
  // Keyboard moves (if keys pressed)
  if (keyState.ArrowUp) {
    paddle.y -= paddle.speed;
  }
  if (keyState.ArrowDown) {
    paddle.y += paddle.speed;
  }
  paddle.y = clamp(paddle.y, 0, HEIGHT - paddle.height);

  // Simple AI: move toward the ball with limited speed
  const aiCenter = ai.y + ai.height / 2;
  const diff = ball.y - aiCenter;
  const aiMove = clamp(diff * 0.12, -ai.speed, ai.speed);
  ai.y += aiMove;
  ai.y = clamp(ai.y, 0, HEIGHT - ai.height);

  // Move ball
  ball.x += ball.dx;
  ball.y += ball.dy;

  // Top/bottom wall collision
  if (ball.y - ball.r <= 0) {
    ball.y = ball.r;
    ball.dy = -ball.dy;
  } else if (ball.y + ball.r >= HEIGHT) {
    ball.y = HEIGHT - ball.r;
    ball.dy = -ball.dy;
  }

  // Left paddle collision
  if (ball.dx < 0 && circleRectCollision(ball.x, ball.y, ball.r, paddle.x, paddle.y, paddle.width, paddle.height)) {
    // reflect
    ball.x = paddle.x + paddle.width + ball.r; // prevent sticking
    ball.dx = -ball.dx;
    // add spin based on where it hit the paddle
    const hitPos = (ball.y - (paddle.y + paddle.height / 2)) / (paddle.height / 2);
    ball.dy = ball.speed * hitPos;
    // slightly increase speed (capped)
    const speed = Math.min(14, Math.hypot(ball.dx, ball.dy) * 1.02);
    const signX = ball.dx > 0 ? 1 : -1;
    const signY = ball.dy >= 0 ? 1 : -1;
    const angle = Math.atan2(Math.abs(ball.dy), Math.abs(ball.dx));
    ball.dx = signX * Math.cos(angle) * speed;
    ball.dy = signY * Math.sin(angle) * speed;
  }

  // Right paddle collision
  if (ball.dx > 0 && circleRectCollision(ball.x, ball.y, ball.r, ai.x, ai.y, ai.width, ai.height)) {
    ball.x = ai.x - ball.r; // prevent sticking
    ball.dx = -ball.dx;
    const hitPos = (ball.y - (ai.y + ai.height / 2)) / (ai.height / 2);
    ball.dy = ball.speed * hitPos;
    const speed = Math.min(14, Math.hypot(ball.dx, ball.dy) * 1.02);
    const signX = ball.dx > 0 ? 1 : -1;
    const signY = ball.dy >= 0 ? 1 : -1;
    const angle = Math.atan2(Math.abs(ball.dy), Math.abs(ball.dx));
    ball.dx = signX * Math.cos(angle) * speed;
    ball.dy = signY * Math.sin(angle) * speed;
  }

  // Scoring
  if (ball.x + ball.r < 0) {
    // AI scores
    aiScore++;
    aiScoreEl.textContent = aiScore;
    startBall(true); // ball goes to right
  } else if (ball.x - ball.r > WIDTH) {
    // Player scores
    playerScore++;
    playerScoreEl.textContent = playerScore;
    startBall(false); // ball goes to left
  }
}

function drawNet() {
  const dashH = 12;
  const gap = 8;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  const centerX = WIDTH / 2;
  for (let y = 10; y < HEIGHT; y += dashH + gap) {
    ctx.fillRect(centerX - 1, y, 2, dashH);
  }
  ctx.restore();
}

function draw() {
  // clear
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // background subtle
  // paddles
  ctx.fillStyle = '#ffffff';
  // left paddle with accent
  ctx.fillStyle = 'rgba(0,212,255,0.95)';
  roundRect(ctx, paddle.x, paddle.y, paddle.width, paddle.height, 6);

  // right paddle
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(ctx, ai.x, ai.y, ai.width, ai.height, 6);

  // net
  drawNet();

  // ball
  ctx.beginPath();
  ctx.fillStyle = '#ffffff';
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
}

// helper: rounded rect
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = timestamp - lastTime;
  lastTime = timestamp;

  if (running) {
    update(delta);
    draw();
    requestAnimationFrame(loop);
  }
}

// initialize
startBall(Math.random() < 0.5);
playerScoreEl.textContent = playerScore;
aiScoreEl.textContent = aiScore;

requestAnimationFrame(loop);