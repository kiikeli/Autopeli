console.log('game.js loaded');

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Debug: Varmista, että canvas alustuu
if (!canvas || !ctx) {
  console.error('gameCanvas or ctx not initialized');
} else {
  console.log('Canvas size:', canvas.width, canvas.height);
}

const TILES = {
  ASPHALT: 0,
  GRASS: 1,
  ICE: 2,
  WALL: 3,
  WATER: 4,
  SAND: 5
};

// map-muuttuja on määritelty track.js:ssä
const tileSize = 16;

// Pinnan ominaisuudet
const surfaceProperties = {
  [TILES.ASPHALT]: { friction: 0.98, speed: 1.0, accelFactor: 1.0, turnFriction: 1.0, inertia: 0.9 },
  [TILES.GRASS]: { friction: 0.95, speed: 0.7, accelFactor: 0.7, turnFriction: 0.8, inertia: 0.85 },
  [TILES.ICE]: { friction: 0.99, speed: 1.0, accelFactor: 0.3, turnFriction: 0.4, inertia: 0.98 },
  [TILES.WALL]: { friction: 0, speed: 0, accelFactor: 0, turnFriction: 0, inertia: 0 },
  [TILES.WATER]: { friction: 0.9, speed: 0.5, accelFactor: 0.5, turnFriction: 0.6, inertia: 0.9 },
  [TILES.SAND]: { friction: 0.98, speed: 1.0, accelFactor: 0.8, turnFriction: 0.7, inertia: 0.92 }
};

// Autot eri nopeuksilla ja väreillä
const cars = {
  red: {
    x: 50,
    y: 50,
    speed: 0,
    angle: 0,
    velocityAngle: 0,
    acceleration: 0.02,
    turnSpeed: 0.02,
    friction: 0.98,
    maxSpeed: 1.5, // Normaali nopeus
    color: 'red'
  },
  yellow: {
    x: 50,
    y: 50,
    speed: 0,
    angle: 0,
    velocityAngle: 0,
    acceleration: 0.03, // Nopeampi kiihtyvyys
    turnSpeed: 0.025, // Nopeampi kääntyminen
    friction: 0.98,
    maxSpeed: 2.5, // Erittäin nopea
    color: 'yellow'
  },
  green: {
    x: 50,
    y: 50,
    speed: 0,
    angle: 0,
    velocityAngle: 0,
    acceleration: 0.015, // Hitaampi kiihtyvyys
    turnSpeed: 0.015, // Hitaampi kääntyminen
    friction: 0.98,
    maxSpeed: 1.0, // Hidas
    color: 'green'
  }
};

// Aktiivinen auto
let car = cars.red;

// Ohjaus
const keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  Digit1: false,
  Digit2: false,
  Digit3: false,
  KeyR: false // Lisätty R-näppäin
};

// Viimeisin radanvaihtoaika estämään toistuvat vaihdot
let lastTrackSwitch = 0;
const trackSwitchCooldown = 500;

document.addEventListener('keydown', (e) => {
  console.log('Key pressed:', e.code, e.key);
  if (e.code === 'ArrowUp') keys.ArrowUp = true;
  if (e.code === 'ArrowDown') keys.ArrowDown = true;
  if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
  if (e.code === 'ArrowRight') keys.ArrowRight = true;
  if (e.code === 'Digit1') keys.Digit1 = true;
  if (e.code === 'Digit2') keys.Digit2 = true;
  if (e.code === 'Digit3') keys.Digit3 = true;
  if (e.code === 'KeyR') keys.KeyR = true; // Lisätty R-näppäin
});

document.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp') keys.ArrowUp = false;
  if (e.code === 'ArrowDown') keys.ArrowDown = false;
  if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
  if (e.code === 'ArrowRight') keys.ArrowRight = false;
  if (e.code === 'Digit1') keys.Digit1 = false;
  if (e.code === 'Digit2') keys.Digit2 = false;
  if (e.code === 'Digit3') keys.Digit3 = false;
  if (e.code === 'KeyR') keys.KeyR = false; // Lisätty R-näppäin
});

// Vaihda auto
function switchCar(color) {
  if (cars[color]) {
    car = cars[color];
    car.x = 50;
    car.y = 50;
    car.speed = 0;
    car.velocityAngle = car.angle;
    console.log(`Switched to ${color} car`);
  } else {
    console.error(`Car ${color} not found`);
  }
}

// Restart-toiminto
function restartGame() {
  car.x = 50; // Palauta aloituspisteeseen
  car.y = 50;
  car.speed = 0; // Nollaa nopeus
  car.angle = 0; // Nollaa kulma
  car.velocityAngle = 0; // Nollaa liikesuunnan kulma
  console.log('Game restarted');
}

