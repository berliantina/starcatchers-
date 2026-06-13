"use strict";
/* ============================================================
   STAR CATCHER 3D - UPGRADED EDITION
   Bright Sky Theme · Power-ups · Coins · Skins · Boss · Missions
   ============================================================ */

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────
const OBJECT_TYPES = {
  STAR:    { points:1, color:0xffd740, emissive:0xff8f00, label:'STAR'     },
  DIAMOND: { points:2, color:0x80deea, emissive:0x00acc1, label:'DIAMOND'  },
  HEART:   { points:3, color:0xf48fb1, emissive:0xe91e63, label:'HEART'    },
  CROWN:   { points:5, color:0xffd740, emissive:0xff8f00, label:'CROWN'    },
  DARK_ORB:{ points:-1, color:0x4a0000, emissive:0xb71c1c, label:'ORB'    },
  COIN:    { points:0,  color:0xffca28, emissive:0xff8f00, label:'COIN'    },
  POWERUP: { points:0,  color:0xa7ffeb, emissive:0x1de9b6, label:'POWERUP' },
  BOSS_SHOT:{ points:-1, color:0x4a0000, emissive:0xb71c1c, label:'SHOT'  }
};

const LEVEL_SCORE_THRESHOLDS = [0,20,50,90,150,230,340,470,630,820,1024];
const MAX_LEVEL = 10;

// Skin definitions
const SKINS = [
  { id:'default',  emoji:'🔵', label:'Default',  color:0x00bcd4, emissive:0x00838f, cost:0,   scoreReq:0   },
  { id:'neon',     emoji:'💚', label:'Neon',     color:0x1de9b6, emissive:0x00bfa5, cost:50,  scoreReq:20  },
  { id:'golden',   emoji:'🟡', label:'Golden',   color:0xffd740, emissive:0xff8f00, cost:100, scoreReq:50  },
  { id:'pink',     emoji:'🩷', label:'Pink',     color:0xf48fb1, emissive:0xe91e63, cost:150, scoreReq:80  },
  { id:'galaxy',   emoji:'🌌', label:'Galaxy',   color:0x7c4dff, emissive:0x651fff, cost:200, scoreReq:120 },
  { id:'crystal',  emoji:'🔷', label:'Crystal',  color:0x80d8ff, emissive:0x40c4ff, cost:250, scoreReq:160 },
  { id:'rainbow',  emoji:'🌈', label:'Rainbow',  color:0xff4081, emissive:0xe91e63, cost:300, scoreReq:200 }
];

// Power-up types
const POWERUP_TYPES = ['shield','magnet','slowmo','doublescore','comboboost'];
const POWERUP_INFO = {
  shield:      { emoji:'🛡', label:'SHIELD',   duration:10 },
  magnet:      { emoji:'⚡', label:'MAGNET',   duration:8  },
  slowmo:      { emoji:'⏱', label:'SLOW MO',  duration:5  },
  doublescore: { emoji:'💰', label:'2X SCORE', duration:10 },
  comboboost:  { emoji:'🔥', label:'COMBO x5', duration:0  }
};

// Mission definitions (reset per game)
const MISSION_DEFS = [
  { id:'stars',    icon:'⭐', label:'Catch 10 Stars',   target:10,  reward:20,  type:'catch_star'    },
  { id:'diamonds', icon:'💎', label:'Catch 5 Diamonds', target:5,   reward:15,  type:'catch_diamond' },
  { id:'combo5',   icon:'🔥', label:'Reach Combo x5',   target:1,   reward:25,  type:'combo5'        },
  { id:'coins',    icon:'🪙', label:'Collect 5 Coins',  target:5,   reward:10,  type:'collect_coin'  },
  { id:'crowns',   icon:'👑', label:'Catch 3 Crowns',   target:3,   reward:30,  type:'catch_crown'   }
];

// Boss data per boss encounter
const BOSS_DATA = [
  { name:'SHADOW KING',  hp:10, speed:2.5,  shotInterval:3.0,  reward:30 },
  { name:'VOID EMPEROR', hp:18, speed:3.2,  shotInterval:2.2,  reward:60 }
];

// ─────────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────────
const GameState = {
  screen:       'home',
  score:        0,
  lives:        3,
  level:        1,
  combo:        0,
  maxCombo:     0,
  highScores:   [],
  totalCoins:   0,   // persistent across sessions
  sessionCoins: 0,   // coins this session
  gamesPlayed:  0,
  running:      false,
  gameTime:     0,
  activeSkin:   'default',
  unlockedSkins:['default'],
  powerups:     {}, // { type: timeRemaining }
  bossFight:    null,
  bossActive:   false,
  missions:     [],
  missionProgress: {}
};

// ─────────────────────────────────────────────────────────────
// DOM HELPERS
// ─────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

const DOM = {
  screens: { home: $('screen-home'), pause: $('screen-pause'), gameover: $('screen-gameover') },
  hud: $('hud'),
  btnPause: $('btn-pause'),
  hudScore: $('hud-score'),
  hudBest:  $('hud-best'),
  hudLevel: $('hud-level'),
  hudLevelBar: $('hud-level-bar'),
  hudCombo: $('hud-combo'),
  hudLives: $('hud-lives-display'),
  hudTime:  $('hud-time'),
  hudCoins: $('hud-coins'),
  comboDisplay: $('combo-display'),
  comboText:    $('combo-text'),
  levelUpNotif: $('level-up-notif'),
  missionNotif: $('mission-notif'),
  damageFlash:  $('damage-flash'),
  homeHs:       $('home-hs'),
  homeCoins:    $('home-coins'),
  homePlayed:   $('home-played'),
  floatCanvas:  $('float-canvas'),
  newRecordBadge:$('new-record-badge'),
  goScore:     $('go-score'),
  goHighscore: $('go-highscore'),
  goLevel:     $('go-level'),
  goCombo:     $('go-combo'),
  goCoins:     $('go-coins'),
  goTitle:     $('go-title'),
  pauseScore:  $('pause-score'),
  pauseLevel:  $('pause-level'),
  pauseLives:  $('pause-lives'),
  pauseCoins:  $('pause-coins'),
  powerupBar:  $('powerup-bar'),
  missionPanel:$('mission-panel'),
  bossHpbar:   $('boss-hpbar'),
  bossHpFill:  $('boss-hpbar-fill'),
  bossName:    $('boss-name'),
  skinRow:     $('skin-row')
};

// ─────────────────────────────────────────────────────────────
// FLOAT CANVAS (2D overlay - floating score texts)
// ─────────────────────────────────────────────────────────────
const floatCtx = DOM.floatCanvas.getContext('2d');
let floatTexts = [];

function resizeFloatCanvas() {
  DOM.floatCanvas.width  = window.innerWidth;
  DOM.floatCanvas.height = window.innerHeight;
}
resizeFloatCanvas();
window.addEventListener('resize', resizeFloatCanvas);

function spawnFloatText(x, y, text, color = '#ffd740') {
  floatTexts.push({
    x, y, text, color,
    life: 1.0, vy: -2.0,
    size: Math.max(16, Math.min(window.innerWidth * 0.024, 28))
  });
}

function updateFloatTexts() {
  floatCtx.clearRect(0, 0, DOM.floatCanvas.width, DOM.floatCanvas.height);
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const f = floatTexts[i];
    f.y   += f.vy;
    f.life -= 0.024;
    if (f.life <= 0) { floatTexts.splice(i, 1); continue; }
    floatCtx.save();
    floatCtx.globalAlpha = f.life;
    floatCtx.font = `900 ${Math.round(f.size)}px 'Orbitron', monospace`;
    floatCtx.textAlign = 'center';
    floatCtx.shadowColor = f.color;
    floatCtx.shadowBlur  = 14;
    floatCtx.fillStyle   = f.color;
    floatCtx.fillText(f.text, f.x, f.y);
    floatCtx.restore();
  }
}

// ─────────────────────────────────────────────────────────────
// WEB AUDIO
// ─────────────────────────────────────────────────────────────
let audioCtx = null;

function getAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
  }
  return audioCtx;
}

function playTone(freq, type='sine', dur=0.12, vol=0.18, delay=0) {
  const ctx = getAudio();
  if (!ctx) return;
  try {
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(vol, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + dur + 0.01);
  } catch(e) {}
}

const SFX = {
  star:      () => { playTone(880,'sine',0.1,0.15); playTone(1100,'sine',0.08,0.1,0.05); },
  diamond:   () => { playTone(1200,'triangle',0.1,0.14); playTone(1500,'triangle',0.07,0.1,0.06); },
  heart:     () => { playTone(660,'sine',0.12,0.16); playTone(990,'sine',0.09,0.12,0.07); },
  crown:     () => { [440,550,660,880].forEach((f,i)=>playTone(f,'triangle',0.15,0.14,i*0.04)); },
  coin:      () => { playTone(1320,'square',0.07,0.12); playTone(1760,'square',0.06,0.1,0.04); },
  powerup:   () => { [440,550,660,770,880].forEach((f,i)=>playTone(f,'sine',0.12,0.12,i*0.05)); },
  levelup:   () => { [440,550,660,880,1100].forEach((f,i)=>playTone(f,'triangle',0.15,0.14,i*0.06)); },
  damage:    () => { playTone(150,'sawtooth',0.18,0.22); playTone(100,'square',0.14,0.18,0.05); },
  gameover:  () => { [440,330,220,110].forEach((f,i)=>playTone(f,'sawtooth',0.2,0.18,i*0.1)); },
  bossSpawn: () => { [110,150,200,110].forEach((f,i)=>playTone(f,'square',0.25,0.2,i*0.08)); },
  bossKill:  () => { [440,550,880,1100,880].forEach((f,i)=>playTone(f,'triangle',0.15,0.15,i*0.07)); },
  click:     () => { playTone(660,'sine',0.06,0.1); },
  hover:     () => { playTone(800,'sine',0.04,0.06); }
};

// ─────────────────────────────────────────────────────────────
// THREE.JS SETUP
// ─────────────────────────────────────────────────────────────
const canvas3D = $('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas3D, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
renderer.toneMapping       = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.4;
renderer.setClearColor(0xb2ebf2);

const scene  = new THREE.Scene();
scene.fog    = new THREE.FogExp2(0xb2ebf2, 0.012);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 8, 22);
camera.lookAt(0, 2, 0);

// Camera shake
const cameraShake  = { active:false, intensity:0, time:0 };
const cameraBasePos = camera.position.clone();

function triggerCameraShake(intensity=0.35, duration=0.4) {
  cameraShake.active    = true;
  cameraShake.intensity = intensity;
  cameraShake.time      = duration;
}

// ─────────────────────────────────────────────────────────────
// LIGHTING (bright/sky setup)
// ─────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0xe0f7fa, 3.0));

