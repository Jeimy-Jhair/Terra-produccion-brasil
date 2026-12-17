/* Fondo fijo de sección sísmica (wiggle / área variable) con horizontes
 * reflectores y marcadores de pozos petroleros. No modifica el contenido:
 * inyecta un <canvas> detrás de la página y hace transparentes los
 * contenedores generales, con una animación continua y suave.
 */
(() => {
  'use strict';

  const CANVAS_ID = 'bg-sismica-pozos';
  const STYLE_ID = 'fondo-sismica-estilos';

  const PAPER = '#F5F0E6';
  const INK = '#0B221E';
  const GOLD = '#C9930A';
  const LIGHT_GOLD = '#F2C14E';

  const TRACE_LINE = 'rgba(11, 34, 30, 0.26)';
  const TRACE_FILL = 'rgba(201, 147, 10, 0.14)';
  const HORIZON_GLOW = 'rgba(242, 193, 78, 0.20)';
  const HORIZON_INK = 'rgba(11, 34, 30, 0.38)';
  const AXIS = 'rgba(140, 109, 70, 0.28)';

  const TRACE_SPACING = 18;  // px entre trazas sísmicas
  const SAMPLE_STEP = 5;     // px entre muestras verticales de una traza
  const GRID_ROWS = 44;      // filas del campo de amplitud
  const AMP_SCALE = 9;       // px de desplazamiento máximo de la traza
  const DEBOUNCE_MS = 160;
  const FRAME_MS = 1000 / 30; // ~30 FPS: fluidez sin saturar la CPU
  const TIME_SCALE = 1.4;    // velocidad orgánica de la animación
  const DRIFT_SPEED = 0.012; // deriva horizontal del patrón (ancho/segundo)

  // PRNG determinista: el mismo dibujo en todas las cargas y tamaños.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Modelo del campo de amplitud: horizontes reflectores (gaussianas alrededor
   * de una curva suave) más ruido sísmico de fondo. Se genera una sola vez por
   * tamaño; en cada fotograma sólo se re-muestrea con la fase t. */
  function createModel(width, height) {
    const rand = mulberry32(0x51E5A1);
    const horizons = [];
    for (let i = 0; i < 6; i++) {
      horizons.push({
        center: 0.12 + i * 0.15 + (rand() - 0.5) * 0.05,
        slope: (rand() - 0.5) * 0.20,
        wob: 0.022 + rand() * 0.040,
        breath: 0.006 + rand() * 0.012,
        kx: 1.2 + rand() * 2.4,
        phase: rand() * Math.PI * 2,
        speed: 0.12 + rand() * 0.16,
        width: 0.014 + rand() * 0.026,
        amp: 0.50 + rand() * 0.60
      });
    }
    const noise = [];
    for (let i = 0; i < 3; i++) {
      noise.push({
        ku: 3 + rand() * 9,
        kv: 2 + rand() * 7,
        kt: 0.25 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
        amp: 0.055 + rand() * 0.050
      });
    }
    const cols = Math.max(8, Math.ceil(width / TRACE_SPACING) + 2);
    return {
      cols: cols,
      rows: GRID_ROWS,
      values: new Float32Array(cols * GRID_ROWS),
      horizons: horizons,
      noise: noise,
      w: width,
      h: height
    };
  }

  /* Curva de un horizonte en un instante dado. `u` es la posición fija de la
   * columna (para la pendiente) y `ud` la posición desplazada que usa el
   * patrón oscilante: al crecer `ud` con el tiempo, la sección "rueda". */
  function horizonAt(h, u, ud, t) {
    return h.center +
      h.slope * u +
      h.breath * Math.sin(t * 0.18 + h.phase) +
      h.wob * Math.sin(h.kx * ud * Math.PI * 2 + h.phase + t * h.speed);
  }

  function sampleField(field, t) {
    const TAU = Math.PI * 2;
    const cols = field.cols;
    const rows = field.rows;
    const horizons = field.horizons;
    const noise = field.noise;
    const values = field.values;
    const drift = t * DRIFT_SPEED;
    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1);
      const rowOffset = r * cols;
      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1 || 1);
        const ud = u + drift;
        let value = 0;
        for (let i = 0; i < horizons.length; i++) {
          const h = horizons[i];
          const d = (v - horizonAt(h, u, ud, t)) / h.width;
          value += h.amp * Math.exp(-0.5 * d * d);
        }
        for (let i = 0; i < noise.length; i++) {
          const n = noise[i];
          value += n.amp * Math.sin(n.ku * ud * TAU + n.kv * v * Math.PI + n.phase + t * n.kt);
        }
        values[rowOffset + c] = value;
      }
    }
  }

  // Interpolación bilineal del campo en coordenadas de píxel.
  function sampleAt(field, x, y) {
    const cols = field.cols;
    const rows = field.rows;
    const fx = Math.min(cols - 1, Math.max(0, x / field.w * (cols - 1)));
    const fy = Math.min(rows - 1, Math.max(0, y / field.h * (rows - 1)));
    const c0 = Math.floor(fx);
    const r0 = Math.floor(fy);
    const c1 = Math.min(cols - 1, c0 + 1);
    const r1 = Math.min(rows - 1, r0 + 1);
    const tx = fx - c0;
    const ty = fy - r0;
    const v = field.values;
    const a = v[r0 * cols + c0];
    const b = v[r0 * cols + c1];
    const c = v[r1 * cols + c0];
    const d = v[r1 * cols + c1];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  }

  /* Traza vertical estilo wiggle: la línea oscila alrededor de su eje x y los
   * lóbulos positivos se rellenan como área variable. */
  function drawTrace(ctx, field, x) {
    const h = field.h;
    const pts = [];
    let peak = 0;
    for (let y = 0; y <= h; y += SAMPLE_STEP) {
      const a = Math.tanh(sampleAt(field, x, y) * 0.9);
      pts.push({ a: a, y: y });
      if (Math.abs(a) > peak) peak = Math.abs(a);
    }
    if (peak < 0.02) return;

    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = x + pts[i].a * AMP_SCALE;
      if (i === 0) ctx.moveTo(px, pts[i].y);
      else ctx.lineTo(px, pts[i].y);
    }
    ctx.stroke();

    ctx.beginPath();
    let open = false;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.a > 0.015) {
        if (!open) { ctx.moveTo(x, p.y); open = true; }
        ctx.lineTo(x + p.a * AMP_SCALE, p.y);
      } else if (open) {
        ctx.lineTo(x, p.y);
        ctx.closePath();
        open = false;
      }
    }
    if (open) {
      ctx.lineTo(x, h);
      ctx.closePath();
    }
    ctx.fill();
  }

  function horizonY(field, h, u, t) {
    return horizonAt(h, u, u + t * DRIFT_SPEED, t) * field.h;
  }

  // Horizonte maestro: una guía más marcada que cruza toda la sección.
  function drawMasterHorizon(ctx, field, t) {
    const h = field.horizons[2];
    const w = field.w;
    function path() {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = horizonY(field, h, x / w, t);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.lineCap = 'round';
    path();
    ctx.strokeStyle = HORIZON_GLOW;
    ctx.lineWidth = 5;
    ctx.stroke();
    path();
    ctx.strokeStyle = HORIZON_INK;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  // Eje de profundidad en el margen derecho (la izquierda la ocupa el menú).
  function drawAxis(ctx, w, h) {
    const x = w - 14;
    ctx.strokeStyle = AXIS;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 40, i = 0; y < h; y += 44, i++) {
      const len = i % 4 === 0 ? 8 : 4;
      ctx.moveTo(x - len, y);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140, 109, 70, 0.12)';
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  function drawDerrick(ctx, s, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    const topY = -s * 0.55;
    const botY = s * 0.5;
    const half = s * 0.26;
    ctx.beginPath();
    ctx.moveTo(0, topY); ctx.lineTo(-half, botY);
    ctx.moveTo(0, topY); ctx.lineTo(half, botY);
    const fractions = [0.28, 0.5, 0.72, 0.9];
    for (let i = 0; i < fractions.length; i++) {
      const y = topY + (botY - topY) * fractions[i];
      const hw = half * fractions[i];
      ctx.moveTo(-hw, y); ctx.lineTo(hw, y);
    }
    for (let i = 0; i < fractions.length - 1; i++) {
      const y1 = topY + (botY - topY) * fractions[i];
      const y2 = topY + (botY - topY) * fractions[i + 1];
      const w1 = half * fractions[i];
      const w2 = half * fractions[i + 1];
      ctx.moveTo(-w1, y1); ctx.lineTo(w2, y2);
      ctx.moveTo(w1, y1); ctx.lineTo(-w2, y2);
    }
    ctx.moveTo(-s * 0.07, topY); ctx.lineTo(s * 0.07, topY);
    ctx.moveTo(-half * 1.3, botY); ctx.lineTo(half * 1.3, botY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, topY, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // `pump` ∈ [-1, 1]: oscilación suave del cabezal y del contrapeso.
  function drawPumpjack(ctx, s, color, alpha, pump) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const baseY = s * 0.42;
    const nod = pump * s * 0.07;
    const headX = -s * 0.25;
    const headY = -s * 0.34 + nod;
    const tailX = s * 0.24;
    const tailY = s * 0.02 - nod * 0.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, baseY); ctx.lineTo(s * 0.5, baseY);
    ctx.moveTo(-s * 0.12, baseY); ctx.lineTo(-s * 0.03, -s * 0.16); ctx.lineTo(s * 0.12, baseY);
    ctx.moveTo(headX, headY); ctx.lineTo(tailX, tailY);
    ctx.moveTo(-s * 0.29, -s * 0.26 + nod); ctx.lineTo(-s * 0.29, baseY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.27, -s * 0.28 + nod, s * 0.09, Math.PI * 0.55, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tailX, tailY, s * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // `pulse` ∈ [0, 1]: brillo interior y anillo dorado del pozo.
  function drawDrop(ctx, s, color, glow, alpha, pulse) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.34);
    ctx.bezierCurveTo(s * 0.02, -s * 0.16, s * 0.26, -s * 0.02, s * 0.26, s * 0.12);
    ctx.bezierCurveTo(s * 0.26, s * 0.34, s * 0.12, s * 0.44, 0, s * 0.44);
    ctx.bezierCurveTo(-s * 0.12, s * 0.44, -s * 0.26, s * 0.34, -s * 0.26, s * 0.12);
    ctx.bezierCurveTo(-s * 0.26, -s * 0.02, -s * 0.02, -s * 0.16, 0, -s * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = alpha * (0.75 + 0.25 * pulse);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-s * 0.06, s * 0.1, s * 0.075 * (1 + 0.18 * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(s * 0.44, s * 0.34, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(s * 0.44, s * 0.34, 3.2 + 0.9 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const WELLS = [
    { x: 0.10, y: 0.20, kind: 'derrick', size: 24 },
    { x: 0.90, y: 0.30, kind: 'drop', size: 22 },
    { x: 0.07, y: 0.68, kind: 'pumpjack', size: 24 },
    { x: 0.93, y: 0.74, kind: 'derrick', size: 26 },
    { x: 0.52, y: 0.12, kind: 'drop', size: 20 }
  ];

  function drawWells(ctx, t, width, height) {
    for (let i = 0; i < WELLS.length; i++) {
      const wl = WELLS[i];
      const x = wl.x * width + Math.sin(t * 0.18 + i * 1.6) * 5;
      const y = wl.y * height + Math.cos(t * 0.22 + i * 2.1) * 6;
      const gold = i % 2 === 1;
      const color = gold ? GOLD : INK;
      const alpha = gold ? 0.42 : 0.50;
      ctx.save();
      ctx.translate(x, y);
      if (wl.kind === 'derrick') drawDerrick(ctx, wl.size, color, alpha);
      else if (wl.kind === 'pumpjack') drawPumpjack(ctx, wl.size, color, alpha, Math.sin(t * 1.4 + i * 1.3));
      else drawDrop(ctx, wl.size, color, LIGHT_GOLD, alpha + 0.08, 0.5 + 0.5 * Math.sin(t * 1.5 + i));
      ctx.restore();
    }
  }

  /* Devuelve el motor de la animación sobre cualquier <canvas>; se reutiliza
   * igual que el fondo anterior. */
  function createEngine(canvas) {
    function draw(t) {
      if (!canvas.isConnected) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || window.innerWidth;
      const cssH = canvas.clientHeight || window.innerHeight;
      const pixelW = Math.round(cssW * dpr);
      const pixelH = Math.round(cssH * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, cssW, cssH);

      let field = canvas.__sismicaField;
      if (!field || field.w !== cssW || field.h !== cssH) {
        field = createModel(cssW, cssH);
        canvas.__sismicaField = field;
      }
      sampleField(field, t);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 1;
      ctx.strokeStyle = TRACE_LINE;
      ctx.fillStyle = TRACE_FILL;
      for (let x = TRACE_SPACING * 0.5; x < cssW; x += TRACE_SPACING) {
        drawTrace(ctx, field, x);
      }

      drawMasterHorizon(ctx, field, t);
      drawAxis(ctx, cssW, cssH);
      drawWells(ctx, t, cssW, cssH);
    }
    return { draw: draw };
  }

  /* Estilos mínimos: también cubren las subpáginas de análisis, que no cargan
   * css/styles.css. Las tarjetas, tablas y gráficas conservan su fondo propio. */
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + CANVAS_ID + '{position:fixed;inset:0;width:100vw;height:100vh;z-index:0;pointer-events:none;}',
      'html.fondo-curvas{background-color:' + PAPER + ';}',
      'html.fondo-curvas body{background:transparent;}',
      'html.fondo-curvas main,html.fondo-curvas .app-main,html.fondo-curvas .wrap{background:transparent;position:relative;z-index:1;}',
      'html.fondo-curvas .section:not(.page-hero):not(.hero):not(.video-hero),',
      'html.fondo-curvas .data-section,html.fondo-curvas .mission-section,html.fondo-curvas .motivation-section{background:transparent;}',
      'html.fondo-curvas .hero,html.fondo-curvas .video-hero,html.fondo-curvas .page-hero{position:relative;z-index:2;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function init() {
    if (!document.body || !document.head) return;
    injectStyles();

    const previous = document.getElementById(CANVAS_ID);
    if (previous) previous.remove();
    const canvas = document.createElement('canvas');
    canvas.id = CANVAS_ID;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.zIndex = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.background = PAPER;
    document.documentElement.classList.add('fondo-curvas');
    document.body.insertBefore(canvas, document.body.firstChild);
    const engine = createEngine(canvas);

    const motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const reduced = function () { return !!(motion && motion.matches); };

    let t = 0;             // fase en segundos "orgánicos"
    let rafId = null;
    let lastTick = 0;
    let lastDraw = 0;
    let accumulated = 0;

    function frame(now) {
      rafId = requestAnimationFrame(frame);
      if (!lastTick) lastTick = now;
      accumulated += Math.min(now - lastTick, 100);
      lastTick = now;
      if (now - lastDraw < FRAME_MS) return;
      lastDraw = now;
      t += (accumulated / 1000) * TIME_SCALE;
      accumulated = 0;
      engine.draw(t);
    }

    function startAnimation() {
      if (rafId !== null || document.hidden || reduced()) return;
      lastTick = 0;
      lastDraw = 0;
      accumulated = 0;
      rafId = requestAnimationFrame(frame);
    }

    function stopAnimation() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function syncMotion() {
      if (reduced()) {
        stopAnimation();
        engine.draw(0);
      } else {
        startAnimation();
      }
    }

    engine.draw(0);
    syncMotion();

    if (motion) {
      if (motion.addEventListener) motion.addEventListener('change', syncMotion);
      else if (motion.addListener) motion.addListener(syncMotion);
    }

    // Pausar al ocultar la pestaña y reanudar al volver, sin saltos de fase.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAnimation();
      else syncMotion();
    });

    let resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { engine.draw(t); }, DEBOUNCE_MS);
    }, { passive: true });
  }

  window.FondoSismica = { createEngine: createEngine };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