// Piirrä kartta
function drawMap() {
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      let color;
      switch (map[y][x]) {
        case TILES.ASPHALT: color = 'gray'; break;
        case TILES.GRASS: color = 'green'; break;
        case TILES.ICE: color = 'lightblue'; break;
        case TILES.WALL: color = 'black'; break;
        case TILES.WATER: color = 'blue'; break;
        case TILES.SAND: color = '#a7834f'; break;
        default: color = 'red';
      }
      ctx.fillStyle = color;
      ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
    }
  }
}

// Hae pinta auton kohdalla
function getSurfaceAt(x, y) {
  const tileX = Math.floor(x / tileSize);
  const tileY = Math.floor(y / tileSize);
  if (tileY >= 0 && tileY < map.length && tileX >= 0 && tileX < map[0].length) {
    return map[tileY][tileX];
  }
  return TILES.WALL;
}

// Päivitä auton fysiikka
function updateCar() {
  const surface = getSurfaceAt(car.x, car.y);
  const properties = surfaceProperties[surface];

  // Debug: Tulosta keskipisteen pinta
  console.log('Center surface:', surface);

  // Päivitä kitka
  car.friction = properties.friction;

  // Ohjaus
  if (keys.ArrowUp && car.speed < car.maxSpeed * properties.speed) {
    car.speed += car.acceleration * properties.accelFactor;
  }
  if (keys.ArrowDown && car.speed > -car.maxSpeed * properties.speed / 2) {
    car.speed -= car.acceleration * properties.accelFactor;
  }
  if (keys.ArrowLeft) {
    car.angle -= car.turnSpeed * properties.turnFriction;
  }
  if (keys.ArrowRight) {
    car.angle += car.turnSpeed * properties.turnFriction;
  }

  // Inertia: Päivitä liikesuunta kohti keulan suuntaa
  const angleDiff = car.angle - car.velocityAngle;
  car.velocityAngle += angleDiff * (1 - properties.inertia);

  // Ratojen vaihto
  const now = Date.now();
  if (keys.Digit1 && now - lastTrackSwitch > trackSwitchCooldown) {
    if (tracks && tracks.track1) {
      map = tracks.track1;
      car.x = 50;
      car.y = 50;
      car.speed = 0;
      car.velocityAngle = car.angle;
      console.log('Switched to track1');
      lastTrackSwitch = now;
    } else {
      console.error('track1 not found in tracks');
    }
  }
  if (keys.Digit2 && now - lastTrackSwitch > trackSwitchCooldown) {
    if (tracks && tracks.track2) {
      map = tracks.track2;
      car.x = 50;
      car.y = 50;
      car.speed = 0;
      car.velocityAngle = car.angle;
      console.log('Switched to track2');
      lastTrackSwitch = now;
    } else {
      console.error('track2 not found in tracks');
    }
  }
  if (keys.Digit3 && now - lastTrackSwitch > trackSwitchCooldown) {
    if (tracks && tracks.track3) {
      map = tracks.track3;
      car.x = 50;
      car.y = 50;
      car.speed = 0;
      car.velocityAngle = car.angle;
      console.log('Switched to track3');
      lastTrackSwitch = now;
    } else {
      console.error('track3 not found in tracks');
    }
  }

  // Lisätty restart-toiminto
  if (keys.KeyR) {
    restartGame();
  }

  // Rajoita nopeus
  if (car.speed > car.maxSpeed * properties.speed) car.speed = car.maxSpeed * properties.speed;
  if (car.speed < -car.maxSpeed * properties.speed / 2) car.speed = -car.maxSpeed * properties.speed / 2;

  // Liike: Käytä velocityAngle liikesuunnan määrittämiseen
  car.x += Math.cos(car.velocityAngle) * car.speed;
  car.y += Math.sin(car.velocityAngle) * car.speed;

  // Kitka vain, jos kaasu tai jarru ei ole painettuna
  if (!keys.ArrowUp && !keys.ArrowDown) {
    car.speed *= car.friction;
  }

  // Törmäystarkistus
  if (surface === TILES.WALL) {
    car.speed = 0;
    car.x -= Math.cos(car.velocityAngle) * car.speed;
    car.y -= Math.sin(car.velocityAngle) * car.speed;
  }
}

// Piirrä peli
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Piirrä kartta
  drawMap();

  // Piirrä auto
  ctx.fillStyle = car.color;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillRect(-10, -5, 20, 10);
  ctx.restore();
}

// Pelilooppi
function update() {
  updateCar();
  draw();
  requestAnimationFrame(update);
}

// Tarkista, että tracks on saatavilla
if (typeof tracks === 'undefined') {
  console.error('tracks object not found. Ensure track.js is loaded correctly.');
}

// Käynnistä peli
update();