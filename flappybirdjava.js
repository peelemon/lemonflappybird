const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 450; canvas.height = 800;

// --- ENGINE ÂM THANH (Sử dụng code để tạo tiếng bíp bíp) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, type, duration, vol) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

const sfx = {
    jump: () => playSound(400, 'sine', 0.2, 0.3),
    click: () => playSound(600, 'square', 0.1, 0.2),
    die: () => {
        playSound(300, 'sawtooth', 0.3, 0.3);
        setTimeout(() => playSound(150, 'sawtooth', 0.5, 0.3), 150);
    },
    score: () => playSound(800, 'sine', 0.2, 0.2)
};

// --- LOGIC GAME ---
const skins = [
    { icon: "🐦", name: "Chim" }, { icon: "🧹", name: "Chổi" },
    { icon: "🎾", name: "Tennis" }, { icon: "🤖", name: "Robot" },
    { icon: "⚽", name: "Bóng" }, { icon: "🔥", name: "Lửa" }
];

const pipeColors = ["#FF3131", "#FFD700", "#39FF14", "#00FFFF", "#FF00FF", "#8A2BE2", "#FF5F1F"];
let selectedSkin = skins[0];
let bird, pipes, particles, clouds, stars, gameRunning = false, isNight = false, score = 0, frame = 0;

function initEnv() {
    stars = []; for (let i = 0; i < 50; i++) stars.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height / 1.5, s: Math.random() * 2 });
    clouds = []; for (let i = 0; i < 5; i++) clouds.push({ x: Math.random() * canvas.width, y: Math.random() * 200, speed: 0.2 + Math.random() * 0.3, w: 60 + Math.random() * 40 });
}

class Particle {
    constructor(x, y) { this.x = x; this.y = y; this.size = Math.random() * 6 + 2; this.alpha = 1; }
    update() { this.y += 2; this.alpha -= 0.04; }
    draw() {
        ctx.save(); ctx.globalAlpha = this.alpha; ctx.fillStyle = "white";
        ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
}

class Bird {
    constructor() { this.x = 80; this.y = canvas.height / 2; this.v = 0; }
    draw() {
        ctx.save(); ctx.font = "50px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(selectedSkin.icon, this.x, this.y); ctx.restore();
    }
    update() {
        this.v += 0.3; this.y += this.v;
        if (this.y > canvas.height || this.y < 0) this.die();
    }
    die() {
        if (gameRunning) sfx.die();
        gameRunning = false;
        document.getElementById('finalScore').innerText = score;
        document.getElementById('death-screen').classList.add('active');
    }
}

class Pipe {
    constructor() {
        this.x = canvas.width; this.w = 85; this.gap = 220;
        this.top = Math.random() * (canvas.height - 450) + 100;
        this.color = pipeColors[Math.floor(Math.random() * pipeColors.length)];
        this.passed = false;
    }
    draw() {
        ctx.fillStyle = this.color; ctx.fillRect(this.x, 0, this.w, this.top);
        ctx.fillRect(this.x, this.top + this.gap, this.w, canvas.height);
        ctx.strokeStyle = "white"; ctx.lineWidth = 3;
        ctx.strokeRect(this.x, 0, this.w, this.top); ctx.strokeRect(this.x, this.top + this.gap, this.w, canvas.height);
    }
    update() {
        this.x -= 3.5;
        if (!this.passed && this.x + this.w < bird.x) { score++; this.passed = true; sfx.score(); }
        if (bird.x + 20 > this.x && bird.x - 20 < this.x + this.w) {
            if (bird.y - 20 < this.top || bird.y + 20 > this.top + this.gap) bird.die();
        }
    }
}

function drawBG() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (isNight) {
        ctx.fillStyle = "#050912"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "white"; stars.forEach(s => ctx.fillRect(s.x, s.y, s.s, s.s));
        ctx.fillStyle = "#f1c40f"; ctx.beginPath(); ctx.arc(350, 100, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#050912"; ctx.beginPath(); ctx.arc(370, 90, 40, 0, Math.PI * 2); ctx.fill();
    } else {
        ctx.fillStyle = "#4facfe"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ffdd00"; ctx.beginPath(); ctx.arc(80, 80, 50, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        clouds.forEach(c => { ctx.beginPath(); ctx.arc(c.x, c.y, c.w / 2, 0, Math.PI * 2); ctx.fill(); c.x -= c.speed; if (c.x + c.w < 0) c.x = canvas.width + 50; });
    }
}

function loop() {
    if (!gameRunning) return;
    drawBG();
    pipes.forEach((p, i) => { p.update(); p.draw(); if (p.x + p.w < -100) pipes.splice(i, 1); });
    if (frame % 90 === 0) pipes.push(new Pipe());
    particles.forEach((p, i) => { p.update(); p.draw(); if (p.alpha <= 0) particles.splice(i, 1); });
    bird.update(); bird.draw();
    ctx.fillStyle = "white"; ctx.font = "bold 50px Arial"; ctx.textAlign = "center";
    ctx.fillText(score, canvas.width / 2, 80);
    frame++; requestAnimationFrame(loop);
}

function jump() {
    if (gameRunning) {
        bird.v = -7; sfx.jump();
        for (let i = 0; i < 7; i++) particles.push(new Particle(bird.x, bird.y + 20));
    }
}

// Xử lý AudioContext bị chặn do trình duyệt
function resumeAudio() { if (audioCtx.state === 'suspended') audioCtx.resume(); }

window.addEventListener('pointerdown', (e) => {
    resumeAudio();
    if (e.target.tagName !== 'BUTTON') jump();
});
window.addEventListener('keydown', (e) => {
    resumeAudio();
    if (e.code === 'Space') jump();
});

document.getElementById('main-play-button').onclick = () => {
    sfx.click();
    isNight = Math.random() > 0.5; initEnv();
    bird = new Bird(); pipes = []; particles = []; score = 0; frame = 0;
    gameRunning = true; document.querySelectorAll('.overlay').forEach(o => o.classList.remove('active'));
    loop();
};

document.getElementById('skin-button').onclick = () => {
    sfx.click();
    document.getElementById('welcome-screen').classList.remove('active');
    document.getElementById('skin-screen').classList.add('active');
    const grid = document.getElementById('skinGrid'); grid.innerHTML = '';
    skins.forEach(s => {
        const d = document.createElement('div'); d.className = `skin-item ${s === selectedSkin ? 'selected' : ''}`;
        d.innerHTML = `<div>${s.icon}</div><small>${s.name}</small>`;
        d.onclick = () => { sfx.click(); selectedSkin = s; document.getElementById('back-button').click(); };
        grid.appendChild(d);
    });
};

document.getElementById('back-button').onclick = () => { sfx.click(); document.getElementById('skin-screen').classList.remove('active'); document.getElementById('welcome-screen').classList.add('active'); };
document.getElementById('restart-button').onclick = () => { sfx.click(); document.getElementById('death-screen').classList.remove('active'); document.getElementById('welcome-screen').classList.add('active'); };