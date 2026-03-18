// script.js

const canvas = document.getElementById("tetris");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const aliveTimerEl = document.getElementById("alive-timer");
const aliveBtn = document.querySelector(".preview-box");

const colors = [
  null,
  "#00ff00",
  "#00cc00",
  "#009900",
  "#00ff66",
  "#33ff33",
  "#66ff66",
  "#009933",
];

function createMatrix(w, h) {
  const matrix = [];
  while (h--) matrix.push(new Array(w).fill(0));
  return matrix;
}

function createPiece(type) {
  switch (type) {
    case "T":
      return [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0],
      ];
    case "O":
      return [
        [2, 2],
        [2, 2],
      ];
    case "L":
      return [
        [0, 3, 0],
        [0, 3, 0],
        [0, 3, 3],
      ];
    case "J":
      return [
        [0, 4, 0],
        [0, 4, 0],
        [4, 4, 0],
      ];
    case "I":
      return [
        [0, 5, 0, 0],
        [0, 5, 0, 0],
        [0, 5, 0, 0],
        [0, 5, 0, 0],
      ];
    case "S":
      return [
        [0, 6, 6],
        [6, 6, 0],
        [0, 0, 0],
      ];
    case "Z":
      return [
        [7, 7, 0],
        [0, 7, 7],
        [0, 0, 0],
      ];
  }
}

function drawMatrix(matrix, offset) {
  ctx.save();
  ctx.scale(20, 20); // escalamos solo piezas
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        ctx.fillStyle = colors[value];
        ctx.fillRect(x + offset.x, y + offset.y, 1, 1);
      }
    });
  });
  ctx.restore();
}

function merge(arena, player) {
  player.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        arena[y + player.pos.y][x + player.pos.x] = value;
      }
    });
  });
}

function collide(arena, player) {
  const [m, o] = [player.matrix, player.pos];
  for (let y = 0; y < m.length; ++y) {
    for (let x = 0; x < m[y].length; ++x) {
      if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
        return true;
      }
    }
  }
  return false;
}

function rotate(matrix) {
  return matrix[0].map((_, i) => matrix.map((row) => row[i]).reverse());
}

let gameOver = false;
let dropInterval = 1000;
let dropCounter = 0;
let lastTime = 0;

function randomInterval() {
  return Math.random() * (420000 - 3000) + 3000;
}

let waitingForNextPiece = false;

// Alive button
let lastAliveClick = Date.now();
const ALIVE_LIMIT = 30000;

if (aliveBtn) {
  aliveBtn.addEventListener("click", () => {
    lastAliveClick = Date.now();
    updateAliveTimer();
    aliveBtn.style.background = "#39ff14";
    setTimeout(() => {
      aliveBtn.style.background = "#c8facc";
    }, 200);
  });
}

function updateAliveTimer() {
  const elapsed = Date.now() - lastAliveClick;
  const remaining = Math.max(0, ALIVE_LIMIT - elapsed);
  const seconds = Math.ceil(remaining / 1000);
  aliveTimerEl.innerText = seconds + " SECONDS...";
  aliveTimerEl.style.color =
    seconds <= 5 ? "red" : seconds <= 10 ? "yellow" : "#c8facc";
  if (remaining <= 0) gameOver = true;
}

function playerReset() {
  const pieces = "TJLOSZI";
  player.matrix = createPiece(
    pieces[Math.floor(Math.random() * pieces.length)],
  );
  player.pos.y = 0;
  player.pos.x =
    Math.floor(arena[0].length / 2) - Math.floor(player.matrix[0].length / 2);
  if (collide(arena, player)) gameOver = true;
}

function spawnNextPieceWithDelay() {
  waitingForNextPiece = true;
  const delay = randomInterval();
  setTimeout(() => {
    playerReset();
    waitingForNextPiece = false;
  }, delay);
}

function playerDrop() {
  if (gameOver || waitingForNextPiece) return;
  player.pos.y++;
  if (collide(arena, player)) {
    player.pos.y--;
    merge(arena, player);
    arenaSweep();
    updateScore();
    spawnNextPieceWithDelay();
  }
  dropCounter = 0;
}

function playerMove(dir) {
  if (gameOver || waitingForNextPiece) return;
  player.pos.x += dir;
  if (collide(arena, player)) player.pos.x -= dir;
}

function playerRotate() {
  if (gameOver || waitingForNextPiece) return;

  const posXBefore = player.pos.x;
  const matrixBefore = player.matrix;

  player.matrix = rotate(player.matrix);

  // Wall kick simple: mover a la izquierda o derecha si está fuera
  let offset = 0;
  let canMove = true;
  while (collide(arena, player)) {
    offset++;
    // intentar mover a la derecha
    player.pos.x += offset;
    if (!collide(arena, player)) break;

    // intentar mover a la izquierda
    player.pos.x = posXBefore - offset;
    if (!collide(arena, player)) break;

    // si no cabe ni izquierda ni derecha, cancelar rotación
    if (offset > player.matrix[0].length) {
      player.matrix = matrixBefore;
      player.pos.x = posXBefore;
      canMove = false;
      break;
    }
  }
}

function arenaSweep() {
  for (let y = arena.length - 1; y >= 0; --y) {
    let full = true;
    for (let x = 0; x < arena[y].length; ++x) {
      if (arena[y][x] === 0) {
        full = false;
        break;
      }
    }
    if (full) {
      const row = arena.splice(y, 1)[0].fill(0);
      arena.unshift(row);
      y++;
      player.score += 50;
    }
  }
}

function updateScore() {
  scoreEl.innerText = player.score;
  if (player.score >= 500) gameOver = true;
}

// Draw canvas
function draw() {
  // Fondo
  ctx.fillStyle = "#001a00";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Dibujar arena y pieza
  drawMatrix(arena, { x: 0, y: 0 });
  if (player.matrix) drawMatrix(player.matrix, player.pos);

  // Game over
  if (gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#00ff66";
    ctx.font = `${canvas.width / 20}px Silkscreen`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#00ff66";
    ctx.shadowBlur = 15;
    ctx.fillText(
      "Oh No! Your algae is dead!!",
      canvas.width / 2,
      canvas.height / 2,
    );
  }
}

function update(time = 0) {
  const deltaTime = time - lastTime;
  lastTime = time;
  if (!gameOver && !waitingForNextPiece) {
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) playerDrop();
  }
  if (!gameOver) updateAliveTimer();
  draw();
  requestAnimationFrame(update);
}

// Teclado
document.addEventListener("keydown", (e) => {
  switch (e.key) {
    case "ArrowLeft":
      playerMove(-1);
      break;
    case "ArrowRight":
      playerMove(1);
      break;
    case "ArrowDown":
      playerDrop();
      break;
    case "ArrowUp":
      playerRotate();
      break;
  }
});

// Arena y jugador
const arena = createMatrix(12, 20);
const player = { pos: { x: 0, y: 0 }, matrix: null, score: 0 };

// Cargar fuente Silkscreen y empezar juego
document.fonts.load('20px "Silkscreen"').then(() => {
  playerReset();
  updateScore();
  update();
});
