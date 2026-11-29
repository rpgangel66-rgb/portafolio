/* LOSTMEDIA · kiddwero · GRo0
   Todo lo que hay que cambiar está en CONFIG. */
const CONFIG = {
  artista: 'KIDDWERO',
  cancion: 'GRo0',
  productor: 'prod. @bruno4vr_',
  audio: 'audio/gro0.mp3',           // avance: solo los primeros 45 s (la rola completa NO va en el sitio)
  ambiente: 'audio/pasillo.mp3',     // la misma rola, lenta y al revés
  sample: 'audio/sample.mp3',         // el sample de estonotesale: de fondo, limpio en los puntos tranquilos
  // PNG pegados en las paredes de los pasillos (agrega los que mande kiddwero)
  // fotos pegadas en las paredes; los monitos del colectivo salen en ciertos puntos clave
  posters: ['img/s-ninos.jpg', 'img/screamer-cara.jpg', 'img/s-ojo.jpg', 'img/manq-2.png', 'img/s-nino.jpg', 'img/s-maniqui.jpg', 'img/s-mascara.jpg'],
  monitos: ['img/kiddwero.png', 'img/bruno.png', 'img/prodtrash.png'],
  // los que aparecen parados al fondo del pasillo y se esfuman
  apariciones: ['img/manq-1.png', 'img/cara-mascara.png', 'img/manq-4.png', 'img/cara-mascara.png'],
  // texturas de Bruno: pared de hospital, pared con sangre, piso y techo
  texturas: { pared: 'img/tex-pared.jpg', sangre: 'img/tex-sangre.jpg', piso: 'img/tex-piso.jpg', techo: 'img/tex-techo.jpg' },
  acosador: 'img/manq-3.png',         // el que te sigue lento a unos pasos, sin alcanzarte
  tapiz: 'img/tapiz.png',             // paredes del cuarto de maniquíes (estilo mundo 3D de chat de los 90)
  chat: [
    ['kiddwero', '¿hay alguien?'],
    ['bruno4vr_', 'aquí'],
    ['trash', 'no te muevas'],
    ['kiddwero', 'no les des la espalda'],
    ['???', 'ya te vimos'],
  ],
  maniquies: ['img/manq-1.png', 'img/manq-2.png', 'img/manq-3.png', 'img/manq-4.png'],
  // el screamer va pasando por estas imágenes en orden (la foto de kiddwero se queda más tiempo)
  // niños con máscaras de carnaval, Dinamarca, años 30 (Biblioteca Real Danesa, dominio público, vía Wikimedia Commons)
  screamer: ['img/s-mascara.jpg'],
  // fotos de kiddwero: la cara se deforma hasta quedar en pura boca (en orden).
  // Salen de golpe mientras caminas, como en Sad Satan, cada vez más deformes; la última se guarda para el screamer
  caraDeforme: ['img/cara-1.png', 'img/cara-2.png', 'img/cara-3.png', 'img/cara-4.png', 'img/cara-5.png'],
  caraFinal: 'img/cara-mascara.png',  // la cara que aparece frente a ti al voltear de regreso
  // sustos rápidos si te metes muy hondo en un callejón sin salida (máx. 2 por partida)
  sustos: ['img/s-ninos.jpg', 'img/s-maniqui.jpg', 'img/s-nino.jpg'],
  // clips raros que cortan el juego conforme avanzas por el camino (en orden) y uno si te pierdes mucho
  clips: ['video/clip-ojo.mp4', 'video/clip-cuerpo.mp4', 'video/clip-aguja.mp4', 'video/clip-dormido.mp4', 'video/clip-mesa.mp4', 'video/clip-mirada.mp4'],
  clipPerdido: 'video/clip-cabeza.mp4',
  fecha: 'LOSTMEDIA · EP · muy pronto',
  links: [
    { label: '@kiddwero', url: 'https://instagram.com/kiddwero' },
    { label: '@bruno4vr_', url: 'https://instagram.com/bruno4vr_' },
    { label: 'Trash (@prodtrash07)', url: 'https://instagram.com/prodtrash07' },
    { label: 'PRE-SAVE', url: '#' },
  ],
};

const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const isHttp = /^https?:/.test(location.protocol);

function loadImg(src) {
  return new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}
const IMGS = {};
const imgsReady = Promise.all(
  [...new Set([...CONFIG.posters, ...CONFIG.monitos, ...CONFIG.apariciones, ...CONFIG.maniquies, ...CONFIG.screamer, ...CONFIG.caraDeforme, ...CONFIG.sustos, CONFIG.tapiz, CONFIG.caraFinal, CONFIG.acosador, ...Object.values(CONFIG.texturas)])]
    .map((s) => loadImg(s).then((i) => { IMGS[s] = i; }))
);

function distCurve(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / n) * 2 - 1; c[i] = ((Math.PI + k) * x) / (Math.PI + k * Math.abs(x)); }
  return c;
}

/* =========================================================
   AUDIO
   ========================================================= */
const A = {
  ctx: null,
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    const c = (this.ctx = new C());
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -10;
    this.comp.ratio.value = 6;
    this.master = c.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(this.comp);
    this.comp.connect(c.destination);
    const len = c.sampleRate * 2;
    this.nbuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.nbuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = this.noise(), hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 700;
    this.stG = c.createGain();
    this.stG.gain.value = 0;
    s.connect(hp).connect(this.stG).connect(this.master);
    this.base = 0;
  },
  now() { return this.ctx.currentTime; },
  noise() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.nbuf;
    s.loop = true;
    s.start();
    return s;
  },
  setStatic(v, k = 0.06) { this.stG.gain.setTargetAtTime(v, this.now(), k); },
  setBase(v) { this.base = v; this.setStatic(v); },
  burst(ms = 400, vol = 0.45) {
    this.setStatic(vol, 0.004);
    clearTimeout(this._bt);
    this._bt = setTimeout(() => this.setStatic(this.base, 0.03), ms);
  },
  hum(on) {
    const c = this.ctx;
    if (on && !this._hum) {
      const g = c.createGain(), o = c.createOscillator(), g1 = c.createGain();
      g.gain.value = 0;
      g.gain.setTargetAtTime(1, this.now(), 0.4);
      o.frequency.value = 60;
      g1.gain.value = 0.03;
      o.connect(g1).connect(g);
      g.connect(this.master);
      o.start();
      this._hum = { g, o };
    } else if (!on && this._hum) {
      const h = this._hum;
      this._hum = null;
      h.g.gain.setTargetAtTime(0, this.now(), 0.05);
      setTimeout(() => h.o.stop(), 400);
    }
  },
  tone1k() {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = 1000;
    g.gain.value = 0.11;
    o.connect(g).connect(this.master);
    o.start();
    return () => { g.gain.setTargetAtTime(0, this.now(), 0.01); o.stop(this.now() + 0.1); };
  },
  thump(f = 70, v = 0.5) {
    const c = this.ctx, t = this.now(), o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.35);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.5);
  },
  // pisada sobre piso de hospital: golpe de tacón + golpe seco en azulejo + eco corto de pasillo
  step(v = 0.78, pitch = 1, isStalker = false) {
    const c = this.ctx, t = this.now();
    this._foot = !this._foot;
    const p = pitch * (this._foot ? 0.94 : 1.06) * (0.96 + Math.random() * 0.08);
    // 1. peso del tacón (golpe grave corto)
    const o = c.createOscillator(), og = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime((isStalker ? 115 : 155) * p, t);
    o.frequency.exponentialRampToValueAtTime((isStalker ? 38 : 48) * p, t + 0.055);
    og.gain.setValueAtTime(v * (isStalker ? 0.56 : 0.44), t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    o.connect(og).connect(this.master);
    o.start(t);
    o.stop(t + 0.08);
    // ayudante para transientes de ruido filtrado (suela, roce y eco de pasillo)
    const hit = (delay, freq, q, dur, amp) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.nbuf;
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const t0 = t + delay;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      s.connect(f).connect(g).connect(this.master);
      s.start(t0, Math.random() * 1.4, dur + 0.02);
    };
    // 2. golpe seco en loseta (se escucha bien tanto en audífonos como en bocina de cel)
    hit(0, (isStalker ? 760 : 1260) * p, 1.5, 0.062, v * 0.96);
    // 3. chasquido agudo de suela dura
    hit(0.002, (isStalker ? 1750 : 2600) * p, 2.2, 0.032, v * 0.52);
    // 4. apoyo de la punta / polvo del piso
    hit(0.034, (isStalker ? 980 : 1620) * p, 1.8, 0.044, v * 0.26);
    // 5. eco suave del pasillo vacío
    hit(isStalker ? 0.115 : 0.095, (isStalker ? 660 : 1040) * p, 1.2, 0.085, v * (isStalker ? 0.34 : 0.24));
  },
  // sonido de embestida cuando la cara se lanza hacia ti al final
  lunge(d = 0.3) {
    const c = this.ctx, t = this.now(), out = c.createGain();
    out.gain.setValueAtTime(0.15, t);
    out.gain.exponentialRampToValueAtTime(1.15, t + d);
    out.gain.exponentialRampToValueAtTime(0.001, t + d + 0.05);
    const sh = c.createWaveShaper();
    sh.curve = distCurve(280);
    sh.connect(out).connect(this.master);
    [135, 203, 311].forEach((f0, j) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = j % 2 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f0 * 8.5, t + d);
      g.gain.value = 0.22;
      o.connect(g).connect(sh);
      o.start(t);
      o.stop(t + d + 0.05);
    });
    const ns = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain();
    ns.buffer = this.nbuf;
    ns.loop = true;
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(3600, t + d);
    ng.gain.value = 0.9;
    ns.connect(bp).connect(ng).connect(sh);
    ns.start(t);
    ns.stop(t + d + 0.05);
    this.thump(42, 1);
  },
  blip() {
    const c = this.ctx, t = this.now(), o = c.createOscillator(), g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1320, t);
    o.frequency.setValueAtTime(990, t + 0.05);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.13);
  },
  drone() {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 160;
    g.gain.value = 0;
    lp.connect(g).connect(this.master);
    const os = [55, 55.6, 82.4, 110.9].map((f) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(lp);
      o.start();
      return o;
    });
    return {
      set: (v) => {
        const t = this.now();
        g.gain.setTargetAtTime(v * 0.16, t, 0.15);
        lp.frequency.setTargetAtTime(160 + v * 1400, t, 0.15);
      },
      stop: () => {
        g.gain.setTargetAtTime(0, this.now(), 0.02);
        setTimeout(() => os.forEach((o) => o.stop()), 300);
      },
    };
  },
  silence() {
    this.setBase(0);
    this.setStatic(0, 0.005);
    this.hum(false);
  },
  scream(d = 1.6) {
    const c = this.ctx, t = this.now(), out = c.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(1.15, t + 0.006);
    out.gain.setValueAtTime(1.1, t + d - 0.28);
    out.gain.exponentialRampToValueAtTime(0.001, t + d);
    const sh = c.createWaveShaper();
    sh.curve = distCurve(420);
    sh.connect(out).connect(this.master);
    [290, 433, 617, 912, 1340, 1890, 2480].forEach((f, j) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = j % 2 ? 'sawtooth' : 'square';
      for (let k = 0; k < d; k += 0.025) o.frequency.setValueAtTime(f * (0.76 + Math.random() * 0.55) * (1 + k * 0.42), t + k);
      g.gain.value = 0.14;
      o.connect(g).connect(sh);
      o.start(t);
      o.stop(t + d);
    });
    const ns = this.noise(), bp = c.createBiquadFilter(), ng = c.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 0.55;
    ng.gain.value = 0.95;
    ns.connect(bp).connect(ng).connect(sh);
    setTimeout(() => ns.stop(), d * 1000 + 50);
    this.thump(42, 1);
    setTimeout(() => { if (this.ctx) this.thump(52, 0.85); }, 130);
  },
  connectSong(el) {
    if (this.songSrc || !isHttp) return;
    try {
      this.songSrc = this.ctx.createMediaElementSource(el);
      this.an = this.ctx.createAnalyser();
      this.an.fftSize = 2048;
      this.songSrc.connect(this.an);
      this.an.connect(this.ctx.destination);
    } catch { this.an = null; }
  },
};

