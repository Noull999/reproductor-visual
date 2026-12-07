// Fondo ASCII: una cuadrícula de caracteres que reacciona a la música, con TRES TEMAS (cada uno con sus escenas, carteles y arranque):
//   terminal: lluvia, acuario, ciudad de noche, fuego, viaje espacial y radar · psicodelico: caleidoscopio, espiral, pasillo de neón, lava y un ojo infinito (color por celda)
//   juegos: combate de monstruos, skate en halfpipe, pelea 1 contra 1 y un juego de ritmo, jugando solos al ritmo de la música.  Las escenas se turnan con fundido y pasan "cosas con el tiempo": una secuencia de arranque que se tipea y, cada 10-20 s, un
// evento (glitch, alerta, barrido de escaneo o inversión) y, muy de vez en cuando, EL DEMONIO: aparece, se mueve, abre la boca y se come la pantalla (la interfaz también). Todo con código propio; se dibuja a ~30 cuadros para pesar poco.
//   Ascii.montar(contenedor, { color: () => [r, g, b], cambio: segundos entre escenas, eventos: true|false, tema: "terminal"|"psicodelico"|"juegos" }) → { tema(nombre) }
"use strict";
const Ascii = (() => {
  const RAMPA = " .:-=+*#%@", CABEZA = "01ABCDEFXYZ#@$%&*+<>/\\|", TAU = Math.PI * 2;
  const TEMAS = {
    terminal: { nombre: "ASCII", escenas: ["LLUVIA", "ACUARIO", "CIUDAD", "FUEGO", "ESPACIO", "RADAR"], demonio: true,
      alertas: ["SENAL FUERTE DETECTADA", "BAJO >> MAXIMO", "SINCRONIZANDO RITMO...", "NUCLEO ESTABLE", "ANOMALIA EN EL ESPECTRO"],
      arranque: ["> boot reproductor.sys", "> cargando visuales ........ OK", "> senal de audio ........... OK", "> modo ascii activado"] },
    psicodelico: { nombre: "PSICO", escenas: ["KALEIDO", "ESPIRAL", "MALLA", "LAVA", "INFINITO"], multicolor: true, ritmo: .55,   // ritmo: las escenas duran 0,55 del "cambio" (26 s -> ~14 s)
     
      alertas: ["TODO ES UN ESPIRAL", "RESPIRA", "MIRA FIJO", "EL COLOR TIENE SONIDO", "NO PARPADEES"],
      arranque: ["> abriendo la percepcion ...", "> filtro de realidad ....... OFF", "> espiral .................. ON", "> mira fijo"] },
    juegos: { nombre: "ARCADE", escenas: ["COMBATE", "SKATE", "PELEA", "RITMO"], glifos: true,
      alertas: ["INSERT COIN", "GAME OVER   CONTINUE? 9", "NUEVO RECORD!", "LEVEL UP", "PLAYER 2 ENTRA"],
      arranque: ["> insert coin ...", "> cargando cartucho ........ OK", "> player 1 listo", "> press start"] },
  };
  const tonoDe = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
  // ---- dibujos en letras de las escenas (todos miran a la derecha; espejo() los da vuelta) ----
  const CAMBIO_ESPEJO = { "(": ")", ")": "(", "<": ">", ">": "<", "/": "\\", "\\": "/", "[": "]", "]": "[", "{": "}", "}": "{", "`": "'", "'": "`" }, espejos = new Map();
  const espejo = (L) => { let m = espejos.get(L); if (!m) { const w = Math.max(...L.map(l => l.length)); m = L.map(l => [...l.padEnd(w)].reverse().map(x => CAMBIO_ESPEJO[x] || x).join("")); espejos.set(L, m); } return m; };
  const F35 = Object.fromEntries(("A010101111101101 B110101110101110 C011100100100011 D110101101101110 E111100110100111 F111100110100100 G011100101101011 H101101111101101 I111010010010111 J001001001101010 " +
    "K101101110101101 L100100100100111 M101111111101101 N110101101101101 O010101101101010 P110101110100100 R110101110101101 S011100010001110 T111010010010010 U101101101101111 V101101101101010 W101101111111101 " +
    "X101101010101101 Y101101010010010 Z111001010100111 0111101101101111 1010110010010111 2110001010100111 3110001010001110 4101101111001001 5111100110001110 6011100111101111 7111001010010010 8111101111101111 " +
    "9111101111001110 !010010010000010 .000000000000010").split(" ").map(s => [s[0], s.slice(1)]));   // letras grandes de 3x5
  const CHISPO = { n: "CHISPO", bala: "*", mov: ["RAYO", "CHISPAZO", "COLA TRUENO", "DESCARGA"], L: ["   /\\    /\\  ", "  /  \\__/  \\ ", " |  o    o  |", " |  ' \\/ '  |", "  \\________/ ", "   |_|  |_|  "] };
  const MONSTRUOS = [
    { n: "MUSGOR", bala: "%", mov: ["LATIGAZO", "HOJA FILO", "POLEN"], L: ["    \\ | /    ", "  .-'\\|/'-.  ", " /  o   o  \\ ", "|    \\_/    |", " \\_________/ ", "   /_/ \\_\\   "] },
    { n: "ROCADON", bala: "o", mov: ["PEDRADA", "TERREMOTO", "CABEZAZO"], L: ["   _______   ", "  / ^   ^ \\  ", " |  O   O  | ", " |   ===   | ", "/|_________|\\", "  |_|   |_|  "] },
    { n: "GOTEX", bala: "@", mov: ["BURBUJAS", "CHORRO", "OLA"], L: ["      .      ", "     / \\     ", "    /   \\    ", "   | o o |   ", "   |  -  |   ", "    \\___/    "] },
    { n: "PLUMON", bala: ">", mov: ["PICOTAZO", "TORNADO", "ALETAZO"], L: ["      __     ", "    _/ o\\_>  ", " <\\/     )   ", "  \\_____/    ", "    |  |     ", "   _|  |_    "] },
  ];
  const SK = { rueda: [" o ", "/|\\", "/ \\"], rueda2: [" o ", "-|-", "/ \\"], ollie: [" o ", "/|\\", " ^ "], grab: [" o/", "/| ", "(_)"], lado: [" o ", " | ", " | "], espalda: [" o ", "\\|/", "| |"], invert: ["\\ /", " | ", "/o\\"] };
  const TABLA = ["o==o", " || ", "=oo=", " || "];
  const TRUCOS = [["OLLIE", 100, "ollie"], ["KICKFLIP", 500, "flip"], ["HEELFLIP", 500, "flip"], ["360 FLIP", 1000, "giro"], ["INDY GRAB", 750, "grab"], ["INVERT", 1200, "invert"], ["MCTWIST", 2500, "giro"]];
  const LUCHA = Object.fromEntries(Object.entries({
    idle: ["   O", "  /|\\_o", " o |", "  / \\", " /   \\"], idle2: ["", "   O", "  /|\\_o", " o/ \\", " /   \\"], paso: ["   O", "  /|\\_o", " o |", "   |\\", "  /  |"],
    golpe: ["   O", "  /|___o", " o |", "  / \\", " /   \\"], patada: ["   O", " o/|\\o", "   |", "  / \\__o", " /"], poder: ["   O", "   |\\==", "   |/==", "  / \\", " /   \\"],
    dolor: [" O", "  \\", "  |\\_o", " / \\", "/   \\"], bloqueo: ["   O]", "  /|]", "   |", "  / \\", " /   \\"], gana: [" \\ O /", "  \\|/", "   |", "  / \\", " /   \\"], ko: ["", "", "", "", "o--|--<"],
  }).map(([k, L]) => [k, L.map(l => l.padEnd(9))]));   // todos de 9 de ancho: al darlos vuelta no se corren
  const PECES = [["><>"], ["><(((o>"], [" __", "\\/ o\\", "/\\__/"], ["   /\\", "><=  o>", "   \\/"]];
  const TIBURON = ["         |\\", " \\______/  \\_______", " /              o   \\>", " \\____/\\___________/"];
  const CASTILLO = ["   |>", "  _|_", " |o o|", "_|_n_|_"];
  const AUTO = [" __/\\__", "|_o__o_|>"];
  const NAVE = ["    /\\", "   /()\\", "  /|  |\\", " /_|__|_\\"];
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  function montar(cont, op = {}) {
    const lienzo = document.createElement("canvas"); lienzo.style.pointerEvents = "none"; cont.appendChild(lienzo);
    const g = lienzo.getContext("2d");
    const cambio = Math.max(8, Math.min(120, +op.cambio || 26)), conEventos = op.eventos !== false;
    let tema = TEMAS[op.tema] ? op.tema : "terminal", G = null, H = null, juego = {}, factorTam = 1, criatura = null, demonioAntes = -1e9, velo = null, info = null, calor = null, cols = 0, filas = 0, cw = 8, ch = 14, tam = 16, I = null, J = null, lluvia = null, ultimo = 0, esc = 0, sig = -1, tFundido = 0, tCambio = 1e9, t0 = null;
    let mia = null, miaImg = null, miaPal = [], K = null;   // la imagen propia (op.imagen) ya convertida
    // efectos al ritmo (ritmo.js): onda con el bombo, corte con la caja, chispas con los platillos, destello y sacudida en la caída
    const ritmo = typeof Ritmo !== "undefined" && op.ritmo !== false ? Ritmo.crear() : null; let ondas = [], chispas = [], sacT = -9, flashT = -9, corte = null;
    // los golpes de este cuadro (las escenas de juegos los usan: un ataque por bombo, etc.) y el pulso estimado con los últimos bombos
    let gol = {}, bombos = [], bAntes = 0;
    const periodo = () => { const d = []; for (let k = 1; k < bombos.length; k++) { const x = bombos[k] - bombos[k - 1]; if (x > .28 && x < 1.1) d.push(x); } d.sort((a, b) => a - b); return d.length > 2 ? d[d.length >> 1] : .5; };
    let prox = 9 + Math.random() * 8, ev = null, suaveB = 0;
    const T = () => TEMAS[tema];
    const fuente = () => `${tam}px "VT323", "Cascadia Mono", Consolas, monospace`;

    function medir() {
      tam = Math.max(10, Math.round(innerHeight / 46 * factorTam * (op.imagen ? .72 : T().glifos ? 1.7 : 1)));   // los juegos usan letras más grandes: se ven mejor las piezas
      g.font = fuente(); cw = Math.max(5, g.measureText("M").width); ch = tam * .92;
      cols = Math.max(20, Math.floor(innerWidth / cw)); filas = Math.max(10, Math.floor(innerHeight / ch));
      lienzo.width = innerWidth; lienzo.height = innerHeight; I = new Float32Array(cols * filas); J = new Float32Array(cols * filas);
      calor = new Float32Array(cols * (filas + 2)); G = new Uint16Array(cols * filas); H = new Float32Array(cols * filas); K = new Uint8Array(cols * filas); juego = {}; prepararMia();
      lluvia = { y: Float32Array.from({ length: cols }, () => Math.random() * filas), v: Float32Array.from({ length: cols }, () => 6 + Math.random() * 14), l: Float32Array.from({ length: cols }, () => 6 + Math.random() * 16) };
    }
    // la criatura del evento: un sprite hecho con tools/imagen_a_sprite.py (web/criaturas/*.json); si no está, se usa el demonio dibujado con código
    (window.__CRIATURA ? Promise.resolve(window.__CRIATURA) : fetch("criaturas/oni.json").then(r => (r.ok ? r.json() : null))).then(d => { if (d && Array.isArray(d.v) && d.v.length && d.boca && d.ojos) criatura = d; }).catch(() => {});
    if (document.fonts && document.fonts.load) document.fonts.load('20px "VT323"').then(medir).catch(() => {});
    medir();


    // ---- escenas: cada una llena el arreglo de intensidades (0..1, y más de 1 = punta brillante) ----
    // glifos propios (juegos): se escriben en G y la intensidad en A
    const pon = (A, c, r, chr, v) => { c = Math.round(c); r = Math.round(r); if (c >= 0 && c < cols && r >= 0 && r < filas) { A[r * cols + c] = v; G[r * cols + c] = chr.charCodeAt(0); } };
    const txt = (A, c, r, str, v) => { for (let k = 0; k < str.length; k++) if (str[k] !== " ") pon(A, c + k, r, str[k], v); };
    const spr = (A, c, r, L, v, izq) => (izq ? espejo(L) : L).forEach((l, k) => txt(A, c, r + k, l, v));
    const grande = (A, c, r, s, v) => { s = s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase(); for (let k = 0; k < s.length; k++) { const f = F35[s[k]]; if (f) for (let j = 0; j < 15; j++) if (f[j] === "1") { const x = c + k * 8 + (j % 3) * 2, y = r + ((j / 3) | 0); pon(A, x, y, "█", v); pon(A, x + 1, y, "█", v); } } };
    // los juegos se dibujan a la derecha de la carátula: W columnas desde el 25 % del ancho
    const campo = () => { const X0 = Math.round(cols * .25); return { W: cols - X0 - 2, po: (a, c, r, k, v) => pon(a, c + X0, r, k, v), tx: (a, c, r, s, v) => txt(a, c + X0, r, s, v), gr: (a, c, r, s, v) => grande(a, c + X0, r, s, v) }; };

    // ---- "Tu imagen": cualquier imagen que la persona elige se convierte en caracteres (en su PC, al cargarla). Pierde el fondo plano, late con el bajo y se
    // "rompe" en líneas con cada golpe. Con "colores de la imagen" cada letra lleva el color de su zona (paleta de 64) ----
    // ---- "Tu imagen" / "Tu video": se convierte en caracteres en este PC. Con "ampliado" lo que sobra a los lados se llena con la misma imagen (o el mismo video) ampliada y atenuada ----
    const PAL_TONO = Array.from({ length: 64 }, (_, k) => { const [r, g, b] = [k >> 4, (k >> 2) & 3, k & 3].map(x => (x + .5) / 4), m = Math.max(r, g, b); return `rgb(${r / m * 255 | 0},${g / m * 255 | 0},${b / m * 255 | 0})`; });
    const lienzoMia = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; return x; };
    // el recorte que eligió la persona (izquierda, arriba, derecha, abajo, en %): la parte de la imagen o del video que se usa
    const recorteMia = (iw, ih) => { const [l, t, r, b] = (op.imagenRec || [0, 0, 0, 0]).map(n => Math.max(0, Math.min(90, +n || 0))), sw = iw * (1 - (l + r) / 100), sh = ih * (1 - (t + b) / 100); return sw < iw * .08 || sh < ih * .08 ? { sx: 0, sy: 0, sw: iw, sh: ih } : { sx: iw * l / 100, sy: ih * t / 100, sw, sh }; };
    const cubrirMia = (x, src, R, wc, hc) => { const a = ch / cw, s = Math.max(wc / R.sw, hc / (R.sh / a)); x.drawImage(src, R.sx, R.sy, R.sw, R.sh, (wc - R.sw * s) / 2, (hc - R.sh / a * s) / 2, R.sw * s, R.sh / a * s); };   // llena el lienzo recortando lo que sobre
    function convertirPx(px, wc, hc) {
      const porBrillo = op.imagenModo === "brillo", v = new Float32Array(wc * hc), q = new Uint8Array(wc * hc), suma = Array.from({ length: 64 }, () => [0, 0, 0, 0]);
      for (let i = 0; i < wc * hc; i++) { const k = (px[i * 4] >> 6) * 16 + (px[i * 4 + 1] >> 6) * 4 + (px[i * 4 + 2] >> 6); q[i] = k; const s = suma[k]; s[0] += px[i * 4]; s[1] += px[i * 4 + 1]; s[2] += px[i * 4 + 2]; s[3]++; }
      const dom = suma.reduce((m, s, k) => (s[3] > suma[m][3] ? k : m), 0), [fr, fg, fb] = [0, 1, 2].map(o => suma[dom][o] / Math.max(1, suma[dom][3]));   // el fondo = el color más común de la imagen
      const lumC = new Float32Array(wc * hc), claro = (.299 * fr + .587 * fg + .114 * fb) / 255 > .5;   // fondo claro: la tinta oscura es la que se densifica
      for (let i = 0; i < wc * hc; i++) lumC[i] = (.299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2]) / 255;
      for (let r = 0; r < hc; r++) for (let c = 0; c < wc; c++) {
        const i = r * wc + c, o = i * 4, lum = lumC[i];
        if (px[o + 3] < 40) continue;
        if (porBrillo) { v[i] = Math.pow(lum, 1.2); continue; }
        const dist = Math.max(Math.abs(px[o] - fr), Math.abs(px[o + 1] - fg), Math.abs(px[o + 2] - fb)) / 255, mascara = Math.min(1, Math.max(0, (dist - .2) / .2));
        const gx = (lumC[r * wc + Math.min(wc - 1, c + 1)] - lumC[r * wc + Math.max(0, c - 1)]), gy = (lumC[Math.min(hc - 1, r + 1) * wc + c] - lumC[Math.max(0, r - 1) * wc + c]);
        const borde = Math.min(1, Math.max(0, Math.hypot(gx, gy) * 2.6 - .45) * 1.6), densidad = claro ? 1 - lum : lum;   // sombras con la luminosidad de la imagen + contornos marcados
        v[i] = Math.min(1, Math.max(mascara * (.1 + .32 * densidad), borde));   // relleno tenue y contornos brillantes: el sujeto se separa de las manchas
      }
      const kc = (op.imagenContraste || 140) / 100; if (kc !== 1) for (let i = 0; i < v.length; i++) v[i] = Math.min(1, Math.max(0, (v[i] - .45) * kc + .45));   // más contraste: desaparecen los grises medios
      return { v, q, suma };
    }
    function prepararMia() {
      if (miaImg instanceof HTMLVideoElement) return prepararVideo();
      if (!miaImg || !miaImg.naturalWidth || !cols) return;
      const asp = ch / cw, R = recorteMia(miaImg.naturalWidth, miaImg.naturalHeight), iw = R.sw, ih = R.sh;
      const ajuste = op.imagenAjuste || "estirar", alto = filas - 3;   // estirar: todo el ancho y el alto · cubrir: llena recortando · contener: entera · ampliado: entera y los costados con la misma imagen ampliada
      let wc = cols, hc = alto;
      if (ajuste === "contener" || ajuste === "ampliado") { wc = cols - 2; hc = Math.round(wc * ih / iw / asp); if (hc > alto) { hc = alto; wc = Math.round(hc * asp * iw / ih); } }
      wc = Math.max(8, wc); hc = Math.max(4, hc);
      const x = lienzoMia(wc, hc);
      if (ajuste === "cubrir") cubrirMia(x, miaImg, R, wc, hc); else x.drawImage(miaImg, R.sx, R.sy, R.sw, R.sh, 0, 0, wc, hc);
      let px; try { px = x.getImageData(0, 0, wc, hc).data; } catch (e) { mia = null; return; }
      const { v, q, suma } = convertirPx(px, wc, hc);
      let bg = null;
      if (ajuste === "ampliado") { const xb = lienzoMia(cols, filas); cubrirMia(xb, miaImg, R, cols, filas); const o = convertirPx(xb.getImageData(0, 0, cols, filas).data, cols, filas); bg = { v: o.v, q: o.q }; }
      miaPal = suma.map(([a, b_, c_, n]) => { if (!n) return "#fff"; let r_ = a / n, g_ = b_ / n, bb = c_ / n; const m = Math.max(r_, g_, bb, 1), f = Math.max(1, 150 / m); return `rgb(${Math.min(255, r_ * f) | 0},${Math.min(255, g_ * f) | 0},${Math.min(255, bb * f) | 0})`; });
      mia = { wc, hc, ox: (cols - wc) >> 1, oy: ((filas - hc) >> 1) + 1, v, q, bg };
    }
    // video: cada cuadro se achica a la cuadricula y se pasa a letras; el brillo se estira solo (percentiles suavizados) para que no parpadee
    let miaT = -1, hist = new Float32Array(48), lo = .1, hi = .85;
    function estirar(px, n, v, q) {
      hist.fill(0); for (let i = 0; i < n; i++) hist[Math.min(47, ((.299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2]) / 255 * 47.99) | 0)]++;
      const pc = (p) => { let a = 0; for (let k = 0; k < 48; k++) { a += hist[k]; if (a >= n * p) return k / 47.99; } return 1; };
      lo += (pc(.25) - lo) * .02; hi += (pc(.997) - hi) * .02;   // muy lentos: un sujeto grande no se come el contraste de ese cuadro
      const gam = 1.7 * (op.imagenContraste || 140) / 140;   // mas contraste = curva mas empinada (solo quedan los reflejos)
      for (let i = 0; i < n; i++) {
        const R_ = px[i * 4], G_ = px[i * 4 + 1], B_ = px[i * 4 + 2], l = (.299 * R_ + .587 * G_ + .114 * B_) / 255, a = Math.pow(Math.min(1, Math.max(0, (l - lo) / Math.max(.05, hi - lo))), gam);
        v[i] = a; const mx = Math.max(R_, G_, B_, 1); q[i] = Math.min(3, (R_ / mx * 4) | 0) * 16 + Math.min(3, (G_ / mx * 4) | 0) * 4 + Math.min(3, (B_ / mx * 4) | 0);
      }
    }
    function prepararVideo() {
      const vd = miaImg; if (!vd.videoWidth || !cols) return;
      const asp = ch / cw, R = recorteMia(vd.videoWidth, vd.videoHeight), iw = R.sw, ih = R.sh, alto = filas - 3, ajuste = op.imagenAjuste || "estirar";
      let wc = cols, hc = alto;
      if (ajuste === "contener" || ajuste === "ampliado") { wc = cols - 2; hc = Math.round(wc * ih / iw / asp); if (hc > alto) { hc = alto; wc = Math.round(hc * asp * iw / ih); } }
      wc = Math.max(8, wc); hc = Math.max(4, hc);
      mia = { wc, hc, R, ox: (cols - wc) >> 1, oy: ((filas - hc) >> 1) + 1, v: new Float32Array(wc * hc), q: new Uint8Array(wc * hc), x: lienzoMia(wc, hc),
        bg: ajuste === "ampliado" ? { v: new Float32Array(cols * filas), q: new Uint8Array(cols * filas), x: lienzoMia(cols, filas) } : null, cubrir: ajuste === "cubrir" };
      miaPal = PAL_TONO; miaT = -1;
    }
    function cuadroVideo(t) {
      const vd = miaImg; if (!mia || !mia.x || vd.readyState < 2 || t - miaT < .045) return; miaT = t;
      try {
        const R = mia.R; if (mia.cubrir) cubrirMia(mia.x, vd, R, mia.wc, mia.hc); else mia.x.drawImage(vd, R.sx, R.sy, R.sw, R.sh, 0, 0, mia.wc, mia.hc);
        estirar(mia.x.getImageData(0, 0, mia.wc, mia.hc).data, mia.wc * mia.hc, mia.v, mia.q);
        if (mia.bg) { cubrirMia(mia.bg.x, vd, R, cols, filas); estirar(mia.bg.x.getImageData(0, 0, cols, filas).data, cols * filas, mia.bg.v, mia.bg.q); }
      } catch (e) { mia = null; }
    }
    const escenasAct = () => (mia ? (op.imagenSola ? ["MIA"] : ["MIA", ...T().escenas]) : T().escenas);
    const escena = {
      MIA(A, t, dt, d, b) {   // tu imagen en caracteres
        A.fill(0); if (!mia) return;
        if (miaImg instanceof HTMLVideoElement) { cuadroVideo(t); if (!mia) return; }
        const gan = .82 + Math.min(.4, b * .5), color = !!op.imagenColor;
        if (mia.bg) for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {   // los costados: lo mismo, ampliado y atenuado
          if (r >= mia.oy && r < mia.oy + mia.hc && c >= mia.ox && c < mia.ox + mia.wc) continue;
          const i = r * cols + c, v = mia.bg.v[i] * .45; if (v < .05) continue; A[i] = v; if (color) K[i] = mia.bg.q[i] + 1;
        }
        for (let r = 0; r < mia.hc; r++) {
          const golpe = b > .45 && hash(r, Math.floor(t * 14), 5) < .1 ? Math.round((hash(r, Math.floor(t * 14), 6) - .5) * 6) : 0, y = mia.oy + r;
          if (y < 0 || y >= filas) continue;
          for (let c = 0; c < mia.wc; c++) {
            const i = r * mia.wc + c, v = mia.v[i]; if (v < .06) continue;
            const x = mia.ox + c + golpe; if (x < 0 || x >= cols) continue;
            A[y * cols + x] = Math.min(1.05, v * gan * 1.1); if (color) K[y * cols + x] = mia.q[i] + 1;
          }
        }
      },
      // ======== PSICODÉLICO: cada celda lleva su tono (H) ========
      KALEIDO(A, t, dt, d, b) {   // caleidoscopio de 8 espejos
        const cx = cols / 2, cy = filas / 2, asp = ch / cw, sector = TAU / 8;
        for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
          const dx = c - cx, dy = (r - cy) * asp, rad = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) % sector; if (a < 0) a += sector; if (a > sector / 2) a = sector - a;
          const x = rad * Math.cos(a), y = rad * Math.sin(a), i = r * cols + c, v = .5 + .5 * Math.sin(x * .12 + Math.sin(y * .14 + t * 1.1) * 2 + t * 1.5 + b * 3);
          A[i] = Math.pow(v, 1.8) * (.7 + b * .5); H[i] = (rad * .005 + t * .05 + a * .15) % 1;
        }
      },
      ESPIRAL(A, t, dt, d, b) {   // brazos de espiral hipnótica que giran más rápido con el bajo
        const cx = cols / 2, cy = filas / 2, asp = ch / cw;
        for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
          const dx = c - cx, dy = (r - cy) * asp, rad = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), i = r * cols + c, v = .5 + .5 * Math.sin(ang * 3 + Math.log(rad + 1) * 7 - t * (2.4 + b * 3));
          A[i] = Math.min(1.1, Math.pow(v, 2) * Math.min(1, rad / 6) * Math.max(0, 1 - rad / (cols * .75)) * (.9 + b * .5) * 1.3); H[i] = (ang / TAU + t * .06 + rad * .004) % 1;
        }
      },
      LAVA(A, t, dt, d, b) {   // manchas que se deforman, en bandas planas: huecos negros, borde rosa, contorno verde y relleno violeta
        juego.zl = (juego.zl || 0) + dt * (.5 + b * 1.7); const z = juego.zl, asp = ch / cw;
        for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
          const X = c * .9, Y = r * asp * .9, wx = X + 7 * Math.sin(Y * .09 + z * .8), wy = Y + 7 * Math.sin(X * .08 - z * .6), i = r * cols + c;
          const f = .5 + .5 * (.6 * Math.sin(wx * .14) * Math.sin(wy * .14 + z * .3) + .4 * Math.sin((wx + wy) * .09 + z * .5));
          if (f < .31) { A[i] = 0; continue; }                                      // hueco negro
          if (f < .38) { A[i] = .9; H[i] = 2.93; }                                   // borde rosa
          else if (f < .4) { A[i] = 0; }                                            // línea negra fina
          else if (f < .53) { A[i] = .96; H[i] = 2.4; }                               // contorno verde
          else { A[i] = .72; H[i] = 2.78; }                                           // relleno violeta
        }
      },
      INFINITO(A, t, dt, d, b) {   // un ojo dentro de otro, sin fin: el zoom cae hacia la pupila (efecto Droste); el bajo acelera la caída
        juego.zo = (juego.zo || 0) + dt * (.14 + b * .55); const f = juego.zo % 1, asp = ch / cw, S = cols * .4, RP = .24, s = Math.pow(RP, f);
        for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
          let X = (c - cols / 2) / S * s, Y = (r - filas / 2) * asp / S * s, v = .5, tono = 0, hecho = false, nivel = 0;
          for (; nivel < 6 && !hecho; nivel++) {
            const rad = Math.hypot(X, Y), ang = Math.atan2(Y, X);
            if (rad < RP) { X /= RP; Y /= RP; continue; }   // dentro de la pupila va un ojo igual, más chico
            const ax = Math.abs(X), lid = ax < 1 ? .62 * Math.pow(1 - ax * ax, .8) : -1, dist = Math.abs(Y) - lid;
            if (lid >= 0 && dist < 0) {   // el ojo: párpado, esclerótica, iris con estrías y el borde de la pupila
              if (dist > -.07) v = 1;
              else if (Math.abs(rad - RP) < .035) v = 1;
              else if (Math.abs(rad - .5) < .04) v = .95;
              else if (rad < .5) v = .22 + .4 * (.5 + .5 * Math.sin(ang * 18 + nivel * 2));
              else v = .06;
            } else if (lid >= 0 && dist < .1 && dist > .05) v = .95;   // pliegue del párpado
            else if (lid >= 0 && dist < .4 && Math.sin(ang * 26) > .45) v = 1;   // pestañas
            else v = .1;
            tono = nivel * .16 + t * .04 + rad * .25 + f * .16; hecho = true;
          }
          const i = r * cols + c;
          if (!hecho) { v = .45; tono = t * .04 + nivel * .16; }
          A[i] = Math.min(1.1, v * (.85 + b * .35)); H[i] = tono % 1;
        }
      },
      MALLA(A, t, dt, d, b) {   // pasillo de neón en espejo, rayo de luz al centro, poliedros que flotan y una figura que cae boca abajo
        juego.zm = (juego.zm || 0) + dt * (1.6 + b * 3.2); const z0 = juego.zm, asp = ch / cw, cx = cols / 2, cy = filas / 2;
        A.fill(0);
        for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
          const i = r * cols + c, X = Math.abs(c - cx), Y = Math.abs(r - cy) * asp, dR = Math.max(X / cx * .9, Y / (cy * asp)) + .001; let v = 0, h = 2.62;
          const hs = hash(c, r, 3); if (hs > .985) { v = .3 + .5 * Math.abs(Math.sin(t * 3 + hs * 60)); h = 2.62; }   // estrellas azules
          if (dR > .05) {
            const marco = ((Math.log(dR + .15) * 3.4 + z0 * 1.3) % 1 + 1) % 1;   // marcos rectangulares que vienen hacia ti
            if (marco < .08) { v = .95; h = 2.93; }
            else if ((X + 2) % 13 < .95 || (Y + z0 * 11) % 8.5 < .95) { v = Math.max(v, .6); h = 2.98; }   // retícula de neón que cae
          }
          const bw = 1.4 + b * 3.5, dx = Math.abs(c - cx);
          if (dx < bw * 2.4) { const k = Math.exp(-(dx * dx) / (bw * bw)) * (.8 + .2 * Math.sin(r * .7 - t * 9)); if (k * 1.2 > v) { v = Math.min(1.1, k * 1.2); h = 2.52; } }   // el rayo
          A[i] = v; H[i] = h;
        }
        for (let k = 0; k < 8; k++) {   // poliedros (hexágonos con cruz), en espejo
          const f1 = hash(k, 1, 1), f2 = hash(k, 2, 1), rho = 3 + f1 * 4 + b * 1.6, oy = (((f2 + t * .03 * (1 + f1)) % 1) * (filas + 16)) - 8, off = (.12 + f1 * .8) * cx;
          for (const sg of [-1, 1]) {
            const ox = cx + sg * off;
            for (let r = Math.floor(oy - rho / asp - 1); r <= Math.ceil(oy + rho / asp + 1); r++) for (let c = Math.floor(ox - rho - 1); c <= Math.ceil(ox + rho + 1); c++) {
              if (r < 0 || r >= filas || c < 0 || c >= cols) continue;
              const ddx = c - ox, ddy = (r - oy) * asp, hexd = Math.max(Math.abs(ddy), Math.abs(ddx) * .866 + Math.abs(ddy) * .5), i = r * cols + c;
              if (Math.abs(hexd - rho) < .95) { A[i] = 1; H[i] = 2.78; } else if (hexd < rho && (Math.abs(ddx) < .6 || Math.abs(ddy) < .6)) { A[i] = Math.max(A[i], .55); H[i] = 2.78; }
            }
          }
        }
        // la figura: cápsulas (cabeza, torso, brazos, piernas) giradas boca abajo y con un leve vaivén
        const F = filas * asp * .27, ang = Math.PI + .14 * Math.sin(t * .6), ca = Math.cos(-ang), sa = Math.sin(-ang), cyy = cy + Math.sin(t * .5) * filas * .04, br = .5 * Math.sin(t * 1.3), pi = .25 * Math.sin(t * 1.7);
        const seg = [[0, -1, 0, -1, .21], [0, -.78, 0, .05, .24], [0, -.62, .5 + br * .25, -.3 + br * .3, .1], [.5 + br * .25, -.3 + br * .3, .68 + br * .3, .08, .08], [0, -.62, -.5 - br * .25, -.3 - br * .3, .1], [-.5 - br * .25, -.3 - br * .3, -.68 - br * .3, .08, .08],
          [0, .05, .17 + pi, .6, .13], [.17 + pi, .6, .2 + pi * 1.4, 1.05, .1], [0, .05, -.17 - pi, .6, .13], [-.17 - pi, .6, -.2 - pi * 1.4, 1.05, .1]];
        for (let r = Math.max(0, Math.floor(cyy - F * 1.3 / asp)); r < Math.min(filas, Math.ceil(cyy + F * 1.3 / asp)); r++) for (let c = Math.max(0, Math.floor(cx - F * 1.3)); c < Math.min(cols, Math.ceil(cx + F * 1.3)); c++) {
          const X = c - cx, Y = (r - cyy) * asp, px = (X * ca - Y * sa) / F, py = (X * sa + Y * ca) / F; let mejor = 9, rr = 0;
          for (const q of seg) { const vx = q[2] - q[0], vy = q[3] - q[1], tt = Math.max(0, Math.min(1, ((px - q[0]) * vx + (py - q[1]) * vy) / (vx * vx + vy * vy + 1e-9))), dd = Math.hypot(px - q[0] - vx * tt, py - q[1] - vy * tt) - q[4]; if (dd < mejor) { mejor = dd; rr = q[4]; } }
          if (mejor < 0) { const i = r * cols + c; A[i] = mejor > -.055 ? 1 : .55 + .3 * (1 - Math.min(1, Math.abs(px))); H[i] = 2.9 + .04 * py; }
        }
      },
      COMBATE(A, t, dt, d, b) {   // combate de monstruos por turnos: cada bombo lanza el ataque que toca y la caída deja el próximo en golpe crítico
        const { W, tx } = campo(); A.fill(0);
        let C = juego.cmb;
        const rival = (k) => { const m = MONSTRUOS[k % MONSTRUOS.length], max = 80 + Math.floor(Math.random() * 60); return { ...m, nv: 18 + Math.floor(Math.random() * 30), max, ps: max }; };
        const decir = (s) => { C.msg = s; C.tm = t; }, fase = (x) => { C.fase = x; C.tf = t; };
        if (!C || C.c !== W || C.f !== filas) { C = juego.cmb = { c: W, f: filas, yo: { ...CHISPO, nv: 35, max: 120, ps: 120 }, el: rival(0), k: 0, fase: "entra", tf: t, msg: "", tm: t, turno: 0 }; decir(`¡Un ${C.el.n} salvaje apareció!`); }
        if (gol.caida) C.crit = true;
        const u = t - C.tf, atk = C.turno ? C.el : C.yo, def = C.turno ? C.yo : C.el;
        if (C.fase === "entra" && u > 2.4) { fase("espera"); decir(`¿Qué hará ${C.yo.n}?`); }
        else if (C.fase === "espera" && ((gol.bombo && u > .7) || u > 2.8)) { C.mov = atk.mov[Math.floor(Math.random() * atk.mov.length)]; decir(`¡${atk.n} usó ${C.mov}!`); fase("ataque"); }
        else if (C.fase === "ataque" && u > 1) {
          C.ef = C.crit ? "crit" : Math.random() < .35 ? "muy" : Math.random() < .2 ? "poco" : ""; C.crit = false;
          C.dano = Math.round(def.max * (C.turno ? .07 + Math.random() * .09 : .2 + Math.random() * .2) * ({ crit: 2, muy: 1.5, poco: .5 }[C.ef] || 1)); C.ps0 = def.ps;
          sacT = t; if (C.ef === "crit") flashT = t; fase("golpe");
        } else if (C.fase === "golpe") {
          def.ps = Math.max(0, C.ps0 - C.dano * Math.min(1, u / .9));
          if (u > 1.1) { if (C.ef) decir({ crit: "¡Golpe crítico!", muy: "¡Es muy eficaz!", poco: "No es muy eficaz..." }[C.ef]); fase("efecto"); }
        } else if (C.fase === "efecto" && u > (C.ef ? 1.5 : .1)) {
          if (def.ps <= 0) { decir(`¡${def.n} se debilitó!`); fase("cae"); }
          else { C.turno ^= 1; decir(C.turno ? "" : `¿Qué hará ${C.yo.n}?`); fase("espera"); }
        } else if (C.fase === "cae" && u > 2.2) {
          if (def === C.el) { C.el = rival(++C.k); C.yo.nv++; decir(`¡Un ${C.el.n} salvaje apareció!`); fase("entra"); }
          else { C.yo.ps = C.yo.max; decir(`¡${C.yo.n} se levanta con todo!`); fase("espera"); }
          C.turno = 0;
        }
        // escenario: el rival arriba a la derecha, tu monstruo abajo a la izquierda, cada uno sobre su plataforma
        const v = t - C.tf, xE = W - 20, yE = 3, xY = 4, yY = Math.max(yE + 8, filas - 15), cE = [xE + 6, yE + 3], cY = [xY + 6, yY + 3];
        const dibujarMon = (m, x, y, izq, esDef, esAtk) => {
          let dx = 0, dy = 0, ver = true;
          if (m === C.el && C.fase === "entra") dx = Math.round((1 - ease(v / 1.1)) * 30);
          if (esAtk && C.fase === "ataque") dx = Math.round(Math.sin(Math.min(1, v / .45) * Math.PI) * 3 * (izq ? -1 : 1));
          if (esDef && C.fase === "golpe") ver = v > .75 || Math.floor(v * 14) % 2 === 0;
          if (esDef && C.fase === "cae") dy = Math.round(ease(v / 1.1) * 7);
          if (ver) (izq ? espejo(m.L) : m.L).forEach((l, k) => { if (k + dy < 6) tx(A, x + dx, y + k + dy, l, .95); });
          tx(A, x - 3, y + 6, "(" + "_".repeat(18) + ")", .3);
        };
        dibujarMon(C.el, xE, yE, true, def === C.el, atk === C.el);
        dibujarMon(C.yo, xY, yY, false, def === C.yo, atk === C.yo);
        if (C.fase === "ataque" && v > .35 && v < .95) {   // el ataque cruza la pantalla con su estela
          const [a0, a1] = C.turno ? [cE, cY] : [cY, cE];
          for (let k = 0; k < 5; k++) { const p = (v - .35) / .6 - k * .05; if (p < 0) continue; const x = a0[0] + (a1[0] - a0[0]) * p, y = a0[1] + (a1[1] - a0[1]) * p - Math.sin(p * Math.PI) * 4; tx(A, Math.round(x), Math.round(y), k ? "." : atk.bala, k ? .6 - k * .1 : 1.1); }
        }
        if (C.fase === "golpe" && v < .3) { const [x, y] = C.turno ? cY : cE; ["\\|/", "-*-", "/|\\"].forEach((l, k) => tx(A, x - 1, y - 1 + k, l, 1.1)); }
        const caja = (x, y, m, num) => {
          const n = Math.round(m.ps / m.max * 20), poca = m.ps / m.max < .25;
          tx(A, x, y, m.n.padEnd(17) + "Nv" + m.nv, .85);
          tx(A, x, y + 1, "PS [" + "#".repeat(n) + "-".repeat(20 - n) + "]", poca && Math.floor(t * 4) % 2 ? .45 : .95);
          if (num) tx(A, x + 15, y + 2, `${Math.ceil(m.ps)}/${m.max}`.padStart(9), .7);
          tx(A, x - 1, y + (num ? 3 : 2), "\\" + "_".repeat(26) + "/", .3);
        };
        caja(2, 2, C.el, false); caja(W - 28, yY + 1, C.yo, true);
        const yb = filas - 5;   // el cuadro de texto, que se escribe letra por letra
        tx(A, 0, yb, "+" + "-".repeat(W - 2) + "+", .45); tx(A, 0, yb + 3, "+" + "-".repeat(W - 2) + "+", .45);
        for (let r = yb + 1; r < yb + 3; r++) { tx(A, 0, r, "|", .45); tx(A, W - 1, r, "|", .45); }
        const vis = C.msg.slice(0, Math.floor((t - C.tm) * 40)); tx(A, 3, yb + 1, vis, 1);
        if (C.msg && vis.length === C.msg.length && Math.floor(t * 2) % 2) tx(A, W - 4, yb + 2, "v", .9);
      },
      SKATE(A, t, dt, d, b) {   // halfpipe: sube a cada borde y hace un truco en el aire; con más bajo vuela más alto y la caída es un 900
        const { W, tx, po } = campo(); A.fill(0);
        const asp = ch / cw, yb = filas - 4, Hr = Math.max(5, Math.min(12, Math.round(filas * .38))), dW = 4, cx = W / 2, Rx = Math.max(6, Math.min(Hr * asp, (W - 2 * dW - 12) / 2)), xl = dW, xr = W - dW;
        const alto = (x) => { if (x <= xl || x >= xr) return Hr; const q = x < cx ? (xl + Rx - x) / Rx : (x - (xr - Rx)) / Rx; return q <= 0 ? 0 : Hr * (1 - Math.sqrt(Math.max(0, 1 - q * q))); };
        let S = juego.sk;
        if (!S || S.c !== W || S.f !== filas) S = juego.sk = { c: W, f: filas, fi: Math.PI * .5, puntos: 0, combo: 1, mejor: "-", aire: false, truco: null, pop: null, bail: 0, caida: false, alt: 6 };
        if (gol.caida) S.caida = true;
        // la rampa: curvas de cuarto de círculo, fondo plano, plataformas y la estructura de abajo
        for (let x = xl; x < xl + Rx; x++) {   // columna por columna: plano "_", inclinado "\\" y donde baja varias filas de golpe, pared "|"
          const y0 = Math.round(yb - alto(x)), y1 = Math.round(yb - alto(x + 1)), k = y1 - y0 > 1 ? "|" : "\\";
          for (let y = y0; y <= Math.max(y0, y1 - 1); y++) { po(A, x, y, y1 === y0 ? "_" : k, .8); po(A, xl + xr - x, y, y1 === y0 ? "_" : k === "|" ? "|" : "/", .8); }
        }
        for (let x = Math.round(xl + Rx); x <= Math.round(xr - Rx); x++) po(A, x, yb, "_", .8);
        for (let x = 0; x <= xl; x++) { po(A, x, yb - Hr, "=", .7); po(A, W - 1 - x, yb - Hr, "=", .7); }
        po(A, xl, yb - Hr, "o", 1); po(A, xr, yb - Hr, "o", 1);
        for (let r = yb - Hr + 1; r <= yb; r++) { po(A, 1, r, "|", .3); po(A, W - 2, r, "|", .3); }
        for (let x = 0; x < W; x++) { const top = Math.round(yb - alto(x)) + 1; for (let r = top; r <= yb; r++) if (hash(x, r, 4) > .6 && !G[r * cols + x + Math.round(cols * .25)]) po(A, x, r, ".", .14); }
        tx(A, 0, yb + 1, "-".repeat(W), .3);
        // el skater: un péndulo de borde a borde (medio vaivén = 4 pulsos); pasado el borde sigue derecho hacia arriba
        const PL = .7;
        if (S.bail) {
          const k = t - S.bail;
          if (k > 1.6) { S.bail = 0; S.fi = Math.round(S.fi / Math.PI) * Math.PI; }
          else { const q = Math.min(1, k / .5), x = S.bx + (cx - S.bx) * q, y = Math.round(yb - alto(x)); tx(A, Math.round(x) - 3, y, "o__/\\_", .95); tx(A, Math.round(x + 4 + k * 9), y, "o==o", .7); tx(A, Math.round(x) - 3, y - 3, "¡AUCH!", 1.1); }
        }
        if (!S.bail) {
          S.fi += dt * Math.PI / (4 * periodo()) * (1 + b * .2);
          const u = Math.sin(S.fi), p = Math.abs(u), lado = u < 0 ? -1 : 1, vaDer = Math.cos(S.fi) > 0, enAire = p >= PL;
          let x, y;
          if (!enAire) { x = cx + lado * (p / PL) * (cx - xl); y = yb - alto(x); }
          else { x = lado < 0 ? xl : xr; y = yb - Hr - (p - PL) / (1 - PL) * S.alt; }
          if (enAire && !S.aire) {   // despega: elige el truco
            S.truco = S.caida ? ["900", 9000, "giro"] : TRUCOS[Math.floor(Math.random() * TRUCOS.length)]; S.tA = t;
            S.alt = Math.min(yb - Hr - 3, 3 + Math.round(b * 5) + (S.caida ? 4 : 0)); S.caida = false;
          }
          if (!enAire && S.aire) {   // aterriza (o se cae)
            if (S.truco[0] !== "900" && Math.random() < .08) { S.bail = t; S.bx = x; S.combo = 1; }
            else { const pts = S.truco[1] * S.combo; S.puntos += pts; S.pop = { s: `${S.truco[0]} +${pts}`, t, x }; S.combo = Math.min(9, S.combo + 1); if (S.truco[1] >= 1000) S.mejor = S.truco[0]; }
          }
          S.aire = enAire;
          const X = Math.round(x), Y = Math.round(y), k = t - (S.tA || 0), fr = Math.floor(k * 12);
          let cuerpo = Math.floor(t * 3) % 2 ? SK.rueda : SK.rueda2, tabla = "o==o";
          if (enAire) {
            const tipo = S.truco[2];
            if (tipo === "flip") { cuerpo = SK.ollie; tabla = TABLA[fr < 8 ? fr % 4 : 0]; }
            else if (tipo === "giro") { cuerpo = [SK.rueda, SK.lado, SK.espalda, SK.lado][fr % 4]; tabla = fr % 2 ? " oo " : "o==o"; }
            else if (tipo === "grab") cuerpo = SK.grab;
            else if (tipo === "invert") { if (p > .9) { tx(A, X - 1, Y - 3, "o==o", 1); SK.invert.forEach((l, n) => tx(A, X - 1, Y - 2 + n, l, .95)); cuerpo = null; } else cuerpo = SK.ollie; }
            else cuerpo = SK.ollie;
          }
          if (cuerpo) { cuerpo.forEach((l, n) => tx(A, X - 1, Y - 3 + n, (vaDer ? l : espejo(cuerpo)[n]), .98)); tx(A, X - 2, Y, tabla, .9); }
        }
        if (S.pop && t - S.pop.t < 1.4) { const k = t - S.pop.t; tx(A, Math.round(Math.max(1, Math.min(W - S.pop.s.length - 1, S.pop.x - S.pop.s.length / 2))), Math.round(yb - Hr - 2 - S.alt - k * 2), S.pop.s, 1.1 - k * .5); }
        // el público: salta con cada bombo y levanta los brazos en la caída
        const ultimo = bombos.length ? bombos[bombos.length - 1] : -9, salto = t - ultimo < .15 ? 1 : 0, fiesta = t - flashT < 1.5;
        for (let x = 2; x < W - 2; x += 3) { if (hash(x, 1, 9) < .35) continue; const sj = hash(x, 2, 9) < .5 ? salto : 0; po(A, x, filas - 2 - sj, "o", .55); tx(A, x - 1, filas - 1 - sj, fiesta ? "\\|/" : "/|\\", .35); }
        tx(A, 1, 2, `PUNTOS ${String(S.puntos % 1e7).padStart(7, "0")}   COMBO x${S.combo}   MEJOR TRUCO: ${S.mejor}`, .8);
      },
      PELEA(A, t, dt, d, b) {   // pelea 1 contra 1: el bombo es un golpe o una patada, la caja una bola de energía y la caída un súper; K.O. y siguiente ronda
        const { W, tx, gr } = campo(); A.fill(0);
        const yf = filas - 3;
        let P = juego.pel;
        const reset = () => { P.p = [{ n: "RAI", x: W * .2, vida: 100, pose: "idle", tp: 0, dir: 1 }, { n: "BRUNO", x: W * .8 - 9, vida: 100, pose: "idle", tp: 0, dir: -1 }]; P.bolas = []; P.chispas = []; P.reloj = 99; P.rayo = null; };
        const fase = (x) => { P.fase = x; P.tf = t; };
        if (!P || P.c !== W || P.f !== filas) { P = juego.pel = { c: W, f: filas, ronda: 1, vict: [0, 0], combo: { q: -1, n: 0, t: -9 }, ult: t }; reset(); fase("ronda"); }
        const [p1, p2] = P.p, u = t - P.tf, frente = (q) => (q.dir > 0 ? q.x + 6 : q.x + 2);
        const pose = (q, x, dur) => { q.pose = x; q.tp = t + dur; };
        const pega = (a, dano, x, y) => {   // a pega a su rival: daño, retroceso, chispa y contador de golpes seguidos
          const o = P.p[1 - a]; if (o.vida <= 0) return;
          o.vida = Math.max(0, o.vida - dano); pose(o, "dolor", .3); o.x = Math.max(1, Math.min(W - 10, o.x + 2 * P.p[a].dir)); P.chispas.push({ x, y, t });
          P.combo = P.combo.q === a && t - P.combo.t < 1.6 ? { q: a, n: P.combo.n + 1, t } : { q: a, n: 1, t };
          if (o.vida <= 0) { P.vict[a]++; P.gana = a; pose(o, "ko", 99); pose(P.p[a], "gana", 99); sacT = t; fase("ko"); }
        };
        if (P.fase === "ronda" && u > 2.2) fase("pelea");
        else if (P.fase === "pelea" && u > 1) fase("lucha");
        else if (P.fase === "lucha") {
          P.reloj = Math.max(0, P.reloj - dt);
          const gap = frente(p2) - frente(p1);
          for (const q of P.p) if (t > q.tp && q.pose !== "idle") q.pose = "idle";
          if (gap > 9) { p1.x += dt * 7; p2.x -= dt * 7; } else if (gap < 4) { p1.x -= dt * 5; p2.x += dt * 5; }
          p1.x = Math.max(1, p1.x); p2.x = Math.min(W - 10, p2.x);
          const quien = Math.random() < .5 ? 0 : 1, a = P.p[quien], o = P.p[1 - quien], sinRitmo = t - P.ult > 1.4;
          if ((gol.bombo || sinRitmo) && gap < 12 && a.pose === "idle") {   // golpe o patada (a veces lo bloquea)
            P.ult = t; const patada = Math.random() < .4; pose(a, patada ? "patada" : "golpe", .28);
            if (Math.random() < .25) { pose(o, "bloqueo", .3); P.chispas.push({ x: (frente(p1) + frente(p2)) / 2, y: yf - 4, t, txt: "BLOQUEO" }); }
            else pega(quien, patada ? 9 : 6, (frente(p1) + frente(p2)) / 2, yf - (patada ? 2 : 4));
          }
          if (gol.caja && a.pose === "idle" && P.bolas.length < 2 && P.fase === "lucha") { P.ult = t; pose(a, "poder", .4); P.bolas.push({ q: quien, x: frente(a), dir: a.dir }); }
          if (gol.caida && !P.rayo && P.fase === "lucha") { pose(a, "poder", 1); P.rayo = { q: quien, t }; flashT = t; }
          if (P.fase === "lucha" && P.reloj <= 0) { const g = p1.vida >= p2.vida ? 0 : 1; P.vict[g]++; P.gana = g; pose(P.p[1 - g], "dolor", 99); pose(P.p[g], "gana", 99); fase("tiempo"); }
        } else if ((P.fase === "ko" || P.fase === "tiempo") && u > 3.8) {
          if (Math.max(...P.vict) >= 2) { P.vict = [0, 0]; P.ronda = 1; } else P.ronda++;
          reset(); fase("ronda");
        }
        P.bolas = P.bolas.filter(q => {   // bolas de energía: si chocan entre ellas se anulan
          q.x += q.dir * dt * 30; const o = P.p[1 - q.q], fo = frente(o);
          if ((q.dir > 0 && q.x >= fo) || (q.dir < 0 && q.x <= fo)) { if (P.fase === "lucha") pega(q.q, 12, fo, yf - 4); return false; }
          return q.x > -5 && q.x < W + 5;
        });
        if (P.bolas.length === 2 && Math.abs(P.bolas[0].x - P.bolas[1].x) < 2) { P.chispas.push({ x: P.bolas[0].x, y: yf - 4, t }); P.bolas = []; }
        if (P.rayo) {   // el súper: un rayo de punta a punta
          const k = t - P.rayo.t, a = P.p[P.rayo.q], x0 = frente(a), largo = Math.min(1, k / .3) * W;
          for (let n = 0; n < largo; n++) { const x = x0 + n * a.dir; if (x < 0 || x >= W) break; tx(A, Math.round(x), yf - 5, "-", .9); tx(A, Math.round(x), yf - 4, "=", 1.1); tx(A, Math.round(x), yf - 3, "-", .9); }
          if (k > .35 && !P.rayo.hecho) { P.rayo.hecho = true; if (P.fase === "lucha") pega(P.rayo.q, 30, frente(P.p[1 - P.rayo.q]), yf - 4); }
          if (k > .9) P.rayo = null;
        }
        // fondo: montañas lejanas y el piso
        const monte = (x) => Math.round(yf - 9 - 2.2 * Math.sin(x * .09) - Math.sin(x * .21 + 1));   // suave: sube o baja a lo más una fila por columna
        for (let x = 0; x < W; x++) { const y = monte(x), y2 = monte(x + 1); tx(A, x, Math.max(y, y2), y2 < y ? "/" : y2 > y ? "\\" : "_", .2); }
        tx(A, 0, yf, "=".repeat(W), .5); for (let x = (Math.floor(t * 2) % 4); x < W; x += 4) tx(A, x, yf + 1, ".", .2);
        P.p.forEach((q, i) => {
          let L = LUCHA[q.pose] || LUCHA.idle;
          if (q.pose === "idle") L = Math.floor(t * 3.2) % 2 ? LUCHA.idle2 : P.fase === "lucha" && Math.abs(frente(p2) - frente(p1)) > 9 ? LUCHA.paso : LUCHA.idle;
          if (q.pose === "gana" && Math.floor(t * 3) % 2) L = LUCHA.idle;
          (q.dir > 0 ? L : espejo(L)).forEach((l, k) => tx(A, Math.round(q.x), yf - 5 + k, l, i ? .8 : .98));
        });
        P.bolas.forEach(q => tx(A, Math.round(q.x) - (q.dir > 0 ? 4 : 0), yf - 4, q.dir > 0 ? "==(@)" : "(@)==", 1.15));
        P.chispas = P.chispas.filter(c => t - c.t < .35);
        P.chispas.forEach(c => { if (c.txt) tx(A, Math.round(c.x - c.txt.length / 2), c.y - 3, c.txt, 1); else ["\\|/", "-*-", "/|\\"].forEach((l, k) => tx(A, Math.round(c.x) - 1, c.y - 1 + k, l, 1.1)); });
        // marcador: vidas, reloj, rondas ganadas y golpes seguidos
        const barra = (v, der) => { const n = Math.round(v / 100 * 22), s = "#".repeat(n).padEnd(22, "-"); return der ? "[" + [...s].reverse().join("") + "]" : "[" + s + "]"; };
        tx(A, 1, 2, p1.n, .9); tx(A, 1, 3, barra(p1.vida), p1.vida < 25 && Math.floor(t * 4) % 2 ? .45 : .95); tx(A, 1, 4, "*".repeat(P.vict[0]), 1);
        tx(A, W - 1 - p2.n.length, 2, p2.n, .9); tx(A, W - 25, 3, barra(p2.vida, true), p2.vida < 25 && Math.floor(t * 4) % 2 ? .45 : .95); tx(A, W - 1 - P.vict[1], 4, "*".repeat(P.vict[1]), 1);
        tx(A, Math.round(W / 2) - 1, 3, String(Math.ceil(P.reloj)).padStart(2, "0"), 1.1);
        if (P.combo.n >= 2 && t - P.combo.t < 1.1) tx(A, P.combo.q ? W - 12 : 1, 6, `${P.combo.n} GOLPES!`, 1.1);
        const centro = (s, r, vv) => gr(A, Math.round((W - (s.length * 8 - 2)) / 2), r, s, vv), rt = Math.round(filas * .28);
        if (P.fase === "ronda") centro(`RONDA ${P.ronda}`, rt, 1);
        else if (P.fase === "pelea") centro("PELEA!", rt, 1.15);
        else if (P.fase === "ko" && (u < 1.6 || Math.floor(u * 3) % 2 === 0)) centro("K.O.", rt, 1.1);
        else if (P.fase === "tiempo") centro("TIEMPO", rt, 1);
        else if (P.rayo) centro("SUPER!", rt, 1.15);
      },
      RITMO(A, t, dt, d, b) {   // juego de ritmo: notas por 4 carriles que llegan con el pulso (el tempo sale de los bombos); se juega solo
        const { W, tx, po } = campo(); A.fill(0);
        const per = periodo(), LEAD = 1.5, yt = 4, yh = filas - 5, vel = (yh - yt) / LEAD, cx = W * .5;
        const sp = (r) => (2.4 + (r - yt) / (yh - yt) * 6.8) * 1.1, lx = (l, r) => cx + (l - 1.5) * sp(r);
        let Q = juego.rit;
        if (!Q || Q.c !== W || Q.f !== filas) Q = juego.rit = { c: W, f: filas, notas: [], prox: t + LEAD, n: 0, puntos: 0, racha: 0, mejor: 0, juicio: null, estrella: -99, luz: [-9, -9, -9, -9], rock: .6 };
        while (Q.prox < t + LEAD) {   // las notas del pulso que viene: bombo y caja se turnan, contratiempos y acordes al azar
          const tg = Q.prox, k = Q.n++;
          Q.notas.push({ l: k % 2, t: tg });
          if (k % 4 === 3) Q.notas.push({ l: 3, t: tg });
          if (Math.random() < .45) Q.notas.push({ l: 2, t: tg + per / 2 });
          if (Math.random() < .2) Q.notas.push({ l: 3, t: tg + per / 2 });
          Q.prox += per;
        }
        if (gol.bombo) { let e = ((t - Q.prox) % per + per) % per; if (e > per / 2) e -= per; Q.prox += e * .25; }   // se acomoda al bombo real
        if (gol.caida) Q.estrella = t;
        const estrella = t - Q.estrella < 8, mult = Math.min(4, 1 + Math.floor(Q.racha / 10)) * (estrella ? 2 : 1);
        for (const n of Q.notas) if (!n.hecha && t >= n.t) {
          n.hecha = true;
          if (Math.random() < .04) { n.fallo = true; Q.racha = 0; Q.juicio = { s: "FALLO", t }; Q.rock = Math.max(0, Q.rock - .08); }
          else { Q.racha++; Q.mejor = Math.max(Q.mejor, Q.racha); Q.puntos += 50 * mult; Q.luz[n.l] = t; Q.rock = Math.min(1, Q.rock + .015); Q.juicio = { s: ["PERFECTO!", "PERFECTO!", "GENIAL!", "BIEN"][Math.floor(Math.random() * 4)], t }; }
        }
        Q.notas = Q.notas.filter(n => t - n.t < (n.fallo ? .4 : .05));
        // la pista en perspectiva, con líneas que bajan a tiempo
        for (let r = yt; r <= yh + 1; r++) { po(A, Math.round(lx(-.5, r)), r, "/", .5); po(A, Math.round(lx(3.5, r)), r, "\\", .5); for (let l = .5; l < 3; l++) if (r % 2) po(A, Math.round(lx(l, r)), r, ".", .18); }
        for (let j = 0; j < 8; j++) { const r = Math.round(yh - (Q.prox - per * j - t) * vel); if (r > yt && r < yh) for (let x = Math.round(lx(-.5, r)) + 1; x < lx(3.5, r) - 1; x++) po(A, x, r, "-", .15); }
        for (let l = 0; l < 4; l++) {   // los blancos: se encienden cuando la nota llega
          const x = Math.round(lx(l, yh)), luz = t - Q.luz[l];
          tx(A, x - 1, yh, luz < .15 ? "(@)" : "( )", luz < .15 ? 1.1 : .6);
          if (luz < .25) { tx(A, x - 1, yh - 2, "\\|/", 1.1 - luz * 2); tx(A, x - 1, yh - 1, "- -", 1 - luz * 2); }
        }
        for (const n of Q.notas) {
          const r = yh - (n.t - t) * vel; if (r < yt - .5 || (n.hecha && !n.fallo)) continue;
          const R_ = Math.round(r), x = Math.round(lx(n.l, r)), grande = sp(r) > 6, cara = estrella ? "*" : "O";
          tx(A, grande ? x - 1 : x, R_, grande ? `<${cara}>` : cara.toLowerCase(), n.fallo ? .35 : .7 + .35 * (r - yt) / (yh - yt));
        }
        // marcador a la izquierda, medidor a la derecha, el juicio abajo
        tx(A, 1, 3, "PUNTOS", .6); tx(A, 1, 4, String(Q.puntos).padStart(7, "0"), 1); tx(A, 1, 6, "RACHA", .6); tx(A, 1, 7, String(Q.racha), 1); tx(A, 1, 9, `x${mult}`, mult > 1 ? 1.15 : .7);
        tx(A, 1, 11, "MEJOR " + Q.mejor, .5);
        if (estrella) tx(A, 1, 13, Math.floor(t * 4) % 2 ? "MODO ESTRELLA!" : "", 1.15);
        const xr = W - 3, hr = yh - yt;
        for (let k = 0; k <= hr; k++) tx(A, xr, yh - k, k / hr <= Q.rock ? "#" : ":", k / hr <= Q.rock ? .85 : .2);
        tx(A, xr - 1, yt - 1, "ROCK", .6);
        if (Q.juicio && t - Q.juicio.t < .6) tx(A, Math.round(cx - Q.juicio.s.length / 2), yh + 2, Q.juicio.s, 1.1 - (t - Q.juicio.t));
      },
      LLUVIA(A, t, dt, d, b) {
        A.fill(0); const vel = 1 + b * 2.4;
        for (let c = 0; c < cols; c++) {
          lluvia.y[c] += lluvia.v[c] * dt * vel; if (lluvia.y[c] - lluvia.l[c] > filas) { lluvia.y[c] = -Math.random() * 12; lluvia.v[c] = 6 + Math.random() * 14; lluvia.l[c] = 6 + Math.random() * 16; }
          for (let r = 0; r < filas; r++) { const dist = lluvia.y[c] - r; if (dist >= 0 && dist < lluvia.l[c]) A[r * cols + c] = dist < 1 ? 1.35 : (1 - dist / lluvia.l[c]) * (.55 + .45 * (d[(c * 3) % 200] / 255)); }
        }
      },
      ACUARIO(A, t, dt, d, b) {   // pecera: peces que van y vienen, medusas, algas, burbujas que suben con el bajo y, de vez en cuando (o en la caída), un tiburón que los espanta
        A.fill(0);
        const pez = (lejos) => { const k = Math.floor(Math.random() * PECES.length), dir = Math.random() < .5 ? 1 : -1, w = PECES[k][0].length + 2; return { k, dir, x: lejos ? (dir > 0 ? -w - Math.random() * cols * .4 : cols + Math.random() * cols * .4) : Math.random() * cols, y: 5 + Math.random() * (filas - 16), v: 3 + Math.random() * 6 + (k ? 0 : 4), fase: Math.random() * 9 }; };
        let Q = juego.acu;
        if (!Q || Q.c !== cols || Q.f !== filas) Q = juego.acu = { c: cols, f: filas, peces: Array.from({ length: Math.max(6, Math.round(cols * filas / 650)) }, () => pez(false)), medusas: Array.from({ length: 2 }, () => ({ x: Math.random() * cols, y: 6 + Math.random() * filas * .4, fase: Math.random() * 9 })), burbujas: [], tib: null, proxTib: t + 25 + Math.random() * 20, algas: Array.from({ length: Math.round(cols / 10) }, (_, i) => ({ x: Math.round((i + .2 + Math.random() * .6) * 10), h: 3 + Math.floor(Math.random() * Math.max(3, filas * .22)), s: Math.random() * 9 })) };
        const fondo = filas - 3;
        for (let r = 3; r < filas * .7; r++) for (let c = 0; c < cols; c++) if (((c + r * .7 - t * 2.5) % 26 + 26) % 26 < 1.6) A[r * cols + c] = .12 * (1 - r / (filas * .7));   // rayos de luz desde la superficie
        for (let c = 0; c < cols; c++) { const w = Math.sin(c * .35 - t * 2.2) + .5 * Math.sin(c * .11 + t); pon(A, c, 2, w > .4 ? "^" : w > -.4 ? "-" : "_", .55); }
        for (let c = 0; c < cols; c++) { pon(A, c, filas - 2, ".,_.:"[Math.floor(hash(c, 1, 2) * 5)], .3); pon(A, c, filas - 1, hash(c, 2, 2) > .9 ? "o" : ".", .22); }
        spr(A, Math.round(cols * .72), fondo - 3, CASTILLO, .55);
        for (const a of Q.algas) for (let k = 0; k < a.h; k++) pon(A, a.x, fondo - k, (k + Math.floor(t * 1.6 + a.s)) % 2 ? "(" : ")", .5 - k / a.h * .2);
        if (!Q.tib && (gol.caida || t > Q.proxTib)) { const dir = Math.random() < .5 ? 1 : -1; Q.tib = { dir, x: dir > 0 ? -24 : cols + 2, y: 5 + Math.random() * (filas - 18) }; Q.proxTib = t + 35 + Math.random() * 30; }
        const susto = Q.tib ? 2.6 : 1;
        Q.peces = Q.peces.map(p => {
          p.x += p.dir * p.v * dt * (1 + b * 1.1) * susto;
          if ((p.dir > 0 && p.x > cols + 2) || (p.dir < 0 && p.x < -12)) return pez(true);
          const y = Math.round(p.y + Math.sin(t * 1.3 + p.fase) * .7);
          spr(A, Math.round(p.x), y, PECES[p.k], .95, p.dir < 0);
          if (Math.random() < dt * .25) Q.burbujas.push({ x: p.dir > 0 ? p.x + PECES[p.k][0].length : p.x - 1, y, s: Math.random() * 9 });
          return p;
        });
        for (const m of Q.medusas) {   // suben y bajan despacio, con los tentáculos que se mueven
          m.x += Math.sin(t * .2 + m.fase) * dt * 1.5; const y = Math.round(m.y + Math.sin(t * .5 + m.fase) * filas * .15);
          spr(A, Math.round(m.x), y, [" .-.", "(   )", Math.floor(t * 2 + m.fase) % 2 ? " )|(" : " (|)"], .75);
        }
        if (Q.tib) { Q.tib.x += Q.tib.dir * dt * 24; spr(A, Math.round(Q.tib.x), Math.round(Q.tib.y), TIBURON, 1, Q.tib.dir < 0); if (Q.tib.x > cols + 26 || Q.tib.x < -30) Q.tib = null; }
        if (gol.bombo) for (let k = 0; k < 4; k++) Q.burbujas.push({ x: Math.random() * cols, y: fondo, s: Math.random() * 9 });
        if (Math.random() < dt * 1.5) Q.burbujas.push({ x: Math.random() * cols, y: fondo, s: Math.random() * 9 });
        Q.burbujas = Q.burbujas.filter(q => { q.y -= dt * (5 + q.s * .4); if (q.y < 3) return false; const r = q.y / filas; pon(A, q.x + Math.sin(t * 3 + q.s) * .6, q.y, r > .6 ? "." : r > .3 ? "o" : "O", .6); return true; });
        if (Q.burbujas.length > 160) Q.burbujas.splice(0, Q.burbujas.length - 160);
      },
      CIUDAD(A, t, dt, d, b) {   // ciudad de noche: las ventanas de cada edificio se encienden con su banda del espectro; autos abajo y fuegos artificiales en la caída
        A.fill(0);
        const base = filas - 4, asp = ch / cw;
        let Q = juego.ciu;
        if (!Q || Q.c !== cols || Q.f !== filas) {
          const ed = []; let x = 0;
          while (x < cols) { const w = 7 + Math.floor(Math.random() * 10); ed.push({ x, w, h: Math.round(filas * (.2 + Math.random() * .42)), ant: Math.random() < .35, v: 0, s: Math.random() * 99 }); x += w + Math.floor(Math.random() * 3); }
          Q = juego.ciu = { c: cols, f: filas, ed, autos: [], fuegos: [], chispas: [], proxAuto: t };
        }
        const cielo = new Int16Array(cols).fill(base);
        for (const e of Q.ed) for (let c = e.x; c < e.x + e.w && c < cols; c++) cielo[c] = Math.min(cielo[c], base - e.h - (e.ant ? 4 : 0));
        for (let r = 1; r < base; r++) for (let c = 0; c < cols; c++) { const hs = hash(c, r, 11); if (r < cielo[c] - 1 && hs > .988) pon(A, c, r, hs > .997 ? "*" : hs > .993 ? "+" : ".", .25 + .5 * Math.abs(Math.sin(t * 1.7 + hs * 80))); }
        const mx = cols * .82, my = filas * .2, mr = Math.max(3, filas * .09);   // la luna, en cuarto creciente
        for (let r = Math.floor(my - mr - 1); r <= my + mr + 1; r++) for (let c = Math.floor(mx - mr * asp - 1); c <= mx + mr * asp + 1; c++) {
          if (r < 0 || c < 0 || c >= cols) continue; const dx = (c - mx) / asp, dy = r - my, d1 = Math.hypot(dx, dy), d2 = Math.hypot(dx + mr * .55, dy - mr * .2);
          if (d1 < mr && d2 > mr * .9) A[r * cols + c] = .55 + .4 * (1 - d1 / mr);
        }
        Q.ed.forEach((e, i) => {
          const bin = Math.min(400, Math.floor(2 * Math.pow(90, (e.x + e.w / 2) / cols))); e.v += (d[bin] / 255 - e.v) * .25;
          const top = base - e.h, x1 = e.x + e.w - 1;
          for (let c = e.x + 1; c < x1; c++) pon(A, c, top, "_", .55);
          for (let r = top + 1; r <= base; r++) { pon(A, e.x, r, "|", .5); pon(A, x1, r, "|", .5); }
          if (e.ant) { const ax = e.x + (e.w >> 1); for (let k = 1; k <= 3; k++) pon(A, ax, top - k, "|", .45); if (Math.floor(t * 1.5 + e.s) % 2) pon(A, ax, top - 4, "*", 1.1); }
          for (let r = top + 2; r < base; r += 2) for (let c = e.x + 2; c < x1 - 1; c += 2) {
            const alt = (base - r) / e.h, prendida = alt < e.v * 1.35 || hash(c, r, 7) > .93;
            pon(A, c, r, prendida ? "#" : ".", prendida ? (alt > e.v * 1.1 ? .95 : .78) : .16);
          }
        });
        for (let c = 0; c < cols; c++) { pon(A, c, base + 1, "=", .35); if ((c + Math.floor(t * 6)) % 6 < 2) pon(A, c, filas - 1, "-", .15); }
        if (t > Q.proxAuto) { const dir = Math.random() < .5 ? 1 : -1; Q.autos.push({ dir, x: dir > 0 ? -10 : cols + 1, v: 12 + Math.random() * 14 }); Q.proxAuto = t + 1 + Math.random() * 3; }
        Q.autos = Q.autos.filter(a => { a.x += a.dir * a.v * dt * (1 + b * .8); spr(A, Math.round(a.x), base + 2, AUTO, .9, a.dir < 0); return a.x > -14 && a.x < cols + 14; });
        if (gol.caida) for (let k = 0; k < 3; k++) Q.fuegos.push({ x: cols * (.2 + Math.random() * .6), y: base, top: filas * (.1 + Math.random() * .25), v: filas * (.7 + Math.random() * .3) });
        if (gol.platillo && Math.random() < .12 && Q.fuegos.length < 3) Q.fuegos.push({ x: cols * (.1 + Math.random() * .8), y: base, top: filas * (.12 + Math.random() * .25), v: filas * .8 });
        Q.fuegos = Q.fuegos.filter(f => {   // el cohete sube y revienta en chispas que caen
          f.y -= f.v * dt; pon(A, f.x, f.y, "|", 1); pon(A, f.x, f.y + 1, ".", .5);
          if (f.y > f.top) return true;
          for (let k = 0; k < 26; k++) { const a = k / 26 * TAU, s = 9 + Math.random() * 6; Q.chispas.push({ x: f.x, y: f.y, vx: Math.cos(a) * s * asp * .5, vy: Math.sin(a) * s * .5, t0: t }); }
          return false;
        });
        Q.chispas = Q.chispas.filter(c => { const k = t - c.t0; if (k > 1.6) return false; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 6 * dt; pon(A, c.x, c.y, k < .4 ? "*" : k < .9 ? "+" : ".", 1.1 - k * .6); return true; });
      },
      ESPACIO(A, t, dt, d, b) {   // viaje por el espacio: estrellas que pasan (más rápido con el bajo; salto al hiperespacio en la caída), planetas y la nave
        A.fill(0);
        const cx = cols / 2, cy = filas * .45, asp = ch / cw, ex = cols * .28, ey = ex / asp;
        let Q = juego.esp;
        const planeta = () => ({ x: cols + 30, y: filas * (.15 + Math.random() * .35), r: Math.max(4, filas * (.08 + Math.random() * .1)), anillo: Math.random() < .6 });
        if (!Q || Q.c !== cols || Q.f !== filas) { Q = juego.esp = { c: cols, f: filas, est: Array.from({ length: 240 }, () => ({ x: (Math.random() - .5) * 2, y: (Math.random() - .5) * 2, z: Math.random() })), salto: -9, pl: planeta() }; Q.pl.x = cols * .8; }
        if (gol.caida) Q.salto = t;
        const sal = Math.max(0, 1 - (t - Q.salto) / 1.8), vel = .16 + b * .45 + sal * 2.4;
        const pl = Q.pl; pl.x -= dt * (1 + b * 1.5 + sal * 30); if (pl.x < -pl.r * asp * 2.5) Q.pl = planeta();
        for (let r = Math.floor(pl.y - pl.r - 1); r <= pl.y + pl.r + 1; r++) for (let c = Math.floor(pl.x - pl.r * asp * 2); c <= pl.x + pl.r * asp * 2; c++) {
          if (r < 0 || r >= filas || c < 0 || c >= cols) continue;
          const nx = (c - pl.x) / (pl.r * asp), ny = (r - pl.y) / pl.r, q = nx * nx + ny * ny, i = r * cols + c;
          if (q < 1) { const nz = Math.sqrt(1 - q); A[i] = Math.max(.08, (-.55 * nx - .45 * ny + .7 * nz) * .8 + .08 * Math.sin(ny * 11)); }   // esfera con luz de arriba a la izquierda
          if (pl.anillo) { const e = Math.hypot(nx / 1.9, ny / .42); if (Math.abs(e - 1) < .07 && (ny > 0 || q >= 1)) pon(A, c, r, ny > 0 ? "=" : "-", ny > 0 ? .85 : .45); }
        }
        for (const s of Q.est) {   // cada estrella deja una estela desde donde estaba
          const z0 = s.z; s.z -= dt * vel;
          const p = (z) => [cx + s.x / z * ex, cy + s.y / z * ey], [x0, y0] = p(z0), [x1, y1] = p(Math.max(.02, s.z));
          if (s.z < .03 || x1 < 0 || x1 >= cols || y1 < 0 || y1 >= filas) { s.x = (Math.random() - .5) * 2; s.y = (Math.random() - .5) * 2; s.z = 1; continue; }
          const dx = x1 - x0, dy = y1 - y0, n = Math.min(14, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), a = Math.atan2(dy * asp, dx), ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));
          const k = ca > .92 ? "-" : sa > .92 ? "|" : (dx > 0) === (dy > 0) ? "\\" : "/", luz = .25 + (1 - s.z) * .9;
          for (let j = 0; j < n; j++) pon(A, x0 + dx * j / n, y0 + dy * j / n, k, luz * (.4 + .6 * j / n));
          pon(A, x1, y1, s.z < .3 ? "*" : s.z < .6 ? "+" : ".", luz);
        }
        const nx = Math.round(cx + Math.sin(t * .7) * cols * .06 - 4), ny = filas - 9;
        spr(A, nx, ny, NAVE, 1);
        const fuego = 1 + Math.round(b * 3 + sal * 3);
        for (let k = 0; k < fuego; k++) for (const ox of [3, 6]) pon(A, nx + ox, ny + NAVE.length + k, "|!:."[Math.min(3, k)], (1.1 - k * .22) * (.75 + Math.random() * .3));
        txt(A, 2, filas - 2, `VELOCIDAD ${(vel * 3).toFixed(2)} c    SECTOR ${String.fromCharCode(65 + Math.floor(t / 20) % 26)}-${Math.floor(t * 3) % 100}`, .5);
        if (sal > 0 && Math.floor(t * 5) % 2) { const s = "<< SALTO AL HIPERESPACIO >>"; txt(A, Math.round(cx - s.length / 2), 3, s, 1.15); }
      },
      RADAR(A, t, dt, d, b) {   // radar: el barrido gira (más rápido con el bajo), cada bombo deja un contacto que brilla al pasar y se apaga; la caída es un contacto hostil
        A.fill(0);
        const asp = ch / cw, cx = cols * .5, cy = filas * .52, R0 = Math.min(cols * .3, filas * .44 * asp);
        let Q = juego.rad;
        if (!Q || Q.c !== cols || Q.f !== filas) Q = juego.rad = { c: cols, f: filas, a: 0, blips: [], n: 0, alerta: -99 };
        Q.a = (Q.a + dt * (1.3 + b * 2.2)) % TAU;
        const nuevo = (hostil) => { Q.blips.push({ a: Math.random() * TAU, r: hostil ? .45 : .2 + Math.random() * .75, t0: t, id: (++Q.n % 90) + 10, va: (Math.random() - .5) * .06, vr: (Math.random() - .5) * .03, hostil }); if (Q.blips.length > 14) Q.blips.shift(); };
        if (gol.bombo || Math.random() < dt * .25) nuevo(false);
        if (gol.caida) { nuevo(true); Q.alerta = t; }
        for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
          const dx = c - cx, dy = (r - cy) * asp, rad = Math.hypot(dx, dy) / R0; if (rad > 1.03) continue;
          let dif = (Q.a - Math.atan2(dy, dx)) % TAU; if (dif < 0) dif += TAU;
          let v = dif < 2.6 ? Math.exp(-dif * 1.5) * .5 : 0;                                       // la estela del barrido
          if (rad > .975) v = Math.max(v, .6);                                                      // el borde
          else if (Math.abs(rad * 4 - Math.round(rad * 4)) * R0 / 4 < .45) v = Math.max(v, .26);    // anillos de distancia
          if (Math.abs(dx) < .5 || Math.abs(r - cy) < .5) v = Math.max(v, .2);                      // la cruz
          if (dif < .045 && rad > .03) v = .98;                                                     // la línea del barrido
          A[r * cols + c] = v;
        }
        Q.blips = Q.blips.filter(q => t - q.t0 < 22);
        for (const q of Q.blips) {
          q.a += q.va * dt; q.r = Math.max(.08, Math.min(.95, q.r + q.vr * dt));
          let dif = (Q.a - q.a) % TAU; if (dif < 0) dif += TAU;
          const luz = Math.exp(-dif * .9), x = cx + Math.cos(q.a) * q.r * R0, y = cy + Math.sin(q.a) * q.r * R0 / asp;
          pon(A, x, y, q.hostil ? "X" : "@", .35 + luz * .85); txt(A, Math.round(x) + 2, Math.round(y), q.hostil ? "HOSTIL" : "ID-" + q.id, .15 + luz * .6);
          if (q.hostil) { const rr = ((t - q.t0) * 6) % 5 + 1; for (let k = 0; k < 16; k++) pon(A, x + Math.cos(k / 16 * TAU) * rr * asp * .5, y + Math.sin(k / 16 * TAU) * rr * .5, ".", .8); }
        }
        const gr_ = Math.round(((Q.a * 180 / Math.PI) + 90) % 360);
        ["RADAR  ACTIVO", "", `AZIMUT   ${String(gr_).padStart(3, "0")}`, `RANGO    ${(40 + b * 20).toFixed(0)} KM`, `CONTACTOS ${String(Q.blips.length).padStart(2, "0")}`, "", "BAJO [" + "|".repeat(Math.round(b * 10)).padEnd(10, ".") + "]"].forEach((s, k) => txt(A, 2, 3 + k, s, .7));
        Q.blips.slice(-8).forEach((q, k) => txt(A, cols - 22, 3 + k, `${q.hostil ? "!! " : "   "}ID-${q.id}  AZ ${String(Math.round(((q.a * 180 / Math.PI) % 360 + 450) % 360)).padStart(3, "0")}`, q.hostil ? 1 : .55));
        if (t - Q.alerta < 4 && Math.floor(t * 4) % 2) { const s = "!! CONTACTO HOSTIL !!"; txt(A, Math.round(cx - s.length / 2), filas - 2, s, 1.15); }
      },
      FUEGO(A, t, dt, d, b) {   // autómata de calor: abajo se enciende con el bajo y sube enfriándose
        const W = cols, H = filas;
        for (let c = 0; c < W; c++) { calor[(H) * W + c] = Math.random() < .55 + b * .4 ? .7 + Math.random() * .6 + d[2 + (c % 90)] / 255 * .5 : 0; calor[(H + 1) * W + c] = calor[H * W + c]; }
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
          const a1 = calor[(r + 1) * W + ((c - 1 + W) % W)], a2 = calor[(r + 1) * W + c], a3 = calor[(r + 1) * W + ((c + 1) % W)], a4 = calor[(r + 2) * W + c];
          calor[r * W + c] = Math.max(0, (a1 + a2 + a3 + a4) / 4 - (.032 + (1 - b) * .012));
        }
        for (let i = 0; i < W * H; i++) A[i] = Math.min(1.1, calor[i] * 1.15);
      },
    };


    // ---- EL DEMONIO: un evento con guion que dura ~18 s. Cara dibujada con código (cuernos, ojos que brillan con el bajo, nariz, boca con dientes). ----
    //  0-2 aparece desde abajo · 2-9 se mueve · 9-12 abre la boca y tiembla · 12-14 se come la pantalla (con la interfaz) · 14-16 oscuridad · 16-18 la escupe
    const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    function demonio(A, u, t, b) {
      A.fill(0);
      const asp = ch / cw, S = Math.min(cols * .2, filas * asp * .36), entra = ease(u / 2), abre = ease((u - 9) / 3), grow = ease((u - 12) / 2.2);
      const cx = cols / 2 + Math.sin(t * .9) * cols * .035 + (abre > .1 && u < 12 ? (Math.random() - .5) * .05 * abre * S : 0), cy = filas * .56 + (1 - entra) * filas * .6 + Math.sin(t * 1.7) * filas * .012;
      const pon = (X, Y, v) => { const c = Math.round(cx + X * S), r = Math.round(cy + Y * S / asp); if (c >= 0 && c < cols && r >= 0 && r < filas) A[r * cols + c] = Math.max(A[r * cols + c], v); };
      const curva = (p0, p1, p2, ancho, v) => { for (let k = 0; k <= 1; k += .01) { const m = 1 - k, x = m * m * p0[0] + 2 * m * k * p1[0] + k * k * p2[0], y = m * m * p0[1] + 2 * m * k * p1[1] + k * k * p2[1]; for (let w = -ancho; w <= ancho; w += .025) pon(x + w, y, v); } };
      for (const sg of [-1, 1]) {
        curva([sg * .55, -.8], [sg * 1.2, -1.3], [sg * .78, -2.1], .06, .95);              // cuernos
        curva([sg * .8, -.42], [sg * .5, -.55], [sg * .12, -.3], .025, .85);                // cejas
      }
      for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {   // cabeza: contorno y sombra suave
        const X = (c - cx) / S, Y = (r - cy) * asp / S, dd = Math.hypot(X, Y / 1.12);
        if (dd < 1.07) A[r * cols + c] = Math.abs(dd - 1) < .05 ? .95 : dd < 1 ? (((c + r * 2) % 5 === 0) ? .22 : .08) + .1 * Math.abs(X) * (Y > 0 ? 1 : .4) : 0;   // el sombreado es un rayado fino
      }
      for (const sg of [-1, 1]) {   // ojos: rendijas inclinadas que brillan con el bajo, pupila vertical
        const ex = sg * .42, ey = -.2, ang = -sg * .5, co = Math.cos(ang), si = Math.sin(ang);
        for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
          const X = (c - cx) / S - ex, Y = (r - cy) * asp / S - ey, xr = X * co - Y * si, yr = X * si + Y * co, q = (xr / .36) ** 2 + (yr / .13) ** 2;
          if (q < 1) A[r * cols + c] = Math.abs(xr) < .022 ? 0 : 1.35; else if (q < 4.2) A[r * cols + c] = Math.max(A[r * cols + c], (.2 + b * .65) * (1 - (q - 1) / 3.2));
        }
        for (let k = 0; k < 3; k++) pon(sg * .09, .1 + k * .035, .85);   // nariz
      }
      const wM = .78 * (1 + grow * 5), hM = (.07 + abre * .6) * (1 + grow * 6), mY = .52, caida = abre * .12, c0 = Math.max(0, Math.floor(cx - wM * S)), c1 = Math.min(cols - 1, Math.ceil(cx + wM * S));
      for (let c = c0; c <= c1; c++) {   // boca: hueco, borde y dientes que cuelgan
        const X = (c - cx) / S, k = Math.sqrt(Math.max(0, 1 - (X / wM) ** 2)), top = mY - hM * k, bot = mY + hM * k + caida * k;
        const r0 = Math.max(0, Math.round(cy + top * S / asp)), r1 = Math.min(filas - 1, Math.round(cy + bot * S / asp));
        for (let r = r0; r <= r1; r++) A[r * cols + c] = 0;
        pon(X, top, .9); pon(X, bot, .9);
        if (hM > .03) { const tl = (.16 + abre * .12) * (1 - Math.abs(((X * 7) % 2 + 2) % 2 - 1)); for (let q = 0; q <= tl; q += .03) { pon(X, top + q, 1.15); pon(X, bot - q, 1.15); } }
      }
      return { mx: (cx) * cw, my: (cy + mY * S / asp) * ch, grow };
    }

    // el sprite (imagen convertida a caracteres): se balancea, los ojos brillan con el bajo, la mandíbula se parte en el "corte" y se separa al abrir la boca,
    // y al devorar se acerca a la cámara (zoom hacia la boca). Mismo guion que el demonio de código.
    function sprite(A, u, t, b) {
      A.fill(0); const D = criatura, asp = ch / cw, entra = ease(u / 2), abre = ease((u - 9) / 3), grow = ease((u - 12) / 2.2);
      const s0 = filas * .93 / D.filas, sx0 = s0 * asp / 2.1;   // celdas de pantalla por celda de sprite (alto y ancho; el sprite se generó con celdas 2,1 veces más altas que anchas)
      const cxS = cols / 2 + Math.sin(t * .9) * cols * .02 + (abre > .1 && u < 12 ? (Math.random() - .5) * .8 * abre : 0), cyS = filas * .5 + (1 - entra) * filas * .6 + Math.sin(t * 1.7) * filas * .01;
      const [bx, by] = D.boca, mxS = cxS + (bx - D.cols / 2) * sx0, myS = cyS + (by - D.filas / 2) * s0;   // la boca es el pivote del zoom
      const f = 1 + grow * 2.4, s = s0 * f, sx = sx0 * f, desp = abre * D.filas * .11, gan = .88 + b * .12;
      const muestra = (px, py) => { if (py >= D.corte) { if (py < D.corte + desp) return 0; py -= desp; } const ix = Math.floor(px), iy = Math.floor(py); return ix < 0 || iy < 0 || iy >= D.filas || ix >= D.cols ? 0 : D.v[iy].charCodeAt(ix) - 48; };
      for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) {
        const px = bx + (c - mxS) / sx, py = by + (r - myS) / s; if (px < -1 || px > D.cols + 1 || py < -1 || py > D.filas + D.filas * .2) continue;
        const hw = Math.max(0, (1 / sx - 1) / 2), hh = Math.max(0, (1 / s - 1) / 2);   // al achicar se toma el máximo de varios puntos para no perder líneas finas; a tamaño normal, uno solo
        const m = hw || hh ? Math.max(muestra(px - hw, py - hh), muestra(px + hw, py - hh), muestra(px - hw, py + hh), muestra(px + hw, py + hh)) : muestra(px, py);
        if (m) A[r * cols + c] = Math.min(.98, Math.pow(m / 9, 1.25) * 1.18 * gan);   // se acentúan las líneas fuertes y se apagan los restos
      }
      for (const [ex, ey] of D.ojos) {   // ojos que brillan con el bajo
        const ox = mxS + (ex - bx) * sx, oy = myS + (ey - by) * s + (ey > D.corte ? desp * s : 0), rc = D.cols * .05 * sx, rr = rc * cw / ch;
        for (let r = Math.max(0, Math.floor(oy - rr)); r <= Math.min(filas - 1, Math.ceil(oy + rr)); r++) for (let c = Math.max(0, Math.floor(ox - rc)); c <= Math.min(cols - 1, Math.ceil(ox + rc)); c++) {
          const q = Math.hypot((c - ox) / rc, (r - oy) / rr); if (q < 1) A[r * cols + c] = Math.max(A[r * cols + c], q < .45 ? 1.35 : (.25 + b * .75) * (1 - q));
        }
      }
      return { mx: mxS * cw, my: (myS + ((D.corte + desp / 2) - by) * s) * ch, grow };
    }
    // lo que cubre la pantalla entera (por encima de la interfaz): el círculo negro que sale de la boca, caracteres aspirados y los ojos en la oscuridad
    function dibujarVelo(u, t, col) {
      if (!velo) { velo = document.createElement("canvas"); velo.style.cssText = "position:fixed;inset:0;z-index:80;pointer-events:none"; document.body.appendChild(velo); }
      const g2 = velo.getContext("2d"); if (velo.width !== innerWidth || velo.height !== innerHeight) { velo.width = innerWidth; velo.height = innerHeight; }
      g2.clearRect(0, 0, velo.width, velo.height);
      if (u < 11 || u > 18.6 || !info) return;
      const Rmax = Math.hypot(innerWidth, innerHeight) * 1.08, [r, gc, bl] = col, vivo = `rgba(${r},${gc},${bl},`;
      const R = u < 14.2 ? Rmax * Math.pow(ease((u - 12) / 2.2), 2) : u < 16.4 ? Rmax : Rmax * (1 - ease((u - 16.4) / 2));
      g2.font = fuente(); g2.textBaseline = "middle"; g2.textAlign = "center";
      if (u < 14.2) for (let i = 0; i < 70; i++) {   // caracteres aspirados hacia la boca
        const k = Math.max(0, Math.min(1, (u - 11.2) / 3 - hash(i, 3, 1) * .5)), a = hash(i, 1, 1) * TAU, dist = (1 - k * k) * Rmax * (.3 + .6 * hash(i, 2, 1));
        g2.fillStyle = vivo + (.3 + .6 * k) + ")"; g2.fillText(CABEZA[Math.floor(hash(i, 4, 1) * CABEZA.length)], info.mx + Math.cos(a + k * 2) * dist, info.my + Math.sin(a + k * 2) * dist * .8);
      }
      if (R > 2) {
        g2.fillStyle = "#000"; g2.beginPath(); g2.arc(info.mx, info.my, R, 0, TAU); g2.fill();
        g2.fillStyle = "#e8fff0"; const n = Math.min(260, Math.floor(R / 4) + 20);
        for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = R * (1 + (hash(i, 7, Math.floor(t * 10)) - .5) * .025); g2.fillText(CABEZA[Math.floor(hash(i, 9, Math.floor(t * 6)) * CABEZA.length)], info.mx + Math.cos(a) * rr, info.my + Math.sin(a) * rr); }
      }
      if (u > 14.2 && u < 16.6 && R > Rmax * .9) {   // oscuridad: solo se ven los ojos
        const al = Math.min(1, (u - 14.2) / .4) * Math.min(1, (16.6 - u) / .4); g2.fillStyle = vivo + al + ")"; g2.font = `${Math.round(innerHeight / 46 * 3)}px "VT323", monospace`;
        const ojo = Math.floor(t * 3) % 8 === 0 ? "-  -" : "(O)  (O)"; g2.fillText(ojo, innerWidth / 2, innerHeight * .46);
        const unidad = innerHeight / 46;
        if (u > 14.8) { g2.font = `${Math.round(innerHeight / 46 * 1.4)}px "VT323", monospace`; g2.fillStyle = `rgba(232,255,240,${al * .8})`; g2.fillText(u < 15.6 ? "*GULP*" : "...tenia hambre.", innerWidth / 2, innerHeight * .46 + unidad * 3.2); }
      }
    }

    function lanzar(t, forzado) {   // un evento nuevo con el tiempo
      const tipos = ["glitch", "alerta", "scan", "invertir"];
      let tipo = tipos[Math.floor(Math.random() * tipos.length)];
      if (forzado) tipo = forzado; else if (T().demonio && t - t0 > 30 && t - demonioAntes > 80 && Math.random() < .3) tipo = "demonio";   // muy de vez en cuando
      if (tipo === "demonio") demonioAntes = t;
      if (tipo === "demonio" && criatura) { factorTam = .7; medir(); }   // más celdas y más chicas: el sprite se aprecia con más detalle
      ev = { tipo, t0: t, dur: { glitch: .55, alerta: 2.6, scan: 1.2, invertir: .22, demonio: 18.6 }[tipo], criatura: tipo === "demonio" && !!criatura, msg: T().alertas[Math.floor(Math.random() * T().alertas.length)], filas: Array.from({ length: filas }, () => (Math.random() < .3 ? Math.round((Math.random() - .5) * 26) : 0)) };
    }

    function dibujar(t, dt, d) {
      const col = op.color(), [r, gc, bl] = col, cadena = (a) => `rgba(${r},${gc},${bl},${a})`;
      const b = suaveB;
      // mezcla de escenas con fundido
      if (t0 === null) t0 = t;
      const ESC = escenasAct(); if (esc >= ESC.length) esc = 0;
      G.fill(0); K.fill(0);
      if (sig < 0 && ESC.length > 1 && t - tCambio > cambio * (T().ritmo || 1)) { sig = (esc + 1) % ESC.length; tFundido = t; }
      if (tCambio === 1e9) tCambio = t;
      if (miaImg instanceof HTMLVideoElement) { const vista = ESC[esc] === "MIA" || ESC[sig] === "MIA"; if (vista && miaImg.paused) miaImg.play().catch(() => {}); else if (!vista && !miaImg.paused) miaImg.pause(); }
      escena[ESC[esc]](I, t, dt, d, b);
      let k = 0;
      if (sig >= 0) { k = Math.min(1, (t - tFundido) / 1.6); escena[ESC[sig]](J, t, dt, d, b); if (k >= 1) { esc = sig; sig = -1; tCambio = t; I.set(J); k = 0; } }
      if (conEventos) {
        if (!ev && t - t0 > 5 && t > prox) { lanzar(t); prox = t + ev.dur + 10 + Math.random() * 10; }
        if (ev && t - ev.t0 > ev.dur) { if (ev.criatura) { factorTam = 1; medir(); } ev = null; }
      }
      if (ev && ev.tipo === "demonio") { info = (ev.criatura ? sprite : demonio)(I, t - ev.t0, t, b); k = 0; } else info = null;
      dibujarVelo(ev && ev.tipo === "demonio" ? t - ev.t0 : -1, t, col);
      document.body.classList.toggle("demonioActivo", !!(ev && ev.tipo === "demonio" && t - ev.t0 < 16.4));   // la interfaz se esconde para que se vea el demonio
      const invertido = ev && ev.tipo === "invertir";
      g.clearRect(0, 0, lienzo.width, lienzo.height);
      if (invertido) { g.fillStyle = cadena(.9); g.fillRect(0, 0, lienzo.width, lienzo.height); }
      g.font = fuente(); g.textBaseline = "top";
      const asp = ch / cw, rMax = Math.hypot(cols / 2, filas / 2 * asp), anillos = T().glifos ? [] : ondas.filter(o => t >= o).map(o => ({ R: (t - o) / .7 * rMax, k: .75 * (1 - (t - o) / .7) }));
      const sac = Math.max(0, 1 - Math.abs(t - sacT) / .14) * (t >= sacT ? 1 : 0), conCorte = corte && t - corte.t < .12;
      if (sac) g.setTransform(1, 0, 0, 1, (Math.random() - .5) * 7 * sac, (Math.random() - .5) * 5 * sac);   // sacudida corta
      const multi = !!T().multicolor, base = multi ? tonoDe(col) : 0, L0 = multi ? 168 : 7, cubos = Array.from({ length: L0 + 65 }, () => []), u = ev && ev.tipo === "scan" ? (t - ev.t0) / ev.dur * (filas + 6) - 3 : -99;
      for (let rr = 0; rr < filas; rr++) {
        const desp = (ev && (ev.tipo === "glitch" || (ev.tipo === "demonio" && t - ev.t0 > 16.4 && t - ev.t0 < 17.6)) ? ev.filas[rr] : 0) + (conCorte ? corte.f[rr] || 0 : 0);
        for (let c = 0; c < cols; c++) {
          const i = rr * cols + c; let v = k > 0 ? I[i] * (1 - k) + J[i] * k : I[i];
          if (Math.abs(rr - u) < 1.6) v += .9 * (1 - Math.abs(rr - u) / 1.6);
          let forz = 0;   // el anillo del bombo lleva sus propias letras: se lee como un círculo aunque el fondo esté cargado
          if (anillos.length) { const dist = Math.hypot(c - cols / 2, (rr - filas / 2) * asp); for (const a of anillos) { const dd = Math.abs(dist - a.R); if (dd < 2.2) { const q = 1 - dd / 2.2; v = Math.max(v + a.k * q, a.k * 1.4 * q); forz = dd < .9 ? 64 : 43; } } }
          if (v < .07) continue;
          const chr = forz && v > .3 ? String.fromCharCode(forz) : G[i] ? String.fromCharCode(G[i]) : v >= 1 ? CABEZA[Math.floor(hash(c, rr, Math.floor(t * 9)) * CABEZA.length)] : RAMPA[Math.min(RAMPA.length - 1, Math.floor(v * (RAMPA.length - 1) + .4))];
          if (chr === " ") continue;
          const nv = Math.min(6, Math.floor(v * 5));
          if (K[i]) { cubos[L0 + K[i]].push((c + desp) * cw, rr * ch, chr); continue; }
          cubos[multi ? nv * 24 + (H[i] >= 2 ? 12 : 0) + (Math.floor((((H[i] % 1) + 1) % 1) * 12) % 12) : nv].push(   // H >= 2: tono fijo (H - 2); si no, relativo al color elegido
            (c + desp) * cw, rr * ch, chr);
        }
      }
      for (let l = 0; l < cubos.length; l++) {
        const q = cubos[l]; if (!q.length) continue;
        if (l > L0) g.fillStyle = invertido ? "#000" : miaPal[l - L0 - 1];
        else if (multi) { const nv = Math.floor(l / 24), fijo = l % 24 >= 12, hb = l % 12; g.fillStyle = invertido ? "#000" : `hsl(${((fijo ? 0 : base) + hb * 30) % 360},95%,${nv >= 6 ? 86 : 30 + nv * 9}%)`; }
        else g.fillStyle = invertido ? "#000" : l === 6 ? "#e8fff0" : cadena(.18 + l * .14);
        for (let n = 0; n < q.length; n += 3) g.fillText(q[n + 2], q[n], q[n + 1]);
      }
      for (const [cx, cy, t0c] of chispas) { g.fillStyle = `rgba(232,255,240,${(1 - (t - t0c) / .3).toFixed(2)})`; g.fillText("*+x"[(cx + cy) % 3], cx * cw, cy * ch); }   // chispas de los platillos
      const fl = Math.max(0, 1 - (t - flashT) / .3); if (fl) { g.fillStyle = `rgba(255,255,255,${(fl * .4).toFixed(2)})`; g.fillRect(0, 0, lienzo.width, lienzo.height); }   // destello de la caída
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (ev && ev.tipo === "glitch") {   // fantasma de color desplazado
        g.globalCompositeOperation = "screen"; g.fillStyle = "rgba(255,40,90,.35)"; for (let n = 0; n < cubos[4].length; n += 3) if (hash(n, 3, 1) < .25) g.fillText(cubos[4][n + 2], cubos[4][n] + cw * 2, cubos[4][n + 1]);
        g.globalCompositeOperation = "source-over";
      }
      // línea de estado arriba y arranque que se tipea
      g.fillStyle = cadena(.85);
      const barra = "|".repeat(Math.round(b * 12)).padEnd(12, ".");
      g.fillText(`[ ${T().nombre} ]  ESCENA: ${ESC[sig >= 0 && k > .5 ? sig : esc]}${ev ? "  EVENTO: " + ev.tipo.toUpperCase() : ""}  BAJO [${barra}]  T+${String(Math.floor(t - t0)).padStart(4, "0")}s`, cw, ch * .3);
      const ta = t - t0;
      if (ta < 7) { g.globalAlpha = ta > 5.5 ? Math.max(0, (7 - ta) / 1.5) : 1; let n = Math.floor(ta * 34);
        T().arranque.forEach((linea, i) => { const mostrar = linea.slice(0, Math.max(0, n)); n -= linea.length + 6; g.fillStyle = "#e8fff0"; g.fillText(mostrar + (mostrar.length < linea.length && mostrar.length ? "█" : ""), cw, ch * (2 + i)); }); g.globalAlpha = 1; }
      if (ev && ev.tipo === "alerta") {
        const prog = Math.min(1, (t - ev.t0) / .5), txt = ev.msg.split("").map((x, i) => (i < prog * ev.msg.length ? x : CABEZA[Math.floor(Math.random() * CABEZA.length)])).join("");
        const ancho = txt.length + 6, x0 = Math.floor((cols - ancho) / 2) * cw, y0 = Math.floor(filas * .68) * ch, parpadeo = Math.floor((t - ev.t0) * 6) % 2 === 0;
        g.fillStyle = "rgba(0,0,0,.88)"; g.fillRect(x0 - cw, y0 - ch * .2, (ancho + 2) * cw, ch * 4.2);
        g.fillStyle = parpadeo ? "#e8fff0" : cadena(1); g.fillText("+" + "-".repeat(ancho - 2) + "+", x0, y0); g.fillText("|  " + txt + "  |", x0, y0 + ch); g.fillText("|" + " ".repeat(ancho - 2) + "|", x0, y0 + ch * 2); g.fillText("+" + "-".repeat(ancho - 2) + "+", x0, y0 + ch * 3);
      }
    }

    const setTema = (n) => { if (!TEMAS[n] || n === tema) return; tema = n; esc = 0; sig = -1; tCambio = 1e9; ev = null; t0 = null; juego = {}; factorTam = 1; medir(); };   // vuelve a empezar: arranque y primera escena del tema
    if (op.imagen) {
      if (/\.(mp4|webm)(&|$)/i.test(op.imagen)) {   // video propio: en bucle y sin sonido (suena la música)
        const vd = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto" });
        vd.addEventListener("loadeddata", () => { miaImg = vd; prepararMia(); if (mia) { esc = 0; sig = -1; tCambio = 1e9; } });
        vd.src = op.imagen;
      } else { miaImg = new Image(); miaImg.onload = () => { prepararMia(); if (mia) { esc = 0; sig = -1; tCambio = 1e9; } }; miaImg.src = op.imagen; }
    }
    cont.__lanzar = (tipo) => lanzar(performance.now() / 1000, tipo);   // para pruebas
    cont.__mia = () => miaImg;   // para pruebas
    let cuentaRitmo = { bombo: 0, caja: 0, platillo: 0, caida: 0 }; cont.__onda = () => { ondas.push(performance.now() / 1000); sacT = performance.now() / 1000; };   // para pruebas
    cont.__ritmo = () => ({ activo: !!ritmo, ondas: ondas.length, chispas: chispas.length, ...cuentaRitmo });   // para pruebas
    cont.__escena = (n) => { esc = n % T().escenas.length; sig = -1; tCambio = 1e9; };   // para pruebas y vistas previas
    cont.__juego = () => juego;   // para pruebas: el estado de la escena
    cont.__ascii = () => ({ t0, esc, sig, tCambio, cambio, ev: ev && ev.tipo, prox, cols, filas, ultimo });   // para pruebas
    R.cadaCuadro(() => {   // el tiempo de la app avanza por cuadro (más lento si el equipo va a menos de 60); aquí se usa el reloj real para que escenas y eventos duren lo que dicen
      const t = performance.now() / 1000;
      if (lienzo.width !== innerWidth || lienzo.height !== innerHeight) medir();
      if (t - ultimo < 1 / 30) return; const dt = Math.min(.1, t - ultimo || 1 / 30); ultimo = t;
      const d = R.espectro();
      if (ritmo) {
        const e = ritmo(d, t); gol = { ...e.golpes, caida: e.caida };
        for (const k in e.golpes) cuentaRitmo[k]++; if (e.caida) cuentaRitmo.caida++;
        if (e.golpes.bombo) { ondas.push(t); sacT = t; }
        if (e.golpes.caja) corte = { t, f: Array.from({ length: filas }, () => (Math.random() < .22 ? Math.round((Math.random() - .5) * 8) : 0)) };
        if (e.golpes.platillo) for (let k = 0; k < 14; k++) chispas.push([Math.floor(Math.random() * cols), Math.floor(Math.random() * filas), t]);
        if (e.caida) { flashT = t; sacT = t + .1; for (let k = 0; k < 4; k++) ondas.push(t + k * .1); }
        ondas = ondas.filter(o => t - o < .7); chispas = chispas.filter(c => t - c[2] < .3);
      }
      suaveB += (Math.min(1, R.energia(d, 1, 8) * 1.2) - suaveB) * .25;
      if (!ritmo) gol = { bombo: suaveB > .55 && bAntes <= .55 };   // sin detector: un golpe cada vez que el bajo cruza el umbral
      bAntes = suaveB; if (gol.bombo) { bombos.push(t); if (bombos.length > 12) bombos.shift(); }
     
      dibujar(t, dt, d);
    });
    return { tema: setTema };
  }
  return { montar };
})();