const sunLight = new THREE.DirectionalLight(0xfff9c4, 3.5);
sunLight.position.set(8, 20, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024,1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far  = 60;
sunLight.shadow.camera.left = sunLight.shadow.camera.bottom = -20;
sunLight.shadow.camera.right = sunLight.shadow.camera.top   = 20;
scene.add(sunLight);

const fillLight = new THREE.PointLight(0x00bcd4, 2.8, 40);
fillLight.position.set(-10, 12, 8);
scene.add(fillLight);

const rimLight  = new THREE.PointLight(0xf48fb1, 2.2, 40);
rimLight.position.set(10, 10, 8);
scene.add(rimLight);

// ─────────────────────────────────────────────────────────────
// BACKGROUND: Sky gradient + Aurora beams + Stars + Clouds
// ─────────────────────────────────────────────────────────────

/* Sky dome - large sphere for background gradient */
(function createSkyDome() {
  const geo = new THREE.SphereGeometry(200, 32, 16);
  geo.scale(-1, 1, 1); // flip inside
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      topColor:    { value: new THREE.Color(0x81d4fa) },
      bottomColor: { value: new THREE.Color(0xe0f7fa) },
      offset:      { value: 20 },
      exponent:    { value: 0.5 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos + offset).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }`,
    side: THREE.BackSide
  });
  scene.add(new THREE.Mesh(geo, mat));
})();

/* Aurora light beams */
const auroraBeams = [];
(function createAurora() {
  const colors = [0x80deea, 0xa7ffeb, 0xe1bee7, 0xfff9c4, 0xf8bbd0];
  for (let i = 0; i < 5; i++) {
    const h = 15 + Math.random() * 20;
    const w = 2 + Math.random() * 3;
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: colors[i % colors.length],
      transparent: true, opacity: 0.04 + Math.random() * 0.05,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-20 + i * 10, 8 + Math.random() * 8, -40 - Math.random() * 20);
    mesh.rotation.z = (Math.random() - 0.5) * 0.5;
    scene.add(mesh);
    auroraBeams.push({ mesh, mat, baseOpacity: mat.opacity, phase: Math.random() * Math.PI * 2 });
  }
})();

/* Floating cloud planes */
const cloudMeshes = [];
(function createClouds() {
  const texData = [];
  for (let i = 0; i < 6; i++) {
    const size = 8 + Math.random() * 12;
    const geo = new THREE.PlaneGeometry(size, size * 0.45);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.18 + Math.random() * 0.12,
      blending: THREE.NormalBlending, side: THREE.DoubleSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-25 + Math.random() * 50, 12 + Math.random() * 10, -30 - Math.random() * 30);
    mesh.rotation.x = 0.1;
    scene.add(mesh);
    cloudMeshes.push({ mesh, speed: 0.3 + Math.random() * 0.5 });
  }
})();

/* Floating sparkle stars */
const sparkleField = (function() {
  const count = 1500;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xffffff), new THREE.Color(0xb2ebf2),
    new THREE.Color(0xffd740), new THREE.Color(0xf48fb1),
    new THREE.Color(0xa7ffeb)
  ];
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi   = Math.acos(2 * Math.random() - 1);
    const r     = 50 + Math.random() * 100;
    pos[i*3]   = r * Math.sin(phi) * Math.cos(theta);
    pos[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
    pos[i*3+2] = r * Math.cos(phi);
    const c = palette[Math.floor(Math.random() * palette.length)];
    col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color',    new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size:0.5, sizeAttenuation:true, vertexColors:true, transparent:true, opacity:0.7 });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  return pts;
})();

/* Rainbow particles (ambient floating) */
const rainbowParticles = (function() {
  const count = 300;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const vel = [];
  for (let i = 0; i < count; i++) {
    pos[i*3]   = (Math.random()-0.5)*22;
    pos[i*3+1] = Math.random()*20;
    pos[i*3+2] = (Math.random()-0.5)*10;
    vel.push((Math.random()-0.5)*0.3, 0.05+Math.random()*0.1, (Math.random()-0.5)*0.1);
    const h = Math.random();
    const c = new THREE.Color().setHSL(h, 0.8, 0.7);
    col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color',    new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size:0.14, sizeAttenuation:true, vertexColors:true, transparent:true, opacity:0.55, blending:THREE.AdditiveBlending, depthWrite:false });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  return { pts, vel, pos };
})();

// ─────────────────────────────────────────────────────────────
// GAME FLOOR
// ─────────────────────────────────────────────────────────────
(function() {
  const lane = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 60),
    new THREE.MeshStandardMaterial({ color:0xb2ebf2, roughness:0.85, metalness:0.05, transparent:true, opacity:0.5 })
  );
  lane.rotation.x = -Math.PI/2;
  lane.position.y = -0.05;
  lane.receiveShadow = true;
  scene.add(lane);

  const grid = new THREE.GridHelper(18, 18, 0x80deea, 0xb2ebf2);
  grid.position.y = 0.01;
  grid.material.transparent = true;
  grid.material.opacity = 0.25;
  scene.add(grid);
})();

// ─────────────────────────────────────────────────────────────
// BASKET
// ─────────────────────────────────────────────────────────────
class Basket3D {
  constructor() {
    this.group   = new THREE.Group();
    this.x       = 0;
    this.targetX = 0;
    this.tiltZ   = 0;
    this.hoverT  = 0;
    this.prevX   = 0;
    this.trailParticles = [];

    this._buildBody();
    this.group.position.set(0, 0.5, 0);
    scene.add(this.group);
  }

  _buildBody() {
    const skin = SKINS.find(s => s.id === GameState.activeSkin) || SKINS[0];
    this.group.clear();

    // Bowl
    const bowlMat = new THREE.MeshStandardMaterial({
      color: skin.color, emissive: skin.emissive, emissiveIntensity:0.7,
      roughness:0.25, metalness:0.75, transparent:true, opacity:0.88, side:THREE.DoubleSide
    });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.1,1.4,1.0,32,1,true), bowlMat);
    bowl.castShadow = true;
    this.group.add(bowl);

    // Rim torus
    const rimMat = new THREE.MeshStandardMaterial({ color:0xffffff, emissive:skin.color, emissiveIntensity:1.5, metalness:0.9, roughness:0.1 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1,0.11,12,48), rimMat);
    rim.position.y = 0.5;
    this.group.add(rim);

    // Energy core
    const coreMat = new THREE.MeshBasicMaterial({ color:skin.color, transparent:true, opacity:0.35, blending:THREE.AdditiveBlending, depthWrite:false });
    const core = new THREE.Mesh(new THREE.CircleGeometry(1.8,32), coreMat);
    core.rotation.x = -Math.PI/2;
    core.position.y = -0.48;
    this.group.add(core);

    // Glow light
    this.glowLight = new THREE.PointLight(skin.emissive, 2.5, 7);
    this.glowLight.position.y = 1;
    this.group.add(this.glowLight);
  }

  rebuildSkin() { this._buildBody(); }

  update(dt, keys) {
    const speed = 12 + GameState.level * 0.6;
    let moving = false;

    if (keys['ArrowLeft']  || keys['a'] || keys['A']) { this.targetX -= speed*dt; moving=true; this.tiltZ=-0.16; }
    if (keys['ArrowRight'] || keys['d'] || keys['D']) { this.targetX += speed*dt; moving=true; this.tiltZ=+0.16; }
    if (!moving) this.tiltZ *= 0.82;

    // Magnet power-up: attract nearby objects
    if (GameState.powerups['magnet'] > 0) {
      fallingObjects.forEach(obj => {
        if (!obj.alive || obj.caught || obj.type === 'DARK_ORB' || obj.type === 'BOSS_SHOT') return;
        const dx = this.x - obj.mesh.position.x;
        const dz = 0 - obj.mesh.position.z;
        const dist = Math.sqrt(dx*dx + dz*dz);
        if (dist < 8 && dist > 0.1) {
          obj.mesh.position.x += dx / dist * 6 * dt;
          obj.mesh.position.z += dz / dist * 3 * dt;
          obj.x = obj.mesh.position.x;
          obj.z = obj.mesh.position.z;
        }
      });
    }

    const halfLane = 7.5;
    this.targetX = Math.max(-halfLane, Math.min(halfLane, this.targetX));
    this.x += (this.targetX - this.x) * 0.14;
    this.group.position.x = this.x;
    this.group.rotation.z += (this.tiltZ - this.group.rotation.z) * 0.18;

    this.hoverT += dt * 2.0;
    this.group.position.y = 0.5 + Math.sin(this.hoverT) * 0.08;
    this.glowLight.intensity = 2.5 + Math.sin(this.hoverT * 2.5) * 0.6;

    // Rainbow skin pulsing color
    if (GameState.activeSkin === 'rainbow') {
      const h = (Date.now() % 4000) / 4000;
      const c = new THREE.Color().setHSL(h, 1.0, 0.55);
      this.glowLight.color.set(c);
    }

    this.prevX = this.x;
  }

  get boundingBox() { return { cx: this.x, rx: 2.1 }; }
}

let basket = new Basket3D();

// ─────────────────────────────────────────────────────────────
// GEOMETRY BUILDERS
// ─────────────────────────────────────────────────────────────
function buildHeartGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0,0.5);
  shape.bezierCurveTo(0,0.8,0.5,1.0,0.8,0.7);
  shape.bezierCurveTo(1.1,0.4,1.1,0.0,0.8,-0.3);
  shape.bezierCurveTo(0.5,-0.6,0,-0.9,0,-1.1);
  shape.bezierCurveTo(0,-0.9,-0.5,-0.6,-0.8,-0.3);
  shape.bezierCurveTo(-1.1,0.0,-1.1,0.4,-0.8,0.7);
  shape.bezierCurveTo(-0.5,1.0,0,0.8,0,0.5);
  const geo = new THREE.ExtrudeGeometry(shape, { depth:0.38, bevelEnabled:true, bevelSize:0.07, bevelThickness:0.05, bevelSegments:3 });
  geo.center();
  return geo;
}

function buildCrownGroup() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color:0xffd740, emissive:0xff8f00, emissiveIntensity:1.2, metalness:0.9, roughness:0.1 });
  g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.75,0.6,0.3,16,1,true), gold)));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.75,0.055,8,20), gold);
  rim.position.y = 0.15;
  g.add(rim);
  for (let i = 0; i < 5; i++) {
    const a = (i/5)*Math.PI*2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12,0.52,6), gold);
    spike.position.set(Math.cos(a)*0.62, 0.43, Math.sin(a)*0.62);
    spike.rotation.x = Math.PI;
    g.add(spike);
  }
  const gemMat = new THREE.MeshStandardMaterial({ color:0xf48fb1, emissive:0xe91e63, emissiveIntensity:2.2, metalness:0.4, roughness:0.1 });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13,0), gemMat);
  gem.position.y = 0.75;
  g.add(gem);
  return g;
}

// ─────────────────────────────────────────────────────────────
// FALLING OBJECT CLASS
// ─────────────────────────────────────────────────────────────
class FallingObject {
  constructor(type) {
    this.type      = type;
    this.info      = OBJECT_TYPES[type];
    this.alive     = true;
    this.caught    = false;
    this.catchTime = 0;
    this.pulseT    = Math.random() * Math.PI * 2;

    const halfLane = 6.5;
    this.x = (Math.random()*2-1) * halfLane;
    this.z = 26;

    const slowFactor = (GameState.powerups['slowmo'] > 0) ? 0.45 : 1.0;
    const baseFall = 5 + GameState.level * 1.4;
    this.fallSpeed = (baseFall + Math.random()*2.5) * slowFactor;

    this.rotX = (Math.random()-0.5)*2.8;
    this.rotY = (Math.random()-0.5)*2.8;
    this.rotZ = (Math.random()-0.5)*1.4;

    this._buildMesh();
  }

  _buildMesh() {
    if (this.type === 'CROWN') {
      this.mesh = buildCrownGroup();
    } else {
      let geo;
      switch (this.type) {
        case 'STAR':      geo = new THREE.IcosahedronGeometry(0.62, 0); break;
        case 'DIAMOND':   geo = new THREE.OctahedronGeometry(0.72, 0); break;
        case 'HEART':     geo = buildHeartGeo(); break;
        case 'COIN':      geo = new THREE.CylinderGeometry(0.5,0.5,0.18,20); break;
        case 'POWERUP':   geo = new THREE.DodecahedronGeometry(0.6, 0); break;
        case 'DARK_ORB':  geo = new THREE.SphereGeometry(0.68,16,12); break;
        case 'BOSS_SHOT': geo = new THREE.SphereGeometry(0.45,10,8); break;
        default:          geo = new THREE.SphereGeometry(0.5,8,6);
      }
      const mat = this._buildMat();
      this.mesh = new THREE.Mesh(geo, mat);
      this.mesh.castShadow = true;
    }
    this.mesh.position.set(this.x, 0.8, this.z);
    scene.add(this.mesh);

    const li = new THREE.PointLight(this.info.emissive,
      (this.type==='DARK_ORB'||this.type==='BOSS_SHOT') ? 1.2 : 1.6, 3.5);
    li.position.copy(this.mesh.position);
    scene.add(li);
    this.glowLight = li;
  }

  _buildMat() {
    if (this.type === 'DARK_ORB' || this.type === 'BOSS_SHOT') {
      return new THREE.MeshStandardMaterial({ color:0x1a0000, emissive:0xb71c1c, emissiveIntensity:1.2, roughness:0.4, metalness:0.3, transparent:true, opacity:0.95 });
    }
    if (this.type === 'COIN') {
      return new THREE.MeshStandardMaterial({ color:0xffd740, emissive:0xff8f00, emissiveIntensity:1.0, roughness:0.15, metalness:0.95 });
    }
    if (this.type === 'POWERUP') {
      return new THREE.MeshStandardMaterial({ color:0xa7ffeb, emissive:0x1de9b6, emissiveIntensity:1.4, roughness:0.2, metalness:0.6, transparent:true, opacity:0.9 });
    }
    return new THREE.MeshStandardMaterial({
      color: this.info.color, emissive: this.info.emissive,
      emissiveIntensity: 0.85, roughness: 0.22, metalness: 0.72
    });
  }

  update(dt) {
    if (!this.alive) return;

    if (this.caught) {
      this.catchTime += dt * 5.5;
      const s = Math.max(0, 1 - this.catchTime);
      this.mesh.scale.setScalar(s);
      if (s <= 0) this._destroy();
      return;
    }

    // Slow motion modifier
    const slowFactor = (GameState.powerups['slowmo'] > 0) ? 0.45 : 1.0;
    this.z -= this.fallSpeed * slowFactor * dt;
    this.mesh.position.z = this.z;
    this.mesh.rotation.x += this.rotX * dt;
    this.mesh.rotation.y += this.rotY * dt;
    this.mesh.rotation.z += this.rotZ * dt;

    if (this.type === 'HEART') {
      this.pulseT += dt * 4;
      this.mesh.scale.setScalar(1 + Math.sin(this.pulseT) * 0.09);
    }
    if (this.type === 'COIN') {
      this.mesh.rotation.y += dt * 4;
    }
    if (this.type === 'POWERUP') {
      this.pulseT += dt * 3;
      this.mesh.scale.setScalar(1 + Math.sin(this.pulseT) * 0.12);
      this.glowLight.intensity = 1.6 + Math.sin(this.pulseT * 2) * 0.5;
    }
    if (this.type === 'DARK_ORB' || this.type === 'BOSS_SHOT') {
      this.mesh.rotation.y += dt * 2.2;
    }

    this.glowLight.position.copy(this.mesh.position);

    // Missed
    if (this.z < -3) {
      if (this.type !== 'DARK_ORB' && this.type !== 'BOSS_SHOT' && this.type !== 'COIN' && this.type !== 'POWERUP') {
        GameState.combo = 0;
        updateComboHUD();
      }
      this._destroy();
    }
  }

  catch() { this.caught = true; }

  _destroy() {
    this.alive = false;
    scene.remove(this.mesh);
    scene.remove(this.glowLight);
    if (this.mesh.geometry) this.mesh.geometry.dispose();
    if (this.mesh.material) this.mesh.material.dispose();
  }

  get bounds() { return { cx: this.mesh.position.x, cz: this.mesh.position.z, r: 1.4 }; }
}

// ─────────────────────────────────────────────────────────────
// BOSS SYSTEM
// ─────────────────────────────────────────────────────────────
class Boss3D {
  constructor(bossIdx) {
    const data = BOSS_DATA[bossIdx % BOSS_DATA.length];
    this.data    = data;
    this.hp      = data.hp;
    this.maxHp   = data.hp;
    this.x       = 0;
    this.dir     = 1;
    this.shotTimer = 0;
    this.alive   = true;
    this.t       = 0;

    // Big menacing sphere
    const mat = new THREE.MeshStandardMaterial({ color:0x4a0000, emissive:0xb71c1c, emissiveIntensity:1.8, roughness:0.3, metalness:0.5, transparent:true, opacity:0.97 });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1.8,24,18), mat);
    this.mesh.position.set(0, 2, 10);
    this.mesh.castShadow = true;
    scene.add(this.mesh);

    // Aura ring
    const ringMat = new THREE.MeshBasicMaterial({ color:0xb71c1c, transparent:true, opacity:0.22, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, depthWrite:false });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(2.4,0.25,8,40), ringMat);
    this.ring.position.copy(this.mesh.position);
    scene.add(this.ring);

    this.glowLight = new THREE.PointLight(0xb71c1c, 3.5, 10);
    this.glowLight.position.copy(this.mesh.position);
    scene.add(this.glowLight);

    // Show HUD
    DOM.bossHpbar.classList.add('show');
    DOM.bossName.textContent = data.name;
    this._updateHpBar();
    SFX.bossSpawn();
  }

  _updateHpBar() {
    DOM.bossHpFill.style.width = Math.max(0, this.hp/this.maxHp*100) + '%';
  }

  shootAt(targetX) {
    const shot = new FallingObject('BOSS_SHOT');
    shot.mesh.position.set(this.x, 2, 10);
    shot.z = 10;
    // Aim slightly towards basket
    shot.rotX = 0;
    shot.rotY = 0;
    // Add horizontal drift toward player
    shot.xDrift = (targetX - this.x) * 0.15;
    fallingObjects.push(shot);
  }

  update(dt) {
    if (!this.alive) return;
    this.t += dt;

    // Lateral movement
    this.x += this.dir * this.data.speed * dt;
    if (this.x > 6.5 || this.x < -6.5) { this.dir *= -1; }
    this.mesh.position.x = this.x;
    this.mesh.rotation.y += dt * 1.2;
    this.mesh.rotation.x += dt * 0.6;

    // Pulsing
    const scale = 1 + Math.sin(this.t * 3) * 0.06;
    this.mesh.scale.setScalar(scale);

    // Ring rotation
    this.ring.position.copy(this.mesh.position);
    this.ring.rotation.z += dt * 1.8;
    this.ring.rotation.x = Math.sin(this.t) * 0.5;

    this.glowLight.position.copy(this.mesh.position);
    this.glowLight.intensity = 3.5 + Math.sin(this.t*4)*0.8;

    // Shoot
    this.shotTimer += dt;
    if (this.shotTimer >= this.data.shotInterval) {
      this.shotTimer = 0;
      this.shootAt(basket.x);
    }
  }

  hit() {
    this.hp--;
    this._updateHpBar();
    triggerCameraShake(0.3, 0.3);
    if (this.hp <= 0) this.kill();
  }

  kill() {
    this.alive = false;
    GameState.bossActive = false;
    GameState.bossFight = null;
    // Award coins + score
    GameState.score += this.data.reward;
    GameState.sessionCoins += Math.floor(this.data.reward / 3);
    GameState.totalCoins   += Math.floor(this.data.reward / 3);
    updateHUD();
    SFX.bossKill();
    scene.remove(this.mesh);
    scene.remove(this.ring);
    scene.remove(this.glowLight);
    DOM.bossHpbar.classList.remove('show');
    showLevelUpNotif('👹 BOSS DEFEATED! +'+ this.data.reward +' pts!');
    // Firework burst
    for (let i = 0; i < 5; i++) {
      particles.push(new ParticleBurst(this.x+Math.random()*2-1, 2, 10, 0xffd740));
    }
    saveData();
  }
}

// ─────────────────────────────────────────────────────────────
// PARTICLE BURST
// ─────────────────────────────────────────────────────────────
class ParticleBurst {
  constructor(x, y, z, color) {
    this.alive    = true;
    this.time     = 0;
    this.duration = 0.9;
    const count = 36;
    const pos = new Float32Array(count*3);
    const col = new Float32Array(count*3);
    this.vel = [];
    const c = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      pos[i*3]=x; pos[i*3+1]=y; pos[i*3+2]=z;
      const th = Math.random()*Math.PI*2;
      const ph = Math.acos(2*Math.random()-1);
      const sp = 2+Math.random()*5.5;
      this.vel.push(Math.sin(ph)*Math.cos(th)*sp, Math.sin(ph)*Math.sin(th)*sp+1.5, Math.cos(ph)*sp);
      const v = 0.8+Math.random()*0.4;
      col[i*3]=Math.min(1,c.r*v); col[i*3+1]=Math.min(1,c.g*v); col[i*3+2]=Math.min(1,c.b*v);
    }
    this.count = count;
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
    this.geo.setAttribute('color',    new THREE.BufferAttribute(col,3));
    this.mat = new THREE.PointsMaterial({ size:0.2, sizeAttenuation:true, vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false });
    this.pts = new THREE.Points(this.geo, this.mat);
    scene.add(this.pts);
  }

  update(dt) {
    if (!this.alive) return;
    this.time += dt;
    if (this.time >= this.duration) { this._destroy(); return; }
    this.mat.opacity = 1 - this.time/this.duration;
    const pos = this.geo.attributes.position.array;
    for (let i = 0; i < this.count; i++) {
      pos[i*3]   += this.vel[i*3]   * dt;
      pos[i*3+1] += this.vel[i*3+1] * dt - 5*dt;
      pos[i*3+2] += this.vel[i*3+2] * dt;
    }
    this.geo.attributes.position.needsUpdate = true;
  }

  _destroy() {
    this.alive = false;
    scene.remove(this.pts);
    this.geo.dispose();
    this.mat.dispose();
  }
}

// ─────────────────────────────────────────────────────────────
// PERSISTENT STORAGE
// ─────────────────────────────────────────────────────────────
const HS_KEY  = 'sc3d_hs';
const DAT_KEY = 'sc3d_dat';

function loadData() {
  try {
    const hs = localStorage.getItem(HS_KEY);
    GameState.highScores = hs ? JSON.parse(hs) : [];
  } catch { GameState.highScores = []; }
  try {
    const d = localStorage.getItem(DAT_KEY);
    if (d) {
      const p = JSON.parse(d);
      GameState.totalCoins    = p.coins    || 0;
      GameState.gamesPlayed   = p.played   || 0;
      GameState.activeSkin    = p.skin     || 'default';
      GameState.unlockedSkins = p.unlocked || ['default'];
    }
  } catch {}
}

function saveData() {
  try {
    localStorage.setItem(HS_KEY, JSON.stringify(GameState.highScores));
    localStorage.setItem(DAT_KEY, JSON.stringify({
      coins:    GameState.totalCoins,
      played:   GameState.gamesPlayed,
      skin:     GameState.activeSkin,
      unlocked: GameState.unlockedSkins
    }));
  } catch {}
}

function saveHighScore(score, level, combo) {
  GameState.highScores.push({ score, level, combo, date: new Date().toLocaleDateString('id-ID') });
  GameState.highScores.sort((a,b)=>b.score-a.score);
  GameState.highScores = GameState.highScores.slice(0,10);
}

function getBestScore() {
  return GameState.highScores.length ? GameState.highScores[0].score : 0;
}

function renderHighScoreTable() {
  const el = $('hs-content');
  if (!GameState.highScores.length) {
    el.innerHTML = '<div class="hs-empty">Belum ada skor.<br>Mainkan dulu!</div>';
    return;
  }
  el.innerHTML = `<table class="hs-table">
    <thead><tr><th>#</th><th>Score</th><th>Lv</th><th>Combo</th><th>Tanggal</th></tr></thead>
    <tbody>${GameState.highScores.map((h,i)=>`<tr><td class="rank-cell">#${i+1}</td><td>${h.score}</td><td>${h.level}</td><td>x${h.combo}</td><td>${h.date||'-'}</td></tr>`).join('')}</tbody>
  </table>`;
}

// ─────────────────────────────────────────────────────────────
// MISSIONS
// ─────────────────────────────────────────────────────────────
function initMissions() {
  // Pick 3 random missions each game
  const shuffled = [...MISSION_DEFS].sort(()=>Math.random()-0.5).slice(0,3);
  GameState.missions = shuffled.map(m=>({ ...m, done:false }));
  GameState.missionProgress = {};
  GameState.missions.forEach(m => { GameState.missionProgress[m.type] = 0; });
  renderMissions();
}

function trackMission(type) {
  if (!GameState.running) return;
  GameState.missions.forEach(m => {
    if (m.done || m.type !== type) return;
    GameState.missionProgress[type] = (GameState.missionProgress[type]||0) + 1;
    if (GameState.missionProgress[type] >= m.target) {
      m.done = true;
      // Reward
      GameState.sessionCoins += m.reward;
      GameState.totalCoins   += m.reward;
      GameState.score        += Math.floor(m.reward/3);
      updateHUD();
      saveData();
      showMissionNotif('✅ ' + m.label + ' +' + m.reward + ' coins!');
    }
  });
  renderMissions();
}

function renderMissions() {
  const el = DOM.missionPanel;
  if (!GameState.missions.length) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  el.innerHTML = `<div class="mission-title">🎯 MISSIONS</div>` +
    GameState.missions.map(m => {
      const prog = Math.min(GameState.missionProgress[m.type]||0, m.target);
      const pct  = (prog/m.target)*100;
      return `<div class="mission-item">
        <span class="mission-icon">${m.icon}</span>
        <div style="flex:1">
          <div style="font-size:0.65rem; margin-bottom:2px;">${m.label}</div>
          <div class="mission-bar-wrap"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
        </div>
        <span class="mission-check">${m.done ? '✅' : prog+'/'+m.target}</span>
      </div>`;
    }).join('');
}

// ─────────────────────────────────────────────────────────────
// SPAWN SYSTEM
// ─────────────────────────────────────────────────────────────
let fallingObjects = [];
let particles      = [];
let spawnTimer     = 0;
let spawnInterval  = 1.4;

let powerupCooldown = 0;
let coinCooldown    = 0;

function getSpawnCfg() {
  const lv = GameState.level;
  return {
    interval:     Math.max(0.34, 1.4 - (lv-1)*0.11),
    darkOrbChance:0.10 + (lv-1)*0.032,
    crownChance:  0.05 + (lv-1)*0.007,
    heartChance:  0.15,
    diamondChance:0.28
  };
}

function spawnObject() {
  if (GameState.bossActive) return; // During boss, only boss shoots
  const cfg = getSpawnCfg();
  const r   = Math.random();
  let type;
  if      (r < cfg.darkOrbChance)                                        type = 'DARK_ORB';
  else if (r < cfg.darkOrbChance+cfg.crownChance)                        type = 'CROWN';
  else if (r < cfg.darkOrbChance+cfg.crownChance+cfg.heartChance)        type = 'HEART';
  else if (r < cfg.darkOrbChance+cfg.crownChance+cfg.heartChance+cfg.diamondChance) type = 'DIAMOND';
  else                                                                    type = 'STAR';

  fallingObjects.push(new FallingObject(type));
  spawnInterval = cfg.interval;
}

function maybeCoin(dt) {
  coinCooldown -= dt;
  if (coinCooldown <= 0) {
    if (Math.random() < 0.22) fallingObjects.push(new FallingObject('COIN'));
    coinCooldown = 4 + Math.random()*5;
  }
}

function maybePowerup(dt) {
  powerupCooldown -= dt;
  if (powerupCooldown <= 0) {
    if (Math.random() < 0.28) fallingObjects.push(new FallingObject('POWERUP'));
    powerupCooldown = 10 + Math.random()*8;
  }
}

// Assign random power-up type when caught
const puQueue = [];
function getNextPowerupType() {
  if (!puQueue.length) {
    const shuffled = [...POWERUP_TYPES].sort(()=>Math.random()-0.5);
    puQueue.push(...shuffled);
  }
  return puQueue.pop();
}

// ─────────────────────────────────────────────────────────────
// COLLISION
// ─────────────────────────────────────────────────────────────
function checkCollision(obj) {
  if (obj.caught || !obj.alive) return false;
  const b  = basket.boundingBox;
  const op = obj.mesh.position;
  if (op.z > 2.2 || op.z < -2.2) return false;
  if (op.y > 2.8 || op.y < -1.2) return false;
  return Math.abs(op.x - b.cx) < (b.rx + 0.9);
}

// ─────────────────────────────────────────────────────────────
// HUD
// ─────────────────────────────────────────────────────────────
function updateHUD() {
  DOM.hudScore.textContent = GameState.score;
  DOM.hudBest.textContent  = getBestScore();
  DOM.hudLevel.textContent = GameState.level;
  DOM.hudCoins.textContent = GameState.sessionCoins;
  DOM.hudTime.textContent  = Math.ceil(GameState.gameTime) + 's';
  updateLivesDisplay();
  updateComboHUD();
  updateLevelBar();
}

function updateLivesDisplay() {
  let h = '';
  for (let i = 0; i < 3; i++) h += i < GameState.lives ? '❤️' : '🖤';
  DOM.hudLives.textContent = h;
}

function updateComboHUD() {
  const m = getComboMultiplier(GameState.combo);
  DOM.hudCombo.textContent = 'x'+m;
  DOM.hudCombo.style.color = GameState.combo>=10?'#b71c1c':GameState.combo>=5?'#ff8f00':GameState.combo>=3?'#e91e63':'#01579b';
}

function updateLevelBar() {
  const lv = Math.min(GameState.level, MAX_LEVEL);
  if (lv >= MAX_LEVEL) { DOM.hudLevelBar.style.width = '100%'; return; }
  const lo  = LEVEL_SCORE_THRESHOLDS[lv-1];
  const hi  = LEVEL_SCORE_THRESHOLDS[lv];
  const pct = Math.min(100, ((GameState.score-lo)/(hi-lo))*100);
  DOM.hudLevelBar.style.width = Math.max(0,pct) + '%';
}

function updatePowerupBar() {
  const keys = Object.keys(GameState.powerups).filter(k=>GameState.powerups[k]>0);
  DOM.powerupBar.innerHTML = keys.map(k=>{
    const info = POWERUP_INFO[k];
    const t = GameState.powerups[k];
    return `<div class="pu-chip">${info.emoji} ${info.label} <span class="pu-timer">${t.toFixed(1)}s</span></div>`;
  }).join('');
}

function getComboMultiplier(c) {
  if (c>=10) return 10;
  if (c>=5)  return 5;
  if (c>=3)  return 3;
  if (c>=2)  return 2;
  return 1;
}

let comboHideTimer = null;
function showComboDisplay(combo) {
  const labels = ['','','NICE!','GREAT!','','AMAZING!','','','','','GODLIKE!'];
  const lbl = labels[Math.min(combo,10)] || 'COMBO!';
  const mult = getComboMultiplier(combo);
  DOM.comboText.textContent = `${lbl} x${mult}`;
  DOM.comboDisplay.classList.add('show');
  clearTimeout(comboHideTimer);
  comboHideTimer = setTimeout(()=>DOM.comboDisplay.classList.remove('show'), 1400);
}

let levelUpHideTimer = null;
function showLevelUpNotif(msg) {
  DOM.levelUpNotif.textContent = msg;
  DOM.levelUpNotif.classList.add('show');
  clearTimeout(levelUpHideTimer);
  levelUpHideTimer = setTimeout(()=>DOM.levelUpNotif.classList.remove('show'), 2200);
}

let missionHideTimer = null;
function showMissionNotif(msg) {
  DOM.missionNotif.textContent = msg;
  DOM.missionNotif.classList.add('show');
  clearTimeout(missionHideTimer);
  missionHideTimer = setTimeout(()=>DOM.missionNotif.classList.remove('show'), 2500);
}

function flashDamage() {
  DOM.damageFlash.style.opacity = '1';
  setTimeout(()=>DOM.damageFlash.style.opacity='0', 260);
  triggerCameraShake(0.45, 0.42);
}

// ─────────────────────────────────────────────────────────────
// SCREEN MANAGEMENT
// ─────────────────────────────────────────────────────────────
function showScreen(name) {
  Object.entries(DOM.screens).forEach(([k,el])=>{
    k===name ? el.classList.remove('hidden') : el.classList.add('hidden');
  });
  GameState.screen = name;
  const playing = (name==='playing');
  DOM.hud.classList.toggle('hidden', !playing);
  DOM.btnPause.classList.toggle('hidden', !playing);
  if (!playing) {
    DOM.missionPanel.classList.add('hidden');
    DOM.powerupBar.innerHTML='';
    DOM.bossHpbar.classList.remove('show');
  }
}

// ─────────────────────────────────────────────────────────────
// SKIN UI
// ─────────────────────────────────────────────────────────────
function renderSkinRow() {
  DOM.skinRow.innerHTML = '';
  SKINS.forEach(skin => {
    const unlocked = GameState.unlockedSkins.includes(skin.id);
    const canBuy   = !unlocked && GameState.totalCoins >= skin.cost;
    const btn = document.createElement('div');
    btn.className = 'skin-btn ' + (GameState.activeSkin===skin.id?'active':'') + (unlocked?'':' locked');
    btn.title = `${skin.label}${unlocked?'':(canBuy?` (${skin.cost} coins)`:` (need ${skin.scoreReq} score or ${skin.cost} coins)`)}`;
    btn.innerHTML = skin.emoji;
    if (!unlocked) {
      const li = document.createElement('span');
      li.className='lock-icon';
      li.textContent = canBuy ? '💰' : '🔒';
      btn.appendChild(li);
    }
    btn.addEventListener('click', ()=>{
      SFX.click();
      if (!unlocked) {
        if (GameState.totalCoins >= skin.cost) {
          GameState.totalCoins -= skin.cost;
          GameState.unlockedSkins.push(skin.id);
          saveData();
          renderSkinRow();
          updateHomeStats();
        } else {
          // Flash the chip
          btn.style.background='rgba(239,83,80,0.3)';
          setTimeout(()=>btn.style.background='',300);
        }
        return;
      }
      GameState.activeSkin = skin.id;
      saveData();
      basket.rebuildSkin();
      renderSkinRow();
    });
    DOM.skinRow.appendChild(btn);
  });
}

function updateHomeStats() {
  DOM.homeHs.textContent     = getBestScore();
  DOM.homeCoins.textContent  = GameState.totalCoins;
  DOM.homePlayed.textContent = GameState.gamesPlayed;
}

// ─────────────────────────────────────────────────────────────
// CATCH LOGIC
// ─────────────────────────────────────────────────────────────
function worldToScreen(pos3d) {
  const v = pos3d.clone().project(camera);
  return {
    x: (v.x*0.5+0.5) * window.innerWidth,
    y: (1-(v.y*0.5+0.5)) * window.innerHeight
  };
}

function handleCatch(obj) {
  obj.catch();
  const scr = worldToScreen(obj.mesh.position);
  const wp  = obj.mesh.position.clone();

  if (obj.type === 'DARK_ORB' || obj.type === 'BOSS_SHOT') {
    // Shield absorbs one hit
    if (GameState.powerups['shield'] > 0) {
      delete GameState.powerups['shield'];
      updatePowerupBar();
      spawnFloatText(scr.x, scr.y-20, '🛡 BLOCKED!', '#00bcd4');
      particles.push(new ParticleBurst(wp.x,wp.y,wp.z,0x00bcd4));
      triggerCameraShake(0.2,0.2);
      SFX.damage();
      return;
    }

    GameState.combo = 0;
    GameState.lives--;
    updateHUD();
    flashDamage();
    spawnFloatText(scr.x, scr.y-20, '-LIFE', '#ef5350');
    particles.push(new ParticleBurst(wp.x,wp.y,wp.z,0xb71c1c));
    SFX.damage();

    // Boss: hitting boss shot also deals boss damage if crown was thrown (not here)
    // Player hit boss shot → damage player
    if (GameState.lives <= 0) {
      setTimeout(endGame, 350);
    }
  } else if (obj.type === 'COIN') {
    const gain = 5;
    GameState.sessionCoins += gain;
    GameState.totalCoins   += gain;
    updateHUD();
    spawnFloatText(scr.x, scr.y-20, '+'+gain+' COIN', '#ffd740');
    particles.push(new ParticleBurst(wp.x,wp.y,wp.z,0xffd740));
    trackMission('collect_coin');
    SFX.coin();
    saveData();
  } else if (obj.type === 'POWERUP') {
    const type = getNextPowerupType();
    if (type === 'comboboost') {
      GameState.combo = Math.max(GameState.combo, 5);
      updateComboHUD();
      showComboDisplay(5);
    } else {
      GameState.powerups[type] = POWERUP_INFO[type].duration;
    }
    updatePowerupBar();
    spawnFloatText(scr.x, scr.y-20, POWERUP_INFO[type].emoji+' '+POWERUP_INFO[type].label, '#a7ffeb');
    particles.push(new ParticleBurst(wp.x,wp.y,wp.z,0x1de9b6));
    SFX.powerup();
  } else {
    // Good objects
    GameState.combo++;
    if (GameState.combo > GameState.maxCombo) GameState.maxCombo = GameState.combo;

    const basePts = obj.info.points;
    let mult = getComboMultiplier(GameState.combo);
    if (GameState.powerups['doublescore'] > 0) mult *= 2;
    const gained = basePts * mult;
    GameState.score += gained;

    // Level up check
    const prevLv = GameState.level;
    for (let lv = MAX_LEVEL; lv >= 1; lv--) {
      if (GameState.score >= LEVEL_SCORE_THRESHOLDS[lv-1]) { GameState.level=lv; break; }
    }
    if (GameState.level > prevLv) {
      showLevelUpNotif('⬆ LEVEL '+GameState.level+'!');
      SFX.levelup();
      // Check boss spawn
      if (GameState.level === 5 || GameState.level === 10) {
        if (!GameState.bossActive) {
          GameState.bossActive = true;
          const bossIdx = GameState.level === 5 ? 0 : 1;
          GameState.bossFight = new Boss3D(bossIdx);
        }
      }
    }

    updateHUD();
    if (GameState.combo >= 2) showComboDisplay(GameState.combo);

    const colorMap = { STAR:'#ffd740', DIAMOND:'#80deea', HEART:'#f48fb1', CROWN:'#ffd740' };
    const colorHex = { STAR:0xffd740, DIAMOND:0x80deea, HEART:0xf48fb1, CROWN:0xffd740 };
    spawnFloatText(scr.x, scr.y-20, '+'+gained, colorMap[obj.type]||'#fff');
    particles.push(new ParticleBurst(wp.x,wp.y,wp.z, colorHex[obj.type]||0xffffff));

    // Mission tracking
    const missionMap = { STAR:'catch_star', DIAMOND:'catch_diamond', HEART:null, CROWN:'catch_crown' };
    if (missionMap[obj.type]) trackMission(missionMap[obj.type]);
    if (GameState.combo >= 5) trackMission('combo5');

    // SFX
    if      (obj.type==='STAR')    SFX.star();
    else if (obj.type==='DIAMOND') SFX.diamond();
    else if (obj.type==='HEART')   SFX.heart();
    else if (obj.type==='CROWN')   SFX.crown();

    // Crown directly damages boss if active
    if (obj.type==='CROWN' && GameState.bossActive && GameState.bossFight) {
      GameState.bossFight.hit();
    }
  }
}

// ─────────────────────────────────────────────────────────────
// GAME LIFECYCLE
// ─────────────────────────────────────────────────────────────
function startGame() {
  SFX.click();
  // Clear scene objects
  fallingObjects.forEach(o=>o._destroy && o._destroy());
  fallingObjects = [];
  particles.forEach(p=>p._destroy && p._destroy());
  particles = [];
  floatTexts = [];

  if (GameState.bossFight) {
    scene.remove(GameState.bossFight.mesh);
    scene.remove(GameState.bossFight.ring);
    scene.remove(GameState.bossFight.glowLight);
  }

  GameState.score        = 0;
  GameState.lives        = 3;
  GameState.level        = 1;
  GameState.combo        = 0;
  GameState.maxCombo     = 0;
  GameState.running      = true;
  GameState.gameTime     = 45;
  GameState.sessionCoins = 0;
  GameState.powerups     = {};
  GameState.bossActive   = false;
  GameState.bossFight    = null;
  GameState.gamesPlayed++;

  basket.x = basket.targetX = 0;
  basket.group.position.x = 0;
  basket.rebuildSkin();

  spawnTimer       = 0;
  spawnInterval    = 1.4;
  powerupCooldown  = 12;
  coinCooldown     = 5;

  initMissions();
  updateHUD();
  DOM.bossHpbar.classList.remove('show');
  DOM.powerupBar.innerHTML = '';
  showScreen('playing');
  saveData();
}

function pauseGame() {
  if (GameState.screen!=='playing') return;
  GameState.running = false;
  DOM.pauseScore.textContent = GameState.score;
  DOM.pauseLevel.textContent = GameState.level;
  DOM.pauseLives.textContent = GameState.lives;
  DOM.pauseCoins.textContent = GameState.sessionCoins;
  showScreen('pause');
}

function resumeGame() {
  SFX.click();
  GameState.running = true;
  showScreen('playing');
  renderMissions();
}

function endGame() {
  GameState.running = false;
  SFX.gameover();

  const prevBest = getBestScore();
  saveHighScore(GameState.score, GameState.level, GameState.maxCombo);
  loadData(); // merge with existing
  // re-add scores we just saved
  GameState.highScores.push({ score:GameState.score, level:GameState.level, combo:GameState.maxCombo, date:new Date().toLocaleDateString('id-ID') });
  GameState.highScores.sort((a,b)=>b.score-a.score);
  GameState.highScores = GameState.highScores.slice(0,10);

  const isNew = GameState.score > prevBest;

  DOM.goScore.textContent     = GameState.score;
  DOM.goHighscore.textContent = getBestScore();
  DOM.goLevel.textContent     = GameState.level;
  DOM.goCombo.textContent     = 'x'+GameState.maxCombo;
  DOM.goCoins.textContent     = GameState.sessionCoins;
  DOM.newRecordBadge.classList.toggle('hidden', !isNew);

  if      (GameState.score>=100) DOM.goTitle.textContent='🏆 LEGENDARY!';
  else if (GameState.score>=60)  DOM.goTitle.textContent='⭐ AMAZING!';
  else if (GameState.score>=30)  DOM.goTitle.textContent='💫 GREAT JOB!';
  else                           DOM.goTitle.textContent='GAME OVER';

  updateHomeStats();
  renderSkinRow();
  showScreen('gameover');
  saveData();
}

// ─────────────────────────────────────────────────────────────
// INPUT — Keyboard + Mouse
// ─────────────────────────────────────────────────────────────
const keys = {};
document.addEventListener('keydown', e=>{
  keys[e.key] = true;
  if ((e.key==='p'||e.key==='P') && GameState.screen==='playing')  pauseGame();
  if ((e.key==='p'||e.key==='P') && GameState.screen==='pause')    resumeGame();
});
document.addEventListener('keyup', e=>{ keys[e.key]=false; });

// ── Mouse control ──────────────────────────────────────────
// Map mouse X position to basket X position in world space.
// Lane half-width = 7.5 units, screen width = window.innerWidth.
const mouse = { x: window.innerWidth / 2, active: false };

const customCursor = document.getElementById('custom-cursor');
const mouseHint    = document.getElementById('mouse-hint');
let   mouseHintTimer = null;

document.addEventListener('mousemove', e => {
  mouse.x      = e.clientX;
  mouse.active = true;

  // Move custom cursor
  customCursor.style.left = e.clientX + 'px';
  customCursor.style.top  = e.clientY + 'px';

  // Only steer basket when playing
  if (GameState.screen !== 'playing' || !GameState.running) return;

  // Map clientX [0 … innerWidth] → basket targetX [-7.5 … 7.5]
  const halfLane = 7.5;
  const ratio    = e.clientX / window.innerWidth;          // 0..1
  basket.targetX = (ratio * 2 - 1) * halfLane;            // -7.5..7.5

  // Tilt based on direction of mouse movement
  basket.tiltZ = (ratio - 0.5) * -0.22;
});

// Right-click or middle-click: do nothing special
// Left-click on canvas: pause/resume
canvas3D.addEventListener('click', e => {
  // Ignore clicks on UI elements
  if (e.target !== canvas3D) return;

  if (GameState.screen === 'playing' && GameState.running) {
    // Visual click burst
    spawnClickBurst(e.clientX, e.clientY);
    pauseGame();
  } else if (GameState.screen === 'pause') {
    resumeGame();
  }
});

// Show/hide custom cursor and hint during gameplay
function setPlayCursor(active) {
  customCursor.style.display = active ? 'block' : 'none';
  canvas3D.style.cursor      = active ? 'none' : 'default';
}

// Visual click burst on canvas
function spawnClickBurst(cx, cy) {
  const el = document.createElement('div');
  el.className = 'click-burst';
  el.style.left = cx + 'px';
  el.style.top  = cy + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 420);
}

// Show mouse hint for 3 seconds when game starts
function showMouseHint() {
  mouseHint.classList.add('show');
  clearTimeout(mouseHintTimer);
  mouseHintTimer = setTimeout(() => mouseHint.classList.remove('show'), 3000);
}

// Hover sound on buttons
document.querySelectorAll('.btn, .skin-btn').forEach(b=>{
  b.addEventListener('mouseenter', ()=>SFX.hover());
});

// ─────────────────────────────────────────────────────────────
// BUTTON EVENTS
// ─────────────────────────────────────────────────────────────
$('btn-play').addEventListener('click', ()=>{ getAudio(); startGame(); });
$('btn-instructions').addEventListener('click', ()=>{ SFX.click(); $('modal-instructions').classList.remove('hidden'); });
$('btn-highscore').addEventListener('click', ()=>{ SFX.click(); renderHighScoreTable(); $('modal-highscore').classList.remove('hidden'); });

$('close-instructions').addEventListener('click', ()=>{ SFX.click(); $('modal-instructions').classList.add('hidden'); });
$('close-inst-btn').addEventListener('click', ()=>{ SFX.click(); $('modal-instructions').classList.add('hidden'); });
$('close-highscore').addEventListener('click', ()=>{ SFX.click(); $('modal-highscore').classList.add('hidden'); });
$('close-hs-btn').addEventListener('click', ()=>{ SFX.click(); $('modal-highscore').classList.add('hidden'); });
$('clear-hs').addEventListener('click', ()=>{
  SFX.click();
  try { localStorage.removeItem(HS_KEY); } catch {}
  GameState.highScores = [];
  renderHighScoreTable();
  updateHomeStats();
});

$('btn-pause').addEventListener('click', ()=>pauseGame());
$('btn-resume').addEventListener('click', ()=>resumeGame());
$('btn-pause-home').addEventListener('click', ()=>{ SFX.click(); GameState.running=false; showScreen('home'); updateHomeStats(); renderSkinRow(); });

$('btn-play-again').addEventListener('click', ()=>{ getAudio(); startGame(); });
$('btn-go-home').addEventListener('click', ()=>{ SFX.click(); showScreen('home'); updateHomeStats(); renderSkinRow(); });

// ─────────────────────────────────────────────────────────────
// RESIZE
// ─────────────────────────────────────────────────────────────
window.addEventListener('resize', ()=>{
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resizeFloatCanvas();
});

// ─────────────────────────────────────────────────────────────
// MAIN LOOP
// ─────────────────────────────────────────────────────────────
let lastTime = performance.now();

function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);
  const dt = Math.min((timestamp - lastTime)/1000, 0.05);
  lastTime = timestamp;
  const t  = timestamp * 0.001;

  // ── Camera shake ──
  if (cameraShake.active) {
    cameraShake.time -= dt;
    if (cameraShake.time <= 0) {
      cameraShake.active = false;
      camera.position.copy(cameraBasePos);
    } else {
      const s = cameraShake.intensity * (cameraShake.time / 0.42);
      camera.position.x = cameraBasePos.x + (Math.random()-0.5)*s;
      camera.position.y = cameraBasePos.y + (Math.random()-0.5)*s*0.45;
    }
  }

  // ── Background animation ──
  sparkleField.rotation.y += 0.00012;
  sparkleField.rotation.x += 0.00004;

  // Aurora beams pulse
  auroraBeams.forEach(ab=>{
    ab.mat.opacity = ab.baseOpacity + Math.sin(t*0.7+ab.phase)*0.03;
  });

  // Cloud drift
  cloudMeshes.forEach(c=>{
    c.mesh.position.x += c.speed * dt * 0.6;
    if (c.mesh.position.x > 40) c.mesh.position.x = -40;
  });

  // Rainbow particles float up
  const rp = rainbowParticles;
  const rpPos = rp.pts.geometry.attributes.position.array;
  for (let i = 0; i < rpPos.length/3; i++) {
    rpPos[i*3]   += rp.vel[i*3]   * dt;
    rpPos[i*3+1] += rp.vel[i*3+1] * dt;
    rpPos[i*3+2] += rp.vel[i*3+2] * dt;
    if (rpPos[i*3+1] > 22) rpPos[i*3+1] = 0;
  }
  rp.pts.geometry.attributes.position.needsUpdate = true;

  // ── Animate lights ──
  fillLight.position.x = Math.sin(t*0.4)*12;
  rimLight.position.x  = Math.cos(t*0.35)*12;

  if (GameState.running) {
    // ── Game time ──
    GameState.gameTime -= dt;
    if (GameState.gameTime <= 0) {
      GameState.gameTime = 0;
      endGame();
      return;
    }

    // ── Power-up timers ──
    Object.keys(GameState.powerups).forEach(k=>{
      if (GameState.powerups[k] > 0) {
        GameState.powerups[k] -= dt;
        if (GameState.powerups[k] <= 0) delete GameState.powerups[k];
      }
    });
    updatePowerupBar();

    // ── Basket ──
    basket.update(dt, keys);

    // ── Spawn ──
    spawnTimer += dt;
    if (spawnTimer >= spawnInterval) {
      spawnTimer = 0;
      spawnObject();
    }
    if (!GameState.bossActive) {
      maybeCoin(dt);
      maybePowerup(dt);
    }

    // ── Boss ──
    if (GameState.bossActive && GameState.bossFight && GameState.bossFight.alive) {
      GameState.bossFight.update(dt);
    }

    // ── Update objects + collision ──
    for (let i = fallingObjects.length-1; i >= 0; i--) {
      const obj = fallingObjects[i];
      obj.update(dt);
      if (obj.alive && !obj.caught && checkCollision(obj)) {
        handleCatch(obj);
      }
      if (!obj.alive) fallingObjects.splice(i,1);
    }

    // ── Particles ──
    for (let i = particles.length-1; i >= 0; i--) {
      particles[i].update(dt);
      if (!particles[i].alive) particles.splice(i,1);
    }

    // HUD time update
    DOM.hudTime.textContent = Math.ceil(GameState.gameTime)+'s';
    DOM.hudTime.style.color = GameState.gameTime <= 10 ? 'var(--danger)' : 'var(--cyan)';
  }

  // ── Float texts ──
  updateFloatTexts();

  // ── Render ──
  renderer.render(scene, camera);
}

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────
loadData();
updateHomeStats();
renderSkinRow();
showScreen('home');
requestAnimationFrame(gameLoop);