// ambiente de los pasillos: el sample de fondo + la rola lenta y al revés abajo.
// Con ruido todo se ensucia y se apaga; en los puntos tranquilos se oye limpio.
const Amb = {
  start() {
    const c = A.ctx;
    const el = (this.el = new Audio(CONFIG.ambiente));
    el.loop = true;
    el.preservesPitch = el.mozPreservesPitch = el.webkitPreservesPitch = false;
    if (CONFIG.sample) {
      this.smp = new Audio(CONFIG.sample);
      this.smp.loop = true;
    }
    if (isHttp) {
      try {
        const src = c.createMediaElementSource(el);
        this.dry = c.createGain();
        this.wet = c.createGain();
        this.lp = c.createBiquadFilter();
        this.lp.type = 'lowpass';
        this.songG = c.createGain();
        this.songG.gain.value = this.smp ? 0.28 : 1;
        const sh = c.createWaveShaper();
        sh.curve = distCurve(80);
        src.connect(this.dry).connect(this.lp);
        src.connect(sh).connect(this.wet).connect(this.lp);
        this.lp.connect(this.songG).connect(A.master);
        if (this.smp) {
          const s2 = c.createMediaElementSource(this.smp);
          this.sLp = c.createBiquadFilter();
          this.sLp.type = 'lowpass';
          this.sG = c.createGain();
          this.sG.gain.value = 0.85;
          s2.connect(this.sLp).connect(this.sG).connect(A.master);
        }
        this.routed = true;
      } catch {}
    }
    if (this.smp && !this.routed) this.smp.volume = 0;
    el.play().catch(() => {});
    if (this.smp) this.smp.play().catch(() => {});
  },
  set(noise, calm, vol = 1) {
    if (!this.el) return;
    const t = A.now();
    if (this.routed) {
      this.songG.gain.setTargetAtTime((this.smp ? 0.25 : 0.9) * vol, t, 0.5);
      this.dry.gain.setTargetAtTime(1 - noise * 0.55, t, 0.2);
      this.wet.gain.setTargetAtTime(noise * 0.45, t, 0.2);
      this.lp.frequency.setTargetAtTime(700 + (1 - noise) * 7000, t, 0.3);
      if (this.sG) {
        this.sG.gain.setTargetAtTime((0.85 + 0.4 * calm) * vol, t, 0.3);
        this.sLp.frequency.setTargetAtTime(1800 + (1 - noise) * 12000, t, 0.3);
      }
    } else {
      this.el.volume = (this.smp ? 0.3 : 0.8) * (0.5 + 0.5 * (1 - noise)) * vol;
      if (this.smp) this.smp.volume = Math.min(1, 0.5 + 0.35 * calm) * vol;
    }
    this.el.playbackRate = Math.max(0.6, 1 - noise * 0.14 + Math.sin(performance.now() / 650) * noise * 0.05);
  },
  fade() {
    if (this.routed) {
      const t = A.now();
      this.songG.gain.setTargetAtTime(0, t, 0.35);
      if (this.sG) this.sG.gain.setTargetAtTime(0, t, 0.35);
    } else {
      if (this.el) this.el.volume = 0.15;
      if (this.smp) this.smp.volume = 0.15;
    }
  },
  stop() {
    if (this.el) this.el.pause();
    if (this.smp) this.smp.pause();
  },
};

/* =========================================================
   CAPAS DE TV
   ========================================================= */
const grain = $('#grain'), gx = grain.getContext('2d');
grain.width = 160; grain.height = 120;
const gImg = gx.createImageData(160, 120);
let osdStart = 0, osdOn = false;
const osd = $('#osd');

function fmt(s, h) {
  s = Math.max(0, Math.floor(s));
  const m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0');
  return h ? `${Math.floor(s / 3600)}:${String(m).padStart(2, '0')}:${ss}` : `${Math.floor(s / 60)}:${ss}`;
}

let frame = 0;
function tvLoop(t) {
  frame++;
  if (frame % 2 === 0) {
    const d = gImg.data;
    for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    gx.putImageData(gImg, 0, 0);
  }
  if (osdOn) $('#osd-tc').textContent = 'SP ' + fmt((t - osdStart) / 1000, true);
  requestAnimationFrame(tvLoop);
}
requestAnimationFrame(tvLoop);

function show(id) { document.querySelectorAll('.scene').forEach((s) => s.classList.toggle('on', s.id === id)); }
function setOsd(on, label) {
  osdOn = on;
  osd.classList.toggle('on', on);
  if (label) $('#osd-play').textContent = label;
  if (on && !osdStart) osdStart = performance.now();
}
async function snow(ms = 450, vol = 0.45) {
  document.body.classList.add('snow');
  if (A.ctx) A.burst(ms, vol);
  await sleep(ms);
  document.body.classList.remove('snow');
}
function tear() {
  const tv = $('#tv');
  tv.classList.remove('tear');
  void tv.offsetWidth;
  tv.classList.add('tear');
  setTimeout(() => tv.classList.remove('tear'), 220);
}

document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'no te vayas' : 'LOSTMEDIA'; });
console.log('%cte estamos viendo.', 'font:16px monospace;color:#f22;background:#000;padding:6px 10px');

/* =========================================================
   INTRO
   ========================================================= */
async function typeInto(el, lines, speed = 20) {
  el.innerHTML = '';
  const caret = document.createElement('span');
  caret.className = 'caret';
  for (const ln of lines) {
    const span = document.createElement('span');
    el.appendChild(span);
    el.appendChild(caret);
    for (const ch of ln.t) {
      span.textContent += ch;
      await sleep(ch === ' ' ? speed * 0.6 : speed);
    }
    span.textContent += '\n';
    await sleep(ln.pause || 220);
  }
}

async function sceneBars() {
  show('s-bars');
  const stop = A.tone1k();
  await sleep(1100);
  stop();
}

async function sceneCard() {
  show('s-card');
  A.hum(true);
  await typeInto($('#card-text'), [
    { t: 'encontramos esta cinta en una caja.', pause: 300 },
    { t: 'adentro venía un juego.', pause: 300 },
    { t: 'nadie sabe quién lo hizo.', pause: 900 },
  ]);
  A.hum(false);
}

// un momento en negro con la firma de Angel, antes de KIDDWERO PRESENTA
async function sceneFirma() {
  show('s-firma');
  const t = $('#firma-t');
  await sleep(500);
  t.classList.add('on');
  await sleep(2600);
  t.classList.remove('on');
  await sleep(600);
}

// pantalla de carga del juego encontrado (se traba en 87%)
async function sceneBoot() {
  show('s-boot');
  const fill = $('#boot-fill'), s = $('#boot-s');
  for (const p of [9, 26, 33, 61, 87]) {
    fill.style.width = p + '%';
    A.blip();
    await sleep(150 + Math.random() * 150);
  }
  await sleep(650);
  s.textContent = 'nivel 1';
  fill.style.width = '100%';
  A.thump(60, 0.35);
  await sleep(400);
}

// metraje de dominio público: "Operation Cue" (1955) y "Photographic Studies in Hypnosis" (1938), Prelinger Archives
async function playTape() {
  const v = $('#tape'), pres = $('#presenta');
  if (v.error) { // sin video: solo el letrero sobre negro
    show('none');
    pres.classList.add('on');
    A.thump(45, 0.6);
    await sleep(2600);
    pres.classList.remove('on');
    return;
  }
  show('s-tape');
  const presT = setTimeout(() => { pres.classList.add('on'); A.thump(45, 0.6); A.burst(120, 0.4); }, 450);
  try { v.currentTime = 0; } catch {}
  const d = A.drone();
  d.set(0.3);
  A.setBase(0.05);
  const cuts = [0.9, 2.15, 3.0, 4.4, 5.1];
  let ci = 0, live = true;
  (function watch() {
    if (!live) return;
    if (ci < cuts.length && v.currentTime >= cuts[ci]) {
      ci++;
      A.burst(80, 0.5);
      A.thump(50, 0.35);
      d.set(0.3 + ci * 0.14);
      if (ci % 2) tear();
    }
    requestAnimationFrame(watch);
  })();
  await new Promise((r) => {
    v.onended = r;
    v.onerror = r;
    setTimeout(r, 7500);
    v.play().catch(r);
  });
  live = false;
  clearTimeout(presT);
  pres.classList.remove('on');
  d.stop();
  A.setBase(0);
}

// la ventanita de chat del cuarto final
const Chat = {
  async start() {
    const box = $('#chat'), log = $('#chat-log');
    box.hidden = false;
    log.innerHTML = '';
    this.on = true;
    for (const [u, m] of CONFIG.chat) {
      await sleep(1400);
      if (!this.on) return;
      const p = document.createElement('p'), b = document.createElement('b');
      b.textContent = u + ': ';
      p.append(b, m);
      log.appendChild(p);
      log.scrollTop = log.scrollHeight;
      A.blip();
    }
  },
  add(u, m) {
    this.on = false;
    const log = $('#chat-log'), p = document.createElement('p'), b = document.createElement('b');
    b.textContent = u + ': ';
    p.append(b, m);
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
    A.blip();
  },
  stop() { this.on = false; $('#chat').hidden = true; },
};

/* =========================================================
   PASILLOS · primera persona, blanco y negro, con ruido
   ========================================================= */
const Maze = (() => {
  // MW×MH es el laberinto; a la derecha hay 4 columnas más para la habitación oculta
  const CW = 12, CH = 12, MW = CW * 2 + 1, MH = CH * 2 + 1, GW = MW + 4, GH = MH;
  const FOG = 6.5;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const CALM_LINES = ['aquí está tranquilo.', 'sigue.', 'no te detengas.', 'ya casi.'];
  let cv, ctx, W, H, img, buf32, zbuf, spot, planeLen, noiseFrames = [];
  let mmWrap, mmCv, mmCtx, mmBtn, mmBound = false, seen;
  let grid, path, offDist, calmSet, calmIdx, room, exit, pathIdx, clipQ = [], bloodMap, stalker, hid;
  let tex = {}, faceTex = new Map(), sprites = [], mannequins = [], arrowFaces = [], monitoFaces = [];
  let raf = 0, last = 0, done, drone, ampT = 0;
  const keys = {}, joy = { fwd: 0, turn: 0, look: 0 };
  const coarse = matchMedia('(pointer: coarse)').matches;
  const st = {};
  const cap = () => $('#maze-cc');

  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // 1 = pared, 2 = pared falsa (se ve como pared pero se puede atravesar)
  const isWall = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH || grid[y][x] !== 0;
  const isSolid = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH || grid[y][x] === 1;
  const inRoom = (x, y) => x >= room.x0 && x <= room.x1 && y >= room.y0 && y <= room.y1;
  const inHid = (x, y) => !!hid && x >= hid.x0 && x <= hid.x1 && y >= hid.y0 && y <= hid.y1;

  function bfs(sources) {
    const dist = new Int16Array(GW * GH).fill(-1), prev = new Int32Array(GW * GH).fill(-1), q = [];
    for (const [x, y] of sources) { dist[y * GW + x] = 0; q.push(y * GW + x); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % GW, y = (i / GW) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, ni = ny * GW + nx;
        if (!isWall(nx, ny) && dist[ni] < 0) { dist[ni] = dist[i] + 1; prev[ni] = i; q.push(ni); }
      }
    }
    return { dist, prev };
  }

  // ---------- texturas ----------
  function valueNoise(R, n, cell) {
    const m = n / cell, g = Array.from({ length: m * m }, R);
    return (x, y) => {
      const gx = x / cell, gy = y / cell, x0 = gx | 0, y0 = gy | 0, fx = gx - x0, fy = gy - y0;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = g[(y0 % m) * m + (x0 % m)], b = g[(y0 % m) * m + ((x0 + 1) % m)];
      const c = g[((y0 + 1) % m) * m + (x0 % m)], d = g[((y0 + 1) % m) * m + ((x0 + 1) % m)];
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }
  function genWall(R, n = 64) {
    const d = new Float32Array(n * n), n1 = valueNoise(R, n, 16), n2 = valueNoise(R, n, 4);
    const drips = Array.from({ length: 6 }, () => ({ x: (R() * n) | 0, len: 8 + R() * 30, w: 1 + ((R() * 2) | 0) }));
    const band = Math.floor(n * 0.62);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let v = 0.5 + (n1(x, y) - 0.5) * 0.3 + (n2(x, y) - 0.5) * 0.14;
      if (y > band) v *= 0.68;
      if (y === band || y === band + 1) v = 0.24;
      for (const dr of drips) if (x >= dr.x && x < dr.x + dr.w && y < dr.len) v *= 0.72 + (y / dr.len) * 0.2;
      d[y * n + x] = Math.max(0, v + (R() - 0.5) * 0.07);
    }
    return { n, d };
  }
  function genFloor(R, n = 32) {
    const d = new Float32Array(n * n), n1 = valueNoise(R, n, 8);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const tile = (((x >> 4) + (y >> 4)) & 1) ? 0.34 : 0.26;
      const grout = (x % 16 === 0 || y % 16 === 0) ? 0.55 : 1;
      d[y * n + x] = (tile + (n1(x, y) - 0.5) * 0.12 + (R() - 0.5) * 0.05) * grout;
    }
    return { n, d };
  }
  function genCeil(R, n = 32) {
    const d = new Float32Array(n * n), n1 = valueNoise(R, n, 8);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const line = (x === 0 || y === 0) ? 0.5 : 1;
      d[y * n + x] = (0.3 + (n1(x, y) - 0.5) * 0.15) * line;
    }
    return { n, d };
  }
  // texturas a color para el cuarto (mundo 3D de chat abandonado)
  function colorTex(image, n) {
    if (!image) return null;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const x = c.getContext('2d');
      x.drawImage(image, 0, 0, n, n);
      return { n, c: new Uint32Array(x.getImageData(0, 0, n, n).data.slice().buffer) };
    } catch { return null; }
  }
  const rgb = (r, g, b) => 0xff000000 | (Math.min(255, Math.max(0, b | 0)) << 16) | (Math.min(255, Math.max(0, g | 0)) << 8) | Math.min(255, Math.max(0, r | 0));
  function genRoomFloor(R, n = 32) {
    const c = new Uint32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const line = x % 16 === 0 || y % 16 === 0, alt = ((x >> 4) + (y >> 4)) & 1, j = (R() - 0.5) * 18;
      c[y * n + x] = line ? rgb(150 + j, 205 + j, 255) : alt ? rgb(30 + j, 95 + j, 205 + j) : rgb(45 + j, 120 + j, 230 + j);
    }
    return { n, c };
  }
  function genRoomSky(R, n = 32) {
    const c = new Uint32Array(n * n), cl = valueNoise(R, n, 8);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const w = Math.max(0, cl(x, y) - 0.55) * 2.4;
      c[y * n + x] = rgb(110 + w * 140, 165 + w * 90, 235 + w * 20);
    }
    return { n, c };
  }
  function genRoomWall(R, n = 64) {
    const c = new Uint32Array(n * n), pal = [[220, 50, 50], [250, 210, 40], [40, 170, 90], [60, 90, 220]];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = pal[((x >> 4) + (y >> 4)) & 3]; c[y * n + x] = rgb(p[0], p[1], p[2]); }
    return { n, c };
  }

  // pasa una textura gris generada a color (respaldo si no cargan las fotos)
  function g2c(t) {
    const c = new Uint32Array(t.n * t.n);
    for (let i = 0; i < c.length; i++) { const v = (t.d[i] * 255) | 0; c[i] = rgb(v * 0.95, v, v * 0.9); }
    return { n: t.n, c };
  }
  function posterTex(base, image, R) {
    const n = base.n, c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'), id = x.createImageData(n, n);
    new Uint32Array(id.data.buffer).set(base.c);
    x.putImageData(id, 0, 0);
    if (image) {
      const box = n * 0.66, s = Math.min(box / image.naturalWidth, box / image.naturalHeight);
      const w = image.naturalWidth * s, h = image.naturalHeight * s;
      x.save();
      x.translate(n / 2 + (R() - 0.5) * 8, n * 0.4);
      x.rotate((R() - 0.5) * 0.12);
      if (!/\.png$/i.test(image.src)) { x.fillStyle = '#111'; x.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); }
      x.drawImage(image, -w / 2, -h / 2, w, h);
      x.restore();
    }
    try {
      return { n, c: new Uint32Array(x.getImageData(0, 0, n, n).data.slice().buffer) };
    } catch { return base; } // abierto como archivo: el navegador no deja leer la imagen
  }
  // flecha pintada a mano en rojo oscuro/sangre sobre la pared del hospital (dir: 1 derecha, -1 izquierda)
  function arrowTex(base, dir, R) {
    const n = base.n, c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'), id = x.createImageData(n, n);
    new Uint32Array(id.data.buffer).set(base.c);
    x.putImageData(id, 0, 0);
    const cy = n * (0.37 + (R() - 0.5) * 0.05);
    const x0 = dir > 0 ? n * 0.18 : n * 0.82;
    const x1 = dir > 0 ? n * 0.80 : n * 0.20;
    const head = n * 0.18 * dir;
    const strokeArrow = (color, lw, jx, jy) => {
      x.strokeStyle = color;
      x.lineWidth = lw;
      x.lineCap = 'round';
      x.lineJoin = 'round';
      x.beginPath();
      x.moveTo(x0 + jx, cy + jy + (R() - 0.5) * 5);
      x.quadraticCurveTo(n * 0.5 + jx, cy + jy + (R() - 0.5) * 8, x1 + jx, cy + jy);
      x.stroke();
      x.beginPath();
      x.moveTo(x1 - head + jx, cy - n * 0.13 + jy);
      x.lineTo(x1 + jx, cy + jy);
      x.lineTo(x1 - head + jx, cy + n * 0.13 + jy);
      x.stroke();
    };
    x.save();
    x.globalAlpha = 0.88;
    strokeArrow('#360404', n * 0.075, 2, 2);
    strokeArrow('#7c0d0d', n * 0.05, 0, 0);
    strokeArrow('#a61717', n * 0.024, -1, -1);
    // escurrimientos de pintura/sangre desde la flecha
    x.fillStyle = 'rgba(110, 12, 12, .72)';
    for (let k = 0; k < 5; k++) {
      const dx = x0 + (x1 - x0) * (0.15 + R() * 0.78);
      const dh = n * (0.06 + R() * 0.14);
      const dw = 2 + R() * 3;
      x.fillRect(dx, cy + n * 0.02, dw, dh);
    }
    x.restore();
    try {
      return { n, c: new Uint32Array(x.getImageData(0, 0, n, n).data.slice().buffer) };
    } catch { return base; }
  }
  // monitos del colectivo (kiddwero, Bruno, Trash) pintados como gis/marcador en paredes específicas
  function monitoTex(base, imgs, R) {
    const valid = imgs.filter(Boolean);
    if (!valid.length) return base;
    const n = base.n, c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'), id = x.createImageData(n, n);
    new Uint32Array(id.data.buffer).set(base.c);
    x.putImageData(id, 0, 0);
    x.save();
    x.globalAlpha = 0.92;
    x.shadowColor = 'rgba(0, 0, 0, .82)';
    x.shadowBlur = 4;
    x.shadowOffsetX = 2;
    x.shadowOffsetY = 2;
    if (valid.length === 1) {
      const im = valid[0], box = n * 0.68, s = Math.min(box / im.naturalWidth, box / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      x.translate(n / 2 + (R() - 0.5) * 6, n * 0.44);
      x.rotate((R() - 0.5) * 0.09);
      x.drawImage(im, -w / 2, -h / 2, w, h);
    } else {
      // los tres juntos antes del cuarto final (bruno, kiddwero al centro, trash)
      const slots = [
        { cx: n * 0.21, cy: n * 0.48, box: n * 0.44, rot: -0.05 },
        { cx: n * 0.50, cy: n * 0.42, box: n * 0.56, rot: 0.02 },
        { cx: n * 0.79, cy: n * 0.48, box: n * 0.44, rot: 0.05 },
      ];
      valid.slice(0, 3).forEach((im, idx) => {
        const sl = slots[idx], s = Math.min(sl.box / im.naturalWidth, sl.box / im.naturalHeight);
        const w = im.naturalWidth * s, h = im.naturalHeight * s;
        x.save();
        x.translate(sl.cx, sl.cy);
        x.rotate(sl.rot);
        x.drawImage(im, -w / 2, -h / 2, w, h);
        x.restore();
      });
    }
    x.restore();
    try {
      return { n, c: new Uint32Array(x.getImageData(0, 0, n, n).data.slice().buffer) };
    } catch { return base; }
  }
  // pentagrama rojo pintado en el piso de la habitación oculta (lit: ya despertó)
  function pentaTex(floor, lit) {
    const n = 192, c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'), id = x.createImageData(n, n), d = new Uint32Array(id.data.buffer), fn = floor.n;
    for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) d[yy * n + xx] = floor.c[(yy % fn) * fn + (xx % fn)];
    x.putImageData(id, 0, 0);
    const cx = n / 2, cy = n / 2, r = n * 0.36;
    x.save();
    x.strokeStyle = lit ? '#ff2a1a' : '#7a0b0b';
    x.shadowColor = lit ? 'rgba(255, 40, 20, .95)' : 'rgba(60, 0, 0, .6)';
    x.shadowBlur = lit ? 10 : 3;
    x.lineWidth = 4;
    x.lineJoin = 'round';
    x.beginPath(); x.arc(cx, cy, r * 1.12, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.arc(cx, cy, r * 1.22, 0, Math.PI * 2); x.stroke();
    x.beginPath();
    for (let k = 0; k <= 5; k++) {
      const a = -Math.PI / 2 + k * ((4 * Math.PI) / 5);
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (k) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.stroke();
    // velas en las puntas
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + k * ((2 * Math.PI) / 5);
      x.fillStyle = lit ? '#ffd27a' : '#d9cfb8';
      x.fillRect(cx + Math.cos(a) * r * 1.34 - 3, cy + Math.sin(a) * r * 1.34 - 3, 6, 6);
    }
    x.restore();
    try { return { n, c: new Uint32Array(x.getImageData(0, 0, n, n).data.slice().buffer) }; } catch { return floor; }
  }
  // instrucciones escritas con gis en la pared del fondo de la habitación oculta
  function ritualTex(base, R) {
    const n = base.n, c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'), id = x.createImageData(n, n);
    new Uint32Array(id.data.buffer).set(base.c);
    x.putImageData(id, 0, 0);
    const lines = [['PARA DESPERTARLO:', 29, '#c81616'], ['1. párate en la estrella', 23], ['2. da 3 vueltas', 23], ['3. no le digas a nadie', 23]];
    x.textAlign = 'center';
    x.shadowColor = 'rgba(0, 0, 0, .85)';
    x.shadowBlur = 3;
    lines.forEach(([t, size, col], k) => {
      x.save();
      x.translate(n / 2 + (R() - 0.5) * 6, n * (0.2 + k * 0.15));
      x.rotate((R() - 0.5) * 0.06);
      x.font = `bold ${(size * n) / 256}px 'Comic Sans MS', 'Marker Felt', cursive`;
      x.fillStyle = col || 'rgba(235, 232, 220, .92)';
      x.fillText(t, 0, 0);
      x.restore();
    });
    try { return { n, c: new Uint32Array(x.getImageData(0, 0, n, n).data.slice().buffer) }; } catch { return base; }
  }
  function prelight(image, maxH = 170, color = false) {
    if (!image) return null;
    const s = Math.min(1, maxH / image.naturalHeight);
    const w = Math.max(1, Math.round(image.naturalWidth * s)), h = Math.max(1, Math.round(image.naturalHeight * s));
    const base = document.createElement('canvas');
    base.width = w; base.height = h;
    const bx = base.getContext('2d');
    bx.drawImage(image, 0, 0, w, h);
    const ks = [0.12, 0.25, 0.4, 0.58, 0.78, 1];
    try {
      const src = bx.getImageData(0, 0, w, h);
      const levels = ks.map((k) => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const cx = c.getContext('2d'), out = cx.createImageData(w, h);
        for (let i = 0; i < src.data.length; i += 4) {
          if (color) {
            out.data[i] = src.data[i] * k; out.data[i + 1] = src.data[i + 1] * k; out.data[i + 2] = src.data[i + 2] * k;
          } else {
            const v = (src.data[i] * 0.3 + src.data[i + 1] * 0.59 + src.data[i + 2] * 0.11) * k;
            out.data[i] = v * 0.86; out.data[i + 1] = v; out.data[i + 2] = v * 0.9;
          }
          out.data[i + 3] = src.data[i + 3];
        }
        cx.putImageData(out, 0, 0);
        return c;
      });
      return { w, h, levels };
    } catch { return { w, h, levels: [base] }; }
  }

  // ---------- mapa ----------
  function build() {
    const R = rng(1140); // semilla elegida: camino de 153 casillas y 19 callejones sin salida
    grid = Array.from({ length: GH }, () => new Uint8Array(GW).fill(1));
    const vis = new Uint8Array(CW * CH), stack = [[0, 0]];
    vis[0] = 1;
    grid[1][1] = 0;
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const opts = DIRS.filter(([dx, dy]) => {
        const nx = cx + dx, ny = cy + dy;
        return nx >= 0 && ny >= 0 && nx < CW && ny < CH && !vis[ny * CW + nx];
      });
      if (!opts.length) { stack.pop(); continue; }
      const [dx, dy] = opts[(R() * opts.length) | 0], nx = cx + dx, ny = cy + dy;
      vis[ny * CW + nx] = 1;
      grid[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0;
      grid[ny * 2 + 1][nx * 2 + 1] = 0;
      stack.push([nx, ny]);
    }
    // unas vueltas extra para que no sea puro callejón sin salida
    for (let k = 0, opened = 0; k < 300 && opened < 4; k++) {
      const x = 1 + ((R() * (MW - 2)) | 0), y = 1 + ((R() * (MH - 2)) | 0);
      if (grid[y][x] !== 1) continue;
      if ((x % 2 === 0 && y % 2 === 1 && !grid[y][x - 1] && !grid[y][x + 1]) || (x % 2 === 1 && y % 2 === 0 && !grid[y - 1][x] && !grid[y + 1][x])) {
        grid[y][x] = 0;
        opened++;
      }
    }
    room = { x0: MW - 6, y0: MH - 6, x1: MW - 2, y1: MH - 2 };
    for (let y = room.y0; y <= room.y1; y++) for (let x = room.x0; x <= room.x1; x++) grid[y][x] = 0;
    exit = { x: MW - 2, y: MH - 2 };

    const { prev } = bfs([[1, 1]]);
    path = [];
    for (let i = exit.y * GW + exit.x; i >= 0; i = prev[i]) path.unshift({ x: i % GW, y: (i / GW) | 0 });
    offDist = bfs(path.map((p) => [p.x, p.y])).dist;
    pathIdx = new Int16Array(GW * GH).fill(-1);
    path.forEach((p, i) => { pathIdx[p.y * GW + p.x] = i; });

    // habitación oculta: detrás del muro derecho, al fondo del callejón más escondido de esa orilla
    let best = null;
    for (let y = 3; y <= MH - 10; y += 2) {
      const d = offDist[y * GW + MW - 2];
      if (d > 0 && (!best || d > best.d)) best = { y, d };
    }
    hid = null;
    if (best) {
      const y = best.y;
      hid = { x0: MW, x1: MW + 2, y0: y - 1, y1: y + 1, cx: MW + 1, cy: y, door: { x: MW - 1, y } };
      for (let yy = hid.y0; yy <= hid.y1; yy++) for (let xx = hid.x0; xx <= hid.x1; xx++) grid[yy][xx] = 0;
      grid[y][MW - 1] = 2;
    }

    calmSet = new Set();
    calmIdx = new Map();
    const outside = path.filter((p) => !inRoom(p.x, p.y));
    [0.2, 0.42, 0.62, 0.82].forEach((f, k) => {
      const i = Math.floor(outside.length * f);
      for (let j = i - 1; j <= i + 1; j++) {
        const p = outside[j];
        if (p) { calmSet.add(p.y * GW + p.x); calmIdx.set(p.y * GW + p.x, k); }
      }
    });

    // texturas y PNG en las paredes
    const ct = (k, n) => colorTex(IMGS[CONFIG.texturas[k]], n);
    tex = {
      wall: ct('pared', 256) || g2c(genWall(R)),
      blood: ct('sangre', 256) || g2c(genWall(R)),
      floor: ct('piso', 128) || g2c(genFloor(R)),
      ceil: ct('techo', 128) || g2c(genCeil(R)),
      rFloor: genRoomFloor(R), rCeil: genRoomSky(R),
    };
    bloodMap = new Uint8Array(GW * GH);
    for (let i = 0; i < bloodMap.length; i++) bloodMap[i] = R() < 0.24 ? 1 : 0;
    tex.rWall = colorTex(IMGS[CONFIG.tapiz], 64) || genRoomWall(R);
    faceTex = new Map();
    arrowFaces = [];
    monitoFaces = [];
    seen = new Uint8Array(GW * GH);
    const faceKey = (wx, wy, dx, dy) => `${wx},${wy},${dx ? 0 : 1},${(dx || dy) > 0 ? 1 : 0}`;
    const setArrow = (px, py, dx, dy, dir) => {
      const wx = px + dx, wy = py + dy, k = faceKey(wx, wy, dx, dy);
      if (!isWall(wx, wy) || faceTex.has(k)) return false;
      faceTex.set(k, arrowTex(tex.wall, dir, R));
      arrowFaces.push({ wx, wy, dx, dy, dir });
      return true;
    };
    // 1) flechas pintadas en pared en cruces y vueltas del camino correcto (para no perderse)
    let lastArrow = -10;
    // flecha inicial al arrancar el primer pasillo para marcar la guía desde el principio
    if (outside.length > 2) {
      const p1 = outside[1], dx1 = outside[2].x - p1.x, dy1 = outside[2].y - p1.y;
      if (!setArrow(p1.x, p1.y, dy1, -dx1, 1)) setArrow(p1.x, p1.y, -dy1, dx1, -1);
    }
    for (let i = 1; i < outside.length - 1; i++) {
      const a = outside[i - 1], b = outside[i], c = outside[i + 1];
      const dx0 = b.x - a.x, dy0 = b.y - a.y, dx1 = c.x - b.x, dy1 = c.y - b.y;
      const isTurn = dx0 !== dx1 || dy0 !== dy1;
      const deg = DIRS.filter(([dx, dy]) => !isWall(b.x + dx, b.y + dy)).length;
      const isJunction = deg >= 3;
      if (isTurn && isWall(b.x + dx0, b.y + dy0) && (isJunction || i - lastArrow >= 5)) {
        const cross = dx0 * dy1 - dy0 * dx1;
        if (setArrow(b.x, b.y, dx0, dy0, cross > 0 ? 1 : -1)) lastArrow = i;
      } else if (isJunction) {
        // cruce abierto de frente: pintamos flecha lateral en la entrada de la rama correcta
        const placed = (!isTurn && (setArrow(b.x, b.y, dy1, -dx1, 1) || setArrow(b.x, b.y, -dy1, dx1, -1)))
          || setArrow(c.x, c.y, dy1, -dx1, 1)
          || setArrow(c.x, c.y, -dy1, dx1, -1);
        if (placed) lastArrow = i;
      } else if (!isTurn && i - lastArrow >= 11) {
        if (setArrow(b.x, b.y, dy1, -dx1, 1) || setArrow(b.x, b.y, -dy1, dx1, -1)) lastArrow = i;
      }
    }

    // 2) monitos del colectivo (kiddwero, Bruno, Trash) pintados en puntos específicos del hospital
    const addMonito = (p, srcs, tag) => {
      const opts = DIRS.filter(([dx, dy]) => isWall(p.x + dx, p.y + dy) && !faceTex.has(faceKey(p.x + dx, p.y + dy, dx, dy)));
      if (!opts.length) return false;
      const [dx, dy] = opts[(R() * opts.length) | 0];
      const wx = p.x + dx, wy = p.y + dy;
      faceTex.set(faceKey(wx, wy, dx, dy), monitoTex(tex.wall, srcs.map((s) => IMGS[s]), R));
      monitoFaces.push({ x: p.x, y: p.y, wx, wy, tag });
      return true;
    };
    const calmMonitos = [
      ['img/kiddwero.png'],
      ['img/bruno.png'],
      ['img/prodtrash.png'],
      ['img/bruno.png', 'img/kiddwero.png', 'img/prodtrash.png'], // los 3 juntos antes del cuarto final
    ];
    [0.2, 0.42, 0.62, 0.82].forEach((f, k) => {
      const idx = Math.floor(outside.length * f);
      for (const off of [0, -1, 1, -2, 2]) {
        const p = outside[idx + off];
        if (p && addMonito(p, calmMonitos[k], `calm-${k}`)) break;
      }
    });
    // y 3 escondidos en callejones secundarios (uno de cada integrante)
    const sideSpots = [];
    for (let y = 1; y < GH; y += 2) for (let x = 1; x < GW; x += 2) {
      if (!isWall(x, y) && !inRoom(x, y) && offDist[y * GW + x] >= 3) sideSpots.push({ x, y });
    }
    CONFIG.monitos.forEach((src, k) => {
      while (sideSpots.length) {
        const p = sideSpots.splice((R() * sideSpots.length) | 0, 1)[0];
        if (addMonito(p, [src], `side-${k}`)) break;
      }
    });

    // 3) fotos perturbadoras en paredes restantes
    const addPoster = (p, src) => {
      const opts = DIRS.filter(([dx, dy]) => isWall(p.x + dx, p.y + dy) && !faceTex.has(faceKey(p.x + dx, p.y + dy, dx, dy)));
      if (!opts.length) return;
      const [dx, dy] = opts[(R() * opts.length) | 0];
      faceTex.set(faceKey(p.x + dx, p.y + dy, dx, dy), posterTex(tex.wall, IMGS[src], R));
    };
    let pi = 0;
    outside.forEach((p, i) => {
      if (i > 2 && i % 5 === 0) addPoster(p, CONFIG.posters[pi++ % CONFIG.posters.length]);
    });
    for (let y = 1; y < GH; y += 2) for (let x = 1; x < GW; x += 2) { // premio por perderse
      if (inRoom(x, y) || offDist[y * GW + x] < 3 || R() > 0.32) continue;
      addPoster({ x, y }, CONFIG.posters[pi++ % CONFIG.posters.length]);
    }

    // la habitación oculta: pentagrama en el piso e instrucciones en la pared del fondo
    if (hid) {
      tex.penta = pentaTex(tex.floor, false);
      tex.pentaOn = pentaTex(tex.floor, true);
      faceTex.set(faceKey(hid.x1 + 1, hid.cy, 1, 0), ritualTex(tex.wall, R));
    }

    // apariciones y maniquíes
    sprites = [];
    clipQ = [0.1, 0.27, 0.47, 0.66, 0.78, 0.92].map((f, k) => ({ at: pathIdx[(outside[Math.floor(outside.length * f)].y) * GW + outside[Math.floor(outside.length * f)].x], src: CONFIG.clips[k % CONFIG.clips.length] }));
    [0.3, 0.52, 0.72, 0.88].forEach((f, k) => {
      const p = outside[Math.floor(outside.length * f)];
      const src = CONFIG.apariciones[k % CONFIG.apariciones.length];
      const pl = prelight(IMGS[src], 200, true);
      const cara = src.includes('cara');
      if (p && pl) sprites.push({ kind: 'ap', x: p.x + 0.5, y: p.y + 0.5, p: pl, h: cara ? 0.42 : 0.72, lift: cara ? 0.42 : 0.28, alive: true });
    });
    mannequins = [];
    const spots = [];
    for (let y = room.y0; y <= room.y1; y++) for (let x = room.x0; x <= room.x1; x++) {
      if ((x === exit.x && y === exit.y) || (x <= room.x0 + 1 && y <= room.y0 + 1)) continue;
      spots.push([x, y]);
    }
    for (let k = 0; k < 9 && spots.length; k++) {
      const [x, y] = spots.splice((R() * spots.length) | 0, 1)[0];
      const pl = prelight(IMGS[CONFIG.maniquies[k % CONFIG.maniquies.length]], 170, true);
      if (!pl) continue;
      const m = { kind: 'mq', x: x + 0.3 + R() * 0.4, y: y + 0.3 + R() * 0.4, p: pl, h: 0.62, lift: 0.36, alive: true };
      mannequins.push(m);
      sprites.push(m);
    }
    // maniquíes quietos regados por los pasillos
    const halls = [];
    for (let y = 1; y < GH; y += 2) for (let x = 1; x < GW; x += 2) {
      if (!isWall(x, y) && !inRoom(x, y) && !inHid(x, y) && !calmSet.has(y * GW + x) && x + y > 6) halls.push([x, y]);
    }
    for (let k = 0; k < 16 && halls.length; k++) {
      const [x, y] = halls.splice((R() * halls.length) | 0, 1)[0];
      const pl = prelight(IMGS[CONFIG.maniquies[(k + 1) % CONFIG.maniquies.length]], 200, true);
      if (pl) sprites.push({ kind: 'cm', x: x + 0.3 + R() * 0.4, y: y + 0.3 + R() * 0.4, p: pl, h: 0.7, lift: 0.28, alive: true });
    }
    // el que te sigue
    const sp = prelight(IMGS[CONFIG.acosador], 220, true);
    stalker = { kind: 'st', x: 1.5, y: 1.5, p: sp, h: 0.74, lift: 0.26, alive: false };
    if (sp) sprites.push(stalker);
  }

  // ---------- pantalla ----------
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const FPS = 20;
  let dith, nextDraw = 0;
  function fit() {
    const ar = innerWidth / innerHeight;
    H = ar >= 1 ? 220 : 300;
    W = Math.max(120, Math.min(440, Math.round(H * ar)));
    planeLen = Math.max(0.42, (0.66 * (W / H)) / (4 / 3));
    cv.width = W; cv.height = H;
    img = ctx.createImageData(W, H);
    buf32 = new Uint32Array(img.data.buffer);
    zbuf = new Float32Array(W);
    spot = new Float32Array(W * H);
    dith = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dith[y * W + x] = (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    const cx = W / 2, cy = H * 0.52, r = Math.min(W, H) * 0.8;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      spot[y * W + x] = Math.max(0.2, Math.min(1, 1.18 - Math.hypot(x - cx, (y - cy) * 1.2) / r));
    }
    noiseFrames = Array.from({ length: 4 }, () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const x = c.getContext('2d'), id = x.createImageData(W, H);
      for (let i = 0; i < W * H; i++) { const v = (Math.random() * 255) | 0; id.data[i * 4] = v * 0.9; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = v * 0.92; id.data[i * 4 + 3] = 255; }
      x.putImageData(id, 0, 0);
      return c;
    });
  }

  // pocos tonos con tramado, como las tarjetas de video de los 90
  function pix(i, v) {
    v *= 1.75; // ganancia: oscuro, pero que se distinga
    let q = ((v * 18 + dith[i]) | 0) / 18;
    if (q > 1) q = 1;
    const c = (q * 255) | 0;
    buf32[i] = 0xff000000 | (((c * 0.9) | 0) << 16) | (c << 8) | ((c * 0.86) | 0);
  }

  // color de la textura por la luz, con un tono enfermo de hospital
  function pixC(i, col, l) {
    const r = (col & 255) * l, g = ((col >> 8) & 255) * l * 0.96, b = ((col >> 16) & 255) * l * 0.86;
    buf32[i] = 0xff000000 | ((b > 255 ? 255 : b | 0) << 16) | ((g > 255 ? 255 : g | 0) << 8) | (r > 255 ? 255 : r | 0);
  }
  const roomLit = (d) => Math.max(0.18, 1 - d / 14) * st.flick * st.light;

  function render() {
    const px = st.x, py = st.y, dx = Math.cos(st.a), dy = Math.sin(st.a);
    const plx = -dy * planeLen, ply = dx * planeLen, fl = st.flick * st.light;
    const half = H / 2 + st.bob;
    // piso y techo
    const PT = hid && (st.ritual ? tex.pentaOn : tex.penta), pn = PT ? PT.n : 0;
    const rx0 = dx - plx, ry0 = dy - ply, rx1 = dx + plx, ry1 = dy + ply;
    for (let y = 0; y < H; y++) {
      const floor = y > half, p = floor ? y - half : half - y, row = y * W;
      if (p < 1) { for (let x = 0; x < W; x++) buf32[row + x] = 0xff000000; continue; }
      const rd = (H * 0.5) / p, fog = Math.max(0, 1 - rd / FOG), f2 = fog * fog * fl * (floor ? 1 : 0.6);
      const T = floor ? tex.floor : tex.ceil, tn = T.n, tc = T.c, m = tn - 1;
      let fx = px + rd * rx0, fy = py + rd * ry0;
      const sx = (rd * (rx1 - rx0)) / W, sy = (rd * (ry1 - ry0)) / W;
      const RT = floor ? tex.rFloor : tex.rCeil, rn = RT.n, rm = rn - 1, rl = roomLit(rd);
      for (let x = 0; x < W; x++) {
        const cx = fx | 0, cy = fy | 0;
        if (cx >= room.x0 && cx <= room.x1 && cy >= room.y0 && cy <= room.y1) pixC(row + x, RT.c[(((fy * rn) | 0) & rm) * rn + (((fx * rn) | 0) & rm)], rl * 1.2);
        else if (floor && PT && cx >= hid.x0 && cx <= hid.x1 && cy >= hid.y0 && cy <= hid.y1) {
          const u = Math.min(pn - 1, (((fx - hid.x0) / 3) * pn) | 0), v = Math.min(pn - 1, (((fy - hid.y0) / 3) * pn) | 0);
          pixC(row + x, PT.c[v * pn + u], Math.max(f2 * spot[row + x] * 1.8, st.ritual ? 0.75 * fog : 0));
        }
        else pixC(row + x, tc[(((fy * tn) | 0) & m) * tn + (((fx * tn) | 0) & m)], f2 * spot[row + x] * 1.8);
        fx += sx; fy += sy;
      }
    }
    // paredes
    for (let x = 0; x < W; x++) {
      const cam = (2 * x) / W - 1, rdx = dx + plx * cam, rdy = dy + ply * cam;
      let mx = px | 0, my = py | 0;
      const ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy);
      const stx = rdx < 0 ? -1 : 1, sty = rdy < 0 ? -1 : 1;
      let sdx = rdx < 0 ? (px - mx) * ddx : (mx + 1 - px) * ddx;
      let sdy = rdy < 0 ? (py - my) * ddy : (my + 1 - py) * ddy;
      let side = 0, n = 0;
      while (n++ < 64) {
        if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; }
        if (isWall(mx, my)) break;
      }
      const perp = Math.max(0.05, side === 0 ? sdx - ddx : sdy - ddy);
      zbuf[x] = perp;
      const lh = H / perp, top = half - lh / 2;
      if (inRoom(side === 0 ? mx - stx : mx, side === 1 ? my - sty : my)) { // pared del cuarto, a color
        const RW = tex.rWall, rn = RW.n;
        let wx = side === 0 ? py + perp * rdy : px + perp * rdx;
        wx -= Math.floor(wx);
        const tx = (wx * rn) | 0, lit = roomLit(perp) * (side ? 0.82 : 1);
        const y0 = Math.max(0, Math.ceil(top)), y1 = Math.min(H, Math.floor(top + lh));
        for (let y = y0; y < y1; y++) pixC(y * W + x, RW.c[Math.min(rn - 1, (((y - top) / lh) * rn) | 0) * rn + tx], lit * 1.2);
        continue;
      }
      const T = faceTex.get(`${mx},${my},${side},${(side ? sty : stx) > 0 ? 1 : 0}`) || (bloodMap[my * GW + mx] ? tex.blood : tex.wall), tn = T.n, tc = T.c;
      let wx = side === 0 ? py + perp * rdy : px + perp * rdx;
      wx -= Math.floor(wx);
      let tx = (wx * tn) | 0;
      if ((side === 0 && rdx < 0) || (side === 1 && rdy > 0)) tx = tn - tx - 1;
      const fog = Math.max(0, 1 - perp / FOG), lit = fog * fog * fl * (side ? 0.78 : 1);
      const y0 = Math.max(0, Math.ceil(top)), y1 = Math.min(H, Math.floor(top + lh));
      for (let y = y0; y < y1; y++) {
        const ty = Math.min(tn - 1, (((y - top) / lh) * tn) | 0);
        pixC(y * W + x, tc[ty * tn + tx], lit * spot[y * W + x] * 1.8);
      }
    }
    ctx.putImageData(img, 0, 0);

    // PNG parados (apariciones y maniquíes)
    const invDet = 1 / (plx * dy - dx * ply);
    const list = sprites.filter((s) => s.alive).map((s) => ({ s, d: (s.x - px) ** 2 + (s.y - py) ** 2 })).sort((a, b) => b.d - a.d);
    for (const { s } of list) {
      const sx = s.x - px, sy = s.y - py;
      const tX = invDet * (dy * sx - dx * sy), tY = invDet * (-ply * sx + plx * sy);
      if (tY < 0.12) continue;
      const fog = Math.max(0, 1 - tY / FOG), lit = s.kind === 'mq' && st.inRoom ? roomLit(tY) : fog * fog * fl;
      if (lit < 0.03) continue;
      const scrX = (W / 2) * (1 + tX / tY), unit = H / tY;
      const sh = unit * s.h, sw = sh * (s.p.w / s.p.h);
      const topY = half + unit / 2 - s.lift * unit - sh;
      const lvl = s.p.levels[Math.min(s.p.levels.length - 1, Math.floor(lit * s.p.levels.length))];
      const left = scrX - sw / 2;
      for (let x = Math.max(0, Math.floor(left)); x < Math.min(W, Math.ceil(left + sw)); x++) {
        if (tY >= zbuf[x]) continue;
        const u = Math.min(lvl.width - 1, Math.floor(((x - left) / sw) * lvl.width));
        ctx.drawImage(lvl, u, 0, 1, lvl.height, x, topY, 1, sh);
      }
    }

    // destello de un PNG, como si la cinta se brincara
    if (st.flash > 0 && st.flashImg) {
      const p = st.flashImg, s = Math.min(W / p.w, H / p.h) * 1.1;
      ctx.globalAlpha = 0.75;
      ctx.drawImage(p.levels[p.levels.length - 1], (W - p.w * s) / 2, (H - p.h * s) / 2, p.w * s, p.h * s);
      ctx.globalAlpha = 1;
    }
    // la cara de kiddwero se cuela de golpe, con un tartamudeo a la mitad
    if (st.sad > 0 && st.sadImg && (st.sad > 0.13 || st.sad < 0.07)) {
      const im = st.sadImg, s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1.03 + Math.random() * 0.07);
      const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      ctx.drawImage(im, (W - dw) / 2 + (Math.random() - 0.5) * 10, (H - dh) / 2 + (Math.random() - 0.5) * 6, dw, dh);
    }
    // te alcanzó o se abalanza hacia ti al final
    if (st.caughtImg) {
      const p = st.caughtImg, k = st.rush;
      if (st.rushLunge) {
        // embestida bien recia: arranca lejos en lo oscuro y explota directo a tu cara
        const ease = k * k * k;
        const s = Math.max(W / p.w, H / p.h) * (0.14 + 3.45 * ease);
        const lvIdx = Math.min(p.levels.length - 1, Math.floor((0.25 + k * 1.1) * p.levels.length));
        const face = p.levels[lvIdx];
        if (k > 0.85) { ctx.fillStyle = k > 0.93 ? '#1a0000' : '#000'; ctx.fillRect(0, 0, W, H); }
        const jx = (Math.random() - 0.5) * 30 * k;
        const jy = (Math.random() - 0.5) * 22 * k;
        const rot = (Math.random() - 0.5) * 0.22 * k;
        const dw = p.w * s, dh = p.h * s;
        ctx.save();
        ctx.translate(W / 2 + jx, H * (0.48 - 0.05 * ease) + jy);
        ctx.rotate(rot);
        if (k > 0.35) {
          ctx.globalAlpha = 0.45 * k;
          ctx.drawImage(face, -dw / 2 - 6 * k, -dh / 2, dw, dh);
          ctx.drawImage(face, -dw / 2 + 6 * k, -dh / 2, dw, dh);
          ctx.globalAlpha = 1;
        }
        ctx.drawImage(face, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      } else {
        const s = Math.max(W / p.w, H / p.h) * (0.08 + 1.27 * k * k);
        if (k >= 1) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
        ctx.drawImage(p.levels[p.levels.length - 1], (W - p.w * s) / 2 + (Math.random() - 0.5) * 6 * k, (H - p.h * s) / 2.3, p.w * s, p.h * s);
      }
    }
    // ruido: grano y cortes horizontales
    const nz = st.noise;
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = (st.inRoom ? 0.04 : 0.08) + nz * 0.32;
    ctx.drawImage(noiseFrames[frame & 3], 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = nz * nz * 0.1;
    ctx.drawImage(noiseFrames[(frame + 1) & 3], 0, 0);
    ctx.globalAlpha = 1;
    if (nz > 0.45 && Math.random() < nz * 0.35) {
      for (let k = 0; k < 1 + nz * 5; k++) {
        const y = Math.random() * H, h = 1 + Math.random() * 8;
        ctx.drawImage(cv, 0, y, W, h, (Math.random() - 0.5) * nz * 26, y, W, h);
      }
    }
    // banda de tracking de VHS que baja por la pantalla
    if (st.band > 0) {
      const bh = Math.max(6, H * 0.08), by = ((1 - st.band) * (H + bh * 2) - bh) | 0;
      ctx.drawImage(cv, 0, by, W, bh, (Math.random() - 0.5) * 12, by, W, bh);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.6;
      ctx.drawImage(noiseFrames[(frame + 2) & 3], 0, by, W, bh, 0, by, W, bh);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
    drawMinimap();
  }

  // ---------- minimapa (plano del hospital con niebla de exploración) ----------
  function revealSeen(px, py) {
    if (!seen) return;
    const sx = px | 0, sy = py | 0;
    if (isWall(sx, sy)) return;
    const q = [[sx, sy, 0]], vis = new Set([sy * GW + sx]);
    seen[sy * GW + sx] = 1;
    for (let h = 0; h < q.length; h++) {
      const [x, y, d] = q[h];
      if (d >= 3) continue;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, ni = ny * GW + nx;
        if (!isWall(nx, ny) && !vis.has(ni)) {
          vis.add(ni);
          seen[ni] = 1;
          q.push([nx, ny, d + 1]);
        }
      }
    }
  }
  function drawMinimap() {
    if (!mmCtx || !mmWrap || mmWrap.hidden || mmWrap.classList.contains('collapsed') || st.mode !== 'play') return;
    const cell = 5, mw = GW * cell, mh = GH * cell;
    if (mmCv.width !== mw || mmCv.height !== mh) { mmCv.width = mw; mmCv.height = mh; }
    mmCtx.fillStyle = '#060907';
    mmCtx.fillRect(0, 0, mw, mh);
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        if (grid[y][x]) continue;
        const explored = seen[y * GW + x];
        if (inHid(x, y) && !explored) continue;
        if (explored) mmCtx.fillStyle = inRoom(x, y) ? 'rgba(92, 160, 235, .82)' : 'rgba(196, 212, 186, .76)';
        else mmCtx.fillStyle = inRoom(x, y) ? 'rgba(70, 110, 165, .24)' : 'rgba(115, 134, 110, .17)';
        mmCtx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    // marca del inicio
    mmCtx.fillStyle = 'rgba(255, 255, 255, .35)';
    mmCtx.fillRect(cell + 1, cell + 1, cell - 2, cell - 2);
    // señal roja pulsante en la salida del cuarto final
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(performance.now() / 360));
    mmCtx.fillStyle = `rgba(255, 38, 38, ${pulse.toFixed(2)})`;
    mmCtx.fillRect(exit.x * cell - 1, exit.y * cell - 1, cell + 2, cell + 2);
    // punto azul: la habitación oculta
    if (hid) {
      const bp = 0.5 + 0.5 * Math.abs(Math.sin(performance.now() / 520));
      mmCtx.fillStyle = `rgba(60, 140, 255, ${bp.toFixed(2)})`;
      mmCtx.beginPath();
      mmCtx.arc((hid.cx + 0.5) * cell, (hid.cy + 0.5) * cell, cell * 0.75, 0, Math.PI * 2);
      mmCtx.fill();
    }
    // cono de visión y posición del jugador
    const px = st.x * cell, py = st.y * cell;
    mmCtx.fillStyle = 'rgba(168, 255, 190, .28)';
    mmCtx.beginPath();
    mmCtx.moveTo(px, py);
    mmCtx.arc(px, py, 14, st.a - 0.58, st.a + 0.58);
    mmCtx.closePath();
    mmCtx.fill();
    mmCtx.fillStyle = '#a8ffbe';
    mmCtx.beginPath();
    mmCtx.arc(px, py, 2.6, 0, Math.PI * 2);
    mmCtx.fill();
    mmCtx.strokeStyle = '#fff';
    mmCtx.lineWidth = 1.4;
    mmCtx.beginPath();
    mmCtx.moveTo(px, py);
    mmCtx.lineTo(px + Math.cos(st.a) * 6, py + Math.sin(st.a) * 6);
    mmCtx.stroke();
  }

  // ---------- lógica ----------
  async function say(t, ms = 1800) {
    cap().textContent = t;
    const id = (st.capId = (st.capId || 0) + 1);
    await sleep(ms);
    if (st.capId === id) cap().textContent = '';
  }

  function update(dt) {
    if (st.mode === 'turn') { // final: no puedes caminar, solo voltear
      const tn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + joy.turn;
      st.a += Math.max(-1.4, Math.min(1.4, tn)) * 2.3 * dt + joy.look;
      joy.look = 0;
      st.noise += (0.05 - st.noise) * Math.min(1, dt * 2);
      if (st.caughtImg && st.rush < 1) {
        if (st.rushHold > 0) st.rushHold -= dt;
        else st.rush = Math.min(1, st.rush + dt * 3.85);
      }
      return;
    }
    if (st.mode !== 'play') return;
    let fwd = (keys.u ? 1 : 0) - (keys.d ? 1 : 0) + joy.fwd;
    const turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + joy.turn;
    fwd = Math.max(-1, Math.min(1, fwd));
    const look = joy.look;
    joy.look = 0;
    st.a += Math.max(-1.4, Math.min(1.4, turn)) * 2.3 * dt + look;
    // ayuda: si llevas un rato caminando sin voltear, la vista se endereza sola con el pasillo
    if (Math.abs(turn) > 0.05 || Math.abs(look) > 0.001) st.sinceTurn = 0;
    else st.sinceTurn = (st.sinceTurn || 0) + dt;
    if (Math.abs(fwd) > 0.3 && st.sinceTurn > 0.7) {
      const q = Math.PI / 2, diff = Math.round(st.a / q) * q - st.a;
      if (Math.abs(diff) < 0.35) st.a += diff * Math.min(1, dt * 2.5);
    }
    if ((Math.abs(fwd) > 0.1 || Math.abs(turn) > 0.1 || Math.abs(look) > 0.01) && !st.moved) { st.moved = true; setTimeout(() => $('#maze-hint').classList.add('off'), 2500); }
    const sp = 2.3 * fwd * dt, r = 0.22;
    const ox = st.x, oy = st.y;
    const nx = st.x + Math.cos(st.a) * sp, ny = st.y + Math.sin(st.a) * sp;
    if (!isSolid((nx + Math.sign(nx - st.x) * r) | 0, st.y | 0)) st.x = nx;
    if (!isSolid(st.x | 0, (ny + Math.sign(ny - st.y) * r) | 0)) st.y = ny;
    const movedDist = Math.hypot(st.x - ox, st.y - oy);
    if (movedDist > 0.001) {
      st.walk += movedDist * 4.4;
      st.stepDist = (st.stepDist || 0) + movedDist;
      if (st.stepDist >= 1.02) {
        st.stepDist -= 1.02;
        A.step(st.inRoom ? 0.64 : 0.82, st.inRoom ? 1.15 : 1.0, false);
      }
    }
    st.bob = Math.sin(st.walk) * 1.6;
    revealSeen(st.x, st.y);

    const cx = st.x | 0, cy = st.y | 0, ci = cy * GW + cx;
    // habitación oculta: parado en la estrella, 3 vueltas completas lo despiertan
    if (inHid(cx, cy)) {
      if (!st.inHid) { st.inHid = true; if (!st.ritual) say('aquí no debías entrar.', 2200); A.thump(42, 0.5); }
      if (!st.ritual && cx === hid.cx && cy === hid.cy) {
        st.spin += Math.atan2(Math.sin(st.a - st.lastA), Math.cos(st.a - st.lastA));
        if (Math.abs(st.spin) >= Math.PI * 6) {
          st.ritual = true;
          store.set('lm_ritual', '1');
          const deforme = CONFIG.caraDeforme.map((s) => IMGS[s]).filter(Boolean);
          if (deforme.length) { st.sadImg = deforme[deforme.length - 1]; st.sad = 0.35; }
          A.thump(36, 1);
          A.scream(0.7);
          tear();
          if (navigator.vibrate) navigator.vibrate([80, 40, 200]);
          setTimeout(() => say('ya despertó.', 2600), 600);
        }
      } else st.spin = 0;
    } else st.inHid = false;
    st.lastA = st.a;
    const calm = calmSet.has(ci), here = inRoom(cx, cy);
    let target = calm ? 0.02 : here ? 0.08 : Math.min(0.8, 0.18 + Math.max(0, offDist[ci]) * 0.16);

    // clips raros conforme avanzas, uno si te pierdes mucho, y sustos en callejones hondos
    const pi = pathIdx[ci];
    if (pi > st.maxPi) st.maxPi = pi;
    // el que te sigue: camina sobre tu rastro a unos pasos, lento, y nunca te alcanza
    const lt = st.trail[st.trail.length - 1];
    if (!lt || Math.hypot(st.x - lt.x, st.y - lt.y) > 0.25) { st.trail.push({ x: st.x, y: st.y }); if (st.trail.length > 400) st.trail.shift(); }
    if (stalker && !stalker.alive && !here && st.maxPi > path.length * 0.15 && st.trail.length > 24) {
      const t0 = st.trail[st.trail.length - 24];
      stalker.x = t0.x; stalker.y = t0.y; stalker.alive = true;
    }
    if (stalker && stalker.alive) {
      if (here) stalker.alive = false;
      const tg = st.trail[Math.max(0, st.trail.length - 15)], d = Math.hypot(tg.x - stalker.x, tg.y - stalker.y);
      if (d > 0.05) {
        const mv = Math.min(d, 1.5 * dt);
        stalker.x += ((tg.x - stalker.x) / d) * mv;
        stalker.y += ((tg.y - stalker.y) / d) * mv;
        st.stalkStep += mv;
        if (st.stalkStep > 0.92) {
          st.stalkStep = 0;
          const sd = Math.hypot(stalker.x - st.x, stalker.y - st.y);
          const sv = Math.max(0.18, Math.min(0.68, 1.4 / (sd + 0.8)));
          A.step(sv, 0.72, true);
        }
      }
    }
    if (pi >= 0 && clipQ.length && pi >= clipQ[0].at && !inRoom(cx, cy)) {
      while (clipQ.length > 1 && clipQ[1].at <= pi) clipQ.shift(); // si te saltaste alguno por un atajo, solo sale uno
      playClip(clipQ.shift().src);
      return;
    }
    if (offDist[ci] >= 4 && !st.lostClip) { st.lostClip = true; playClip(CONFIG.clipPerdido); return; }
    st.sinceSusto += dt;
    if (offDist[ci] >= 3 && st.sustos < 2 && st.sinceSusto > 15 && cx % 2 && cy % 2
      && DIRS.filter(([dx, dy]) => !isWall(cx + dx, cy + dy)).length === 1) stinger();
    if (calm && st.lastCalm !== calmIdx.get(ci)) { st.lastCalm = calmIdx.get(ci); say(CALM_LINES[st.lastCalm] || '', 2200); }
    if (!calm && offDist[ci] >= 3 && !st.saidLost) { st.saidLost = true; say('por aquí no.', 1600); }

    // las apariciones se esfuman cuando te acercas
    for (const s of sprites) {
      if (s.kind !== 'ap' || !s.alive) continue;
      if (Math.hypot(s.x - st.x, s.y - st.y) < 2.3) {
        s.alive = false;
        A.burst(220, 0.6);
        A.thump(45, 0.5);
        st.flash = 0.12;
        st.flashImg = s.p;
        tear();
      }
    }
    // PNG que brincan cuando hay mucho ruido
    st.sinceFlash += dt;
    if (target > 0.8 && st.sinceFlash > 3.5 && Math.random() < dt * 0.5) {
      st.sinceFlash = 0;
      const pool = sprites.filter((s) => s.kind === 'ap');
      if (pool.length) { st.flashImg = pool[(Math.random() * pool.length) | 0].p; st.flash = 0.09; A.burst(120, 0.55); }
    }
    st.flash = Math.max(0, st.flash - dt);
    // Sad Satan: cada 20-35 s la cara sale una fracción de segundo, una etapa más deforme cada vez
    const deforme = CONFIG.caraDeforme.map((s) => IMGS[s]).filter(Boolean);
    st.sinceSad += dt;
    if (st.sad <= 0 && st.sadN < deforme.length - 1 && !st.inRoom && st.sinceSad > st.nextSad) {
      st.sadImg = deforme[st.sadN++];
      st.sad = 0.2;
      st.sinceSad = 0;
      st.nextSad = 20 + Math.random() * 15;
      A.thump(40, 0.6);
      A.burst(200, 0.75);
      if (navigator.vibrate) navigator.vibrate(60);
      if (mmWrap) mmWrap.hidden = true;
    }
    if (st.sad > 0) { st.sad -= dt; if (st.sad <= 0) { st.sadImg = null; tear(); if (mmWrap) mmWrap.hidden = false; } }

    // cuarto de maniquíes: se mueven cuando no los ves
    let near = 0;
    if (here && !st.inRoom) {
      st.inRoom = true;
      say('conectado.', 1400);
      A.thump(40, 0.7);
      A.burst(300, 0.5);
      tear();
      drone = A.drone();
      Chat.start();
    }
    if (st.inRoom) {
      const dx = Math.cos(st.a), dy = Math.sin(st.a), cone = Math.cos(Math.atan(planeLen) + 0.12);
      for (const m of mannequins) {
        const vx = m.x - st.x, vy = m.y - st.y, d = Math.hypot(vx, vy) || 0.01;
        const seen = (vx * dx + vy * dy) / d > cone;
        if (!seen && d > 0.4) {
          const mvx = m.x - (vx / d) * 1.1 * dt, mvy = m.y - (vy / d) * 1.1 * dt;
          if (!isWall(mvx | 0, mvy | 0)) { m.x = mvx; m.y = mvy; }
        }
        near = Math.max(near, 1 - d / 4);
        if (d < 0.7) { end('caught', m); return; }
      }
      target = Math.max(target, 0.1 + near * 0.75);
      if (drone) drone.set(0.2 + near * 0.8);
    }
    if (cx === exit.x && cy === exit.y) { end('exit'); return; }
    st.band -= dt * 0.8;
    if (st.band <= 0 && st.noise > 0.5 && Math.random() < dt * 0.3) st.band = 1;

    st.noise += (target - st.noise) * Math.min(1, dt * 2.2);
    st.calm += ((calm ? 1 : 0) - st.calm) * Math.min(1, dt * 2);
    st.flick = st.noise > 0.45 && Math.random() < st.noise * 0.07 ? 0.45 : 0.93 + Math.random() * 0.07;
    A.setStatic(st.noise * st.noise * 0.22, 0.1);
    ampT -= dt;
    if (ampT <= 0) { ampT = 0.25; Amb.set(st.noise, st.calm, 1 - 0.85 * Math.min(1, st.maxPi / path.length)); }
    $('#s-maze').classList.toggle('shake', st.noise > 0.75 || near > 0.6);
  }

  async function playClip(src) {
    st.mode = 'clip';
    if (mmWrap) mmWrap.hidden = true;
    joy.fwd = joy.turn = 0;
    const v = $('#clip');
    A.thump(45, 0.7);
    A.burst(260, 0.7);
    tear();
    A.setBase(0.08);
    v.src = src;
    v.hidden = false;
    await new Promise((r) => {
      v.onended = r;
      v.onerror = r;
      setTimeout(r, 4500);
      v.play().catch(r);
    });
    v.hidden = true;
    v.removeAttribute('src');
    A.setBase(0);
    A.burst(200, 0.6);
    tear();
    if (st.mode === 'clip') { st.mode = 'play'; if (mmWrap) mmWrap.hidden = false; }
  }

  async function stinger() {
    st.sustos++;
    st.sinceSusto = 0;
    if (mmWrap) mmWrap.hidden = true;
    const img = $('#susto');
    img.src = CONFIG.sustos[(Math.random() * CONFIG.sustos.length) | 0];
    img.hidden = false;
    A.scream(0.55);
    if (navigator.vibrate) navigator.vibrate(150);
    await sleep(340);
    img.hidden = true;
    if (st.mode === 'play' && mmWrap) mmWrap.hidden = false;
    tear();
  }

  const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const until = (fn, ms) => new Promise((r) => {
    const t0 = performance.now();
    (function chk() { if (fn() || performance.now() - t0 > ms) return r(); setTimeout(chk, 16); })();
  });

  async function end(kind, m) {
    if (st.mode !== 'play') return;
    if (mmWrap) mmWrap.hidden = true;
    if (drone) { drone.stop(); drone = null; }
    cap().textContent = '';
    $('#s-maze').classList.remove('shake', 'rush-shake');
    Amb.stop();
    Chat.stop();
    A.silence();
    if (kind === 'caught') { // te alcanzó: el maniquí en tu cara
      st.mode = 'caught';
      st.caughtImg = m.p;
      st.rushLunge = false;
      st.rush = 1;
      A.thump(38, 1);
      A.burst(240, 0.7);
      if (navigator.vibrate) navigator.vibrate(140);
      await sleep(320);
      st.caughtImg = null;
    }
    // preparamos la cara en alta resolución antes del "voltea atrás" para que no trabe ni un frame
    const finalFace = prelight(IMGS[CONFIG.caraFinal], 520, true);
    // pantalla en negro y la voz de adentro
    st.mode = 'final';
    st.light = 0;
    st.noise = 0;
    mannequins.forEach((mq) => { mq.alive = false; });
    sprites.forEach((s) => { if (s.kind === 'ap') s.alive = false; });
    const mono = $('#maze-mono'), hint = $('#maze-hint');
    const beat = setInterval(() => A.thump(36, 0.35), 900); // latido
    const lines = kind === 'caught'
      ? ['...', '¿qué fue eso?', 'ya no están.', 'no se escucha nada.', 'siento que alguien me está viendo.']
      : ['¿ya se acabó?', 'no se escucha nada.', 'siento que alguien me está viendo.'];
    await sleep(900);
    for (const ln of lines) {
      mono.textContent = ln;
      await sleep(2300);
      mono.textContent = '';
      await sleep(450);
    }
    // vuelve un poco de luz: el cuarto vacío
    st.light = 0.55;
    const a0 = st.a;
    st.mode = 'turn';
    mono.classList.add('rojo');
    mono.textContent = 'voltea atrás.';
    hint.textContent = coarse ? 'desliza el dedo para voltear' : 'usa ← → para voltear';
    hint.classList.remove('off');
    await until(() => angDiff(st.a, a0 + Math.PI) < 0.7, 16000);
    mono.classList.remove('rojo');
    mono.textContent = '';
    hint.classList.add('off');
    await sleep(1100);
    mono.textContent = 'no hay nada.';
    await sleep(1800);
    mono.textContent = '';
    // cuando regresas la vista a donde estabas viendo... se lanza directo a tu cara bien recio
    await until(() => angDiff(st.a, a0) < 0.65, 14000);
    clearInterval(beat);
    st.caughtImg = finalFace;
    st.rushLunge = true;
    st.rush = 0;
    st.rushHold = 0.06;
    $('#s-maze').classList.add('rush-shake');
    A.lunge(0.32);
    if (navigator.vibrate) navigator.vibrate([70, 20, 180]);
    await until(() => st.rush >= 1, 700);
    $('#s-maze').classList.remove('rush-shake');
    stopLoop();
    done();
  }

  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    update(dt);
    if (!raf) return;
    // durante la embestida final corre a 60fps para sentirse violento; normal corre a ~20fps
    if (st.caughtImg || t >= nextDraw) {
      render();
      nextDraw = t + 1000 / FPS + (st.noise > 0.6 && Math.random() < 0.08 ? 120 + Math.random() * 180 : 0);
    }
    if (raf) raf = requestAnimationFrame(loop);
  }
  function stopLoop() { cancelAnimationFrame(raf); raf = 0; }

  const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && raf && st.mode === 'play' && mmWrap) {
      mmWrap.classList.toggle('collapsed');
      e.preventDefault();
      return;
    }
    const k = KEYMAP[e.code];
    if (k) { keys[k] = true; if (raf) e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // controles táctiles: mitad izquierda = joystick para caminar, mitad derecha = deslizar para mirar.
  // Los dos dedos funcionan al mismo tiempo. Con el mouse funciona igual.
  function bindJoy() {
    const sc = $('#s-maze'), ring = $('#joy'), knob = $('#knob');
    let moveId = null, lookId = null, ox = 0, oy = 0, lx = 0;
    const home = () => {
      ring.style.left = Math.min(110, innerWidth * 0.22) + 'px';
      ring.style.top = innerHeight - Math.min(150, innerHeight * 0.2) + 'px';
      knob.style.transform = '';
    };
    if (coarse) { home(); ring.classList.add('on'); addEventListener('resize', () => { if (moveId === null) home(); }); }
    sc.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.clientX < innerWidth * 0.5 && moveId === null) {
        moveId = e.pointerId; ox = e.clientX; oy = e.clientY;
        ring.style.left = ox + 'px'; ring.style.top = oy + 'px';
        ring.classList.add('on', 'live');
        knob.style.transform = '';
      } else if (lookId === null) {
        lookId = e.pointerId; lx = e.clientX;
      } else return;
      try { sc.setPointerCapture(e.pointerId); } catch {}
    });
    sc.addEventListener('pointermove', (e) => {
      if (e.pointerId === moveId) {
        let dx = (e.clientX - ox) / 46, dy = (e.clientY - oy) / 46;
        const l = Math.hypot(dx, dy);
        if (l > 1) { dx /= l; dy /= l; }
        joy.fwd = Math.abs(dy) < 0.2 ? 0 : -dy;
        joy.turn = Math.abs(dx) < 0.3 ? 0 : dx * 0.6; // el joystick también voltea, más suave
        knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
      } else if (e.pointerId === lookId) {
        joy.look += (e.clientX - lx) * (coarse ? 0.009 : 0.006);
        lx = e.clientX;
      }
    });
    const endP = (e) => {
      if (e.pointerId === moveId) {
        moveId = null;
        joy.fwd = joy.turn = 0;
        ring.classList.remove('live');
        if (coarse) home(); else ring.classList.remove('on');
      }
      if (e.pointerId === lookId) lookId = null;
    };
    sc.addEventListener('pointerup', endP);
    sc.addEventListener('pointercancel', endP);
    sc.addEventListener('lostpointercapture', endP);
  }

  return {
    async run() {
      await imgsReady;
      cv = $('#maze');
      ctx = cv.getContext('2d');
      mmWrap = $('#minimap-wrap');
      mmCv = $('#minimap');
      mmCtx = mmCv ? mmCv.getContext('2d') : null;
      mmBtn = $('#minimap-btn');
      if (mmWrap && !mmBound) {
        mmBound = true;
        mmWrap.addEventListener('pointerdown', (e) => e.stopPropagation());
        if (mmBtn) mmBtn.addEventListener('click', (e) => { e.stopPropagation(); mmWrap.classList.toggle('collapsed'); });
      }
      fit();
      addEventListener('resize', () => { if (raf) fit(); });
      build();
      bindJoy();
      const first = path[1] || { x: 2, y: 1 };
      Object.assign(st, {
        x: 1.5, y: 1.5, a: Math.atan2(first.y - 1, first.x - 1), walk: 0, stepDist: 0, bob: 0, noise: 0.25, calm: 0, flick: 1, light: 1,
        mode: 'play', moved: false, inRoom: false, lastCalm: -1, saidLost: false, flash: 0, flashImg: null, sinceFlash: 0, sad: 0, sadImg: null, sadN: 0, sinceSad: 0, inHid: false, spin: 0, lastA: 0, ritual: false, nextSad: 16 + Math.random() * 8, band: 0, caughtImg: null, rush: 1, rushLunge: false, rushHold: 0, sustos: 0, sinceSusto: 0, lostClip: false, maxPi: 0, trail: [], stalkStep: 0,
      });
      revealSeen(st.x, st.y);
      if (mmWrap) { mmWrap.classList.remove('collapsed'); mmWrap.hidden = false; }
      $('#maze-hint').textContent = coarse
        ? 'dedo izquierdo: caminar · dedo derecho: mirar'
        : 'W/↑ caminar · A/D o ←/→ voltear · M mapa · o arrastra con el mouse';
      CONFIG.clips.concat(CONFIG.clipPerdido).forEach((src) => { // que ya estén cargados cuando salgan
        const v = document.createElement('video');
        v.preload = 'auto';
        v.muted = true;
        v.src = src;
      });
      Amb.start();
      const title = $('#maze-title');
      title.classList.remove('show');
      void title.offsetWidth;
      title.classList.add('show');
      setTimeout(() => title.classList.remove('show'), 3500); // que no vuelva a salir si la pantalla se redibuja
      setTimeout(() => say('encuentra la salida.', 2200), 2600);
      return new Promise((r) => {
        done = r;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      });
    },
    _st: st,
    _info: () => ({ path, exit, room, hid, GW, grid, faces: [...faceTex.keys()], arrows: arrowFaces, monitos: monitoFaces, seen, mannequins, stalker }),
  };
})();

/* =========================================================
   SCREAMER
   ========================================================= */
async function screamer() {
  const cv = $('#scream'), x = cv.getContext('2d');
  cv.width = Math.min(innerWidth, 960);
  cv.height = Math.round((cv.width * innerHeight) / innerWidth);
  setOsd(false);
  const baseImgs = CONFIG.screamer.map((s) => IMGS[s]).filter(Boolean);
  const faceImg = IMGS[CONFIG.caraFinal] || baseImgs[0];
  // la cara de kiddwero termina de deformarse en el screamer: pasa por todas las etapas y se queda en la boca
  const melt = CONFIG.caraDeforme.map((s) => IMGS[s]).filter(Boolean);
  const mainImg = melt[melt.length - 1] || baseImgs[0] || faceImg;
  if (!mainImg) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.scream(1.25);
  if (navigator.vibrate) navigator.vibrate([120, 20, 350, 20, 500]);
  cv.classList.add('on');
  const dur = 1150, t0 = performance.now();
  await new Promise((res) => {
    let f = 0;
    function tick(now) {
      const elapsed = now - t0;
      if (elapsed >= dur) return res();
      f++;
      const p = elapsed / dur;
      const w = cv.width, h = cv.height;
      // alterna la foto principal y acercamientos violentos de la cara hacia la pantalla
      const useFace = !reduced && ((f % 7 === 0) || (p > 0.35 && p < 0.55 && f % 3 === 0) || (p > 0.72 && f % 4 < 2));
      const meltImg = melt.length > 1 && p < 0.32 ? melt[Math.min(melt.length - 1, Math.floor((p / 0.32) * melt.length))] : null;
      const img = meltImg || (useFace && p > 0.32 ? faceImg : mainImg) || mainImg;
      // se acerca cada vez más recio con embestidas bruscas hacia adelante
      const surge = reduced ? 1.05 + p * 0.35 : 1.08 + p * 1.25 + (Math.sin(p * Math.PI * 11) ** 2) * 0.28 + (useFace ? 0.32 : 0);
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * surge;
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      const jAmp = reduced ? 6 : 16 + p * 26;
      const jx = (Math.random() - 0.5) * jAmp * 2;
      const jy = (Math.random() - 0.5) * jAmp * 1.5;
      const rot = reduced ? 0 : (Math.random() - 0.5) * (0.08 + p * 0.14);
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
      x.save();
      x.translate(w / 2 + jx, h * 0.46 + jy);
      x.rotate(rot);
      if (!reduced && f % 2 === 0) {
        x.globalAlpha = 0.45;
        x.drawImage(img, -dw / 2 - 12, -dh / 2, dw, dh);
        x.drawImage(img, -dw / 2 + 12, -dh / 2, dw, dh);
        x.globalAlpha = 1;
      }
      x.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      x.restore();
      x.globalAlpha = 0.24 + (f % 3 === 0 ? 0.14 : 0);
      x.drawImage(grain, 0, 0, w, h);
      x.globalAlpha = 1;
      cv.classList.toggle('inv', !reduced && (f % 6 === 0));
      cv.classList.toggle('red', !reduced && (f % 9 === 3));
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  cv.classList.remove('on', 'inv', 'red');
  x.clearRect(0, 0, cv.width, cv.height);
}

/* =========================================================
   LA ROLA
   ========================================================= */
function reveal() {
  show('s-reveal');
  store.set('lm_visto', '1');
  $('#rv-ritual').hidden = !Maze._st.ritual;
  setOsd(true, 'PLAY ▶');
  $('#rv-song').textContent = CONFIG.cancion;
  $('#rv-artist').textContent = CONFIG.artista;
  $('#rv-prod').textContent = CONFIG.productor;
  $('#rv-date').textContent = CONFIG.fecha;
  document.title = `${CONFIG.cancion} · ${CONFIG.artista}`;
  const nav = $('#rv-links');
  nav.innerHTML = '';
  CONFIG.links.filter((l) => l.url && l.url !== '#').forEach((l) => {
    const a = document.createElement('a');
    a.textContent = l.label;
    if (l.url && l.url !== '#') { a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; }
    else a.setAttribute('aria-disabled', 'true');
    nav.appendChild(a);
  });

  const song = $('#song'), pp = $('#b-pp');
  song.src = CONFIG.audio;
  A.connectSong(song);
  const setPP = () => {
    pp.textContent = song.paused ? '▶ PLAY' : '❚❚ PAUSA';
    $('#osd-play').textContent = song.paused ? 'PAUSE ❚❚' : 'PLAY ▶';
  };
  song.addEventListener('play', setPP);
  song.addEventListener('pause', setPP);
  song.addEventListener('error', () => { $('#rv-err').hidden = false; });
  // solo es un avance de 45 s: al terminar, se corta como cinta
  song.addEventListener('ended', () => { $('#rv-end').hidden = false; tear(); A.burst(350, 0.4); });
  song.addEventListener('play', () => { $('#rv-end').hidden = true; });
  pp.onclick = () => { A.ctx.resume(); song.paused ? song.play().catch(() => {}) : song.pause(); };
  $('#b-rew').onclick = () => { song.pause(); location.reload(); };
  $('.tape-bar').onclick = (e) => {
    if (!song.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    song.currentTime = ((e.clientX - r.left) / r.width) * song.duration;
  };
  song.play().catch(() => {}).finally(setPP);
  A.setBase(0.012);

  const sc = $('#scope'), sx = sc.getContext('2d'), buf = new Uint8Array(2048);
  (function draw() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = (sc.clientWidth * dpr) | 0, h = (sc.clientHeight * dpr) | 0;
    if (sc.width !== w || sc.height !== h) { sc.width = w; sc.height = h; }
    sx.fillStyle = 'rgba(0,0,0,.32)';
    sx.fillRect(0, 0, w, h);
    sx.strokeStyle = '#a8ffbe'; sx.lineWidth = 2 * dpr; sx.shadowColor = '#5dff8a'; sx.shadowBlur = 10 * dpr;
    sx.beginPath();
    const live = A.an && !song.paused;
    if (live) A.an.getByteTimeDomainData(buf);
    const n = 512;
    for (let i = 0; i < n; i++) {
      const v = live ? (buf[i * 4] - 128) / 128
        : song.paused ? (Math.random() - 0.5) * 0.03 : Math.sin(i / 9 + performance.now() / 120) * 0.25 * Math.random() + (Math.random() - 0.5) * 0.1;
      const px = (i / (n - 1)) * w, py = h / 2 + v * h * 0.44;
      i ? sx.lineTo(px, py) : sx.moveTo(px, py);
    }
    sx.stroke();
    sx.shadowBlur = 0;
    if (song.duration) $('#tape-fill').style.width = (song.currentTime / song.duration) * 100 + '%';
    requestAnimationFrame(draw);
  })();
}

/* =========================================================
   FLUJO
   ========================================================= */
async function run() {
  A.init();
  await A.ctx.resume();
  setOsd(true, 'PLAY ▶');
  A.thump(90, 0.4);
  await snow(350, 0.5);
  await sceneBars();
  await snow(200);
  await sceneCard();
  await snow(250);
  await sceneFirma();
  await playTape();
  await snow(300, 0.5);
  await sceneBoot();
  await snow(150, 0.4);
  show('s-maze');
  await Maze.run();
  await screamer();
  show('none');
  await sleep(1200);
  A.thump(90, 0.3);
  await snow(400, 0.35);
  reveal();
}

/* =========================================================
   LOSTWIKI · la página de internet viejo que se corrompe
   ========================================================= */
const Wiki = (() => {
  const GL = '▓█░▒#%&@$¿?¡ÆØ§¤';
  let nodes = [], trailOn = false;
  function collect() {
    const w = document.createTreeWalker($('#wk-main'), NodeFilter.SHOW_TEXT);
    nodes = [];
    for (let n; (n = w.nextNode());) if (n.nodeValue.trim().length > 2) nodes.push(n);
  }
  function mangle(k) {
    for (let i = 0; i < k && nodes.length; i++) {
      const n = nodes[(Math.random() * nodes.length) | 0], s = n.nodeValue, p = (Math.random() * s.length) | 0;
      if (s[p] !== ' ') n.nodeValue = s.slice(0, p) + GL[(Math.random() * GL.length) | 0] + s.slice(p + 1);
    }
  }
  // estela de destellos detrás del cursor, como en las páginas de los 2000
  function onMove(e) {
    if (!trailOn || Math.random() > 0.45) return;
    const s = document.createElement('span');
    s.className = 'wk-spark';
    s.textContent = '✦';
    s.style.left = e.clientX + 'px';
    s.style.top = e.clientY + 'px';
    s.style.color = ['#ff0', '#f0f', '#0cf', '#f60'][(Math.random() * 4) | 0];
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 700);
  }
  const loud = () => A.ctx && A.ctx.state === 'running';

  // se corrompe sola con el tiempo: limpia al principio, cada vez peor, y al final abre el juego.
  // Va a tirones, como compu vieja: se traba con el reloj de arena y se vuelve a dibujar por pedazos
  async function decay(k) {
    const wk = $('.wk'), sc = $('#s-wiki'), foto = $('#wk-foto'), marq = $('.wk-marq'), paint = $('#wk-paint');
    const wait = (s) => sleep(s * 1000 * k);
    // se congela: reloj de arena, la marquesina se detiene y nada responde
    async function hang(s) {
      sc.classList.add('lag');
      try { marq.stop(); } catch {}
      await wait(s);
      try { marq.start(); } catch {}
      sc.classList.remove('lag');
    }
    // se vuelve a dibujar de arriba a abajo en franjas, cada una cuando quiere
    async function repaint(bands, bg) {
      paint.style.background = bg || '#fff';
      paint.style.clipPath = 'inset(0 0 0 0)';
      paint.classList.add('on');
      sc.classList.add('lag');
      for (let i = 1; i <= bands; i++) {
        await sleep((70 + Math.random() * 230) * Math.max(k, 0.6));
        paint.style.clipPath = `inset(${(i / bands) * 100}% 0 0 0)`;
      }
      paint.classList.remove('on');
      sc.classList.remove('lag');
    }
    collect();
    await wait(30); // 0-30 s: todo normal
    for (let i = 0; i < 10; i++) { // 30-40 s: letras que cambian y la foto parpadea
      mangle(1 + (i >> 1));
      if (i === 4 || i === 8) { foto.src = i === 4 ? 'img/s-ojo.jpg' : 'img/s-mascara.jpg'; setTimeout(() => { foto.src = 'img/kiddwero-foto.jpg'; }, 150); }
      if (i === 6) await hang(1.1);
      await wait(0.6 + Math.random() * 0.8);
    }
    // 40 s: se traba y al volver ya se nota
    await hang(1.6);
    wk.classList.add('c1');
    marq.textContent = '★ no debiste entrar ★ no debiste entrar ★ no debiste entrar ★ no debiste entrar ★';
    document.title = 'KIDDWERO - L░stWiki';
    await repaint(7);
    for (let i = 0; i < 10; i++) { // 40-45 s
      mangle(4 + i * 2);
      if (i === 3 || i === 7) { foto.src = 'img/s-mascara.jpg'; setTimeout(() => { foto.src = 'img/kiddwero-foto.jpg'; }, 220); }
      if (loud() && i % 2 === 0) A.burst(60, 0.2);
      if (i === 5) await hang(0.9);
      await wait(0.3 + Math.random() * 0.5);
    }
    // 45 s: se congela otra vez y regresa reescrita, dibujándose a pedazos
    await hang(1.8);
    wk.classList.add('c2');
    sc.classList.add('c2');
    document.body.classList.add('c2');
    document.title = 'no debiste entrar';
    $('#wk-h1').textContent = 'K̷I̷D̷D̷W̷E̷R̷O̷';
    [...$('#wk-main').querySelectorAll('p')].forEach((p, i) => { if (i % 2) p.textContent = 'no debiste entrar. no debiste entrar. no debiste entrar.'; });
    foto.src = 'img/s-mascara.jpg';
    collect();
    if (loud()) { A.thump(45, 0.6); A.setBase(0.06); }
    await repaint(10, '#000');
    for (let i = 0; i < 16; i++) { // 45-48 s
      mangle(25);
      if (i % 3 === 0) tear();
      if (i === 8) await hang(0.7);
      await wait(0.15 + Math.random() * 0.35);
    }
    // 48 s: se cae a pedazos y a los ~50 s sale la ventana que abre el juego
    wk.classList.add('c3');
    wk.querySelectorAll('p, h2, h3, table, .wk-toc, .wk-thumb, li, .wk-tabs').forEach((el) => {
      el.style.transform = `translate(${(Math.random() - 0.5) * 70}px, ${Math.random() * 60}px) rotate(${(Math.random() - 0.5) * 10}deg)`;
    });
    if (loud()) A.burst(900, 0.5);
    await sleep(1800);
    trailOn = false;
    document.body.classList.remove('wk-mode', 'c2');
    if (loud()) A.setBase(0);
    show('s-warn');
    $('#b-start').focus({ preventScroll: true });
  }

  return {
    start() {
      document.body.classList.add('wk-mode');
      document.title = 'KIDDWERO - LostWiki, la enciclopedia perdida';
      show('s-wiki');
      trailOn = matchMedia('(pointer: fine)').matches;
      addEventListener('pointermove', onMove);
      // los links no llevan a ningún lado; si alguien les da clic, solo se habilita el sonido para la corrupción
      $('#s-wiki').addEventListener('click', (e) => {
        if (e.target.closest('a, button')) e.preventDefault();
        A.init();
        A.ctx.resume();
      });
      decay(store.get('lm_visto') ? 0.4 : 1); // si ya la viste, se rompe más rápido (~20 s)
    },
  };
})();

Wiki.start();
// no hay forma de saltarse el juego: "morir" también te mete, con un susto de bienvenida
let launched = false;
$('#b-start').addEventListener('click', () => { if (launched) return; launched = true; run(); });
$('#b-skip').addEventListener('click', async () => {
  if (launched) return;
  launched = true;
  A.init();
  await A.ctx.resume();
  const img = $('#susto');
  show('s-maze');
  $('#maze').style.visibility = 'hidden';
  img.src = 'img/s-mascara.jpg';
  img.hidden = false;
  A.scream(0.6);
  if (navigator.vibrate) navigator.vibrate(150);
  await sleep(450);
  img.hidden = true;
  $('#maze').style.visibility = '';
  show('none');
  await sleep(700);
  run();
});
